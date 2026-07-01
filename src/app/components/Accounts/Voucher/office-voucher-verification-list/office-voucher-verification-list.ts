import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { environment } from '../../../../../environment/environment';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';

@Component({
  selector: 'app-office-voucher-verification-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
  ],
  templateUrl: './office-voucher-verification-list.html',
})
export class OfficeVoucherVerificationList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal = false;
  alertModalMessage = '';

  // ─── Approval Flow ─────────────────────────────────────
  isSupplierApprovalEnabled = true;
  isSubcontractorApprovalEnabled = true;

  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts / Voucher',
    breadcrumbSuffix: 'Office Voucher Verification List',
    redirectURL: '/office-voucher-verification-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  activeTab: 'pending' | 'verified' = 'pending';

  // To Be Verified tab columns — mirrors office-voucher-verification-pending
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'vocNo', label: 'Voucher No' },
    { key: 'vocDate', label: 'Voucher Date' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Payment For' },
    { key: 'paymentMode', label: 'Payment Mode' },
    { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    // { key: 'status',      label: 'Status' },
  ];

  // Verified List tab columns — mirrors office-voucher-approval-pending
  verifiedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'vocNo', label: 'Voucher No' },
    { key: 'vocDate', label: 'Voucher Date' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Payment For' },
    { key: 'paymentMode', label: 'Payment Mode' },
    { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifiedName', label: 'Verified By' },
    // { key: 'status',       label: 'Status' },
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this voucher',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this bill',
    },
  ];

  verifiedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert verification',
    },
  ];

  pendingData: any[] = [];
  verifiedData: any[] = [];

  loadingPending = false;
  loadingVerified = false;
  errorPending: string | null = null;
  errorVerified: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private approvalService: ApprovalWorkflowService
  ) { }

  ngOnInit(): void {
    this.loadApprovalConfigs();
    this.loadPendingList();
    this.loadVerifiedList();
  }

  // ─── Load Approval Configurations ───────────────────────
  private loadApprovalConfigs(): void {
    // Supplier
    this.approvalService.getSupplierRequisitionApprovalConfig().subscribe({
      next: (config) => {
        this.isSupplierApprovalEnabled = config?.isApproval || false;
      },
      error: () => this.isSupplierApprovalEnabled = false
    });

    // Subcontractor
    this.approvalService.getSubcontractRequisitionApprovalConfig().subscribe({
      next: (config) => {
        this.isSubcontractorApprovalEnabled = config?.isApproval || false;
      },
      error: () => this.isSubcontractorApprovalEnabled = false
    });
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  private getSpType(type: string): number {
  if (type === 'SUPP') {
    return this.isSupplierApprovalEnabled ? 1 : 0;
  }
  if (type === 'SUBCON') {
    return this.isSubcontractorApprovalEnabled ? 1 : 0;
  }
  return 1; // Default for Advance, Office, etc.
}

  private getTypeForNavigation(item: any): string {
    const accTypeId = item.accTypeId || 0;
    const payForType = (item.payForType || item.payFor || '').toUpperCase().trim();
    const accType = (item.accountType || '').toUpperCase().trim();

    if ((accTypeId === 4 || accTypeId === 5) && (payForType === 'A' || payForType === 'AD')) {
      return 'ADV';
    }
    if (accTypeId === 4 && payForType === 'P') return 'SUPP';
    if (accTypeId === 5 && (payForType === 'P' || payForType === 'NP')) return 'SUBCON';
    if (accTypeId === 3 && payForType === 'SU') return 'ADV';

    if (accType.includes('SUPPLIER') || accType.includes('SUPP')) return 'SUPP';
    if (accType.includes('SUB')) return 'SUBCON';
    if (accType.includes('ADVANCE') || accType.includes('ADV')) return 'ADV';

    return 'OFF';
  }


  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetAllOffVocVerificationPending`).subscribe({
      next: (res) => {
        this.loadingPending = false;
        const result = res?.value?.result ?? res?.result ?? [];
        if (!Array.isArray(result)) {
          this.pendingData = [];
          this.cdr.detectChanges();
          return;
        }
        this.pendingData = result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          vocNo: item.vocNo?.trim() || '-',
          vocDate: this.formatDate(item.vocDate),
          accountType: item.accountType || '-',
          accountName: item.accountName || '-',
          payFor: item.payFor?.trim() || '-',
          paymentMode: item.paymentMode || '-',
          vocAmt: item.vocAmt ?? 0,
          createdName: item.createdName?.trim() || '-',
          status: item.status || '-',
          ...item
        }));
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loadingPending = false;
        this.errorPending = err?.error?.message || 'Failed to load pending verifications.';
        this.pendingData = [];
        this.cdr.detectChanges();
      },
    });
  }

  loadVerifiedList(): void {
    this.loadingVerified = true;
    this.errorVerified = null;

    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetAllOffVocApprovalPending`).subscribe({
      next: (res) => {
        this.loadingVerified = false;
        const result = res?.value?.result ?? res?.result ?? [];
        if (!Array.isArray(result)) {
          this.verifiedData = [];
          this.cdr.detectChanges();
          return;
        }
        this.verifiedData = result.map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
          id: item.id,
          vocNo: item.vocNo?.trim() || '-',
          vocDate: this.formatDate(item.vocDate),
          accountType: item.accountType || '-',
          accountName: item.accountName || '-',
          payFor: item.payFor?.trim() || '-',
          paymentMode: item.paymentMode || '-',
          vocAmt: item.vocAmt ?? 0,
          createdName: item.createdName?.trim() || '-',
          verifiedName: item.verifiedby?.trim() || item.verifiedName?.trim() || item.verifyName?.trim() || '-',
          status: item.status || '-',
        }));
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loadingVerified = false;
        this.errorVerified = err?.error?.message || 'Failed to load verified list.';
        this.verifiedData = [];
        this.cdr.detectChanges();
      },
    });
  }

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.verifiedData;
    if (!data?.length) return {};
    return { vocAmt: data.reduce((sum, r) => sum + (r.vocAmt || 0), 0) };
  }

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingVerified;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorVerified;
  }




  //   handleApprove(item: any): void {
  //   if (!item.id) return;
  //   this.router.navigate(['/office-voucher'], {
  //     queryParams: { id: item.id, mode: 'approve', from: 'office-voucher-verification-list' },
  //   });
  // }


  // handleVerify(item: any): void {
  //   if (!item?.id) {
  //     this.showAlert('Invalid Voucher ID');
  //     return;
  //   }

  //   const typeParam = this.getTypeForNavigation(item);

  //   const queryParams: any = {
  //     id: item.id,
  //     mode: 'verify',
  //     type: typeParam,
  //     fromPage: 'office-voucher-verification-list',
  //   };

  //   if (typeParam === 'SUPP') {
  //     queryParams.supplierId = item.subcontId ?? 0;
  //     queryParams.companyId = item.companyId ?? 0;
  //   }
  //   else if (typeParam === 'SUBCON') {
  //     queryParams.subcontId = item.subcontId ?? item.subContId ?? 0;
  //     queryParams.workId = item.workid ?? item.workId ?? 0;
  //     queryParams.companyId = item.companyId ?? 0;
  //     queryParams.payForType = item.payForType ?? item.payFor ?? '';
  //   }
  //   else if (typeParam === 'ADV') {
  //     queryParams.voucherId = item.id;
  //     queryParams.supplierId = item.accTypeId === 4 ? (item.subcontId ?? 0) : 0;
  //     queryParams.subconId = item.accTypeId === 5 ? (item.subcontId ?? 0) : 0;
  //   }

  //   this.router.navigate(['/office-voucher'], { queryParams });
  // }

