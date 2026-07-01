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
import { TransferBetweenSitesListService } from './transfer-between-sites-list.service';
import {
  ProjectData,
  TransferBetweenSitesFilter,
  TransferBetweenSitesListItem,
  TransferMaterialLink,
} from './transfer-between-sites-list.interfaces';
import { environment } from '../../../../../environment/environment';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';

@Component({
  selector: 'app-transfer-between-sites-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent],
  templateUrl: './transfer-between-sites-list.component.html',
})
export class TransferBetweenSitesListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  grandTotalFromApi: number = 0;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Transfer Between Sites List',
    redirectURL: '/transfer-between-sites',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  showBalQty: boolean = true;

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'transferNo', label: 'Transfer No' },
    { key: 'entryDt', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'fromSiteName', label: 'From Site Name' },
    { key: 'toSiteName', label: 'To Site Name' },
    { key: 'createdName', label: 'Prepared By' },
    // { key: 'total', label: 'Total Values', align: 'right' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'transferMaterials',
    showSerialNumber: true,
    showTotal: false,
    columns: [],
  };

  // Data
  transferData: any[] = [];
  allItems: TransferBetweenSitesListItem[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  filter: TransferBetweenSitesFilter = {
    projectId: null,
    projectName: '',
  };


  fromDate: string = this.getSevenDaysAgo();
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
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  loadingViewData: boolean = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private transferService: TransferBetweenSitesListService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private balQtyVisibility: BalQtyVisibilityService
  ) { }


  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.balQtyVisibility.getShowBalQty().subscribe((visible) => {
        this.showBalQty = visible;
        this.updateMaterialsTableConfig();
        this.cdr.detectChanges();
      });
      this.fetchProjects();
      this.loadTransferList();
      this.setupDropdownClickListener();
    }
  }


  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.filter.projectName || '' },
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





  private updateMaterialsTableConfig(): void {
    const baseColumns = [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'unitName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'center', width: '100px' },
      ...(this.showBalQty
        ? [{ key: 'balQty', label: 'Balance Qty', type: 'number', align: 'center', width: '100px' }]
        : []),
      { key: 'qty', label: 'Quantity', type: 'number', align: 'center', width: '100px' },
    ];

    this.materialsTableConfig = {
      dataKey: 'transferMaterials',
      showSerialNumber: true,
      showTotal: false,
      columns: baseColumns as any,
    };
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
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response) {
          console.log('Projects fetched:', response);
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          console.log('Projects all:', this.projects);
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

  loadTransferList(): void {
    this.loading = true;
    this.error = ''; // Clear any previous error
    this.transferData = [];
    this.allItems = [];

    const params: string[] = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Swap if from > to
    if (this.searchClicked && fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    if (this.searchClicked) {
      if (fromDate) params.push(`FromDate=${fromDate}`);
      if (toDate) params.push(`ToDate=${toDate}`);
    }

    if (this.filter.projectId) {
      params.push(`ProjectId=${this.filter.projectId}`);
    }

    const queryString = params.length > 0 ? '?' + params.join('&') : '';

    console.log('Calling API:', queryString); // Debug

    this.transferService.getTransferList(queryString).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body; // Actual JSON body
        console.log('Full HTTP Response:', httpResponse);
        console.log('Response body:', response);

        if (
          !response ||
          response.success === false ||
          !response.result ||
          (Array.isArray(response.result) && response.result.length === 0)
        ) {
          this.transferData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        const rawArray = Array.isArray(response.result) ? response.result : [];

        this.grandTotalFromApi = response.overallTotalAmount || 0;

        this.allItems = rawArray.map((item: any) => ({
          id: item.id,
          transferNo: (item.transferNo || '').trim(),
          projectName: item.frProjectName || '-',
          fromSiteName: item.frSiteName || '-',
          toSiteName: item.toSiteName || '-',
          remarks: item.remarks,
          createdBy: item.createdBy,
          createdName: item.createdName || '-',
          createdDt: item.createdDt,
          entryDt: item.entryDt,
          transferMaterials: item.materialSiteLink || [],
        }));


        this.transferData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          entryDt: this.formatDate(item.entryDt || ''),
          total: this.calculateItemTotal(item),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Real HTTP Error:', error);

        if (
          error.status === 404 &&
          error.error?.success === false &&
          error.error?.message?.includes('No data')
        ) {
          this.transferData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Real error → show red banner
        this.error = error.error?.message || 'Failed to connect to server. Please try again.';
        this.transferData = [];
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
    if (!this.validateDates()) {
      return;
    }
    this.searchClicked = true;
    this.loadTransferList();
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  calculateItemTotal(item: TransferBetweenSitesListItem): number {
    if (!item.transferMaterials || item.transferMaterials.length === 0) return 0;
    return item.transferMaterials.reduce((total: number, link: TransferMaterialLink) => {
      const quantity = Number(link.stockQty) || 0;
      const rate = Number(link.rate) || 0;
      return total + quantity * rate;
    }, 0);
  }

  handleView(item: any): void {
    if (!item?.id) return;

    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    this.transferService.getById(item.id).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const master = response.result;

        this.viewModalFirstRowConfig = [
          { label: 'TRANSFER NO', value: (master.transferNo || '').trim() || '-', class: 'font-bold' },
          { label: 'DATE', value: master.entryDt, isDate: true },
          { label: 'PROJECT NAME', value: master.frProjectName || '-' },
          { label: 'FROM SITE NAME', value: master.frSiteName || '-' },
          { label: 'TO SITE NAME', value: master.toSiteName || '-' },
          { label: 'SUBCONTRACT NAME', value: master.subcontractName || '-' },
          { label: 'PREPARED BY', value: master.createdName || '-' },
          { label: 'REMARKS', value: master.remarks || '-' },
        ];

        if (this.dataTable) {
          this.dataTable.selectedRowForView = {
            transferMaterials: master.materialSiteLink || [],
          };
        }

        this.selectedRowForView = {
          transferMaterials: master.materialSiteLink || [],
        };

        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }


  clearProjectSelection(): void {
    this.filter.projectId = null;
    this.filter.projectName = '';
    this.updateFilterDropdowns();
  }

  handleEdit(item: any): void {
    this.router.navigate(['/transfer-between-sites'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.transferService.deleteTransfer(item.id, item.transferNo).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadTransferList();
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
    const project = this.originalProjects.find(
      (p) => p.projectName.trim() === projectName.trim()
    );

    if (project) {
      this.filter.projectId = project.id;
      this.filter.projectName = projectName;
    }
    this.updateFilterDropdowns();
  }
}
