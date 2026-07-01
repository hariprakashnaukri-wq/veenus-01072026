import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../../environment/environment';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";

interface TransferRequestItem {
  id: number;
  transferNo: string;
  transferEntryDate: string;
  fromProjectId: number;
  fromSiteId: number;
  toProjectId: number;
  fromProjectName?: string;
  fromSiteName?: string;
  toProjectName?: string;
  toSiteName?: string;
  preparedBy: number;
  preparedByName?: string;
  remarks: string;
  verifyStatus: boolean;
  verifyBy: number;
  verifyDate: string | null;
  approveStatus: boolean;
  approvedBy: number;
  approveDate: string | null;
  createdBy: number;
  createdDate: string;
  materialTransferRequestDets?: any[];

  // optional
  createdName?: string;
  siteName?: string;
}

@Component({
  selector: 'app-transfer-verification-pending',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './transfer-request-verification-pending.html',
})
export class TransferVerificationPendingComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;
  viewModalOpen = false;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  loadingViewData: boolean = false;

  // Add these properties near the top with other declarations
  fromDate: string = this.getCurrentDate();
  toDate: string = this.getCurrentDate();

  projectsLoading: boolean = false;
  projectsError = '';
  originalProjects: any = [];
  projects: { value: string; label: string }[] = [];
  projectsLoaded = false;
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  isFilterApplied = false;

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Transfer Request Verification Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

