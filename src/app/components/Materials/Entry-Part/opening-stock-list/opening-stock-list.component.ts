import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  Output,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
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
import { OpeningStockService } from '../opening-stock/opening-stock.service';
import {
  ProjectData,
  OpeningStock,
  OpeningStockListItem,
  MaterialOpenLink,
} from './opening-stock-list.interfaces ';
import { environment } from '../../../../../environment/environment';
import { ViewModalComponent, FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';
declare var bootstrap: any;

@Component({
  selector: 'app-opening-stock-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent],
  templateUrl: './opening-stock-list.component.html',
})

export class OpeningStockListComponent implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  grandTotalFromApi: number = 0;
  selectedRowForView: any = null;
  showStockOutErrorModal: boolean = false;
  viewModalOpen = false;
  loadingViewData = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  modalGrandTotal: number = 0; // Add this line
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Opening Stock List',
    redirectURL: '/opening-stock',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'opStockNo', label: 'Ops No' },
    { key: 'entryDt', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'total', label: 'Total', align: 'right', type: 'currency' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'materialOpenLink',
    showSerialNumber: true,
    showTotal: true,

    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'unitName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      {
        key: 'opStockQty',
        label: 'Quantity',
        type: 'number',
        align: 'right',
        width: '120px',
        showSum: false
      },

      {
        key: 'rate',
        label: 'Rate',
        type: 'currency',
        align: 'right',
        width: '100px',
        showSum: false
      },

      {
        key: 'total',
        label: 'Total',
        type: 'currency',
        align: 'right',
        width: '130px',
        calculate: (row: any) => (row.opStockQty || 0) * (row.rate || 0),
        showSum: true
      },
    ],
  };

  // Data
  openingStockData: any[] = [];
  allItems: OpeningStockListItem[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  openingStock: OpeningStock = {
    projectId: null,
    projectName: '',
  };

  //fromDate: string = this.getCurrentDate();
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Projects
  projects: { value: string; label: string }[] = [];
  originalProjects: ProjectData[] = [];
  projectsLoading: boolean = false;
  projectsError = '';
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  // Modal state
  isModalOpen: boolean = false;
  selectedOpeningStockItem: OpeningStockListItem | null = null;
  private viewModalInstance: any;
  private confirmModalInstance: any;
  private itemToDelete: OpeningStockListItem | null = null;
  private stockOutErrorModalInstance: any;
  stockOutErrorMessage: string = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private openingStockService: OpeningStockService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadOpeningStockList();
    }
  }

  get currentColumnTotals(): { [key: string]: number } {
    if (!this.allItems || this.allItems.length === 0) {
      return {};
    }

    const total = this.allItems.reduce((sum, row) => {
      return sum + this.calculateItemTotal(row);
    }, 0);

    return { total };
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  // Helper to get today in YYYY-MM-DD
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

  loadOpeningStockList(): void {
    this.loading = true;
    this.error = ''; // Clear any previous error
    this.openingStockData = [];
    this.allItems = [];

    const params: string[] = [];


    const FORCE_TEST_DATE_RANGE = false;

    let fromDate: string;
    let toDate: string;

    if (FORCE_TEST_DATE_RANGE) {
      fromDate = '2020-02-02';
      toDate = this.getCurrentDate();
    } else {
      // Normal user-selected behavior
      fromDate = this.fromDate;
      toDate = this.toDate;

      // Swap if from > to (only when user actually searched)
      if (this.searchClicked && fromDate && toDate && fromDate > toDate) {
        [fromDate, toDate] = [toDate, fromDate];
      }
    }

    // ── Add date parameters ──
    // We include dates either when user clicked search OR in test mode
    const shouldIncludeDates = this.searchClicked || FORCE_TEST_DATE_RANGE;

    if (shouldIncludeDates) {
      if (fromDate) params.push(`FromDate=${fromDate}`);
      if (toDate) params.push(`ToDate=${toDate}`);
    }

    // Project filter (always applied if selected)
    if (this.openingStock.projectId) {
      params.push(`ProjectId=${this.openingStock.projectId}`);
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialOpenStock/GetOpenStockMas${params.length > 0 ? '?' + params.join('&') : ''
      }`;

    console.log('API URL:', apiUrl);
    if (FORCE_TEST_DATE_RANGE) {
      console.log('→ Forced test range applied');
    }

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;
        console.log('Full HTTP Response:', httpResponse);
        console.log('Response body:', response);

        if (
          !response ||
          response.success === false ||
          !response.result ||
          (Array.isArray(response.result) && response.result.length === 0)
        ) {
          this.openingStockData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Success path
        const rawArray = Array.isArray(response.result) ? response.result : [];

        this.grandTotalFromApi = response.overallTotalAmount || 0;

        this.allItems = rawArray.map((item: any) => ({
          id: item.id,
          opStockNo: (item.opStockNo || '').trim(),
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          remarks: item.remarks || '-',
          createdBy: item.createdBy,
          createdName: item.createdName || '-',
          createdDt: item.createdDt,
          entryDt: item.entryDt,
          materialOpenLink: item.materialOpenLink || [],
        }));

        this.openingStockData = this.allItems.map((item, index) => ({
          ...item,
          sno:index+1,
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
          this.openingStockData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Real error
        this.error = error.error?.message || 'Failed to connect to server. Please try again.';
        this.openingStockData = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.openingStock.projectName || '' },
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



  onSearch(): void {
    this.searchClicked = true;
    this.loadOpeningStockList();
  }

 calculateItemTotal(item: OpeningStockListItem): number {
    if (!item.materialOpenLink || item.materialOpenLink.length === 0) return 0;
    return item.materialOpenLink.reduce((total: number, link: MaterialOpenLink) => {
      const quantity = Number(link.opStockQty) || 0;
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

    this.openingStockService.getOpeningStockById(item.id, false).subscribe({
      next: (response: any) => {

        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const openingStock = Array.isArray(response.result)
          ? response.result[0]
          : response.result;

        if (!openingStock) {
          this.loadingViewData = false;
          return;
        }

        this.viewModalFirstRowConfig = [
          { isConfig: true, maxFieldsInFirstRow: 3 },
          {
            label: 'OPS NO',
            value: openingStock.opStockNo || '-',
            class: 'font-bold text-blue-700',
            truncate: false,
            maxWidth: '220'
          },
          {
            label: 'DATE',
            value: this.formatDate(openingStock.entryDt),
            truncate: false,
            maxWidth: '140px'
          },
          {
            label: 'PROJECT NAME',
            value: openingStock.projectName || '-',
            truncate: true,
            maxWidth: '500px',
            truncateLength: 100
          },
          {
            label: 'SITE NAME',
            value: openingStock.siteName || '-',
            truncate: true,
            maxWidth: '400px',
            truncateLength: 90
          },
          {
            label: 'REMARKS',
            value: openingStock.remarks || '-',
            truncate: true,
            maxWidth: '320px',
            truncateLength: 80
          },
          {
            label: 'PREPARED BY',
            value: openingStock.createdName || openingStock.createdBy || '-'
          }
        ];

        const materialsWithTotal = (openingStock.materialOpenLink || []).map((link: any) => ({
          ...link,
          total: (Number(link.opStockQty) || 0) * (Number(link.rate) || 0)
        }));

        this.selectedRowForView = {
          materialOpenLink: materialsWithTotal
        };

        this.modalGrandTotal = materialsWithTotal.reduce(
          (sum: number, link: any) => sum + link.total,
          0
        );

        this.loadingViewData = false;
        this.cdr.detectChanges();
      },

      error: () => {
        this.loadingViewData = false;
        this.cdr.detectChanges();
      }
    });
  }


  clearProjectSelection(): void {
    this.openingStock.projectId = null;
    this.openingStock.projectName = '';
    this.updateFilterDropdowns();
  }

  closeModal(): void {
    if (this.viewModalInstance) {
      this.viewModalInstance.hide();
    }
    this.isModalOpen = false;
    this.selectedOpeningStockItem = null;
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.viewModalFirstRowConfig = [];
    this.modalGrandTotal = 0;
    this.cdr.detectChanges();
  }

  getSelectedItemsCount(): number {
    if (!this.selectedOpeningStockItem) return 0;
    const links = this.selectedOpeningStockItem.materialOpenLink || [];
    return links.length;
  }

  getSelectedGrandTotal(): number {
    if (!this.selectedOpeningStockItem) return 0;
    const links = this.selectedOpeningStockItem.materialOpenLink || [];
    return links.reduce((runningTotal: number, link: MaterialOpenLink) => {
      const quantity = Number(link.opStockQty) || 0;
      const rate = Number(link.rate) || 0;
      return runningTotal + quantity * rate;
    }, 0);
  }

  handleEdit(item: any): void {
    this.openingStockService.getOpeningStockById(item.id,true).subscribe({
      next: (response) => {
        if (response && response.success) {
          this.router.navigate(['/opening-stock'], {
            queryParams: { id: item.id, edit: '1' },
          });
        } else {
          // API returned success:false
          this.stockOutErrorMessage = response?.message || 'Stock out made, cannot be edited.';
          this.showStockOutErrorModal = true;
          this.cdr.detectChanges();
        }
      },
      error: (error: HttpErrorResponse) => {
        // HTTP error (4xx, 5xx)
        this.stockOutErrorMessage = error?.error?.message || 'Stock out made, cannot be edited.';
        this.showStockOutErrorModal = true;
        this.cdr.detectChanges();
      },
    });
  }

  hideStockOutError(): void {
    this.showStockOutErrorModal = false;
    this.cdr.detectChanges();
  }

  handleDelete(item: any): void {
    this.openingStockService.getOpeningStockById(item.id).subscribe({
      next: (response) => {
        if (response && response.success) {
          this.itemToDelete = this.allItems.find((i) => i.id === item.id) || null;
          // DataTable will handle opening modal
        }
      },
      error: (error: HttpErrorResponse) => {
        const errorMessage = error?.error?.message || '';
        if (errorMessage.includes('Stock out made')) {
          this.stockOutErrorMessage = 'Stock out made, cannot be deleted.';
          const modalElement = document.getElementById('stockOutErrorModal');
          if (modalElement) {
            this.stockOutErrorModalInstance = new bootstrap.Modal(modalElement);
            this.stockOutErrorModalInstance.show();
          }
        }
      },
    });
  }

  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialOpenStock/Delete/${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {

        if (response && response?.success === false) {
          this.dataTable.deleteErrorMessage = response?.message || 'Failed to delete.';
          this.dataTable.deleteStatus = 'error';
          this.cdr.detectChanges();
          return;
        }
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadOpeningStockList();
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

  selectProject(projectName: string): void {
    const project = this.originalProjects.find((p) => p.projectName.trim() === projectName.trim());
    if (project) {
      this.openingStock.projectId = project.id;
      this.openingStock.projectName = projectName;
    }
    this.updateFilterDropdowns();
  }

}
