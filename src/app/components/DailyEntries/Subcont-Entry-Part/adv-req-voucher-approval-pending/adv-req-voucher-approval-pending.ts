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


@Component({
  selector: 'app-adv-req-voucher-approval-pending',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,

  ],
  templateUrl: './adv-req-voucher-approval-pending.html',
})
export class AdvReqVoucherApprovalPending implements OnInit {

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

  // ─── Tabs ─────────────────────────────────────────────────────────────────────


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


  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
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



  // ─── Action Handlers ──────────────────────────────────────────────────────────
  handleView(row: any): void {
    this.router.navigate(['/adv-req-voucher'], {
      queryParams: { id: row.id ?? row.voucherId, mode: 'view', fromPage: 'adv-req-voucher-approval-pending' },
    });
  }

  handleApprove(row: any): void {
    this.router.navigate(['/adv-req-voucher'], {
      queryParams: { id: row.id ?? row.voucherId, mode: 'approve', fromPage: 'adv-req-voucher-approval-pending' },
    });
  }


  handleDelete(row: any): void {
  if (this.dataTable) {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }

  const id = row.id ?? row.voucherId;  // ← use row.id first (that's what you mapped)

  console.log('Deleting voucher id:', id);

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
