import { Component, OnInit, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { ExportColumn, ExportService } from '../../../../services/form/export.service';
import { environment } from '../../../../../environment/environment';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

// Interface for API Response
interface MaterialTransferApiResponse {
  success: boolean;
  result: MaterialTransferItem[];
}

// Interface for Material Transfer Item
interface MaterialTransferItem {
  id: number;
  transferNo: string;
  transferEntryDate: string;
  fromProjectId: number;
  fromSiteId: number;
  toProjectId: number;
  preparedBy: number;
  remarks: string;
  verifyStatus: boolean;
  verifyBy: number;
  verifyDate: string | null;
  approveStatus: boolean;
  approvedBy: number;
  approveDate: string | null;
  createdBy: number;
  createdDate: string;
  siteName: string;
  toProjectName: string;
  fromProjectName: string;
  status: string;
  createdName: string;
  materialTransferRequestDets?: []
}

@Component({
  selector: 'app-material-transfer-approval',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, RevertModalComponent, ViewModalComponent, AlertModalComponent],
  templateUrl: './transfer-request-approval-pending.html',
})
export class MaterialTransferApprovalComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;
  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Transfer Request Approval Pending',
    redirectURL: '/material-transfer-approval',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Add these properties to the class (near other modal/alert properties)
  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;
  viewModalOpen = false;
  loadingViewData: boolean = false;

  revertModalOpen: boolean = false;
  revertModalStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertModalMessage: string = '';
  revertModalDetails: { label: string; value: string }[] = [];
  private pendingRevertId: number | null = null;

  // Add this near your other data arrays
  private allPendingItems: MaterialTransferItem[] = [];
  private allApprovedItems: MaterialTransferItem[] = [];

  // Tab management
  activeTab: 'pending' | 'verified' = 'pending';

  // Alert Modal properties
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  private pendingAction: (() => void) | null = null;

  // Columns for To Be Approved tab
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'transferNo', label: 'Transfer No' },
    { key: 'transferEntryDate', label: 'Transfer Date' },
    { key: 'fromProjectName', label: 'From Project' },
    { key: 'siteName', label: 'From Site' },
    { key: 'toProjectName', label: 'To Project' },
    { key: 'verifedName', label: 'Verified By' },
    // { key: 'status', label: 'Status' },
    // { key: 'remarks', label: 'Remarks' },
  ];

  // Columns for Approved tab
  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'transferNo', label: 'Transfer No' },
    { key: 'transferEntryDate', label: 'Transfer Date' },
    { key: 'fromProjectName', label: 'From Project' },
    { key: 'siteName', label: 'From Site' },
    { key: 'toProjectName', label: 'To Project' },
    { key: 'verifedName', label: 'Verified By' },
    { key: 'approvedName', label: 'Approved By' },
    // { key: 'status', label: 'Status' },
    // { key: 'remarks', label: 'Remarks' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'materialTransferRequestDets',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'MATERIAL NAME', type: 'text', align: 'left', },
      { key: 'unitName', label: 'UNIT', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'STOCK QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'transferQty', label: 'TRANSFER QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'remarks', label: 'REMARKS', type: 'text', align: 'left', width: '180px' },
    ],
  };

  pendingCustomActions: ActionButton[] = [
    {
      type: 'view',
      label: 'View List',
      icon: 'view',
      tooltip: 'View Transfer Details',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this transfer request',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this transfer request',
    },
  ];

  approvedCustomActions: ActionButton[] = [
    {
      type: 'view',
      label: 'View List',
      icon: 'view',
      tooltip: 'View Transfer Details',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert pre-approval',
    },
  ];

  // Data arrays
  pendingData: any[] = [];
  approvedData: any[] = [];

  // Loading states
  loadingPending: boolean = false;
  loadingApproved: boolean = false;

  // Error states
  errorPending: string | null = null;
  errorApproved: string | null = null;

  private readonly PENDING_API = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/GetAllMTRToBeApproval`;
  private readonly APPROVED_API = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/GetAllMTRApproval`;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
  }


  onStockAction(row: any): void {
    if (!row || !row.id) {
      this.showAlert('Invalid transfer request selected.');
      return;
    }

    const transferRequestId = row.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestVerify/MTRStockList?id=${transferRequestId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        let stockData: any[] = [];

        if (response.success && response.result) {
          stockData = response.result;
        } else {
          stockData = [];
          this.toastService.info('No stock data found for this transfer request.');
        }

        if (this.dataTableRef) {
          this.dataTableRef.openStockModalWithData(stockData);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching stock data:', err);
        this.toastService.error('Failed to load stock details. Please try again.');

        if (this.dataTableRef) {
          this.dataTableRef.updateStockData([], false);
        }
      },
    });
  }

  onDeleteConfirm(item: any): void {
    if (!item || !item.id) {
      this.dataTableRef.deleteStatus = 'error';
      this.dataTableRef.deleteErrorMessage = 'Invalid transfer request selected.';
      this.cdr.detectChanges();
      return;
    }

    // Set status to deleting IMMEDIATELY
    this.dataTableRef.deleteStatus = 'deleting';
    this.dataTableRef.deleteErrorMessage = '';
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/DeleteMTRApproval?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        console.log('Delete response:', response);

        if (response && response.success) {
          this.dataTableRef.deleteStatus = 'success';
          this.dataTableRef.deleteErrorMessage = '';
          this.cdr.detectChanges();

          // Refresh lists after modal auto-closes
          setTimeout(() => {
            if (this.activeTab === 'pending') {
              this.loadPendingList();
            } else {
              this.loadApprovedList();
            }
          }, 2500);
        } else {
          // API returned success: false
          const errorMsg = response?.result || response?.message || 'Failed to delete transfer request';
          this.dataTableRef.deleteStatus = 'error';
          this.dataTableRef.deleteErrorMessage = errorMsg;
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting transfer request:', err);

        // Extract error message
        let errorMsg = 'Failed to delete transfer request';

        if (err?.error?.result) {
          errorMsg = err.error.result;
        } else if (err?.error?.message) {
          errorMsg = err.error.message;
        } else if (err?.message) {
          errorMsg = err.message;
        } else if (typeof err?.error === 'string') {
          errorMsg = err.error;
        } else if (err.status === 404) {
          errorMsg = 'Transfer request not found.';
        } else if (err.status === 403 || err.status === 401) {
          errorMsg = 'You do not have permission to delete this request.';
        }

        this.dataTableRef.deleteStatus = 'error';
        this.dataTableRef.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      },
    });
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http.get<MaterialTransferApiResponse>(this.PENDING_API).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          // Store raw items
          this.allPendingItems = response.result;

          // Create display data with formatting
          this.pendingData = response.result.map((item: MaterialTransferItem, index: number) => ({
            ...item,
            sno: index + 1,
            transferNo: item.transferNo?.trim() || '',
            transferEntryDate: this.formatDate(item.transferEntryDate),
            fromProjectName: item.fromProjectName?.trim() || '',
            siteName: item.siteName?.trim() || '',
            toProjectName: item.toProjectName?.trim() || '',
            createdName: item.createdName?.trim() || '',
            status: item.status || 'Verified',
            remarks: item.remarks || '',
            materialTransferRequestDets: item.materialTransferRequestDets || [],
          }));
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending approvals');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading pending approvals:', err);
        this.errorPending = 'Failed to load pending approvals';
        this.toastService.error('Error loading pending approvals');
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Load Approved List
  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    this.http.get<MaterialTransferApiResponse>(this.APPROVED_API).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.approvedData = response.result.map((item: MaterialTransferItem, index: number) => ({
            ...item,
            sno: index + 1,
            transferNo: item.transferNo?.trim() || '',
            transferEntryDate: this.formatDate(item.transferEntryDate),
            fromProjectName: item.fromProjectName?.trim() || '',
            siteName: item.siteName?.trim() || '',
            toProjectName: item.toProjectName?.trim() || '',
            createdName: item.createdName?.trim() || '',
            approvedBy: item.approvedBy || 'N/A',
            status: item.status || 'Approved',
            remarks: item.remarks || '',
          }));

          console.log('approvedData :', this.approvedData);
        } else {
          this.errorApproved = 'Invalid response format';
          this.toastService.error('Failed to load approved list');
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading approved list:', err);
        this.errorApproved = 'Failed to load approved list';
        this.toastService.error('Error loading approved list');
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }


  formatDate(dateString: string): string {
    if (!dateString) return '';

    const datePart = dateString.split('T')[0];
    const [year, month, day] = datePart.split('-');

    if (!year || !month || !day) return '';

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[parseInt(month, 10) - 1];

    return `${day}-${monthName}-${year}`;
  }

  get currentCustomActions(): ActionButton[] {
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.approvedCustomActions;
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


        this.selectedRowForView = { materialTransferRequestDets: [] };
        this.cdr.detectChanges();

        const materials = master.materialTransferRequestDets || [];

        if (materials.length === 0) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const enrichedMaterials = materials.map((material: any) => ({
          materialName: material.materialName || '-',
          unitName: material.scaleName || '-',
          stockQty: Number(material.stockQty) || 0,
          transferQty: Number(material.qty) || 0,
          remarks: material.remarks || '',
        }));

        this.selectedRowForView = Object.assign({}, master, {
          materialTransferRequestDets: enrichedMaterials,
        });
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
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'approve':
        this.handleApprove(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'delete':
        this.onDeleteConfirm(row);
        break;
      case 'view':
        this.handleView(row);
        break;
      case 'stock':
        this.onStockAction(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  // Handle Export
  handleExport(format: string): void {
    console.log('Export as:', format);
    this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  // Handle Approve
  handleApprove(item: any): void {
    this.router.navigate(['/material-transfer-request'], {
      queryParams: {
        id: item.id,
        Op: 'approval',
        fromPage: "mtr-approval-pending"
      },
    });
  }

  // Handle Delete
  handleDelete(item: any): void {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/DeleteMTRApproval?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        console.log('Delete response:', response);
        if (response && response.success) {
          this.toastService.success('Transfer request deleted successfully');
          this.loadPendingList();
        } else {
          const errorMessage = response?.result || 'Failed to delete transfer request';
          this.alertModalMessage = errorMessage;
          this.showAlert();
          console.error('Delete failed:', errorMessage);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting transfer request:', err);
        let errorMessage = 'Failed to delete transfer request';

        if (err?.error?.result) {
          errorMessage = err.error.result;
        } else if (err?.error?.message) {
          errorMessage = err.error.message;
        } else if (err?.message) {
          errorMessage = err.message;
        } else if (typeof err?.error === 'string') {
          errorMessage = err.error;
        }

        this.alertModalMessage = errorMessage;
        this.showAlert();
      },
    });
  }



  handleRevert(item: any): void {
    if (!item || !item.id) {
      this.toastService.error('Invalid transfer request selected.');
      return;
    }

    this.revertModalDetails = [
      { label: 'Transfer No', value: item.transferNo || 'N/A' },
      { label: 'From Project', value: item.fromProjectName || 'N/A' },
      { label: 'To Project', value: item.toProjectName || 'N/A' },
    ];
    this.pendingRevertId = item.id;
    this.revertModalStatus = 'idle';
    this.revertModalMessage = '';
    this.revertModalOpen = true;
    this.cdr.detectChanges();
  }

  onRevertConfirm(): void {
    if (!this.pendingRevertId) return;

    this.revertModalStatus = 'processing';
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/RevertMTRApproval?id=${this.pendingRevertId}`;

    this.http.post(apiUrl, {}).subscribe({
      next: (response: any) => {
        if (response?.success) {
          this.revertModalStatus = 'success';
          this.revertModalMessage = 'Approval reverted successfully.';
          setTimeout(() => {
            this.loadPendingList();
            this.loadApprovedList();
          }, 2500);
        } else {
          this.revertModalStatus = 'error';
          this.revertModalMessage = response?.result || response?.message || 'Failed to revert approval';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        let errorMsg = 'Failed to revert approval';
        if (err?.error?.result) errorMsg = err.error.result;
        else if (err?.error?.message) errorMsg = err.error.message;
        else if (err?.message) errorMsg = err.message;
        this.revertModalStatus = 'error';
        this.revertModalMessage = errorMsg;
        this.cdr.detectChanges();
      }
    });
  }

  onRevertCancel(): void {
    this.revertModalOpen = false;
    this.revertModalStatus = 'idle';
    this.revertModalMessage = '';
    this.pendingRevertId = null;
    this.cdr.detectChanges();
  }

  // Core revert logic (called after confirmation)
  private performRevert(id: number): void {

    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'deleting';
      this.dataTableRef.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    // CHANGE THIS URL to your actual revert endpoint
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/Revert/${id}`;


    this.http.post(apiUrl, {}).subscribe({
      next: (response: any) => {
        console.log('Revert response:', response);

        if (response?.success) {
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'success';
            this.dataTableRef.deleteErrorMessage = 'Reverted successfully';
          }
          this.toastService.success('Approval reverted successfully');
          this.cdr.detectChanges();

          // Refresh both lists (since item may move from approved → pending)
          setTimeout(() => {
            this.loadPendingList();
            this.loadApprovedList();
          }, 1800); // slightly shorter delay is fine
        } else {
          const errorMsg = response?.result || response?.message || 'Failed to revert approval';
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'error';
            this.dataTableRef.deleteErrorMessage = errorMsg;
          }
          this.toastService.error(errorMsg);
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error reverting approval:', err);

        let errorMsg = 'Failed to revert approval';

        if (err?.error?.result) errorMsg = err.error.result;
        else if (err?.error?.message) errorMsg = err.error.message;
        else if (err?.message) errorMsg = err.message;
        else if (typeof err?.error === 'string') errorMsg = err.error;

        if (this.dataTableRef) {
          this.dataTableRef.deleteStatus = 'error';
          this.dataTableRef.deleteErrorMessage = errorMsg;
        }

        this.toastService.error(errorMsg);
        this.cdr.detectChanges();
      }
    });
  }

  // Get current data based on active tab
  get currentData(): any[] {
    return this.activeTab === 'pending' ? this.pendingData : this.approvedData;
  }

  // Get current columns based on active tab
  get currentColumns(): TableColumn[] {
    return this.activeTab === 'pending' ? this.pendingColumns : this.approvedColumns;
  }

  // Get current loading state
  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  // Get current error state
  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }



  showAlert(message?: string): void {
    if (message) {
      this.alertModalMessage = message;
    }
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.pendingAction = null;
    this.cdr.detectChanges();
  }

  confirmAlertAction(): void {
    if (this.pendingAction) {
      this.pendingAction();
      this.pendingAction = null;
    } else {
      this.hideAlert();
    }
  }
}




