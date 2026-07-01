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
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-staff-requisition-approval-list',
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
  templateUrl: './staff-requisition-slip-approval-list.html',
})
export class StaffRequisitionApprovalList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Tab ──────────────────────────────────────────────────────────────────
  activeTab: 'pending' | 'approved' = 'pending';

  // ─── Alert ────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Revert Modal ─────────────────────────────────────────────────────────
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  // ─── Filter (Approved tab) ────────────────────────────────────────────────
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  filterStaffId: number = 0;
  filterStaffName: string = '';
  staffList: { value: string; label: string }[] = [];
  staffSearchText: string = '';
  staffDropdownOpen: boolean = false;

  // ─── Container ────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Staff Requisition Approval List',
    redirectURL: '/staff-requisition-approval-list',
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
    { key: 'approvedName', label: 'Approved By' },
  ];

  pendingCustomActions: ActionButton[] = [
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
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this requisition',
    },
  ];

  approvedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert this requisition',
    },
  ];

  // ─── Data ─────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  approvedData: any[] = [];

  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  get currentLoading(): boolean { return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved; }
  get currentError(): string | null { return this.activeTab === 'pending' ? this.errorPending : this.errorApproved; }
  get currentData(): any[] { return this.activeTab === 'pending' ? this.pendingData : this.approvedData; }
  get currentCustomActions(): ActionButton[] { return this.activeTab === 'pending' ? this.pendingCustomActions : this.approvedCustomActions; }

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadStaffList();
    this.loadPendingList();
    this.setupDropdownClickListener();
  }

  // ─── Tab ──────────────────────────────────────────────────────────────────
  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
    if (tab === 'approved' && !this.approvedData.length) {
      this.loadApprovedList();
    }
    this.cdr.detectChanges();
  }

  // ─── Staff Dropdown ───────────────────────────────────────────────────────
  loadStaffList(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/StaffRequisition/GetStaffDd`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.staffList = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.staffName,
          }));
        }
        this.cdr.detectChanges();
      },
    });
  }

  toggleStaffDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.staffDropdownOpen = !this.staffDropdownOpen;
  }

  selectStaff(staffName: string): void {
    const found = this.staffList.find(s => s.label === staffName);
    this.filterStaffName = staffName;
    this.filterStaffId = found ? Number(found.value) : 0;
    this.staffDropdownOpen = false;
    this.staffSearchText = '';
  }

  clearStaffSelection(): void {
    this.filterStaffId = 0;
    this.filterStaffName = '';
    this.staffDropdownOpen = false;
    this.staffSearchText = '';
  }

  onSearch(): void {
    this.loadApprovedList();
  }



  // ─── Load Data ────────────────────────────────────────────────────────────
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;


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
          this.errorPending = 'No pending approvals found.';
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorPending = 'Failed to load pending approvals.';
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    const url = `${environment.apiBaseUrl}/api/StaffRequisition/GetApprovedList` +
      `?fromDate=${this.fromDate}&toDate=${this.toDate}&StaffId=${this.filterStaffId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.approvedData = res.result.map((item: any, i: number) => this.mapRow(item, i));
        } else {
          this.errorApproved = 'No approved records found.';
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorApproved = 'Failed to load approved list.';
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  private mapRow(item: any, i: number): any {
    return {
      ...item,
      sno: i + 1,
      requisitionNo: item.requisitionNo || '-',
      entryDate: this.formatDate(item.entryDate),
      staffNo: item.staffNo || '-',
      staffName: item.staffName || '-',
      projectName: item.projectName || '-',
      requisitionType: item.requisitionTypeDesc || item.requisitionType || '-',
      status: item.status || '-',
      verifyName: item.verifyName || '-',
      approvedName: item.approvedByName || '-',
    };
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  handleView(row: any): void {
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: { id: row.id, mode: 'view', fromPage: 'staff-requisition-approval-list' },
    });
  }

  handleApprove(row: any): void {
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: { id: row.id, mode: 'approve', fromPage: 'staff-requisition-approval-list' },
    });
  }

  handleDelete(row: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.http.delete<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/DeleteStaffRequisitionSlip?id=${row.id}&InList=true`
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
          setTimeout(() => {
            this.loadPendingList();
            if (this.activeTab === 'approved') this.loadApprovedList();
          }, 2500);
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

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.staffDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
