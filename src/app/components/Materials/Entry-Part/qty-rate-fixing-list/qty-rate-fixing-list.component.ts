import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { TableConfig, FirstRowField, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { QtyRateFixingService } from '../qty-rate-fixing/qty-rate-fixing.service';
import { QtyRateFixingListService } from './qty-rate-fixing-list.service';
import { FormInputComponent } from "../../../../shared/form/form-input/form-input";

@Component({
  selector: 'app-qty-rate-fixing-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent, FormInputComponent],
  templateUrl: './qty-rate-fixing-list.component.html',
})
export class QtyRateFixingListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Qty Rate Fixing List',
    redirectURL: '/qty-rate-fixing',
    rightButtonText: 'Add New',
    isListScreen: true,
  };


  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'mqFno', label: 'Entry No' },
    { key: 'entryDt', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'fixingTypeLabel', label: 'Fixing Type' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  viewModalTableConfig: TableConfig = {
    dataKey: 'mQtyRateFixLink',
    showSerialNumber: true,
    showTotal: true,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'unitName', label: 'UNIT', type: 'text', align: 'center', width: '100px' },
      { key: 'qty', label: 'ESTIMATED QTY', type: 'number', align: 'center', width: '130px' },
      { key: 'rate', label: 'RATE/QTY', type: 'number', align: 'center', width: '130px' },
      {
        key: 'total',
        label: 'Total',
        type: 'currency',
        align: 'center',
        showSum: true,
        calculate: (row: any) => (row.qty || 0) * (row.rate || 0),
        width: '130px'
      }
    ]
  };

  // Data
  data: any[] = [];
  allItems: any[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();
  dateValidationError: string = '';
  projectId: number | null = null;
  selectedProjectName: string = '';

  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  selectedProjectId: string = '';

  // Modals
  viewModalOpen = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];
  loadingViewData: boolean = false;

  constructor(
    private qtyRateFixingService: QtyRateFixingService,
    private qtyRateFixingListService: QtyRateFixingListService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadQtyRateFixList();
    }
  }


  selectProject(value: string): void {
    if (!value) {
      this.projectId = null;
      this.selectedProjectId = '';
      return;
    }
    const proj = this.originalProjects.find(p => p.id.toString() === value);
    if (proj) {
      this.projectId = proj.id;
      this.selectedProjectId = value;
    }
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  onFromDateChange(): void {
    // Ensure To Date is not before From Date
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.qtyRateFixingService.getProjects().subscribe({
      next: (response: any) => {
        if (response && response.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadQtyRateFixList(): void {
    this.loading = true;
    this.error = '';
    this.data = [];

    // Swap dates logic if needed
    let fDate = this.fromDate;
    let tDate = this.toDate;
    if (fDate && tDate && fDate > tDate) {
      [fDate, tDate] = [tDate, fDate];
    }

    // Prepare params
    const fDateQuery = this.searchClicked && fDate ? fDate : undefined;
    const tDateQuery = this.searchClicked && tDate ? tDate : undefined;
    const projQuery = this.projectId ? this.projectId : undefined;

    this.qtyRateFixingListService.getAllQtyRateFixing(fDateQuery, tDateQuery, projQuery).subscribe({
      next: (response: any) => {
        let rawData: any[] = [];
        // Handle various API return shapes
        if (response && response.success && Array.isArray(response.result)) {
          rawData = response.result;
        } else if (response && Array.isArray(response.data)) {
          rawData = response.data;
        } else if (Array.isArray(response)) {
          rawData = response;
        }

        // Handle empty or no data response
        if (
          !response ||
          response.success === false ||
          !response.result ||
          (Array.isArray(response.result) && response.result.length === 0)
        ) {
          this.data = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.allItems = rawData.map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
          createdDt: item.createdDt ? item.createdDt.split('T')[0] : '', // Display date part only
          fixingTypeLabel: item.fixingType === 1 ? 'AGAINST DATA' : 'AGAINST DIRECT'
        }));

        this.data = [...this.allItems];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        // Handle "No data" or "No record" as empty result, not error
        const errorMessage = error.error?.message?.toLowerCase() || '';
        if (
          error.status === 404 ||
          errorMessage.includes('no data') ||
          errorMessage.includes('no record')
        ) {
          this.data = [];
          this.allItems = [];
          this.error = ''; // Clear error - show empty table instead
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        console.error('Error loading list', error);
        this.error = error.error?.message || 'Failed to load list';
        this.data = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onDateChange(): void {
    this.dateValidationError = '';
  }

  validateDates(): boolean {
    this.dateValidationError = '';

    if (this.fromDate && this.toDate && this.fromDate > this.toDate) {
      this.dateValidationError = 'From Date cannot be greater than To Date';
      return false;
    }

    return true;
  }

  onSearch(): void {
    if (!this.validateDates()) {
      return;
    }
    this.searchClicked = true;
    this.loadQtyRateFixList();
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.cdr.detectChanges();

    setTimeout(() => {
      this.selectedRowForView = null;
      this.loadingViewData = false;
      this.viewModalFirstRowConfig = [];
      this.cdr.detectChanges();
    }, 300);
  }

  handleView(item: any): void {
    if (!item?.id) return;
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.selectedRowForView = {};
    this.cdr.detectChanges();

    this.qtyRateFixingService.getQtyRateFixingById(item.id).subscribe({
      next: (response: any) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.viewModalOpen = false;
          this.cdr.detectChanges();
          return;
        }

        const master = response.result;

        this.viewModalFirstRowConfig = [
          { label: 'ENTRY NO', value: master.mqFno || '-', class: 'font-bold' },
          { label: 'DATE', value: master.entryDt ? master.entryDt.split('T')[0] : '-', isDate: true },
          { label: 'PROJECT NAME', value: master.projectName || '-' },
          { label: 'SITE NAME', value: master.siteName || '-' },
          { label: 'FIXING TYPE', value: master.fixingType === 1 ? 'AGAINST DATA' : 'AGAINST DIRECT' },
          { label: 'REMARKS', value: master.remarks },
        ];

        const materials = master.mQtyRateFixLink || [];
        this.selectedRowForView = Object.assign({}, master, {
          mQtyRateFixLink: [...materials]
        });

        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loadingViewData = false;
        this.viewModalOpen = false;
        this.selectedRowForView = null;
        this.viewModalFirstRowConfig = [];
        this.cdr.detectChanges();
      }
    });
  }


  handleEdit(item: any): void {
    this.router.navigate(['/qty-rate-fixing'], {
      queryParams: { id: item.id, edit: '1' }
    });
  }
  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.qtyRateFixingListService.deleteQtyRateFixing(item.id).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadQtyRateFixList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force change detection
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      },
    });
  }


}



