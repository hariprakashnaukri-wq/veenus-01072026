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
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';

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
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [DataTableComponent, CommonModule, SmartContainerComponent],
  templateUrl: './tr-tobe-approval-pending.html',
})
export class MaterialTransferToBeApprovalComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Transfer Request Approval Pending',
    redirectURL: '/material-transfer-approval',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };


  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;
  viewModalOpen = false;
  loadingViewData: boolean = false;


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
      { key: 'materialName', label: 'MATERIAL NAME', type: 'text', align: 'left', width: '280px' },
      { key: 'unitName', label: 'UNIT', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'STOCK QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'transferQty', label: 'TRANSFER QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'remarks', label: 'REMARKS', type: 'text', align: 'left', width: '150px' },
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
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this transfer request',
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
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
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
          { label: 'REMARKS', value: master.remarks},
        ];


        if (this.dataTableRef) {
          this.dataTableRef.viewModalOpen = true;
          this.dataTableRef.selectedRowForView = { materialTransferRequestDets: [] };
        }
        this.cdr.detectChanges();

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
        this.handleDelete(row);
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

  handleExport(format: string): void {
    console.log('Export as:', format);
    this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  handleApprove(item: any): void {
    this.router.navigate(['/material-transfer-request'], {
      queryParams: {
        id: item.id,
        Op: 'approval',
        fromPage: "mtr-tobe-approval-pending"
      },
    });
  }

  handleDelete(item: any): void {
    if (!item?.id) {
      this.showAlert('Invalid transfer request selected.');
      return;
    }

    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'deleting';
      this.dataTableRef.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/DeleteMTRApproval?id=${item.id}`;

    this.http.delete<any>(apiUrl).subscribe({
      next: (response: any) => {

        console.log('Delete response:', response);

        if (response?.success) {
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'success';
            this.dataTableRef.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();

          setTimeout(() => {
            this.loadPendingList();
          }, 2400);
        } else {
          const msg = response?.result || response?.message || 'Failed to delete transfer request';
          this.handleDeleteFailure(msg);
        }
      },
      error: (err: HttpErrorResponse) => {
        let msg = 'Failed to delete transfer request';

        if (err?.error?.result) msg = err.error.result;
        else if (err?.error?.message) msg = err.error.message;
        else if (err?.message) msg = err.message;
        else if (typeof err?.error === 'string') msg = err.error;

        this.handleDeleteFailure(msg);
        console.error('Delete error:', err);
      }
    });
  }

  // Helper to keep success & error paths clean
  private handleDeleteFailure(message: string): void {
    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'error';
      this.dataTableRef.deleteErrorMessage = message;
    }
    this.cdr.detectChanges();

    // this.showAlert(message);
  }

  // Handle Revert
  handleRevert(item: any): void {
    this.alertModalMessage = `Are you sure you want to revert approval for Transfer No: ${item.transferNo}?`;
    this.pendingAction = () => {
      const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/RevertMTRApproval/${item.id}`;

      this.http.delete(apiUrl).subscribe({
        next: () => {
          this.toastService.success('Approval reverted successfully');
          this.loadApprovedList();
          this.loadPendingList();
          this.hideAlert();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error reverting transfer request:', err);
          this.toastService.error('Failed to revert transfer request');
          this.hideAlert();
        },
      });
    };
    this.showAlert();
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
