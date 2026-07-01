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
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-staff-requisition-verification-pending',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './staff-requisition-slip-verification-pending.html',
})
export class StaffRequisitionVerificationPending implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ───────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Container ────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Staff Requisition Verification Pending',
    redirectURL: '/staff-requisition-verification-pending',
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
  ];

  // No revert — Verify + Delete only
  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this requisition',
    },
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
      `${environment.apiBaseUrl}/api/StaffRequisition/GetToBeVerified`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.pendingData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            requisitionNo: item.requisitionNo || '-',
            staffNo: item.staffNo || '-',
            staffName: item.staffName || '-',
            projectName: item.projectName || '-',
            entryDate: item.entryDate || '-',
            requisitionType: item.requisitionType || '-',
          }));
        } else {
          this.error = 'No pending verifications found.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load pending verifications.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  handleView(row: any): void {
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: { id: row.id, mode: 'view', fromPage: 'staff-requisition-verification-pending' },
    });
  }

  handleVerify(row: any): void {
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: { id: row.id, mode: 'verify', fromPage: 'staff-requisition-verification-pending' },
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

  handleCustomAction(event: { action: string; row: any }): void {
    switch (event.action) {
      case 'verify': this.handleVerify(event.row); break;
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
