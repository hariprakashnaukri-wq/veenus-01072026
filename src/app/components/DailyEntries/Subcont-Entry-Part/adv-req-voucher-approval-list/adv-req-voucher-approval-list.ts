import { Component, OnInit, ChangeDetectorRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../../environment/environment';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";

@Component({
  selector: 'app-adv-req-voucher-approval-list',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    FilterPipe,
    RevertModalComponent
  ],
  templateUrl: './adv-req-voucher-approval-list.html',
})
export class AdvReqVoucherApprovalList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  activeTab: 'pending' | 'verified' = 'pending';

  // ─── Alert ───────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Container ───────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Finance',
    breadcrumbSuffix: 'Advance Request Voucher Approval',
    redirectURL: '/adv-req-voucher-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };



  // ─── Columns ─────────────────────────────────────────────────────────────────
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '70px' },
    { key: 'advanceReqVoucherNo', label: 'Voucher No' },
    { key: 'advanceReqVoucherDate', label: 'Voucher Date' },
    { key: 'accountTypeName', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Pay For' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'preparedByName', label: 'Prepared By' },
    { key: 'advanceReqVoucherType', label: 'Voucher Type' },
    { key: 'advanceReqVoucherAmount', label: 'Amount', type: 'currency', align: 'right' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '70px' },
    { key: 'advanceReqVoucherNo', label: 'Voucher No' },
    { key: 'advanceReqVoucherDate', label: 'Voucher Date' },
    { key: 'accountTypeName', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payMode', label: 'Pay Mode' },
    { key: 'accountPayForName', label: 'Pay For' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'createdByname', label: 'Prepared By' },
    { key: 'approvedByName', label: 'Approved By' },
    { key: 'voctype', label: 'Voucher Type' },
    { key: 'advanceReqVoucherAmount', label: 'Amount', type: 'currency', align: 'right' },
  ];

  // ─── Column Totals ────────────────────────────────────────────────────────────
  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data?.length) return {};
    return {
      advanceReqVoucherAmount: data.reduce((sum, r) => sum + (r.advanceReqVoucherAmount || 0), 0),
    };
  }

  // ─── Data ─────────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  approvedData: any[] = [];

  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;


  // ─── Approved Filter ──────────────────────────────────────────────────────────
  fromDate = this.getSevenDaysAgo();
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  filterProjectId = 0;
  filterProjectName = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText = '';
  projectDropdownOpen = false;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
    if (tab === 'verified') {
      this.loadApprovedList();
    } else {
      this.loadPendingList();
    }
  }
  
  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  // ─── Date Helpers ─────────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Dropdown Helpers ─────────────────────────────────────────────────────────
  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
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

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const found = this.projects.find(p => p.label === label);
    this.filterProjectName = label;
    this.filterProjectId = found ? Number(found.value) : 0;
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.filterProjectId = 0;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }


  // ─── Load Data ────────────────────────────────────────────────────────────────
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvanceReqToBeApproved`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.pendingData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            id: item.voucherId,
          }));
        } else {
          this.errorPending = 'No pending approvals found.';
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorPending = 'Failed to load pending approvals.';
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }


  // ─── Revert ───────────────────────────────────────────────────────────────────

  handleRevert(row: any): void {
    this.currentRevertId = row.id ?? row.voucherId;
    this.revertDetails = [
      { label: 'Voucher No', value: row.advanceReqVoucherNo || '-' },
      { label: 'Account Name', value: row.accountName || '-' },
      { label: 'Project', value: row.projectName || '-' },
      { label: 'Amount', value: row.advanceReqVoucherAmount?.toString() || '-' },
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

    this.http.put<any>(
      `${environment.apiBaseUrl}/api/AdvanceReqVoucher/RevertAdvanceVoucher?id=${this.currentRevertId}`,
      null
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          this.revertStatus = 'success';
          this.revertMessage = res.result || 'Reverted successfully';
          setTimeout(() => {
            this.closeRevertModal();
            this.approvedData = [];
            this.loadPendingList();
            this.loadApprovedList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = res?.result || 'Failed to revert.';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.revertStatus = 'error';
        this.revertMessage = err?.error?.message || 'Failed to revert.';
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

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    const url = `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvanceReqApprovedList`
      + `?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${this.filterProjectId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.approvedData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
          }));
        } else {
          this.errorApproved = 'No approved records found.';
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorApproved = 'Failed to load approved list.';
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  // ─── Action Handlers ──────────────────────────────────────────────────────────
  handleView(row: any): void {
    this.router.navigate(['/adv-req-voucher'], {
      queryParams: { id: row.id ?? row.voucherId, mode: 'view', fromPage: 'adv-req-voucher-approval-list' },
    });
  }

  handleApprove(row: any): void {
    this.router.navigate(['/adv-req-voucher'], {
      queryParams: { id: row.id ?? row.voucherId, mode: 'approve', fromPage: 'adv-req-voucher-approval-list' },
    });
  }

  handleDelete(row: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const id = row.id ?? row.voucherId;
    this.http.delete<any>(
      `${environment.apiBaseUrl}/api/AdvanceReqVoucher/DeleteAdvanceReqVoucher?id=${id}`
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = res.result || 'Deleted successfully';
          }
          setTimeout(() => this.loadPendingList(), 2500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.result || 'Failed to delete record.';
          }
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete record.';
        }
        this.cdr.detectChanges();
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    switch (event.action) {
      case 'approve': this.handleApprove(event.row); break;
      case 'delete': this.handleDelete(event.row); break;
      case 'revert': this.handleRevert(event.row); break;
      default: console.warn('Unknown action:', event.action);
    }
  }

  // ─── Computed Getters ─────────────────────────────────────────────────────────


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
