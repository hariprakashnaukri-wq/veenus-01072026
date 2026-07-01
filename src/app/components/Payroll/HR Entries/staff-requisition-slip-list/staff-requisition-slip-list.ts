import { Component, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent } from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { StaffRequisitionListService } from './staff-requisition-list.service';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";

@Component({
  selector: 'app-staff-requisition-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
    RevertModalComponent
  ],
  templateUrl: './staff-requisition-slip-list.html',
})
export class StaffRequisitionList {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Alert modal
  showAlertModal = false;
  alertModalMessage = '';

  // Add these properties
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  // Staff filter
  filterStaffId: number = 0;
  filterStaffName: string = '';
  staffList: { value: string; label: string }[] = [];
  staffSearchText: string = '';
  staffDropdownOpen: boolean = false;

  // Container config
  containerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Staff Requisition List',
    redirectURL: '/staff-requisition-slip',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // Table columns
  // columns array — replace existing
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'requisitionNo', label: 'Requisition No' },
    { key: 'entryDate', label: 'Entry Date', type: 'date' },
    { key: 'staffNo', label: 'Staff No' },
    { key: 'staffName', label: 'Staff Name' },
    { key: 'projectName', label: 'Location' },
    { key: 'requisitionType', label: 'Type' },
    { key: 'status', label: 'Status' },
    { key: 'verifyName', label: 'Verified By' },
    { key: 'approvedName', label: 'Approved By' },
  ];

  requisitionList: any[] = [];

  // Date filters
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getFutureDate(365);

  loading = false;
  error = '';

  constructor(
    private staffRequisitionListService: StaffRequisitionListService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadStaffList();
      this.loadRequisitionList();
      this.setupDropdownClickListener();
    } else {
      this.loading = false;
    }
  }

  customActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert this requisition',
    },
  ];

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
      error: () => console.error('Failed to load staff list'),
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

  // ─── Date Helpers ─────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getFutureDate(daysAhead: number): string {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  // ─── Search ───────────────────────────────────────────────────────────────

  onSearch(): void {
    if (!this.validateDateRange()) return;
    this.loadRequisitionList();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required');
      return false;
    }
    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date');
      return false;
    }
    return true;
  }

  // ─── Load Data ────────────────────────────────────────────────────────────

  loadRequisitionList(): void {
    this.loading = true;
    this.error = '';
    this.requisitionList = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;
    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    this.staffRequisitionListService
      .getAllStaffRequisitions(fromDate, toDate, this.filterStaffId)
      .subscribe({
        next: (response) => {
          if (!response?.result?.length) {
            this.requisitionList = [];
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          // Inside loadRequisitionList() map — add the missing fields
          this.requisitionList = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            requisitionNo: item.requisitionNo || '-',
            entryDate: this.formatDate(item.entryDate),
            staffNo: item.staffNo || '-',   // ← add
            staffName: item.staffName || '-',
            projectName: item.projectName || '-',
            requisitionType: item.requisitionTypeDesc || item.requisitionType || '-',
            status: item.status || '-',
            verifyName: item.verifyName || '-',   // ← add
            approvedName: item.approvedName || '-',   // ← add
            createdName: item.createdName || '-',
            verifyStatus: item.verifyStatus,
            approveStatus: item.approveStatus,
          }));

          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.error = 'Failed to load requisition list. Please try again.';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Actions ──────────────────────────────────────────────────────────────

  handleView(item: any): void {
    if (!item.id) return;
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'staff-requisition-list',
      },
    });
  }

  handleEdit(item: any): void {
    if (!item.id) return;
    this.router.navigate(['/staff-requisition-slip'], {
      queryParams: {
        id: item.id,
        mode: 'edit',
        fromPage: 'staff-requisition-list',
      },
    });
  }

  // Add these methods
  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    if (action === 'revert') this.handleRevert(row);
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id;
    this.revertDetails = [
      { label: 'Requisition No', value: item.requisitionNo || '-' },
      { label: 'Staff Name', value: item.staffName || '-' },
      { label: 'Type', value: item.requisitionType || '-' },
      { label: 'Status', value: item.status || '-' },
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

    this.http.put(
      `${environment.apiBaseUrl}/api/StaffRequisition/RevertStaffReqSlip?id=${this.currentRevertId}`,
      {}
    ).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.revertStatus = 'success';
          this.revertMessage = res.message || 'Reverted successfully';
          setTimeout(() => this.loadRequisitionList(), 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = res?.message || 'Failed to revert';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.revertStatus = 'error';
        this.revertMessage = err?.error?.message || err?.message || 'Failed to revert';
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

  onDeleteConfirm(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.staffRequisitionListService.deleteStaffRequisition(item.id).subscribe({
      next: (res: any) => {
        if (res && res.success === false) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          }
          this.cdr.detectChanges();
          return;
        }

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
          this.dataTable.deleteSuccessMessage = res?.message;
        }
        this.cdr.detectChanges();

        setTimeout(() => this.loadRequisitionList(), 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Dropdown listener ────────────────────────────────────────────────────

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.staffDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
