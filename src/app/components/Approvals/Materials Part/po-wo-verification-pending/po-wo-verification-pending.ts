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

import { PoWoVerificationService } from './po-wo-verification.service';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';

import { DataTableComponent, TableColumn, ActionButton } from '../../../../shared/form/app-data-table/app-data-table';
import { DeleteModalComponent } from '../../../../shared/form/modal/delete-modal/delete-modal';
import { ConfirmModalComponent } from '../../../../shared/form/modal/confirm-modal/confirm-modal';

import { MenuRights, MenuRightsService } from '../../../../services/menu/menu.rights.service';
import { AppConfigService } from '../../../../app-config.service';

interface PoWoRequest {
  PoId: number;
  PurchaseOrdNo: string;
  PODate: string;
  DueDate: string;
  Potype: string;
  supplier: string;
  ProjectName: string;
  SiteName: string;
  NetAmount: number;
  Prepared_by: string;
  type: string;
  sno?: number;
  [key: string]: any;
}

@Component({
  selector: 'app-po-wo-verification-list',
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
  templateUrl: './po-wo-verification-pending.html',
})
export class PoWoVerificationListComponent implements OnInit, OnDestroy {

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'PO/WO Verification Pending',
    redirectURL: '/po-wo-verification-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  pendingData: PoWoRequest[] = [];
  selectedRows: any[] = [];

  menuRights: MenuRights = { allowAdd: true, allowEdit: true, allowDelete: true, allowView: true };
  private rightsSub!: Subscription;

  tableColumns: TableColumn[] = [];

  // tableColumns: TableColumn[] = [
  //   { key: 'checkbox', label: '', type: 'checkbox', width: '50px', align: 'center' },
  //   { key: 'sno', label: 'S.No', type: 'text', width: '60px', align: 'center' },
  //   { key: 'PurchaseOrdNo', label: 'Po/Wo No', type: 'text' },
  //   { key: 'PODate', label: 'Po/Wo Date', type: 'date' },
  //   ...(this.appConfigService.showListScreenReqNo
  //     ? [{ key: 'ReqOrdNo', label: 'Req No', type: 'text', fullText: true, wrapMode: 'comma' } as TableColumn]
  //     : []),
  //   // { key: 'ReqOrdNo', label: 'Req No', type: 'text',fullText: true, wrapMode: 'comma' },
  //   { key: 'DueDate', label: 'Due Date', type: 'date' },
  //   { key: 'Potype', label: 'Type', type: 'text' },
  //   { key: 'supplier', label: 'Supplier', type: 'text' },
  //   { key: 'ProjectName', label: 'Project Name', type: 'text' },
  //   { key: 'SiteName', label: 'Site Name', type: 'text' },
  //   { key: 'NetAmount', label: 'Net Amount', type: 'currency', align: 'right' },
  //   { key: 'Prepared_by', label: 'Prepared By', type: 'text' },
  // ];

