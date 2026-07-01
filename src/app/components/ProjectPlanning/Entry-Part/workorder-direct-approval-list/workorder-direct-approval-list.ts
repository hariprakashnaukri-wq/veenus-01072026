import {
  ChangeDetectorRef, Component, DOCUMENT, Inject, OnInit, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import {
  ActionButton, DataTableComponent, TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent, SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { WorkorderDirectApproveService } from './workorder-direct-approve.service';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-workorder-direct-approve',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
    FilterPipe,
  ],
  templateUrl: './workorder-direct-approval-list.html',
})
export class WorkorderDirectApprovalList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Work Order Approval',
    redirectURL: '/workorder-direct-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Tab ───────────────────────────────────────────────────────────────────
  activeTab: 'pending' | 'approved' = 'pending';


  // ─── Columns ───────────────────────────────────────────────────────────────
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workOrderNo', label: 'Entry No' },
    { key: 'entryDate', label: 'Date' },
    { key: 'entryTypeName', label: 'Entry Type' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub Contractor' },
    // { key: 'workOrderAmount', label: 'Work Order Amt', type: 'currency', align: 'right' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    // { key: 'workStatus', label: 'Work Status' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifyName', label: 'Verified By' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workOrderNo', label: 'Entry No' },
    { key: 'entryDate', label: 'Date' },
    { key: 'entryTypeName', label: 'Entry Type' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub Contractor' },
    // { key: 'workOrderAmount', label: 'Work Order Amt', type: 'currency', align: 'right' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    // { key: 'workStatus', label: 'Work Status' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifyName', label: 'Verified By' },
    { key: 'approveName', label: 'Approved By' },
  ];

  // ─── Actions ───────────────────────────────────────────────────────────────
  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this work order',
    },
  ];

  approvedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert approval',
    },
  ];

  // ─── Column totals ─────────────────────────────────────────────────────────
  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data?.length) return {};
    return {
      workOrderAmount: data.reduce((s, r) => s + (r.workOrderAmount || 0), 0),
      netAmount: data.reduce((s, r) => s + (r.netAmount || 0), 0),
    };
  }

  // ─── Data ──────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  approvedData: any[] = [];

  // ─── Loading / Error ───────────────────────────────────────────────────────
  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  // ─── Filter state ──────────────────────────────────────────────────────────
  fromDate = this.getSevenDaysAgo();
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText = '';
  projectDropdownOpen = false;

  filterSubcontractorId: number | null = null;
  filterSubcontractorName = '';
  subcontractors: { value: string; label: string }[] = [];
  subcontractorSearchText = '';
  subcontractorDropdownOpen = false;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Revert modal ──────────────────────────────────────────────────────────
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;
  private currentRevertRaw: any = null;

  constructor(
    private service: WorkorderDirectApproveService,
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(DOCUMENT) private document: Document,
  ) { }


  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
  }

  // ─── Date helpers ──────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  // ─── Label helpers ─────────────────────────────────────────────────────────
  getWorkStatusLabel(val: string): string {
    const map: Record<string, string> = { C: 'Completed', P: 'Pending', IP: 'In Progress' };
    return map[val] || val || '-';
  }

  // ─── Dropdowns ─────────────────────────────────────────────────────────────
  fetchProjects(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    ).subscribe({
      next: (res) => {
        if (res?.result) {
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(), label: p.projectName,
          }));
        }
      },
      error: (err) => console.error('Error fetching projects:', err),
    });
  }

  fetchSubcontractors(projectId: number = 0): void {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.result) {
          this.subcontractors = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.subcontractorName || s.subContractorName || s.name || '',
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching subcontractors:', err),
    });
  }


  setupDropdownClickListener(): void {
    document.addEventListener('click', () => {
      if (this.projectDropdownOpen || this.subcontractorDropdownOpen) {
        this.projectDropdownOpen = false;
        this.subcontractorDropdownOpen = false;
        this.cdr.detectChanges();
      }
    });
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  onSearch(): void { this.loadApprovedList(); }

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.subcontractorDropdownOpen = false;
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const found = this.projects.find((p) => p.label === label);
    this.filterProjectName = label;
    this.filterProjectId = found ? Number(found.value) : null;
    this.projectDropdownOpen = false;

    // Reset subcontractor selection and reload by project
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractorSearchText = '';

    if (this.filterProjectId) {
      this.fetchSubcontractors(this.filterProjectId);
    } else {
      this.fetchSubcontractors();
    }
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;

    // Reset subcontractor too
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractorSearchText = '';
    this.fetchSubcontractors();   // reload all
  }

  toggleSubcontractorDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.projectDropdownOpen = false;
    this.subcontractorDropdownOpen = !this.subcontractorDropdownOpen;
  }

  selectSubcontractor(label: string): void {
    const found = this.subcontractors.find((s) => s.label === label);
    this.filterSubcontractorName = label;
    this.filterSubcontractorId = found ? Number(found.value) : null;
    this.subcontractorDropdownOpen = false;
  }

  clearSubcontractorSelection(): void {
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractorDropdownOpen = false;
  }

  // ─── Tab ───────────────────────────────────────────────────────────────────
  switchTab(tab: 'pending' | 'approved'): void { this.activeTab = tab; }

  // ─── Load data ─────────────────────────────────────────────────────────────
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.service.getPendingApprovalList().subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.pendingData = res.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            workOrderNo: item.workOrderNo || '-',
            entryDate: this.formatDate(item.entryDate),
            entryType: item.entryType || '-',
            entryTypeName: item.entryTypeName || '-',
            projectName: item.projectName || '-',
            siteName: item.siteName || '-',
            subContractorName: item.subContractorName || '-',
            workOrderAmount: item.workOrderAmount ?? 0,
            netAmount: item.netAmount ?? 0,
            workStatus: this.getWorkStatusLabel(item.workStatus),
            createdName: item.createdName || '-',
            verifyName: item.verifyName || '-',
            verifyStatus: item.verifyStatus || 'N',
            _raw: item,
          }));
        } else {
          this.errorPending = 'Invalid response format.';
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorPending = err?.error?.message || 'Failed to load pending approvals.';
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }


  handlePrint(item: any): void {

    if (item?.entryType === 'B') {


      const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';
      const urlTree = this.router.createUrlTree(['/workorder-print'], {
        queryParams: { id: item.id, entryType: 'B', fromPage: 'workorder-boq-list' }
      });
      const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
      window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
    } else {
      const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';
      const urlTree = this.router.createUrlTree(['/workorder-direct-print'], {
        queryParams: { id: item.id, entryType: 'B', fromPage: 'workorder-boq-list' }
      });
      const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
      window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
    }

  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;
    this.approvedData = [];

    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllSubcontractWorkOrderApproveData`;

    const params = {
      fromDate: this.fromDate,
      toDate: this.toDate,
      projectId: this.filterProjectId ?? 0,
      subcontractorId: this.filterSubcontractorId ?? 0
    };

    this.http.get<any>(url, { params }).subscribe({
      next: (res) => {
        this.loadingApproved = false;

        if (!res?.success || !Array.isArray(res.result)) {
          this.errorApproved = res?.message || 'No approved records found.';
          this.cdr.detectChanges();
          return;
        }

        this.approvedData = res.result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          workOrderNo: item.workOrderNo || '-',
          entryDate: this.formatDate(item.entryDate),
          entryType: item.entryType || '-',
          entryTypeName: item.entryTypeName || item.entryType || '-',   // ← Added
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          subContractorName: item.subContractorName || '-',
          workOrderAmount: item.workOrderAmount ?? 0,
          netAmount: item.netAmount ?? 0,
          workStatus: this.getWorkStatusLabel(item.workStatus),
          createdName: item.createdName || '-',
          verifyName: item.verifyName || '-',
          approveName: item.approveName || '-',
          verifyStatus: item.verifyStatus || 'N',   // Keep raw value for future use
          _raw: item,
        }));

        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingApproved = false;
        this.errorApproved = err?.error?.message || 'Failed to load approved list.';
        this.cdr.detectChanges();
      }
    });
  }

  // ─── Action handlers ───────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'approve': this.handleApprove(row); break;
      case 'revert': this.handleRevert(row); break;
      default: console.warn('Unknown action:', action);
    }
  }

  // handleView(item: any): void {
  //   console.log('View item:', item);
  //   this.router.navigate(['/workorder-direct'], {
  //     queryParams: { id: item.id, mode: 'view', fromPage: 'workorder-direct-approval-list' },
  //   });
  // }

  handleView(item: any): void {
    console.log('View item:', item);

    if (item.entryType === 'B') {

      this.router.navigate(['/workorder-boq'], {
        queryParams: { id: item.id, mode: 'view', fromPage: 'workorder-direct-approval-list' },
      });
    } else if (item.entryType === 'D') {

      this.router.navigate(['/workorder-direct'], {
        queryParams: { id: item.id, mode: 'view', fromPage: 'workorder-direct-approval-list' },
      });
    }

  }

  handleApprove(item: any): void {

    if (item.entryType === 'B') {

      this.router.navigate(['/workorder-boq'], {
        queryParams: { id: item.id, mode: 'approve', fromPage: 'workorder-direct-approval-list' },
      });
    } else if (item.entryType === 'D') {

      this.router.navigate(['/workorder-direct'], {
        queryParams: {
          id: item.id,
          mode: 'approve',
          fromPage: 'workorder-direct-approval-list'
        },
      });
    }
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id;
    this.currentRevertRaw = item._raw;
    this.revertDetails = [
      { label: 'Work Order No', value: item.workOrderNo || '-' },
      { label: 'Project', value: item.projectName || '-' },
      { label: 'Site', value: item.siteName || '-' },
      { label: 'Sub Contractor', value: item.subContractorName || '-' },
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
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/RevertWorkOrderData?id=${this.currentRevertId}`,
      {}
    ).subscribe({
      next: (res) => {
        if (res?.success !== false) {
          this.revertStatus = 'success';
          this.revertMessage = res?.message;
          setTimeout(() => {
            this.loadApprovedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = res?.result || res?.message || 'Failed to revert approval.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.revertStatus = 'error';
        this.revertMessage = err?.error?.result || err?.error?.message || 'Failed to revert approval.';
        this.cdr.detectChanges();
      },
    });
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.currentRevertId = null;
    this.currentRevertRaw = null;
    this.revertDetails = [];
    this.cdr.detectChanges();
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
