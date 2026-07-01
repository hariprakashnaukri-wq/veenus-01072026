import { Component } from '@angular/core';
import { ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import {
  FirstRowField,
  TableConfig,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { SubcontractorNmrBillGenerationListService } from './subcontractor-nmr-bill-generation-list-service';
import { printSubContractorNMR } from './subcontractor-nmr-bill-generation-print.service-old';

@Component({
  selector: 'app-subcontractor-nmr-bill-generation-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
  ],
  templateUrl: './subcontractor-nmr-bill-generation-list.html',
})
export class SubcontractorNmrBillGenerationList {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  viewModalFirstRowConfig: FirstRowField[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';
  private deleteErrorModalInstance: any;

  modalDetailTableTitle: string = 'subcontractor-nmr-Bill-generation-list';

  // Container Configuration
  containerConfig = {
    breadcrumbPrefix: 'Subcontractor',
    breadcrumbSuffix: 'Subcontractor Nmr Bill Generation',
    redirectURL: '/subcontractor-nmr-bill-generation',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columnTotals: { [key: string]: number } = {};

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'workNo', label: 'Entry No' },
    { key: 'entryDate', label: 'Entry Date', type: 'date' },
    { key: 'fromDate', label: 'From Date', type: 'date' },
    { key: 'toDate', label: 'To Date', type: 'date' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'SubContractor Name' },
    { key: 'netPayAmount', label: 'Net Pay Amt', type: 'currency', align: 'right', },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'status', label: 'Status' },
  ];

  materialsTableConfig: TableConfig = {

    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: true,
    width: 'max-w-7xl',

    columns: [
      { key: 'category', label: 'Sub Contractor Name', type: 'text', align: 'left', width: '220px' },
      { key: 'labour', label: 'Category Name', type: 'text', align: 'left', width: '160px' },
      //{ key: 'siteName', label: 'Site', type: 'text', align: 'left', width: '200px' },
      { key: 'nos', label: 'Nos', type: 'number', align: 'right', width: '80px', showSum: true },
      { key: 'rate', label: 'Rate', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'extra', label: 'Extra', type: 'number', align: 'right', width: '90px', showSum: false },/*
      { key: 'otNos', label: 'OT Nos', type: 'number', align: 'right', width: '80px', showSum: false },
      { key: 'otHrs', label: 'OT Hrs', type: 'number', align: 'right', width: '80px', showSum: false }, */
      { key: 'morotHrs', label: 'MOR OT Hrs', type: 'number', align: 'right', width: '80px', showSum: false },
      { key: 'morotAmt', label: 'MOR OT AMT', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'eveotHrs', label: 'EVE OT Hrs', type: 'number', align: 'right', width: '80px', showSum: false },
      { key: 'eveotAmt', label: 'EVE OT AMT', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'extraAmt', label: 'Extra Amt', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'totalAmount', label: 'Total Amt', type: 'number', align: 'right', width: '120px', showSum: true },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '180px' },
    ]

  };

  isFilterApplied = false;


  constructor(
    private subcontractorNMRBillGenerationlistService: SubcontractorNmrBillGenerationListService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  subcontractorNmrBillgenerationFilter: any = {
    subcontractorId: null,
    subcontractorName: ''
  };
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  selectedProjectId: string = '';

  subcontractorsLoading: boolean = false;
  subcontractorsError: string = '';
  originalSubcontractors: any = [];  // stores original API list
  subcontractorSearchText: string = '';
  subcontractorDropdownOpen: boolean = false;

  subcontractors: { value: string; label: string }[] = [];
  subcontractorNmrBillgenerationList: any[] = [];
  loading = false;
  error = '';
  allItems: any = [];

  // Modal state for viewing details
  isModalOpen: boolean = false;
  selectedAttendanceItem: any | null = null;

  // Confirmation modal state
  private viewModalInstance: any;
  private confirmModalInstance: any;
  private itemToDelete: any | null = null;

  //maxDate: string = this.getCurrentDate();

  maxDate: string = this.getFutureDate(365);


  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const navState = history.state as { alertMessage?: string; alertType?: 'success' | 'danger' };

      this.loadSubcontractors();

      this.loadSubcontractorNmrBillgenerationList();
      this.setupDropdownClickListener();
    } else {
      this.loading = false;
    }
  }


  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getDateBeforeDays(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  //show future dates
  getFutureDate(daysAhead: number): string {
    const today = new Date();
    today.setDate(today.getDate() + daysAhead);
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadSubcontractors(): void {
    this.subcontractorNMRBillGenerationlistService.getAllSubcontractors().subscribe({
      next: (response) => {
        console.log("subcontractor response", response);
        if (response && response.success && response.result) {
          this.subcontractors = response.result.map((sub: any) => ({
            value: sub.id.toString(),
            label: sub.subcontractName || '',
          }));
        } else {
          console.error('Invalid subcontractor response', response);
          this.subcontractors = [];
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load subcontractors', err);
        this.subcontractors = [];
        this.cdr.detectChanges();
      },
    });
  }

  toggleSubcontractorDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.subcontractorDropdownOpen = !this.subcontractorDropdownOpen;
  }

  selectSubcontractor(subcontractorName: string): void {
    const sub = this.subcontractors.find(s => s.label === subcontractorName);

    this.subcontractorNmrBillgenerationFilter.subcontractorId = sub ? sub.value : null;
    this.subcontractorNmrBillgenerationFilter.subcontractorName = subcontractorName;

    this.subcontractorSearchText = '';
    this.subcontractorDropdownOpen = false;
  }

  clearSubcontractorSelection(): void {
    this.subcontractorNmrBillgenerationFilter.subcontractorId = null;
    this.subcontractorNmrBillgenerationFilter.subcontractorName = '';
    this.subcontractorDropdownOpen = false;
    this.subcontractorSearchText = '';
  }

  onSearch(): void {
    this.isFilterApplied = true;
    if (!this.validateDateRange()) return;
    this.loadSubcontractorNmrBillgenerationList();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required');
      return false;
    }

    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date');
      return false;
    }

    return true;
  }

  loadSubcontractorNmrBillgenerationList(): void {
    this.loading = true;
    this.error = '';
    this.subcontractorNmrBillgenerationList = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Swap dates if needed
    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    const subcontractorId = this.subcontractorNmrBillgenerationFilter.subcontractorId || undefined;

    this.subcontractorNMRBillGenerationlistService
      .getAllNMRBills(fromDate, toDate, subcontractorId)
      .subscribe({
        next: (response) => {
          if (!response || !response.result || response.result.length === 0) {
            this.subcontractorNmrBillgenerationList = [];
            this.columnTotals = { netPayAmount: 0 };
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          // Map the API data to table rows
          this.subcontractorNmrBillgenerationList = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            workNo: item.workNo || '-',
            entryDate: this.formatDate(item.entryDate),
            fromDate: this.formatDate(item.fromDate),
            toDate: this.formatDate(item.toDate),
            billNo: item.billNo || '-',
            projectName: item.projectName || '-',
            siteName: item.siteName || '-',
            subContractorName: item.subContractorName || '-',
            netPayAmount: item.netPayAmount ?? 0,
            status: item.status || '-',
            createdName: item.createdName || '-',
          }));

          // Calculate totals
          this.columnTotals = {
            netPayAmount: this.subcontractorNmrBillgenerationList.reduce(
              (sum, row) => sum + (row.netPayAmount || 0),
              0
            ),
          };

          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading NMR bills:', error);
          this.error = 'Failed to load NMR bill list';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-nmr-bill-generation'], {
      queryParams: { id: item.id, mode: 'view' },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  // Handle Print - CORRECTED
  handlePrint(item: any): void {
    if (!item?.id) {
      this.showAlert('Invalid bill: Cannot print.');
      return;
    }

    printSubContractorNMR(item.id)
      .catch((error:any) => {
        console.error('Print Error:', error);
        this.showAlert(error?.message || 'Failed to generate print preview. Please try again.');
      });
  }

  handleEdit(item: any): void {
    if (!item.id) return;
    this.subcontractorNMRBillGenerationlistService.checkEdit(item.id).subscribe({
      next: (response) => {
        if (response?.success === true) {
          this.router.navigate(['/subcontractor-nmr-bill-generation'], {
            queryParams: { id: item.id, mode: 'edit' },
            state: { id: item.id, mode: 'edit' },
          });
        } else {
          this.showAlert(response?.message || 'This record cannot be edited.');
        }
      },
      error: (error: HttpErrorResponse) => {
        this.showAlert(error?.error?.message || 'Failed to check record status.');
      },
    });
  }

  hideDeleteError(): void {
    this.showDeleteErrorModal = false;
    this.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }


  onDeleteConfirm(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.subcontractorNMRBillGenerationlistService.deleteNMRBill(item.id).subscribe({
      next: (res: any) => {
        if (res && res.success === false) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          }
          this.cdr.detectChanges();
          return;
        }

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadSubcontractorNmrBillgenerationList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  cancelDelete(): void {
    if (this.confirmModalInstance) {
      this.confirmModalInstance.hide();
    }
    this.itemToDelete = null;
  }

  closeModal(): void {
    if (this.viewModalInstance) {
      this.viewModalInstance.hide();
    }
    this.isModalOpen = false;
    this.selectedAttendanceItem = null;
  }

  getSelectedItemsCount(): number {
    return this.selectedAttendanceItem?.mMatReqMasLink?.length || 0;
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.subcontractorDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }


}