handleVerify(item: any): void {
  if (!item?.id) {
    this.showAlert('Invalid Voucher ID');
    return;
  }

  const typeParam = this.getTypeForNavigation(item);
  const spType = this.getSpType(typeParam);

  const queryParams: any = {
    id: item.id,
    mode: 'verify',
    type: typeParam,
    fromPage: 'office-voucher-verification-list',
    spType: spType   // ← Added
  };

  if (typeParam === 'SUPP') {
    queryParams.supplierId = item.supplierId ?? item.subcontId ?? 0;
    queryParams.companyId = item.companyId ?? 0;
  }
  else if (typeParam === 'SUBCON') {
    queryParams.subcontId = item.subcontId ?? item.subContId ?? 0;
    queryParams.workId = item.workid ?? item.workId ?? 0;
    queryParams.companyId = item.companyId ?? 0;
    queryParams.payForType = item.payForType ?? item.payFor ?? '';
  }
  else if (typeParam === 'ADV') {
    queryParams.voucherId = item.id;
    queryParams.supplierId = item.accTypeId === 4 ? (item.supplierId ?? 0) : 0;
    queryParams.subconId = item.accTypeId === 5 ? (item.subcontId ?? 0) : 0;
  }

  this.router.navigate(['/office-voucher'], { queryParams });
}

