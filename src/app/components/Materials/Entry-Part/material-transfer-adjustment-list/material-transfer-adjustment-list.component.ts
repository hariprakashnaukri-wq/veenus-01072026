import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { MaterialTransferAdjustmentListService } from './material-transfer-adjustment-list.service';
import {
  ProjectData,
  TransferAdjustmentFilter,
  TransferAdjustmentListItem,
} from './material-transfer-adjustment-list.interfaces';
import { environment } from '../../../../../environment/environment';
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';

@Component({
  selector: 'app-material-transfer-adjustment-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, FilterPipe],
  templateUrl: './material-transfer-adjustment-list.component.html',
})

export class MaterialTransferAdjustmentListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Transfer Adjustment List',
    redirectURL: '/material-transfer-adjustment',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'adjustmentNo', label: 'ADJUSTMENT NO' },
    { key: 'entryDt', label: 'DATE' },
    { key: 'projectName', label: 'PROJECT NAME' },
    { key: 'siteName', label: 'SITE NAME' },
    { key: 'remarks', label: 'REMARKS' },
    { key: 'createdName', label: 'PREPARED BY' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'adjustmentMaterials',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'fromMaterialName', label: 'From Item Name', type: 'text', align: 'left' },
      { key: 'fromUnitName', label: 'Unit', type: 'text', align: 'left' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right' },
      { key: 'toMaterialName', label: 'To Item Name', type: 'text', align: 'left' },
      { key: 'toUnitName', label: 'Unit', type: 'text', align: 'left' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left' },
    ],
  };

  // Data
  adjustmentData: any[] = [];
  allItems: TransferAdjustmentListItem[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  filter: TransferAdjustmentFilter = {
    projectId: null,
    projectName: '',
  };
  fromDate: string = this.getCurrentDate();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();
  dateValidationError: string = '';

  // Projects
  projects: { value: string; label: string }[] = [];
  originalProjects: ProjectData[] = [];
  projectsLoading: boolean = false;
  projectsError = '';
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  // Modal state
  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private adjustmentListService: MaterialTransferAdjustmentListService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadAdjustmentList();
      this.setupDropdownClickListener();
    }
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
        } else {
          this.projectsError = 'Failed to load projects';
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
        this.projectsError = 'Error loading projects. Please try again.';
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

loadAdjustmentList(): void {
  this.loading = true;
  this.error = '';
  this.adjustmentData = [];
  this.allItems = [];

  const params: string[] = [];

  if (this.searchClicked) {
    if (this.fromDate) params.push(`FromDate=${this.fromDate}`);
    if (this.toDate) params.push(`ToDate=${this.toDate}`);
  }

  if (this.filter.projectId) {
    params.push(`ProjectId=${this.filter.projectId}`);
  }

  const queryString = params.length > 0 ? '?' + params.join('&') : '';

  this.adjustmentListService.getAdjustmentList(queryString).subscribe({
    next: (httpResponse) => {
      const response = httpResponse.body;

      if (!response?.success || !response?.response?.length) {
        this.adjustmentData = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
        return;
      }

      const rawArray = response.response;

      this.allItems = rawArray.map((item: any) => ({
        id: item.id,
        adjustmentNo: item.adjustmentNo?.trim() || '',
        projectName: item.projectName || '-',
        siteName: item.siteName || '-',
        remarks: item.remarks || '-',
        createdBy: item.createdBy,
        createdName: item.createdName || '-',
        createdDt: item.createdDate,
        entryDt: item.adjustmentDate,
        type: item.expenseType || 'CONVERSION',
        adjustmentMaterials: [{
          fromMaterialName: item.fromMaterialName,
          fromUnitName: 'Unit',
          stockQty: 0,
          qty: item.qty,
          toMaterialName: item.toMaterialName,
          toUnitName: 'Unit',
          remarks: item.detRemarks || '-'
        }]
      }));

      this.adjustmentData = this.allItems.map((item, index) => ({
        ...item,
        sno: index + 1,
        entryDt: this.formatDate(item.entryDt || ''),
      }));

      this.loading = false;
      this.cdr.detectChanges();
    },
    error: (error: HttpErrorResponse) => {
      if (error.status === 404 && error.error?.message?.includes('No data')) {
        this.adjustmentData = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
        return;
      }

      this.error = error.error?.message || 'Failed to connect to server. Please try again.';
      this.adjustmentData = [];
      this.allItems = [];
      this.loading = false;
      this.cdr.detectChanges();
    },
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
    if (!this.validateDates()) return;
    this.searchClicked = true;
    this.loadAdjustmentList();
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  handleView(item: any): void {
    const originalItem = this.allItems.find((i) => i.id === item.id);
    if (!originalItem) return;

    this.viewModalFirstRowConfig = [
      { label: 'ADJUSTMENT NO', value: originalItem.adjustmentNo || '-' },
      { label: 'DATE', value: originalItem.entryDt },
      { label: 'PROJECT NAME', value: originalItem.projectName || '-' },
      { label: 'SITE NAME', value: originalItem.siteName || '-' },
      { label: 'PREPARED BY', value: originalItem.createdName || '-' },
    ];

    this.selectedRowForView = {
      adjustmentMaterials: (originalItem as any).adjustmentMaterials || [],
    };

    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  handleEdit(item: any): void {
    this.router.navigate(['/material-transfer-adjustment'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.adjustmentListService.deleteAdjustment(item.id, item.adjustmentNo).subscribe({
      next: () => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadAdjustmentList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      },
    });
  }

  clearProjectSelection(): void {
    this.filter.projectId = null;
    this.filter.projectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
    this.onSearch();
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectName: string): void {
    const project = this.originalProjects.find(
      (p) => p.projectName.trim() === projectName.trim()
    );

    if (project) {
      this.filter.projectId = project.id;
      this.filter.projectName = projectName;
    }

    this.projectSearchText = '';
    this.projectDropdownOpen = false;
    this.onSearch();
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
