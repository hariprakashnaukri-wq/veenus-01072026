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
import { SiteRequestApprovalListService } from './site-request-approval-list.service';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../../environment/environment';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { ExportColumn, ExportService } from '../../../../services/form/export.service';

@Component({
  selector: 'app-site-request-approval-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    ViewModalComponent,
    RevertModalComponent,
    AlertModalComponent,
    FilterPipe,
  ],
  templateUrl: './site-request-approval-list.component.html',
})
export class SiteRequestApprovalListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Revert Modal ─────────────────────────────────────────────────────────
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;

  // ─── View Modal ───────────────────────────────────────────────────────────
  selectedRowForView: any = null;
  viewModalOpen = false;
  loadingViewData = false;
  viewModalFirstRowConfig: FirstRowField[] = [];

  // ─── Alert Modal ──────────────────────────────────────────────────────────
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // ─── Container Config ─────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Site Request Approval List',
    redirectURL: '/site-request-issue-slip',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Tabs ─────────────────────────────────────────────────────────────────
  activeTab: 'pending' | 'approved' = 'pending';

  // ─── Materials Table Config (View Modal) ──────────────────────────────────
  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    width: 'max-w-7xl',
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '80px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '140px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'qty', label: 'App Qty', type: 'number', align: 'right', width: '80px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '120px' },
    ] as any,
  };

  // ─── Columns ──────────────────────────────────────────────────────────────
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Date' },
    { key: 'reqdueDate', label: 'Req Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Request Type' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifyName', label: 'Verified By' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Date' },
    { key: 'reqdueDate', label: 'Req Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Request Type' },
    { key: 'createdName', label: 'Prepared By' },
    // { key: 'verifyDate', label: 'Verify Date' },
    // { key: 'verifyName', label: 'Verified By' },
    // { key: 'approveDate', label: 'Approval Date' },
    // { key: 'approvedByName', label: 'Approved By' },
  ];

  // ─── Actions ──────────────────────────────────────────────────────────────
  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this request',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this request',
    },
  ];

  approvedCustomActions: ActionButton[] = [
    // {
    //   type: 'print',
    //   label: 'Print',
    //   icon: 'print',
    //   colorClass: 'text-blue-600 hover:bg-blue-50',
    //   tooltip: 'Print this request',
    // },
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert approval',
    },
  ];

  // ─── Data ─────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  approvedData: any[] = [];

  loadingPending: boolean = false;
  loadingApproved: boolean = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  // ─── Filters ──────────────────────────────────────────────────────────────
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  constructor(
    private http: HttpClient,
    private service: SiteRequestApprovalListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
  ) {}

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
  }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (response) => {
        if (response?.result) {
          this.projects = response.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
      },
      error: (err) => console.error('Error fetching projects:', err),
    });
  }

  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectLabel: string): void {
    const found = this.projects.find((p) => p.label === projectLabel);
    this.filterProjectName = projectLabel;
    this.filterProjectId = found ? Number(found.value) : null;
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
  }

  setupDropdownClickListener(): void {
    document.addEventListener('click', () => {
      if (this.projectDropdownOpen) {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.service.getTobeApproved().subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: (item.reqOrdNo || '').trim(),
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            requestType: this.getRequestTypeLabel(item.requestType),
            createdName: item.createdName || '-',
            verifyName: item.verifyName || '-',
          }));
        } else {
          this.pendingData = [];
          this.errorPending = 'No pending approvals found.';
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorPending = err?.error?.message || 'Failed to load pending approvals.';
        this.pendingData = [];
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    this.service.getApprovedWithFilters(this.fromDate, this.toDate, this.filterProjectId).subscribe({
      next: (response: any) => {
        if (response?.success && Array.isArray(response.result)) {
          this.approvedData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: (item.reqOrdNo || '').trim(),
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            requestType: this.getRequestTypeLabel(item.requestType),
            createdName: item.createdName || '-',
            verifyDate: this.formatDate(item.verifyDate),
            verifyName: item.verifyName || '-',
            approveDate: this.formatDate(item.approveDate),
            approvedByName: item.approvedName || item.preApprovedName || '-',
          }));
        } else {
          this.approvedData = [];
          this.errorApproved = 'No approved records found.';
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorApproved = err?.error?.message || 'Failed to load approved list.';
        this.approvedData = [];
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleView(item: any): void {
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/GetPreIndentByID?id=${item.id}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.showAlert(response?.message || 'Failed to load request details.');
          this.viewModalOpen = false;
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;

        this.viewModalFirstRowConfig = [
          { isConfig: true, maxFieldsInFirstRow: 4 },
          { label: 'REQ NO', value: (data.reqOrdNo || '').trim(), class: 'font-bold' },
          { label: 'REQ DATE', value: this.formatDate(data.reqOrdDate), isDate: true },
          { label: 'DUE DATE', value: this.formatDate(data.reqdueDate), isDate: true },
          { label: 'PROJECT NAME', value: data.projectName || '-', truncate: true, maxWidth: '280px', truncateLength: 80 },
          { label: 'SITE NAME', value: data.siteName || '-', truncate: true, maxWidth: '280px', truncateLength: 80 },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.requestType) },
          { label: 'PREPARED BY', value: data.createdName || '-' },
          { label: 'VERIFIED BY', value: data.verifyName || '-' },
          ...(this.activeTab === 'approved' ? [{ label: 'APPROVED BY', value: data.approvedName || data.preApprovedName || '-' }] : []),
          { label: 'REMARKS', value: data.reqRemarks || '-', truncate: true, maxWidth: '320px', truncateLength: 80 },
        ];

        const materials = (data.mMatReqMasLink || []).map((m: any) => ({
          materialName: m.materialName || '-',
          scaleName: m.scaleName || '-',
          reqDescription: m.reqDescription || '-',
          stockQty: m.stockQty ?? '-',
          reqQty: Number(m.reqQty) || 0,
          qty: Number(m.qty) || 0,
          remarks: m.remarks || '',
        }));

        this.selectedRowForView = { ...data, mMatReqMasLink: materials };
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.showAlert(err?.error?.message || 'Failed to load request details.');
        this.viewModalOpen = false;
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      case 'print':
        this.handlePrint(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  handleApprove(item: any): void {
    this.router.navigate(['/site-request-issue-slip'], {
      queryParams: { id: item.id, mode: 'approve' },
    });
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.service.deletePreIndent(item.id).subscribe({
      next: (response: any) => {
        if (response?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => this.loadPendingList(), 2500);
        } else {
          const errorMessage = response?.message || response?.result || 'Failed to delete request';
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        const errorMessage =
          err?.error?.result || err?.error?.message || err?.message || 'Failed to delete request';
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }
        this.cdr.detectChanges();
      },
    });
  }

  handlePrint(item: any): void {
    const printColumns: ExportColumn[] = [
      { key: 'reqOrdNo', label: 'REQ NO', selected: true },
      { key: 'reqOrdDate', label: 'REQ DATE', selected: true },
      { key: 'reqdueDate', label: 'REQ DUE DATE', selected: true },
      { key: 'projectName', label: 'PROJECT NAME', selected: true },
      { key: 'siteName', label: 'SITE NAME', selected: true },
      { key: 'requestType', label: 'REQUEST TYPE', selected: true },
      { key: 'createdName', label: 'PREPARED BY', selected: true },
      { key: 'verifyDate', label: 'VERIFY DATE', selected: true },
      { key: 'verifyName', label: 'VERIFIED BY', selected: true },
      { key: 'approveDate', label: 'APPROVAL DATE', selected: true },
      { key: 'approvedByName', label: 'APPROVED BY', selected: true },
    ];

    this.exportService.printTable([item], printColumns, {
      filename: `Site Request Approval - ${item.reqOrdNo}`,
    });

    this.toastService.success('Print dialog opened');
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id;
    this.revertDetails = [
      { label: 'REQ NO', value: (item.reqOrdNo || '').trim() || '-' },
      { label: 'PROJECT', value: item.projectName || '-' },
      { label: 'SITE', value: item.siteName || '-' },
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

    this.service.revertApproval(this.currentRevertId).subscribe({
      next: (response) => {
        if (response?.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Approval reverted successfully';
          setTimeout(() => {
            this.loadApprovedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || response?.message || 'Failed to revert approval';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.revertStatus = 'error';
        this.revertMessage =
          err?.error?.result || err?.error?.message || 'Failed to revert approval';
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

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  getRequestTypeLabel(requestType: string | null | undefined): string {
    if (!requestType) return 'N/A';
    const key = requestType.trim().toUpperCase();
    const types: Record<string, string> = {
      PO: 'General Items',
      CP: 'Asset Materials',
      G: 'General Items',
      T: 'Transfer',
    };
    return types[key] || requestType.trim() || 'N/A';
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

  get currentData(): any[] {
    return this.activeTab === 'pending' ? this.pendingData : this.approvedData;
  }

  get currentColumns(): TableColumn[] {
    return this.activeTab === 'pending' ? this.pendingColumns : this.approvedColumns;
  }

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  get currentCustomActions(): ActionButton[] {
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.approvedCustomActions;
  }
}
