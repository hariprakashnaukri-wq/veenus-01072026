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
import { environment } from '../../../../../environment/environment';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';

@Component({
  selector: 'app-office-voucher-approval-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
  ],
  templateUrl: './office-voucher-approval-list.html',
})
export class OfficeVoucherApprovalList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal = false;
  alertModalMessage = '';
  isOfficeVoucherVerificationEnabled = true;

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
    breadcrumbSuffix: 'Office Voucher Approval List',
    redirectURL: '/office-voucher-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  activeTab: 'pending' | 'approved' = 'pending';

  // pendingColumns: TableColumn[] = [
  //   { key: 'sno', label: 'S.No' },
  //   { key: 'vocNo', label: 'Voucher No' },
  //   { key: 'vocDate', label: 'Voucher Date' },
  //   { key: 'accountType', label: 'Account Type' },
  //   { key: 'accountName', label: 'Account Name' },
  //   { key: 'payFor', label: 'Payment For' },
  //   { key: 'paymentMode', label: 'Payment Mode' },
  //   { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
  //   { key: 'createdName', label: 'Prepared By' },
  //   { key: 'verifiedName', label: 'Verified By' },
  //   { key: 'status', label: 'Status' },
  // ];

  private pendingBaseColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'vocNo', label: 'Voucher No' },
    { key: 'vocDate', label: 'Voucher Date' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Payment For' },
    { key: 'paymentMode', label: 'Payment Mode' },
    { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  private verifiedColumn: TableColumn = { key: 'verifiedName', label: 'Verified By' };
  private statusColumn: TableColumn = { key: 'status', label: 'Status' };

  pendingColumns: TableColumn[] = [...this.pendingBaseColumns, this.verifiedColumn, this.statusColumn];

  private updatePendingColumns(): void {
    this.pendingColumns = this.isOfficeVoucherVerificationEnabled
      ? [...this.pendingBaseColumns, this.verifiedColumn, this.statusColumn]
      : [...this.pendingBaseColumns];
  }

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'vocNo', label: 'Voucher No' },
    { key: 'vocDate', label: 'Voucher Date' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Payment For' },
    { key: 'paymentMode', label: 'Payment Mode' },
    { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'approvedName', label: 'Approved By' },
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this voucher',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this bill',
    },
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

  pendingData: any[] = [];
  approvedData: any[] = [];

  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  fromDate = this.getSevenDaysAgo();
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText = '';
  projectDropdownOpen = false;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private approvalService: ApprovalWorkflowService
  ) { }

  ngOnInit(): void {
    this.loadApprovalConfigs();
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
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


  private loadApprovalConfigs(): void {
    this.approvalService.getAllApprovalConfigs().subscribe({
      next: (configs) => {
        const supplierConfig = this.approvalService.getConfigFromList(configs, 'SupplierRequisition');
        const subcontractConfig = this.approvalService.getConfigFromList(configs, 'SubcontractRequisition');
        const officeVoucherConfig = this.approvalService.getConfigFromList(configs, 'Office Voucher');

        this.isSupplierApprovalEnabled = supplierConfig?.isApproval || false;
        this.isSubcontractorApprovalEnabled = subcontractConfig?.isApproval || false;
        this.isOfficeVoucherVerificationEnabled = officeVoucherConfig?.isVerification || false;

        this.updatePendingColumns();
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSupplierApprovalEnabled = false;
        this.isSubcontractorApprovalEnabled = false;
        this.isOfficeVoucherVerificationEnabled = false;

        this.updatePendingColumns();
        this.cdr.detectChanges();
      }
    });
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  fetchProjects(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
        next: (res) => {
          if (res?.result) {
            this.projects = res.result.map((p: any) => ({
              value: p.id.toString(),
              label: p.projectName,
            }));
          }
        },
        error: (err) => console.error('Error fetching projects:', err),
      });
  }

  setupDropdownClickListener(): void {
    document.addEventListener('click', () => {
      if (this.projectDropdownOpen) {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      }
    });
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const found = this.projects.find((p) => p.label === label);
    this.filterProjectName = label;
    this.filterProjectId = found ? Number(found.value) : null;
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
  }

  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetAllOffVocApprovalPending`).subscribe({
      next: (res) => {
        this.loadingPending = false;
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
          verifiedName: item.verifiedby?.trim() || item.verifiedName?.trim() || '-',
          status: item.status || '-',
        }));
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loadingPending = false;
        this.errorPending = err?.error?.message || 'Failed to load pending approvals.';
        this.pendingData = [];
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetAllOffVocApproved`).subscribe({
      next: (res) => {
        this.loadingApproved = false;
        const result = res?.value?.result ?? res?.result ?? [];
        if (!Array.isArray(result)) {
          this.approvedData = [];
          this.cdr.detectChanges();
          return;
        }
        this.approvedData = result.map((item: any, index: number) => ({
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
          approvedName: item.approvedName?.trim() || '-',
        }));
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loadingApproved = false;
        this.errorApproved = err?.error?.message || 'Failed to load approved list.';
        this.approvedData = [];
        this.cdr.detectChanges();
      },
    });
  }

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data?.length) return {};
    return { vocAmt: data.reduce((sum, r) => sum + (r.vocAmt || 0), 0) };
  }

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  // handleApprove(item: any): void {
  //   if (!item.id) return;
  //   this.router.navigate(['/office-voucher'], {
  //     queryParams: { id: item.id, mode: 'approve', from: 'office-voucher-approval-list' },
  //   });
  // }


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
  //     fromPage: 'office-voucher-approval-list',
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
  //   if (!item.id) return;
  //   this.router.navigate(['/office-voucher'], {
  //     queryParams: { id: item.id, mode: 'view', from: 'office-voucher-approval-list',type:item.accountType },
  //   });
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
  //     fromPage: 'office-voucher-approval-list',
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
    const spType = this.getSpType(typeParam);   // ← Added

    const queryParams: any = {
      id: item.id,
      mode: 'approve',
      type: typeParam,
      fromPage: 'office-voucher-approval-list',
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
    const spType = this.getSpType(typeParam);   // ← Added

    const queryParams: any = {
      id: item.id,
      mode: 'view',
      type: typeParam,
      fromPage: 'office-voucher-approval-list',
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

  handleRevert(item: any): void {
    this.currentRevertId = item.id;
    this.revertDetails = [
      { label: 'Voucher No', value: item.vocNo?.trim() || '-' },
      { label: 'Voucher Amount', value: String(item.vocAmt ?? '-') },
      { label: 'Account Type', value: item.accountType || '-' },
      { label: 'Approved By', value: item.approvedName?.trim() || '-' },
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
            this.revertMessage = res?.message || res?.result || 'Approval reverted successfully';
            setTimeout(() => {
              this.loadApprovedList();
              this.loadPendingList();
            }, 2500);
          } else {
            this.revertStatus = 'error';
            this.revertMessage = res?.message || res?.result || 'Failed to revert approval';
          }
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          this.revertStatus = 'error';
          this.revertMessage = err?.error?.message || err?.error?.result || 'Failed to revert approval';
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
    console.log("item :", item)
    if (!item.id) return;
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }
    this.http.delete<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/DeleteOfficeVoucher?id=${item.id}&isList=false`).subscribe({
      next: (response) => {
        const success = response?.value?.success ?? response?.success;
        const message = response?.value?.message || response?.message || '';

        // Treat as error if message indicates a restriction, even if success=true
        const isRestricted = message.toLowerCase().includes('cannot be deleted')
          || message.toLowerCase().includes('verified')
          || message.toLowerCase().includes('approved');

        if (success && !isRestricted) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = message || 'Deleted successfully.';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => { this.loadPendingList(); this.loadApprovedList(); }, 1500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = message || 'Delete failed. Please try again.';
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
      case 'approve': this.handleApprove(row); break;
      case 'revert': this.handleRevert(row); break;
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
