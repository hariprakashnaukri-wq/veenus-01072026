import {
  Component,
  OnInit,
  ChangeDetectorRef,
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
import { environment } from '../../../../../environment/environment';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';

@Component({
  selector: 'app-office-voucher-approval-pending',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './office-voucher-approval-pending.html',
})
export class OfficeVoucherApprovalPending implements OnInit {
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Approval Flow ─────────────────────────────────────
  isSupplierApprovalEnabled = true;
  isSubcontractorApprovalEnabled = true;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Office Voucher Approval Pending',
    redirectURL: '/office-voucher-approval-pending',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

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

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this voucher',
    },
  ];

  pendingData: any[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private approvalService: ApprovalWorkflowService
  ) { }

  ngOnInit(): void {
    this.loadApprovalConfigs();
    this.loadPendingList();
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


  private getSpType(type: string): number {
  if (type === 'SUPP') {
    return this.isSupplierApprovalEnabled ? 1 : 0;
  }
  if (type === 'SUBCON') {
    return this.isSubcontractorApprovalEnabled ? 1 : 0;
  }
  return 1;
}

  loadPendingList(): void {
    this.loading = true;
    this.error = null;

    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetAllOffVocApprovalPending`).subscribe({
      next: (res) => {
        this.loading = false;
        const result = res?.value?.result ?? res?.result ?? [];
        if (!Array.isArray(result)) {
          this.pendingData = [];
          this.cdr.detectChanges();
          return;
        }
        this.pendingData = result.map((item: any, index: number) => ({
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
          status: item.status || '-',
        }));
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to load pending approvals.';
        this.pendingData = [];
        this.cdr.detectChanges();
      },
    });
  }

  get columnTotals(): { [key: string]: number } {
    if (!this.pendingData?.length) return {};
    return { vocAmt: this.pendingData.reduce((sum, r) => sum + (r.vocAmt || 0), 0) };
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

  // handleApprove(item: any): void {
  //   if (!item?.id) {
  //     this.showAlert('Invalid Voucher ID');
  //     return;
  //   }

  //   const typeParam = this.getTypeForNavigation(item);

  //   const queryParams: any = {
  //     id: item.id,
  //     mode: 'approve',
  //     type: typeParam,
  //     fromPage: 'office-voucher-approval-pending',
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
  //     fromPage: 'office-voucher-approval-pending',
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


  handleApprove(item: any): void {
  if (!item?.id) {
    this.showAlert('Invalid Voucher ID');
    return;
  }

  const typeParam = this.getTypeForNavigation(item);
  const spType = this.getSpType(typeParam);

  const queryParams: any = {
    id: item.id,
    mode: 'approve',
    type: typeParam,
    fromPage: 'office-voucher-approval-pending',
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
    fromPage: 'office-voucher-approval-pending',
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

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') this.handleApprove(event.row);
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
