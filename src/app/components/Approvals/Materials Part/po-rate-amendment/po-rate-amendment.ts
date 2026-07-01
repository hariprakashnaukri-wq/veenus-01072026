import {
  Component,
  OnInit,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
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
import { ExportService } from '../../../../services/form/export.service';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { PoQtyAmendmentService } from './PoQtyAmendmentService';
import { forkJoin } from 'rxjs';


interface PoAmendment {
  id: number;
  AmdNo: string;
  POAmdDate: string;
  PONO: number;
  PurchaseOrdNo: string;
  PODate: string;
  ProjectName: string;
  SiteName: string;
  SupplierName: string;
  PreparedByName: string;
  Against: string;
  ApprovedByName?: string;
  mMatPOAmdMasLink?: any[];
  [key: string]: any;
}

@Component({
  selector: 'app-po-qty-amendment-approval-pending',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, RevertModalComponent, ViewModalComponent],
  templateUrl: './po-rate-amendment.html',
})
export class PoRateAmendmentApprovalPendingComponent implements OnInit {
  // Revert modal properties
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;
  viewModalLoading: boolean = false;
  // View modal properties
  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  modalGrandTotal: number = 0;

  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'PO Rate Amendment Approval',
    redirectURL: '/po-qty-amendment-approval',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Tab management
  activeTab: 'pending' | 'approved' = 'pending';
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  private pendingRevertAction: (() => void) | null = null;

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  materialsTableConfig: TableConfig = {
    dataKey: 'mRateAmdDetails',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'itemname', label: 'Material Name', type: 'text', align: 'left', width: '300px' },
      { key: 'ScaleName', label: 'Unit', type: 'text', align: 'center', width: '115px' },
      { key: 'PoRate', label: 'PO Rate', type: 'number', align: 'right', width: '115px' },
      { key: 'AMDRate', label: 'AMD Rate', type: 'number', align: 'right', width: '115px' },
      { key: 'SGSTPer', label: 'SGST %', type: 'number', align: 'right', width: '115px' },
      { key: 'CGSTPer', label: 'CGST %', type: 'number', align: 'right', width: '115px' },
      { key: 'IGSTPer', label: 'IGST %', type: 'number', align: 'right', width: '115px' },
      { key: 'AMD_SGSTPer', label: 'AMD SGST %', type: 'number', align: 'right', width: '115px' },
      { key: 'AMD_CGSTPer', label: 'AMD CGST %', type: 'number', align: 'right', width: '115px' },
      { key: 'AMD_IGSTPer', label: 'AMD IGST %', type: 'number', align: 'right', width: '115px' },
    ],
  };
// Columns for Pending Approval tab
pendingColumns: TableColumn[] = [
  { key: 'sno', label: 'S.No' },
  { key: 'AmdNo', label: 'Amendment No' },
  { key: 'POAmdDate', label: 'Amendment Date' },
  { key: 'PurchaseOrdNo', label: 'PO No' },
  { key: 'PODate', label: 'PO Date' },
  { key: 'ProjectName', label: 'Project Name' },
  { key: 'SiteName', label: 'Site Name' },
  { key: 'SupplierName', label: 'Supplier Name' },
  // { key: 'DebitNote', label: 'Debit Note' },
  { key: 'PreparedByName', label: 'Prepared By' },
];

