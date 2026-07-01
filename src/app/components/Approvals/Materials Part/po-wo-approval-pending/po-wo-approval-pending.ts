import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { PoWoApprovalService } from './po-wo-approval.service';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';

import { DataTableComponent, TableColumn, ActionButton } from '../../../../shared/form/app-data-table/app-data-table';
import { DeleteModalComponent } from '../../../../shared/form/modal/delete-modal/delete-modal';
import { ConfirmModalComponent } from '../../../../shared/form/modal/confirm-modal/confirm-modal';

import { MenuRights, MenuRightsService } from '../../../../services/menu/menu.rights.service';
import { AppConfigService } from '../../../../app-config.service';

interface PoWoApproval {
  PoId: number;
  purchaseOrdNo: string;
  purchaseOrdDate: string;
  deliveryDate: string;
  Potype: string;
  supplierName: string;
  projectName: string;
  siteName: string;
  NetAmount: number;
  createdName: string;
  type: string;
  sno?: number;
  [key: string]: any;
}

@Component({
  selector: 'app-po-wo-approval-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    DataTableComponent,
    DeleteModalComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './po-wo-approval-pending.html',
})
export class PoWoApprovalListComponent implements OnInit, OnDestroy {

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'PO/WO Approval Pending',
    redirectURL: '/po-wo-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  pendingData: PoWoApproval[] = [];
  selectedRows: any[] = [];

  menuRights: MenuRights = { allowAdd: true, allowEdit: true, allowDelete: true, allowView: true };
  private rightsSub!: Subscription;

    tableColumns: TableColumn[] = [];