  private initTableColumns(): void {
  this.tableColumns = [
    { key: 'checkbox', label: '', type: 'checkbox', width: '50px', align: 'center' },
    { key: 'sno', label: 'S.No', type: 'text', width: '60px', align: 'center' },
    { key: 'PurchaseOrdNo', label: 'Po/Wo No', type: 'text' },
    { key: 'PODate', label: 'Po/Wo Date', type: 'date' },
    ...(this.appConfigService.showListScreenReqNo
      ? [{ key: 'ReqOrdNo', label: 'Req No', type: 'text', fullText: true, wrapMode: 'comma' } as TableColumn]
      : []),
    { key: 'DueDate', label: 'Due Date', type: 'date' },
    { key: 'Potype', label: 'Type', type: 'text' },
    { key: 'supplier', label: 'Supplier', type: 'text' },
    { key: 'ProjectName', label: 'Project Name', type: 'text' },
    { key: 'SiteName', label: 'Site Name', type: 'text' },
    { key: 'NetAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'Prepared_by', label: 'Prepared By', type: 'text' },
  ];
}

  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify Record',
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
  confirmSuccessMessage = 'Records verified successfully!';
  private pendingVerifyAction: (() => void) | null = null;

  constructor(
    private verificationService: PoWoVerificationService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private menuRightsService: MenuRightsService,
    private appConfigService: AppConfigService,
  ) { }

  // ngOnInit(): void {
  //   this.rightsSub = this.menuRightsService.rights$.subscribe((rights) => {
  //     this.menuRights = rights;
  //     this.cdr.detectChanges();
  //   });
  //   this.loadPendingList();
  // }

  ngOnInit(): void {
  this.initTableColumns(); // ADD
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

    this.verificationService.getPendingVerificationList().subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
          }));
        } else {
          this.error = 'Invalid response format';
          this.toastService.error('Failed to load pending verifications');
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.error = 'Failed to load pending verifications';
        this.toastService.error('Error loading pending verifications');
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ==================== VERIFY SELECTED ====================
  onVerifySelected(): void {
    if (this.selectedRows.length === 0) {
      this.toastService.warning('Please select at least one record to verify');
      return;
    }

    const payload = this.selectedRows.map((row) => ({
      id: row.PoId,
      poWoType: row.Potype?.trim() || 'P',
    }));

    this.showVerifyConfirm(
      'Verify Selected Records',
      `Are you sure you want to verify ${this.selectedRows.length} record(s)?`,
      () => this.performBulkVerify(payload)
    );
  }

  private performBulkVerify(payload: any[]): void {
    this.confirmActionStatus = 'processing';
    this.cdr.detectChanges();

    this.verificationService.verifyMultiple(payload).subscribe({
      next: (response) => {
        if (response?.success) {
          this.confirmActionStatus = 'success';
          this.confirmSuccessMessage = response.message || 'Records verified successfully!';
          this.cdr.detectChanges();

          // Auto close modal and refresh list after success
          setTimeout(() => {
            this.selectedRows = [];
            this.hideVerifyConfirm();
            this.loadPendingList();
          }, 1800);
        } else {
          this.confirmActionStatus = 'error';
          this.confirmErrorMessage = response?.message || 'Failed to verify records';
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.confirmActionStatus = 'error';
        this.confirmErrorMessage = err?.error?.result || 'Failed to verify records';
        this.cdr.detectChanges();
      },
    });
  }

  // ==================== MODAL HELPERS ====================
  showVerifyConfirm(title: string, message: string, action: () => void): void {
    this.confirmModalTitle = title;
    this.confirmModalMessage = message;
    this.pendingVerifyAction = action;
    this.showConfirmModal = true;
    this.confirmActionStatus = 'idle';
    this.cdr.detectChanges();
  }

  hideVerifyConfirm(): void {
    this.showConfirmModal = false;
    this.pendingVerifyAction = null;
    this.confirmActionStatus = 'idle';
    this.confirmErrorMessage = '';
    this.cdr.detectChanges();
  }

  confirmVerifyAction(): void {
    if (this.pendingVerifyAction) {
      this.pendingVerifyAction();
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

  handleVerify(row: any): void {
    const type = row.type?.trim();
    const id = row.PoId;
    if (type === 'O') {
      this.router.navigate(['/rental-workorder'], { queryParams: { id, mode: 'verify' } });
    } else if (type === 'P') {
      this.router.navigate(['/purchase-order'], { queryParams: { id, mode: 'verify' } });
    }
  }

  handleDelete(row: any): void {
    this.pendingDeleteItem = row;
    this.deleteModalMessage = `Are you sure you want to delete ${row.PurchaseOrdNo}?`;
    this.deleteItemDetails = [
      { label: 'PO/WO No', value: row.PurchaseOrdNo || '-' },
      { label: 'Project', value: row.ProjectName || '-' },
      { label: 'Net Amount', value: this.formatIndianNumberSimple(row.NetAmount) },
    ];
    this.showDeleteModal = true;
    this.cdr.detectChanges();
  }

  confirmDelete(): void {
    if (!this.pendingDeleteItem) return;
    this.deleteStatus = 'deleting';
    this.cdr.detectChanges();

    this.verificationService.deletePoWo(this.pendingDeleteItem.PoId).subscribe({
      next: () => {
        this.deleteStatus = 'success';
        setTimeout(() => {
          this.loadPendingList();
          this.cancelDelete();
        }, 1600);
      },
      error: (err) => {
        this.deleteStatus = 'error';
        this.deleteErrorMessage = err?.error?.result || 'Failed to delete';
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
    if (event.action === 'verify') {
      this.handleVerify(event.row);
    }
  }

  formatIndianNumberSimple(num: number): string {
    if (num == null) return '0.00';
    return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}