// Table Columns
columns: TableColumn[] = [
  { key: 'sno', label: 'S.No' },
  { key: 'transferNo', label: 'Transfer No' },
  { key: 'transferEntryDate', label: 'Transfer Date' },
  { key: 'fromProjectName', label: 'From Project' },
  { key: 'fromSiteName', label: 'From Site' },
  { key: 'toProjectName', label: 'To Project' },
  { key: 'createdName', label: 'Prepared By' },
  // { key: 'remarks', label: 'Remarks' },
];

  // Custom Actions
  transferVerifyCustomActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this request',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this request',
    },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'materialTransferRequestDets',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'MATERIAL NAME', type: 'text', align: 'left', width: '280px' },
      { key: 'unitName', label: 'UNIT', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'STOCK QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'transferQty', label: 'TRANSFER QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'remarks', label: 'REMARKS', type: 'text', align: 'left', width: '150px' },
    ],
  };

  transferRequestList: TransferRequestItem[] = [];
  transferRequestData: any[] = [];
  allItems: TransferRequestItem[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadTransferRequestList();
      this.setupDropdownClickListener();
    }
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.result) {
          this.originalProjects = response;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          this.projectsLoaded = true;
        } else {
          this.projectsError = 'Failed to load projects';
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
        this.projectsError = 'Error loading projects.';
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.isFilterApplied = true;
    this.loadTransferRequestList();
  }

  clearProjectSelection(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
    this.onSearch();
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectName: string): void {
    const project = this.originalProjects.result.find(
      (p: any) => p.projectName.trim() === projectName.trim(),
    );
    if (project) {
      this.selectedProjectId = project.id;
      this.selectedProjectName = projectName;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  // Stock Action Handler
  onStockAction(row: any): void {
    const originalItem = this.allItems.find((i: any) => i.id === row.id);
    if (!originalItem || !originalItem.id) {
      this.showAlert('Invalid transfer request selected.');
      return;
    }

    const transferRequestId = originalItem.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestVerify/MTRStockList?id=${transferRequestId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        let stockData: any[] = [];

        if (response.success && response.result) {
          stockData = response.result;
        } else {
          stockData = [];
          this.showAlert('No stock data found for this transfer request.');
        }
        if (this.dataTableRef) {
          this.dataTableRef.openStockModalWithData(stockData);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching stock data:', err);
        this.showAlert('Failed to load stock details. Please try again.');

        if (this.dataTableRef) {
          this.dataTableRef.updateStockData([], false);
        }
      },
    });
  }

  // Alert Handlers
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

  loadTransferRequestList(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestVerify/GetMTRVerifyDetails`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.transferRequestData = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;

        console.log('data from response :', data);

        this.allItems = data.map((item: any) => ({
          id: item.id,
          transferNo: (item.transferNo || '').trim(),
          transferEntryDate: item.transferEntryDate,
          fromProjectId: item.fromProjectId || 0,
          fromSiteId: item.fromSiteId || 0,
          toProjectId: item.toProjectId || 0,
          fromProjectName: item.fromProjectName || 'N/A',
          fromSiteName: item.siteName || 'N/A',
          toProjectName: item.toProjectName || 'N/A',
          toSiteName: item.toSiteName || 'N/A',
          preparedBy: item.preparedBy || 0,
          preparedByName: (item.preparedByName || '').trim() || 'N/A',
          remarks: item.remarks || '',
          verifyStatus: item.verifyStatus || false,
          verifyBy: item.verifyBy || 0,
          verifyDate: item.verifyDate,
          approveStatus: item.approveStatus || false,
          approvedBy: item.approvedBy || 0,
          approveDate: item.approveDate,
          createdBy: item.createdBy || 0,
          createdName: item.createdName,
          createdDate: item.createdDate,
          materialTransferRequestDets: item.materialTransferRequestDets || [],
        }));

        this.transferRequestData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          transferEntryDate: this.formatDate(item.transferEntryDate),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching verification pending list:', error);
        this.error = 'Failed to load verification pending requests.';
        this.transferRequestData = [];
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
    if (!item?.id) return;

    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetByIdMTR?id=${item.id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const master = response.result;

        this.viewModalFirstRowConfig = [
          { label: 'TRANSFER NO', value: master.transferNo?.trim() || '-', class: 'font-bold' },
          { label: 'TRANSFER DATE', value: this.formatDate(master.transferEntryDate) || '-', isDate: true },
          { label: 'FROM PROJECT', value: master.fromProjectName || '-' },
          { label: 'FROM SITE', value: master.siteName || '-' },
          { label: 'TO PROJECT', value: master.toProjectName || '-' },
          { label: 'PREPARED BY', value: master.createdName || '-' },
          { label: 'REMARKS', value: master.remarks },
        ];

        const materials = (master.materialTransferRequestDets || []).map((material: any) => ({
          materialName: material.materialName || '-',
          unitName: material.scaleName || '-',
          stockQty: Number(material.stockQty) || 0,
          transferQty: Number(material.qty) || 0,
          remarks: material.remarks || '',
        }));

        if (this.dataTableRef) {
          this.dataTableRef.selectedRowForView = Object.assign({}, master, {
            materialTransferRequestDets: materials
          });
        }
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingViewData = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.loadingViewData = false;
    if (this.dataTableRef) {
      this.dataTableRef.selectedRowForView = null;
      this.dataTableRef.viewModalOpen = false;
    }
  }


  // Handle Click to Verify
  handleClickToVerify(item: any): void {
    if (!item || !item.id) return;

    const originalItem = this.allItems.find((i) => i.id === item.id);
    if (!originalItem) return;

    console.log('Redirecting to verify form with ID:', originalItem.id);

    // Navigate to verification form
    this.router.navigate(['/material-transfer-request'], {
      queryParams: {
        id: originalItem.id,
        Op: 'verify',
        fromPage: 'tr-verification-pending',
      },
    });
  }



  handleDelete(item: any): void {
    if (!item || !item.id) {
      this.showAlert('Invalid transfer request selected.');
      return;
    }

    const originalItem = this.allItems?.find((i) => i.id === item.id);
    if (!originalItem) {
      this.showAlert('Transfer request not found.');
      return;
    }

    // ── Immediate UI feedback ──
    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'deleting';
      this.dataTableRef.deleteErrorMessage = '';
      this.cdr.detectChanges();           // Force UI update right away
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestVerify/DeleteVerify?id=${originalItem.id}`;

    this.http.delete<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success) {
          // Success feedback
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'success';
            this.dataTableRef.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();        // Force UI update

          // Let success animation / message show for ~2.5 seconds
          setTimeout(() => {
            this.loadTransferRequestList(); // Reload data
          }, 2500);
        } else {
          // API said not success, treat as error
          const msg = response?.message || 'Failed to delete transfer request.';
          this.handleDeleteError(msg);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting transfer request:', err);
        const errorMsg = err?.error?.message || 'Failed to delete transfer request. Please try again.';
        this.handleDeleteError(errorMsg);
      }
    });
  }


  private handleDeleteError(message: string): void {
    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'error';
      this.dataTableRef.deleteErrorMessage = message;
    }
    this.cdr.detectChanges();
  }

  // Handle Custom Actions from Data Table
  handleCustomAction(event: any): void {
    const action = event.action || event.type;
    const row = event.row || event;

    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'verify':
        this.handleClickToVerify(row);
        break;
      case 'stock':
        this.onStockAction(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }
}
