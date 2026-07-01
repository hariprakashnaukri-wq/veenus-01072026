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
import { SiteRequestVerificationListService } from './site-request-verification-list.service';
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

@Component({
  selector: 'app-site-request-verification-list',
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
  templateUrl: './site-request-verification-list.component.html',
})
export class SiteRequestVerificationListComponent implements OnInit {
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
    breadcrumbSuffix: 'Site Request Verification List',
    redirectURL: '/site-request-issue-slip',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Tabs ─────────────────────────────────────────────────────────────────
  activeTab: 'pending' | 'verified' = 'pending';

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
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '80px' },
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
  ];

  verifiedColumns: TableColumn[] = [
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

  // ─── Actions ──────────────────────────────────────────────────────────────
  pendingCustomActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this request',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this request',
    },
  ];

  verifiedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert verification',
    },
  ];

  // ─── Data ─────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  verifiedData: any[] = [];

  loadingPending: boolean = false;
  loadingVerified: boolean = false;
  errorPending: string | null = null;
  errorVerified: string | null = null;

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
    private service: SiteRequestVerificationListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadPendingList();
    this.loadVerifiedList();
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

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  onSearch(): void {
    this.loadVerifiedList();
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

    this.service.getTobeVerified().subscribe({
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
          }));
        } else {
          this.pendingData = [];
          this.errorPending = 'No pending verifications found.';
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorPending = err?.error?.message || 'Failed to load pending verifications.';
        this.pendingData = [];
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadVerifiedList(): void {
    this.loadingVerified = true;
    this.errorVerified = null;

    this.service.getVerifiedWithFilters(this.fromDate, this.toDate, this.filterProjectId).subscribe({
      next: (response: any) => {
        if (response?.success && Array.isArray(response.result)) {
          this.verifiedData = response.result.map((item: any, index: number) => ({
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
          this.verifiedData = [];
          this.errorVerified = 'No verified records found.';
        }
        this.loadingVerified = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorVerified = err?.error?.message || 'Failed to load verified list.';
        this.verifiedData = [];
        this.loadingVerified = false;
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
          ...(this.activeTab === 'verified' ? [{ label: 'VERIFIED BY', value: data.verifyName || '-' }] : []),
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
      case 'verify':
        this.handleVerify(row);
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

  handleVerify(item: any): void {
    this.router.navigate(['/site-request-issue-slip'], {
      queryParams: { id: item.id, mode: 'verify' },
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

    this.service.revertVerification(this.currentRevertId).subscribe({
      next: (response) => {
        if (response?.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Verification reverted successfully';
          setTimeout(() => {
            this.loadVerifiedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || response?.message || 'Failed to revert verification';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.revertStatus = 'error';
        this.revertMessage =
          err?.error?.result || err?.error?.message || 'Failed to revert verification';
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
    return this.activeTab === 'pending' ? this.pendingData : this.verifiedData;
  }

  get currentColumns(): TableColumn[] {
    return this.activeTab === 'pending' ? this.pendingColumns : this.verifiedColumns;
  }

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingVerified;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorVerified;
  }

  get currentCustomActions(): ActionButton[] {
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.verifiedCustomActions;
  }
}
