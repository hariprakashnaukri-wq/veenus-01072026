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
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { environment } from '../../../../../environment/environment';
import { FilterPipe } from '../../../../pipes/filter.pipe';

@Component({
  selector: 'app-subcontractor-stage-wise-approval-list',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
    FilterPipe,
  ],
  templateUrl: './site-voucher-approval-list.html',
})
export class SiteVoucherApprovalList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Alert modal
  showAlertModal = false;
  alertModalMessage = '';

  // Revert modal
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  // ─── Add after alert modal properties ─────────────────────────────────────
  showInwardImageModal = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading = false;
  inwardImagesError: string | null = null;
  private currentImageVoucherId: number | null = null;

  // Container config
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Site Voucher Approval List',
    redirectURL: '/site-voucher-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Tab management
  activeTab: 'pending' | 'approved' = 'pending';

  // ─── Columns ─────────────────────────────────────────────────────────────────

  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'siteVoucherNo', label: 'Voucher No' },
    { key: 'vocdate', label: 'Voucher Date' },
    { key: 'accountTypeName', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payfor', label: 'Payment For' },
    { key: 'payMode', label: 'Payment Mode' },
    { key: 'siteVoucherAmount', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'preparedByName', label: 'Prepared By' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'siteVoucherNo', label: 'Voucher No' },
    { key: 'siteVoucherDate', label: 'Voucher Date' },
    { key: 'accountTypeName', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'pay_for', label: 'Payment For' },
    { key: 'paymode', label: 'Payment Mode' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteVoucherAmount', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'employeeName', label: 'Prepared By' },
  ];

  // ─── Replace pendingCustomActions ─────────────────────────────────────────
  pendingCustomActions: ActionButton[] = [
    {
      type: 'view-images',
      label: 'Images',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>`,
      colorClass: 'text-purple-600 hover:bg-purple-50',
      tooltip: 'View Images',
    },
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this bill',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this bill',
    },
  ];

  // ─── Replace approvedCustomActions ────────────────────────────────────────
  approvedCustomActions: ActionButton[] = [
    {
      type: 'view-images',
      label: 'Images',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>`,
      colorClass: 'text-purple-600 hover:bg-purple-50',
      tooltip: 'View Images',
    },
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert approval',
    },
  ];

  // ─── Column Totals ────────────────────────────────────────────────────────────

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data?.length) return {};
    return {
      siteVoucherAmount: data.reduce((sum, row) => sum + (row.siteVoucherAmount || 0), 0),
    };
  }

  // ─── Data ────────────────────────────────────────────────────────────────────

  pendingData: any[] = [];
  approvedData: any[] = [];

  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  // ─── Filter (Approved) ────────────────────────────────────────────────────────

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
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
  }

  // ─── Date Helpers ────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Dropdown Helpers ────────────────────────────────────────────────────────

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

  // ─── Tab ─────────────────────────────────────────────────────────────────────

  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  // ─── Load Data ───────────────────────────────────────────────────────────────

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/SiteVoucher/GetAccountSiteVoucherToBeApproved`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.pendingData = res.result.map((item: any, index: number) => ({
              ...item,
              sno: index + 1,
              id: item.id,
              siteVoucherNo: item.siteVoucherNo || '-',
              vocdate: item.vocdate || '-',
              accountTypeName: item.accountTypeName || '-',
              accountName: item.accountName || '-',
              payfor: item.payfor?.trim() || '-',
              payMode: item.payMode || '-',
              siteVoucherAmount: item.SiteVoucherAmount ?? 0,
              preparedByName: item.PreparedByName?.trim() || '-',
            }));
          } else {
            this.errorPending = 'Invalid response format';
          }
          this.loadingPending = false;
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error loading pending approvals:', err);
          this.errorPending = 'Failed to load pending approvals';
          this.loadingPending = false;
          this.cdr.detectChanges();
        },
      });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    const projectId = this.filterProjectId ?? 0;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SiteVoucher/GetApprovedSiteVoucherList?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${projectId}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.approvedData = res.result.map((item: any, index: number) => ({
              ...item,
              sno: index + 1,
              id: item.id,
              siteVoucherNo: item.SiteVoucherNo || '-',
              siteVoucherDate: item.siteVoucherDate || '-',
              accountTypeName: item.accountTypeName || '-',
              accountName: item.accountName || '-',
              pay_for: item.pay_for?.trim() || '-',
              paymode: item.paymode || '-',
              projectName: item.ProjectName?.trim() || '-',
              siteVoucherAmount: item.SiteVoucherAmount ?? 0,
              employeeName: item.EmployeeName?.trim() || '-',
            }));
          } else {
            this.errorApproved = 'Invalid response format';
          }
          this.loadingApproved = false;
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error loading approved list:', err);
          this.errorApproved = 'Failed to load approved list';
          this.loadingApproved = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Add image methods ────────────────────────────────────────────────────
  openInwardImageModal(voucherId: number): void {
    this.currentImageVoucherId = voucherId;
    this.showInwardImageModal = true;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.http
      .get<
        { id: number; name: string; url: string }[]
      >(`${environment.apiBaseUrl}/api/SiteVoucher/GetSiteVoucherImageList?id=${voucherId}`)
      .subscribe({
        next: (res) => {
          this.inwardImages = Array.isArray(res) ? res : [];
          this.inwardImagesLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.inwardImagesError = 'Failed to load images. Please try again.';
          this.inwardImagesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  retryLoadImages(): void {
    if (this.currentImageVoucherId) {
      this.openInwardImageModal(this.currentImageVoucherId);
    }
  }

  closeInwardImageModal(): void {
    this.showInwardImageModal = false;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.currentImageVoucherId = null;
    this.cdr.detectChanges();
  }

  openImageViewer(img: { id: number; name: string; url: string }): void {
    window.open(img.url, '_blank');
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  // ─── Replace handleCustomAction ───────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'view-images':
        this.openInwardImageModal(row.id);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  handleView(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/site-voucher'], {
      queryParams: { id, mode: 'view', fromPage: 'site-voucher-approval-list' },
    });
  }

  handleApprove(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/site-voucher'], {
      queryParams: { id, mode: 'approve', fromPage: 'site-voucher-approval-list' },
    });
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const id = item.id ?? item.workId;
    this.http
      .delete<any>(`${environment.apiBaseUrl}/api/SiteVoucher/DeleteAccountSiteVoucher?id=${id}`)
      .subscribe({
        next: (res) => {
          if (res?.success) {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'success';
              this.dataTable.deleteErrorMessage = '';
              this.dataTable.deleteSuccessMessage = res?.message;
            }
            this.cdr.detectChanges();
            setTimeout(() => this.loadPendingList(), 2500);
          } else {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'error';
              this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete record';
            }
            this.cdr.detectChanges();
          }
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error deleting site voucher:', err);
          const msg = err?.error?.message || err?.message || 'Failed to delete record';
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = msg;
          }
          this.cdr.detectChanges();
        },
      });
  }

  handleRevert(item: any): void {
    console.log('Revert clicked for item:', item);
    this.currentRevertId = item.id ?? item.workId;
    this.revertDetails = [
      { label: 'Voucher No', value: item.siteVoucherNo?.trim() || '-' },
      { label: 'Voucher Amount', value: item.siteVoucherAmount || '-' },
      { label: 'Project', value: item.projectName || '-' },
      { label: 'Payment Mode', value: item.paymode || '-' },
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
      .put<any>(
        `${environment.apiBaseUrl}/api/SiteVoucher/RevertSiteVoucher?id=${this.currentRevertId}`,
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
          this.revertMessage =
            err?.error?.message || err?.error?.result || 'Failed to revert approval';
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

  // ─── Computed Getters ────────────────────────────────────────────────────────

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  // ─── Alert ───────────────────────────────────────────────────────────────────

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
