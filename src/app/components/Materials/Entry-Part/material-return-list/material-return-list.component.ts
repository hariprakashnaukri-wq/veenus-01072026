import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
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
import { MaterialReturnListService } from './material-return-list.service';
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';

@Component({
  selector: 'app-material-return-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './material-return-list.component.html',
})
export class MaterialReturnListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Material Return List',
    redirectURL: '/material-return',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'returnNo', label: 'Return No' },
    { key: 'entryDt', label: 'Return Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'toSupplierName', label: 'To Supplier Name' },
    // { key: 'remarks', label: 'Remarks' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'matReturnLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'Item Name', type: 'text', align: 'left' },
      { key: 'unitName', label: 'Unit', type: 'text', align: 'left', width: '100px' },
      { key: 'grNno', label: 'GRN No', type: 'text', align: 'center', width: '150px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'qty', label: 'Return Qty', type: 'number', align: 'center', width: '100px' },
    ],
  };

  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  // Data
  returnData: any[] = [];
  allItems: any[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  projectId: number | null = null;
  projectName: string = '';

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  dateValidationError: string = '';

  // Projects
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  projectsError = '';
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private materialReturnListService: MaterialReturnListService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadReturnList();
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

  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.projectName || '' },
    ];
  }

  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;
    if (dropdownIndex === 0) {
      this.selectProject(option.label);
    }
  }

  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    const { dropdownIndex } = event;
    if (dropdownIndex === 0) {
      this.clearProjectSelection();
    }
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    this.materialReturnListService.getProjects().subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          this.updateFilterDropdowns();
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


  onDateChange(): void {
    this.dateValidationError = '';
  }

  loadReturnList(): void {
    this.loading = true;
    this.error = '';
    this.returnData = [];
    this.allItems = [];

    const params: any = {};

    if (this.searchClicked) {
      if (this.fromDate) params.FromDate = this.fromDate;
      if (this.toDate) params.ToDate = this.toDate;
    }

    if (this.projectId) {
      params.ProjectId = this.projectId;
    }

    this.materialReturnListService.getMaterialReturnList(params).subscribe({
      next: (response: any) => {
        const resultData = response?.result || response?.response || [];

        if (!resultData || !Array.isArray(resultData) || resultData.length === 0) {
          this.returnData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        this.allItems = resultData.map((item: any) => ({
          id: item.id,
          returnNo: (item.returnNo || '').trim(),
          entryDt: item.entryDt,
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          toSupplierName: item.toSupplierName || '-',
          remarks: item.remarks,
          createdName: item.createdName || item.createdBy || '-',
          matReturnLink: item.matReturnLink || [],
          raw: item,
        }));

        this.returnData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          entryDt: this.formatDate(item.entryDt || ''),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        const errorBody = error?.error;
        const errorMessage = (
          (typeof errorBody === 'object' && errorBody !== null
            ? errorBody?.message || errorBody?.Message || errorBody?.errorMessage || ''
            : typeof errorBody === 'string' ? errorBody : '') ||
          error?.message || ''
        ).toString().toLowerCase();
        if (
          error.status === 404 ||
          error.status === 400 ||
          errorMessage.includes('no data') ||
          errorMessage.includes('no record') ||
          errorMessage.includes('not found') ||
          errorMessage.includes('record found')
        ) {
          this.returnData = [];
          this.allItems = [];
          this.error = '';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        console.error('Error loading material return list:', error);
        this.error = error.error?.message || 'Failed to connect to server.';
        this.returnData = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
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
    this.searchClicked = true;
    this.loadReturnList();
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
      { label: 'RETURN NO', value: originalItem.returnNo || '-', class: 'font-bold' },
      { label: 'DATE', value: originalItem.entryDt, isDate: true },
      { label: 'PROJECT NAME', value: originalItem.projectName || '-' },
      { label: 'SITE NAME', value: originalItem.siteName || '-' },
      { label: 'TO SUPPLIER', value: originalItem.toSupplierName || '-' },
      { label: 'REMARKS', value: originalItem.remarks },
    ];

    this.selectedRowForView = {
      matReturnLink: originalItem.matReturnLink || [],
    };

    this.cdr.detectChanges();
  }

  handleEdit(item: any): void {
    this.router.navigate(['/material-return'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.materialReturnListService.deleteMaterialReturn(item.id).subscribe({
      next: (response: any) => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadReturnList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
        console.error('Delete error:', error);
      },
    });
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }


  selectProject(projectName: string): void {
    const project = this.originalProjects.find((p) => p.projectName.trim() === projectName.trim());
    if (project) {
      this.projectId = project.id;
      this.projectName = projectName;
    }
    this.updateFilterDropdowns();
  }

  clearProjectSelection(): void {
    this.projectId = null;
    this.projectName = '';
    this.updateFilterDropdowns();
  }

}
