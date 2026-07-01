import { Component, OnInit, ChangeDetectorRef, ViewChild } from '@angular/core';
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

@Component({
  selector: 'app-staff-requisition-approval-pending',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
  ],
  templateUrl: './staff-requisition-slip-approval-pending.html',
})
export class StaffRequisitionApprovalPending implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ───────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Revert Modal ─────────────────────────────────────────────────────────
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  // ─── Container ────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Staff Requisition Approval Pending',
    redirectURL: '/staff-requisition-approval-pending',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Columns ──────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '70px' },
    { key: 'requisitionNo', label: 'Requisition No' },
    { key: 'staffNo', label: 'Staff No' },
    { key: 'staffName', label: 'Staff Name' },
    { key: 'projectName', label: 'Location' },
    { key: 'entryDate', label: 'Entry Date' },
    { key: 'requisitionType', label: 'Type' },
    { key: 'verifiedByName', label: 'Verified By' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this requisition',
    },
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert this requisition',
    }
  ];

  // ─── Data ─────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  loading = false;
  error: string | null = null;

  get currentLoading(): boolean { return this.loading; }
  get currentError(): string | null { return this.error; }

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
  }

  // ─── Load Data ────────────────────────────────────────────────────────────
  loadPendingList(): void {
    this.loading = true;
    this.error = null;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/GetToBeApproved`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.pendingData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            requisitionNo: item.requisitionNo || '-',
            entryDate: item.entryDate || '-',
            staffNo: item.staffNo || '-',
            staffName: item.employeeName || '-',
            projectName: item.projectName || '-',
            requisitionType: item.requisitionType || '-',
            status: item.status || '-',
            verifiedByName: item.verifiedByName || '-',
            approvedName: item.approvedName || '-',
          }));
        } else {
          this.error = 'No pending approvals found.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load pending approvals.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  handleView(row: any): void {
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: { id: row.id, mode: 'view', fromPage: 'staff-requisition-approval-pending' },
    });
  }

  handleApprove(row: any): void {
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: { id: row.id, mode: 'approve', fromPage: 'staff-requisition-approval-pending' },
    });
  }

  handleDelete(row: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.http.delete<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/DeleteStaffRequisitionSlip?id=${row.id}&InList=false`
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = res.message || 'Deleted successfully.';
          }
          setTimeout(() => this.loadPendingList(), 2500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          }
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete.';
        }
        this.cdr.detectChanges();
      },
    });
  }

  handleRevert(row: any): void {
    this.currentRevertId = row.id;
    this.revertDetails = [
      { label: 'Requisition No', value: row.requisitionNo || '-' },
      { label: 'Staff Name', value: row.staffName || '-' },
      { label: 'Type', value: row.requisitionType || '-' },
      { label: 'Status', value: row.status || '-' },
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
      `${environment.apiBaseUrl}/api/StaffRequisition/RevertStaffReqSlip?id=${this.currentRevertId}`,
      {}
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          this.revertStatus = 'success';
          this.revertMessage = res.message || 'Reverted successfully.';
          setTimeout(() => this.loadPendingList(), 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = res?.message || 'Failed to revert.';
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

  handleCustomAction(event: { action: string; row: any }): void {
    switch (event.action) {
      case 'approve': this.handleApprove(event.row); break;
      case 'revert': this.handleRevert(event.row); break;
      case 'delete': this.handleDelete(event.row); break;
      default: console.warn('Unknown action:', event.action);
    }
  }

  // ─── Alert ────────────────────────────────────────────────────────────────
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

  // ─── Helpers ──────────────────────────────────────────────────────────────
  formatDate(val: string): string {
    if (!val) return '-';
    return val.split('T')[0];
  }
}
