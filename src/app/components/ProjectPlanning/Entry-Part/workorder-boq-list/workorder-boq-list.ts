import {
  ChangeDetectorRef, Component, Inject,
  OnInit, PLATFORM_ID, ViewChild
} from '@angular/core';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';

import { environment } from '../../../../../environment/environment';
import {
  DataTableComponent, TableColumn
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import {
  FirstRowField, TableConfig, ViewModalComponent
} from '../../../../shared/form/modal/view-modal/view-modal';
import { MailConfirmModalComponent } from '../../../../shared/form/modal/mail-modal/mail-confirm-modal';


@Component({
  selector: 'app-subcontractor-work-order-direct-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
    ViewModalComponent,
    MailConfirmModalComponent,
  ],
  templateUrl: './workorder-boq-list.html',
})
export class WorkorderBoqList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Work Order Boq List',
    redirectURL: '/workorder-boq',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // ─── Table columns ─────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'workOrderNo', label: 'WORK ORDER NO' },
    { key: 'entryDate', label: 'DATE' },
    { key: 'projectName', label: 'PROJECT NAME' },
    { key: 'siteName', label: 'SITE NAME' },
    { key: 'subContractorName', label: 'SUB CONTRACTOR' },
    // { key: 'workOrderAmount', label: 'WORK ORDER AMT', type: 'currency', align: 'right' },
    { key: 'netAmount', label: 'NET AMOUNT', type: 'currency', align: 'right' },
    { key: 'status', label: 'STATUS' },
  ];


  columnTotals: { [key: string]: number } = {};

  // ─── View modal ────────────────────────────────────────────────────────────
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  detailTableConfig: TableConfig = {
    dataKey: 'subcontractWorkOrderDetlink',
    showSerialNumber: true,
    showTotal: true,
    columns: [
      { key: 'boqCode', label: 'BOQ Code', type: 'text', align: 'left', width: '100px' },
      { key: 'itemDescription', label: 'Item Description', type: 'text', align: 'left', width: '220px' },
      { key: 'unit', label: 'Unit', type: 'text', align: 'left', width: '80px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '90px', showSum: false },
      { key: 'rate', label: 'Rate', type: 'number', align: 'right', width: '110px', showSum: false },
      { key: 'amount', label: 'Amount', type: 'number', align: 'right', width: '130px', showSum: true },
    ],
  };

  // ─── Filter state ──────────────────────────────────────────────────────────
  fromDate = this.getDateBeforeDays(7);
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  projectDropdownOpen = false;
  projectSearchText = '';
  projects: { value: string; label: string }[] = [];
  private originalProjects: any[] = [];
  attendanceFilter = { projectId: null as number | null, projectName: '' };

  // ─── List data ─────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error = '';

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Mail ──────────────────────────────────────────────────────────────────
  isMailModalOpen = false;
  mailStatus: 'idle' | 'sending' | 'success' | 'error' = 'idle';
  mailErrorMessage = '';
  pendingMailItem: any = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadList();
      this.setupDropdownClickListener();
    }
  }

  // ─── Date helpers ──────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  // ─── Projects ──────────────────────────────────────────────────────────────
  fetchProjects(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    ).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => console.error('Failed to load projects:', err),
    });
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const project = this.originalProjects.find((p) => p.projectName.trim() === label.trim());
    if (project) {
      this.attendanceFilter.projectId = project.id;
      this.attendanceFilter.projectName = label;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.attendanceFilter.projectId = null;
    this.attendanceFilter.projectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }



  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required.');
      return false;
    }
    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date.');
      return false;
    }
    return true;
  }


  // ─── Search / Load ─────────────────────────────────────────────────────────
  onSearch(): void {
    if (!this.validateDateRange()) return;
    this.loadList();
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllWorkOrderCreationBoQ`;

    // Build query parameters
    const params: any = {
      fromDate: this.fromDate,
      toDate: this.toDate
    };

    // Add projectId only if selected
    if (this.attendanceFilter.projectId) {
      params.projectId = this.attendanceFilter.projectId;
    }

    this.http.get<any>(url, { params }).subscribe({
      next: (res) => {
        this.loading = false;

        if (!res?.success || !Array.isArray(res?.result)) {
          this.listData = [];
          this.cdr.detectChanges();
          return;
        }

        this.listData = res.result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          workOrderNo: item.workOrderNo || '-',
          entryDate: this.formatDate(item.entryDate),
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          subContractorName: item.subContractorName || '-',
          workOrderAmount: item.workOrderAmount ?? 0,
          netAmount: item.netAmount ?? 0,
          workStatus: this.getWorkStatusLabel(item.workStatus),
          active: item.active === 'Y' ? 'Active' : 'Inactive',
          verifyStatus: this.getVerifyLabel(item.verifyStatus),
          approveStatus: this.getApproveLabel(item.approveStatus),
          status: this.getCombinedStatus(item.verifyStatus, item.approveStatus),
        }));

        // Calculate column totals
        this.columnTotals = {
          workOrderAmount: this.listData.reduce((sum, row) => sum + (row.workOrderAmount || 0), 0),
          netAmount: this.listData.reduce((sum, row) => sum + (row.netAmount || 0), 0),
        };

        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to load work order list.';
        this.listData = [];
        this.cdr.detectChanges();
      }
    });
  }


  // ─── Label helpers ─────────────────────────────────────────────────────────
  getCombinedStatus(verifyStatus: string, approveStatus: string): string {
    const v = (verifyStatus || '').trim().toUpperCase();
    const a = (approveStatus || '').trim().toUpperCase();
    if (v === 'Y' && a === 'Y') return 'Approved';
    if (v === 'Y') return 'Pending Approval';
    return 'Pending Verification';
  }

  getWorkStatusLabel(val: string): string {
    const map: Record<string, string> = {
      C: 'Completed',
      P: 'Pending',
      IP: 'In Progress',
      N: 'Not Started',   // ← add this
    };
    return map[val] || val || '-';
  }

  // ─── Label helpers (updated) ───────────────────────────────────────────────
  getVerifyLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Verified';
    return val;
  }

  getApproveLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Approved';
    return val;
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  // ─── Edit ──────────────────────────────────────────────────────────────────
handleEdit(item: any): void {
  if (!item?.id) return;

  const verifyStatus = (item.verifyStatus || '').toString().trim();
  const approveStatus = (item.approveStatus || '').toString().trim();


  if (approveStatus === 'Approved') {
    this.showAlert('This Work Order is already Approved. Editing is not allowed.');
    return;
  }

  if (verifyStatus === 'Verified') {
    this.showAlert('This Work Order is already Verified. Editing is not allowed.');
    return;
  }

  this.router.navigate(['/workorder-boq'], {
    queryParams: {
      id: item.id,
      mode: 'edit',
      fromPage: 'workorder-boq-list'
    },
  });
}

  // ─── View ──────────────────────────────────────────────────────────────────
  handleView(item: any): void {
    if (!item?.id) return;

    this.router.navigate(['/workorder-boq'], {
      queryParams: { id: item.id, mode: 'view', fromPage: 'workorder-boq-list' },
      state: { id: item.id, mode: 'view', fromPage: 'workorder-boq-list' },
    });
  }


  // ─── Delete ────────────────────────────────────────────────────────────────
  onDeleteConfirm(item: any): void {
    if (!item?.id) {
      this.showAlert('Invalid record ID. Cannot delete.');
      return;
    }

    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.dataTable.deleteSuccessMessage = '';
      this.cdr.detectChanges();
    }

    const deleteUrl = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/DeleteWorkOrder?id=${item.id}`;

    this.http.delete<any>(deleteUrl, {
      headers: { 'accept': '*/*' }
    }).subscribe({
      next: (res) => {
        if (this.dataTable) {
          // Check if the API returned success = true
          if (res?.success === true) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
            this.dataTable.deleteSuccessMessage = res?.message;
          }
          else {
            // API returned success: false
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message;
            this.dataTable.deleteSuccessMessage = '';
          }
        }
        this.cdr.detectChanges();

        // Only refresh list on actual success
        if (res?.success === true) {
          setTimeout(() => {
            this.loadList();
          }, 1500);
        }
      },
      error: (err) => {
        const msg = err?.error?.message
          || err?.message
          || `Failed to delete Work Order (Error ${err.status || 'Unknown'})`;

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = msg;
          this.dataTable.deleteSuccessMessage = '';
        }
        this.cdr.detectChanges();
      }
    });
  }


  handlePrint(item: any): void {
    if (item?.approveStatus !== 'Approved') {
      this.showAlert('Work Order cannot be printed until it is Approved.');
      return;
    }
    const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';
    const urlTree = this.router.createUrlTree(['/workorder-print'], {
      queryParams: { id: item.id, entryType: 'B', fromPage: 'workorder-boq-list' }
    });
    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
    window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
  }

  // ─── Mail ──────────────────────────────────────────────────────────────────
  handleMail(item: any): void {
    if (item?.approveStatus !== 'Approved') {
      this.showAlert('Work Order cannot be sent by mail until it is Approved.');
      return;
    }
    this.pendingMailItem = item;
    this.mailStatus = 'idle';
    this.mailErrorMessage = '';
    this.isMailModalOpen = true;
  }

  onMailConfirmed(): void {
    if (!this.pendingMailItem) return;
    this.mailStatus = 'sending';
    this.cdr.detectChanges();

    this.http.post<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/SendMail?id=${this.pendingMailItem.id}`, {}
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          this.mailStatus = 'success';
        } else {
          this.mailStatus = 'error';
          this.mailErrorMessage = res?.message || 'Failed to send mail.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mailStatus = 'error';
        this.mailErrorMessage = err?.error?.message || 'Failed to send mail. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  onMailCancelled(): void {
    if (this.mailStatus === 'sending') return;
    this.isMailModalOpen = false;
    this.pendingMailItem = null;
    this.mailStatus = 'idle';
    this.mailErrorMessage = '';
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────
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