  // tableColumns: TableColumn[] = [
  //   { key: 'checkbox', label: '', type: 'checkbox', width: '50px', align: 'center' },
  //   { key: 'sno', label: 'S.NO', type: 'text', width: '60px', align: 'center' },
  //   { key: 'purchaseOrdNo', label: 'PO/WO NO', type: 'text' },
  //   { key: 'purchaseOrdDate', label: 'PO/WO DATE', type: 'date' },
  //   // { key: 'ReqOrdNo', label: 'Req No', type: 'text' ,fullText: true, wrapMode: 'comma'},
  //   { key: 'deliveryDate', label: 'DELIVERY DATE', type: 'date' },
  //   { key: 'Potype', label: 'TYPE', type: 'text' },
  //   { key: 'supplierName', label: 'SUPPLIER', type: 'text' },
  //   { key: 'projectName', label: 'PROJECT NAME', type: 'text' },
  //   { key: 'siteName', label: 'SITE NAME', type: 'text' },
  //   { key: 'NetAmount', label: 'NET AMOUNT', type: 'currency', align: 'right' },
  //   { key: 'createdName', label: 'PREPARED BY', type: 'text' },
  // ];

  
  private initTableColumns(): void {
  this.tableColumns = [
   { key: 'checkbox', label: '', type: 'checkbox', width: '50px', align: 'center' },
    { key: 'sno', label: 'S.NO', type: 'text', width: '60px', align: 'center' },
    { key: 'purchaseOrdNo', label: 'PO/WO NO', type: 'text' },
    { key: 'purchaseOrdDate', label: 'PO/WO DATE', type: 'date' },
        ...(this.appConfigService.showListScreenReqNo
      ? [{ key: 'ReqOrdNo', label: 'Req No', type: 'text', fullText: true, wrapMode: 'comma' } as TableColumn]
      : []),
    // { key: 'ReqOrdNo', label: 'Req No', type: 'text' ,fullText: true, wrapMode: 'comma'},
    { key: 'deliveryDate', label: 'DELIVERY DATE', type: 'date' },
    { key: 'Potype', label: 'TYPE', type: 'text' },
    { key: 'supplierName', label: 'SUPPLIER', type: 'text' },
    { key: 'projectName', label: 'PROJECT NAME', type: 'text' },
    { key: 'siteName', label: 'SITE NAME', type: 'text' },
    { key: 'NetAmount', label: 'NET AMOUNT', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'PREPARED BY', type: 'text' },
  ];
}

  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve Record',
    },
  ];

  actionOrder: ('view' | 'edit' | 'delete' | 'print' | 'mail' | 'custom')[] = ['view', 'custom', 'delete'];
  visibleActions = ['view', 'custom', 'delete'];

  loading = false;
  error: string | null = null;

  // Delete Modal
  showDeleteModal = false;
  deleteModalMessage = '';
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage = '';
  deleteItemDetails: { label: string; value: string }[] = [];
  private pendingDeleteItem: any = null;

  // Confirm Modal
  showConfirmModal = false;
  confirmModalTitle = '';
  confirmModalMessage = '';
  confirmActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  confirmErrorMessage = '';
  confirmSuccessMessage = 'Records approved successfully!';
  private pendingApproveAction: (() => void) | null = null;

  constructor(
    private approvalService: PoWoApprovalService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private menuRightsService: MenuRightsService,
        private appConfigService: AppConfigService,
  ) {}


  ngOnInit(): void {
  this.initTableColumns(); 
  this.rightsSub = this.menuRightsService.rights$.subscribe((rights) => {
    this.menuRights = rights;
    this.cdr.detectChanges();
  });
  this.loadPendingList();
}



  ngOnDestroy(): void {
    this.rightsSub?.unsubscribe();
  }

  loadPendingList(): void {
    this.loading = true;
    this.error = null;

    this.approvalService.getPendingApprovalList().subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
          }));
        } else {
          this.error = 'Invalid response format';
          this.toastService.error('Failed to load pending approvals');
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.error = 'Failed to load pending approvals';
        this.toastService.error('Error loading pending approvals');
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ==================== APPROVE SELECTED ====================
  approveSelected(): void {
    if (this.selectedRows.length === 0) {
      this.toastService.warning('Please select at least one record to approve');
      return;
    }

    const payload = this.selectedRows.map((row) => ({
      id: row.PoId,
      poWoType: row.Potype?.trim() || 'P',
    }));

    this.showConfirmModalFunc(
      'Approve Selected Records',
      `Are you sure you want to approve ${this.selectedRows.length} record(s)?`,
      () => this.performBulkApprove(payload)
    );
  }

  private performBulkApprove(payload: any[]): void {
    this.confirmActionStatus = 'processing';
    this.cdr.detectChanges();

    this.approvalService.approveMultiple(payload).subscribe({
      next: (response) => {
        if (response?.success) {
          this.confirmActionStatus = 'success';
          this.confirmSuccessMessage = response.message || 'Records approved successfully!';
          this.cdr.detectChanges();

          setTimeout(() => {
            this.selectedRows = [];
            this.hideConfirmModal();
            this.loadPendingList();
          }, 1800);
        } else {
          this.confirmActionStatus = 'error';
          this.confirmErrorMessage = response?.message || 'Failed to approve records';
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.confirmActionStatus = 'error';
        this.confirmErrorMessage = err?.error?.result || 'Failed to approve records';
        this.cdr.detectChanges();
      },
    });
  }

  // ==================== MODAL HELPERS ====================
  showConfirmModalFunc(title: string, message: string, action: () => void): void {
    this.confirmModalTitle = title;
    this.confirmModalMessage = message;
    this.pendingApproveAction = action;
    this.showConfirmModal = true;
    this.confirmActionStatus = 'idle';
    this.cdr.detectChanges();
  }

  hideConfirmModal(): void {
    this.showConfirmModal = false;
    this.pendingApproveAction = null;
    this.confirmActionStatus = 'idle';
    this.confirmErrorMessage = '';
    this.cdr.detectChanges();
  }

  confirmApproveAction(): void {
    if (this.pendingApproveAction) {
      this.pendingApproveAction();
    }
  }

  // ==================== OTHER HANDLERS ====================
  handleView(row: any): void {
    const type = row.type?.trim();
    const id = row.PoId;
    if (type === 'O') {
      this.router.navigate(['/rental-workorder'], { queryParams: { id, mode: 'view' } });
    } else if (type === 'P') {
      this.router.navigate(['/purchase-order'], { queryParams: { id, mode: 'view' } });
    }
  }

  handleApprove(row: any): void {
    const type = row.type?.trim();
    const id = row.PoId;
    if (type === 'O') {
      this.router.navigate(['/rental-workorder'], { queryParams: { id, mode: 'approve' } });
    } else if (type === 'P') {
      this.router.navigate(['/purchase-order'], { queryParams: { id, mode: 'approve' } });
    }
  }

  handleDelete(row: any): void {
    this.pendingDeleteItem = row;
    this.deleteModalMessage = `Are you sure you want to delete ${row.purchaseOrdNo}?`;
    this.deleteItemDetails = [
      { label: 'PO/WO No', value: row.purchaseOrdNo || '-' },
      { label: 'Project', value: row.projectName || '-' },
      { label: 'Net Amount', value: this.formatIndianNumberSimple(row.NetAmount) },
    ];
    this.showDeleteModal = true;
    this.cdr.detectChanges();
  }

  confirmDelete(): void {
    if (!this.pendingDeleteItem) return;
    this.deleteStatus = 'deleting';
    this.cdr.detectChanges();

    this.approvalService.deletePoWo(this.pendingDeleteItem.PoId).subscribe({
      next: () => {
        this.deleteStatus = 'success';
        setTimeout(() => {
          this.loadPendingList();
          this.cancelDelete();
        }, 1600);
      },
      error: (err) => {
        this.deleteStatus = 'error';
        this.deleteErrorMessage = err?.error?.result || 'Failed to delete record';
        this.cdr.detectChanges();
      },
    });
  }

  cancelDelete(): void {
    this.showDeleteModal = false;
    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
    this.pendingDeleteItem = null;
    this.cdr.detectChanges();
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') {
      this.handleApprove(event.row);
    }
  }

  formatIndianNumberSimple(num: number): string {
    if (num == null) return '0.00';
    return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}