// Columns for Approved tab
approvedColumns: TableColumn[] = [
  { key: 'sno', label: 'S.No' },
  { key: 'AmdNo', label: 'Amendment No' },
  { key: 'POAmdDate', label: 'Amendment Date' },
  { key: 'PurchaseOrdNo', label: 'PO No' },
  { key: 'PODate', label: 'PO Date' },
  { key: 'ProjectName', label: 'Project Name' },
  { key: 'SiteName', label: 'Site Name' },
  { key: 'SupplierName', label: 'Supplier Name' },
  { key: 'Against', label: 'Against' },
  { key: 'ApprovedByName', label: 'Approved By' },
];

  pendingCustomActions: ActionButton[] = [
    // {
    //   type: 'view',
    //   label: 'View',
    //   icon: 'view',
    //   colorClass: 'text-blue-600 hover:bg-blue-50',
    //   tooltip: 'View amendment details',
    // },
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this amendment',
    },
    // {
    //   type: 'delete',
    //   label: 'Delete',
    //   icon: 'delete-action',
    //   colorClass: 'text-red-600 hover:bg-red-50',
    //   tooltip: 'Delete this amendment',
    // },
  ];

  approvedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert approval',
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

  constructor(
    private poAmendmentService: PoQtyAmendmentService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();

  }

  // Switch between tabs
  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  // Load Pending Approval List
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.poAmendmentService.getPendingApprovals().subscribe({
      next: (response) => {
        if (response.success) {
          const result = Array.isArray(response.result) ? response.result : [];

          this.pendingData = result.map((item: PoAmendment, index: number) => ({
            ...item,
            sno: index + 1,
            AmdNo: item.AmdNo?.trim(),
            PurchaseOrdNo: item.PurchaseOrdNo?.trim(),
            ProjectName: item.ProjectName?.trim(),
            SiteName: item.SiteName?.trim(),
            SupplierName: item.SupplierName?.trim(),
            Against: this.formatAgainst(item.Against),
          }));

          console.log('pendingData:', this.pendingData);
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending approvals');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading pending approvals:', err);
        this.errorPending = 'Failed to load pending approvals';
        this.toastService.error('Error loading pending approvals');
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }


  // Format Against field
  formatAgainst(against: string): string {
    if (!against) return 'N/A';
    return against.trim();
  }

  get currentCustomActions(): ActionButton[] {
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.approvedCustomActions;
  }


  handleView(item: any): void {
    const originalItem =
      this.activeTab === 'pending'
        ? this.pendingData.find((i) => i.id === item.id)
        : this.approvedData.find((i) => i.id === item.id);

    if (!originalItem) return;

    this.viewModalOpen = true;
    this.viewModalLoading = true;
    this.selectedRowForView = null;
    this.cdr.detectChanges();

    // Build first row config from the list data (same as QTY pattern)
    this.viewModalFirstRowConfig = [
      { isConfig: true, maxFieldsInFirstRow: 4 },
      { label: 'AMENDMENT NO', value: originalItem.AmdNo?.trim() || '-', class: 'font-bold' },
      { label: 'AMENDMENT DATE', value: originalItem.POAmdDate },
      { label: 'PO NO', value: originalItem.PurchaseOrdNo?.trim() || '-' },
      { label: 'PO DATE', value: originalItem.PODate },
      { label: 'PROJECT NAME', value: originalItem.ProjectName?.trim() || '-', truncate: true, maxWidth: '300px', truncateLength: 100 },
      { label: 'SITE NAME', value: originalItem.SiteName?.trim() || '-' },
      { label: 'SUPPLIER NAME', value: originalItem.SupplierName?.trim() || '-' },
      { label: 'AGAINST', value: originalItem.Against || '-' },
    ];

    if (this.activeTab === 'approved') {
      this.viewModalFirstRowConfig.push({
        label: 'APPROVED BY',
        value: originalItem.ApprovedByName || '-',
      });
    }

    // Call detail API for table data (PONO = PoId, id = podetid)
    this.poAmendmentService.getRateAmendmentDet(originalItem.id, originalItem.id).subscribe({
      next: (response) => {
        const details = (response?.success && response.result?.length)
          ? response.result.map((det: any) => ({
            itemname: (det.itemname || '').trim(),
            ScaleName: (det.ScaleName || '').trim(),
            PoRate: det.PoRate || 0,
            AMDRate: det.AMDRate || 0,
            SGSTPer: det.SGSTPer || 0,
            CGSTPer: det.CGSTPer || 0,
            IGSTPer: det.IGSTPer || 0,
            AMD_SGSTPer: det.AMD_SGSTPer || 0,
            AMD_CGSTPer: det.AMD_CGSTPer || 0,
            AMD_IGSTPer: det.AMD_IGSTPer || 0,
          }))
          : [];

        this.selectedRowForView = { mRateAmdDetails: details };
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.selectedRowForView = { mRateAmdDetails: [] };
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.modalGrandTotal = 0;
    this.cdr.detectChanges();
  }


  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'delete':
        this.handleDelete(row);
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

  // handleApprove(item: any): void {
  //   this.router.navigate(['/po-qty-amendment-approval'], {
  //     queryParams: { id: item.id },
  //   });
  // }

  handleApprove(item: any): void {


    this.router.navigate(['/purchase-order-amd-rate'], {
      queryParams: {
        PONO: item.PONO,
        AMDID: item.id,
        mode: 'approve',
        from: "po-rate-amd-approval"
      },
      state: {
        PONO: item.PONO,
        AMDID: item.id,
        mode: 'approve',
        from: "po-rate-amd-approval"
      }
    });
  }

  handleDelete(item: any): void {
    // Set status to deleting IMMEDIATELY
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.poAmendmentService.deletePOAmendment(item.id).subscribe({
      next: (response) => {
        console.log('Delete response:', response);

        if (response && response.success) {
          // Success - set status immediately
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }

          this.cdr.detectChanges();

          // Refresh list after modal auto-closes
          setTimeout(() => {
            this.loadPendingList();
          }, 2500);
        } else {
          const errorMessage = response?.result || 'Failed to delete amendment';

          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }

          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Error deleting amendment:', err);

        let errorMessage = 'Failed to delete amendment';

        if (err?.error?.result) {
          errorMessage = err.error.result;
        } else if (err?.error?.message) {
          errorMessage = err.error.message;
        } else if (err?.message) {
          errorMessage = err.message;
        } else if (typeof err?.error === 'string') {
          errorMessage = err.error;
        }

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }

        this.cdr.detectChanges();
      },
    });
  }

  // Handle Revert (for approved tab)
  handleRevert(item: any): void {
    this.currentRevertId = item.id;

    // Set modal details
    this.revertDetails = [
      { label: 'AMENDMENT NO', value: item.AmdNo?.trim() || '-' },
      { label: 'PO NO', value: item.PurchaseOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: item.ProjectName?.trim() || '-' },
      { label: 'SITE', value: item.SiteName?.trim() || '-' },
    ];

    // Reset status and open modal
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  confirmVerify(): void {
    if (!this.currentRevertId) return;

    // Set processing state
    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    this.poAmendmentService.revertPOAmendment(this.currentRevertId).subscribe({
      next: (response) => {
        if (response && response.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Approval reverted successfully';

          // Refresh lists after modal auto-closes
          setTimeout(() => {
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || 'Failed to revert approval';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error reverting approval:', err);
        this.revertStatus = 'error';
        this.revertMessage =
          err?.error?.result || err?.error?.message || 'Failed to revert approval';
        this.cdr.detectChanges();
      },
    });
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.currentRevertId = null;
    this.revertDetails = [];
    this.cdr.detectChanges();
  }

  confirmAlertAction(): void {
    if (this.pendingRevertAction) {
      this.pendingRevertAction();
      this.pendingRevertAction = null;
    } else {
      this.hideAlert();
    }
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

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.pendingRevertAction = null;
    this.cdr.detectChanges();
  }

  showAlert(): void {
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }
}