handleView(item: any): void {
  if (!item?.id) {
    this.showAlert('Invalid Voucher ID');
    return;
  }

  const typeParam = this.getTypeForNavigation(item);
  const spType = this.getSpType(typeParam);

  const queryParams: any = {
    id: item.id,
    mode: 'view',
    type: typeParam,
    fromPage: 'office-voucher-verification-list',
    spType: spType   // ← Added
  };

  if (typeParam === 'SUPP') {
    queryParams.supplierId = item.supplierId ?? item.subcontId ?? 0;
    queryParams.companyId = item.companyId ?? 0;
  }
  else if (typeParam === 'SUBCON') {
    queryParams.subcontId = item.subcontId ?? item.subContId ?? 0;
    queryParams.workId = item.workid ?? item.workId ?? 0;
    queryParams.companyId = item.companyId ?? 0;
    queryParams.payForType = item.payForType ?? item.payFor ?? '';
  }
  else if (typeParam === 'ADV') {
    queryParams.voucherId = item.id;
    queryParams.supplierId = item.accTypeId === 4 ? (item.supplierId ?? 0) : 0;
    queryParams.subconId = item.accTypeId === 5 ? (item.subcontId ?? 0) : 0;
  }

  this.router.navigate(['/office-voucher'], { queryParams });
}

handleApprove(item: any): void {
  if (!item?.id) {
    this.showAlert('Invalid Voucher ID');
    return;
  }

  const typeParam = this.getTypeForNavigation(item);
  const spType = this.getSpType(typeParam);

  this.router.navigate(['/office-voucher'], {
    queryParams: {
      id: item.id,
      mode: 'approve',
      type: typeParam,
      fromPage: 'office-voucher-verification-list',
      spType: spType   // ← Added
    }
  });
}

  // handleView(item: any): void {
  //   if (!item?.id) {
  //     this.showAlert('Invalid Voucher ID');
  //     return;
  //   }

  //   const typeParam = this.getTypeForNavigation(item);

  //   const queryParams: any = {
  //     id: item.id,
  //     mode: 'view',
  //     type: typeParam,
  //     fromPage: 'office-voucher-verification-list',
  //   };

  //   if (typeParam === 'SUPP') {
  //     queryParams.supplierId = item.subcontId ?? 0;
  //     queryParams.companyId = item.companyId ?? 0;
  //   }
  //   else if (typeParam === 'SUBCON') {
  //     queryParams.subcontId = item.subcontId ?? item.subContId ?? 0;
  //     queryParams.workId = item.workid ?? item.workId ?? 0;
  //     queryParams.companyId = item.companyId ?? 0;
  //     queryParams.payForType = item.payForType ?? item.payFor ?? '';
  //   }
  //   else if (typeParam === 'ADV') {
  //     queryParams.voucherId = item.id;
  //     queryParams.supplierId = item.accTypeId === 4 ? (item.subcontId ?? 0) : 0;
  //     queryParams.subconId = item.accTypeId === 5 ? (item.subcontId ?? 0) : 0;
  //   }

  //   this.router.navigate(['/office-voucher'], { queryParams });
  // }

  handleRevert(item: any): void {
    this.currentRevertId = item.id;
    this.revertDetails = [
      { label: 'Voucher No', value: item.vocNo?.trim() || '-' },
      { label: 'Voucher Amount', value: String(item.vocAmt ?? '-') },
      { label: 'Account Type', value: item.accountType || '-' },
      { label: 'Verified By', value: item.verifiedName?.trim() || '-' },
    ];
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  confirmRevert(): void {
    if (!this.currentRevertId) return;

    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    this.http
      .post<any>(
        `${environment.apiBaseUrl}/api/OfficeVoucher/RevertOffVoucher?id=${this.currentRevertId}`,
        {},
      )
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.revertStatus = 'success';
            this.revertMessage = res?.message || res?.result || 'Verification reverted successfully';
            setTimeout(() => {
              this.loadVerifiedList();
              this.loadPendingList();
            }, 2500);
          } else {
            this.revertStatus = 'error';
            this.revertMessage = res?.message || res?.result || 'Failed to revert verification';
          }
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          this.revertStatus = 'error';
          this.revertMessage = err?.error?.message || err?.error?.result || 'Failed to revert verification';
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

  handleDelete(item: any): void {
    if (!item.id) return;
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }
    this.http.delete<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/DeleteOfficeVoucher?id=${item.id}&isList=false`).subscribe({
      next: (response) => {
        const success = response?.value?.success ?? response?.success;
        if (success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = response?.value?.message || response?.message || 'Deleted successfully.';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => { this.loadPendingList(); this.loadVerifiedList(); }, 1500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = response?.value?.message || response?.message || 'Delete failed. Please try again.';
          }
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        const msg = err?.error?.value?.message || err?.error?.message || `Failed to delete record (Error ${err.status})`;
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = msg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  onCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view': this.handleView(row); break;
      case 'verify': this.handleVerify(row); break;
      case 'approve': this.handleApprove(row); break;
      case 'revert': this.handleRevert(row); break;
      case 'delete': this.handleDelete(row); break;
    }
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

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
}
