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
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { environment } from '../../../../../environment/environment';
import { FilterPipe } from '../../../../pipes/filter.pipe';

@Component({
  selector: 'app-subcontractor-stage-wise-approval-list',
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
  templateUrl: './subcontractor-stage-bill-approval-list.html',
})
export class SubcontractorStageBillApprovalListComponent implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Alert modal
  showAlertModal = false;
  alertModalMessage = '';

  // Revert modal
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  // Container config
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Stage Wise Bill Approval List',
    redirectURL: '/subcontractor-stage-bill-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Tab management
  activeTab: 'pending' | 'approved' = 'pending';

  // ─── Columns ─────────────────────────────────────────────────────────────────

  pendingColumns: TableColumn[] = [
    { key: 'sno',                        label: 'S.No' },
    { key: 'workNo',                     label: 'Work No' },
    { key: 'workDate',                   label: 'Work Date' },
    { key: 'projectName',                label: 'Project Name' },
    { key: 'siteName',                   label: 'Site Name' },
    { key: 'subcontractName',            label: 'Sub Contractor' },
    { key: 'rateFixingMainCategoryName', label: 'Category' },
    { key: 'preparedBy',                 label: 'Prepared By' },
    { key: 'netAmount',                  label: 'Net Amount',     type: 'currency', align: 'right' },
    { key: 'netPayAmount',               label: 'Net Pay Amount', type: 'currency', align: 'right' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno',             label: 'S.No' },
    { key: 'workNo',          label: 'Work No' },
    { key: 'workDate',        label: 'Work Date' },
    { key: 'fromDate',        label: 'From Date' },
    { key: 'toDate',          label: 'To Date' },
    { key: 'billNo',          label: 'Bill No' },
    { key: 'projectName',     label: 'Project Name' },
    { key: 'siteName',        label: 'Site Name' },
    { key: 'subcontractName', label: 'Sub Contractor' },
    { key: 'netPayAmount',    label: 'Net Pay Amount', type: 'currency', align: 'right' },
    { key: 'preparedBy',      label: 'Prepared By' },
  ];

  // ─── Actions ─────────────────────────────────────────────────────────────────

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this bill',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this bill',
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

  // ─── Column Totals ────────────────────────────────────────────────────────────

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data?.length) return {};
    return {
      netAmount:    data.reduce((sum, row) => sum + (row.netAmount    || 0), 0),
      netPayAmount: data.reduce((sum, row) => sum + (row.netPayAmount || 0), 0),
    };
  }

  // ─── Data ────────────────────────────────────────────────────────────────────

  pendingData:  any[] = [];
  approvedData: any[] = [];

  loadingPending  = false;
  loadingApproved = false;
  errorPending:  string | null = null;
  errorApproved: string | null = null;

  // ─── Filter (Approved) ────────────────────────────────────────────────────────

  fromDate = this.getSevenDaysAgo();
  toDate   = this.getCurrentDate();
  maxDate  = this.getCurrentDate();

  filterProjectId:      number | null = null;
  filterProjectName     = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText     = '';
  projectDropdownOpen   = false;

  filterSubcontractorId:   number | null = null;
  filterSubcontractorName  = '';
  subcontractors: { value: string; label: string }[] = [];
  subcontractorSearchText  = '';
  subcontractorDropdownOpen = false;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.fetchSubcontractors();
    this.setupDropdownClickListener();
  }

  // ─── Date Helpers ────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Dropdown Helpers ────────────────────────────────────────────────────────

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

  fetchSubcontractors(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.subcontractors = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.subcontractName ?? s.subContractorName ?? s.name ?? '',
          }));
        }
      },
      error: (err) => console.error('Error fetching subcontractors:', err),
    });
  }

  setupDropdownClickListener(): void {
    document.addEventListener('click', () => {
      if (this.projectDropdownOpen || this.subcontractorDropdownOpen) {
        this.projectDropdownOpen      = false;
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
    this.filterProjectId   = found ? Number(found.value) : null;
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.filterProjectId   = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
  }

  toggleSubcontractorDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.projectDropdownOpen = false;
    this.subcontractorDropdownOpen = !this.subcontractorDropdownOpen;
  }

  selectSubcontractor(label: string): void {
    const found = this.subcontractors.find((s) => s.label === label);
    this.filterSubcontractorName = label;
    this.filterSubcontractorId   = found ? Number(found.value) : null;
    this.subcontractorDropdownOpen = false;
  }

  clearSubcontractorSelection(): void {
    this.filterSubcontractorId   = null;
    this.filterSubcontractorName = '';
    this.subcontractorDropdownOpen = false;
  }

  // ─── Tab ─────────────────────────────────────────────────────────────────────

  switchTab(tab: 'pending' | 'approved'): void { this.activeTab = tab; }

  // ─── Load Data ───────────────────────────────────────────────────────────────

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending   = null;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetToBeApprovedSubcontractorWorkQtyStageWiseBill`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.pendingData = res.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            id:  item.id,
          }));
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending approvals');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading pending approvals:', err);
        this.errorPending   = 'Failed to load pending approvals';
        this.loadingPending = false;
        this.toastService.error('Error loading pending approvals');
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved   = null;

    const projectId       = this.filterProjectId       ?? 0;
    const subcontractorId = this.filterSubcontractorId ?? 0;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetSubcontractorStageBillApprovedList?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${projectId}&subcontractorId=${subcontractorId}`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.approvedData = res.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
          }));
        } else {
          this.errorApproved = 'Invalid response format';
          this.toastService.error('Failed to load approved list');
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading approved list:', err);
        this.errorApproved   = 'Failed to load approved list';
        this.loadingApproved = false;
        this.toastService.error('Error loading approved list');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Action Handlers ─────────────────────────────────────────────────────────

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view':    this.handleView(row);    break;
      case 'approve': this.handleApprove(row); break;
      case 'delete':  this.handleDelete(row);  break;
      case 'revert':  this.handleRevert(row);  break;
      default: console.warn('Unknown action:', action);
    }
  }

  handleView(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/subcontractor-stage-bill-generation'], {
      queryParams: { id, mode: 'view', fromPage: 'subcontractor-stage-bill-approval-list' },
    });
  }

  handleApprove(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/subcontractor-stage-bill-generation'], {
      queryParams: { id, mode: 'approve', fromPage: 'subcontractor-stage-bill-approval-list' },
    });
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus       = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const id = item.id ?? item.workId;
    this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/DeleteSubContractorWorkQtyStageWiseBill?id=${id}`
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus       = 'success';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => this.loadPendingList(), 2500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus       = 'error';
            this.dataTable.deleteErrorMessage = res?.result || 'Failed to delete record';
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting stage bill:', err);
        const msg = err?.error?.result || err?.error?.message || err?.message || 'Failed to delete record';
        if (this.dataTable) {
          this.dataTable.deleteStatus       = 'error';
          this.dataTable.deleteErrorMessage = msg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id ?? item.workId;
    this.revertDetails = [
      { label: 'Work No',        value: item.workNo?.trim()    || '-' },
      { label: 'Bill No',        value: item.billNo            || '-' },
      { label: 'Project',        value: item.projectName       || '-' },
      { label: 'Sub Contractor', value: item.subcontractName   || '-' },
    ];
    this.revertStatus  = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  confirmRevert(): void {
    if (!this.currentRevertId) return;

    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/RevertStageWiseBill?id=${this.currentRevertId}`,
      {}
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          this.revertStatus  = 'success';
          this.revertMessage = res?.result || 'Approval reverted successfully';
          setTimeout(() => {
            this.loadApprovedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus  = 'error';
          this.revertMessage = res?.result || 'Failed to revert approval';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error reverting approval:', err);
        this.revertStatus  = 'error';
        this.revertMessage = err?.error?.result || err?.error?.message || 'Failed to revert approval';
        this.cdr.detectChanges();
      },
    });
  }

  closeRevertModal(): void {
    this.showRevertModal  = false;
    this.revertStatus     = 'idle';
    this.revertMessage    = '';
    this.currentRevertId  = null;
    this.revertDetails    = [];
    this.cdr.detectChanges();
  }

  // ─── Computed Getters ────────────────────────────────────────────────────────

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  // ─── Alert ───────────────────────────────────────────────────────────────────

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal    = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal    = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
