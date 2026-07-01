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
import { ConsumptionListService } from './consumption-list.service';
import { environment } from '../../../../../environment/environment';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';

@Component({
  selector: 'app-consumption-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent],
  templateUrl: './consumption-list.component.html',
})

export class ConsumptionListComponent implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  grandTotalFromApi: number = 0;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Consumption List',
    redirectURL: '/consumption',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  // Data
  consumptionData: any[] = [];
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
  viewModalOpen: boolean = false;

  // Projects
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  projectsError = '';
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  // Modal state
  isModalOpen: boolean = false;
  selectedConsumptionItem: any | null = null;
  private viewModalInstance: any;


  // Type labels map
  typeLabels: { [key: string]: string } = {
    'EXP': 'Usage',
    'NOU': 'No-Usage',
    'REP': 'Sale',
    'SCR': 'Scrap',
    'WAS': 'Theft'
  };

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private consumptionListService: ConsumptionListService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadConsumptionList();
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


  onFromDateChange(): void {
    // Ensure To Date is not before From Date
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'expenseNo', label: 'Usage No' },
    { key: 'entryDt', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractName', label: 'Sub Contractor' },
    { key: 'expenseType', label: 'Type' },
    // { key: 'remarks', label: 'Remarks' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'materialExpensesLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'unitName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'text', align: 'center', width: '120px' },
      { key: 'qty', label: 'Usage Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '150px' },
    ],
  };

  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    this.consumptionListService.getProjects().subscribe({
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

  loadConsumptionList(): void {
    this.loading = true;
    this.error = '';
    this.consumptionData = [];
    this.allItems = [];

    const params: any = {};

    if (this.searchClicked) {
      if (this.fromDate) params.FromDate = this.fromDate;
      if (this.toDate) params.ToDate = this.toDate;
    }

    if (this.projectId) {
      params.ProjectId = this.projectId;
    }

    this.consumptionListService.getConsumptionList(params).subscribe({
      next: (response: any) => {
        // Since we are guessing the API response structure based on OpeningStock
        // We will adapt flexibly
        const resultData = response?.result || response?.response || [];

        if (!resultData || !Array.isArray(resultData) || resultData.length === 0) {
          this.consumptionData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.allItems = resultData.map((item: any) => ({
          id: item.id,
          expenseNo: (item.expenseNo || '').trim(),
          entryDt: item.entryDt,
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          subContractName: item.subContractName || '-',
          expenseType: this.typeLabels[item.expenseType] || item.expenseType || '-',
          remarks: item.remarks || '-',
          createdName: item.createdName || item.createdBy || '-',
          materialExpensesLink: item.materialExpensesLink || [],
          // Store raw item for other uses
          raw: item
        }));

        this.consumptionData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          entryDt: this.formatDate(item.entryDt || '')
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading consumption list:', error);
        if (error.status !== 404) {
          this.error = error.error?.message || 'Failed to connect to server.';
        }
        this.consumptionData = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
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
    this.loadConsumptionList();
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
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/GetMaterialExpensesById/${item.id}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) return;

        const data = response.result;

        this.viewModalFirstRowConfig = [
          { label: 'USAGE NO', value: (data.expenseNo || '').trim(), class: 'font-bold' },
          { label: 'DATE', value: data.entryDt, isDate: true },
          { label: 'PROJECT NAME', value: data.projectName || '-' },
          { label: 'SITE NAME', value: data.siteName || '-' },
          { label: 'SUB CONTRACTOR', value: data.subContractName || '-' },
          { label: 'TYPE', value: this.typeLabels[data.expenseType] || data.expenseType || '-' },
          { label: 'REMARKS', value: data.remarks || '-' },
        ];

        this.selectedRowForView = {
          materialExpensesLink: data.materialExpensesLink || [],
        };

        this.viewModalOpen = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching consumption by id:', err);
      }
    });
  }


  handleEdit(item: any): void {
    this.router.navigate(['/consumption'], {
      queryParams: { id: item.id, edit: '1' }
    });
  }

  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.consumptionListService.deleteConsumption(item.id).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadConsumptionList();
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
