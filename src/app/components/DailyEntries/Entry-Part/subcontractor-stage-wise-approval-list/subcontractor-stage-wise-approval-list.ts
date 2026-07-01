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
  selector: 'app-subcontractor-stage-wise-rate-fixing-approval-list',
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
  templateUrl: './subcontractor-stage-wise-approval-list.html',
})
export class SubcontractorStageWiseApprovalList implements OnInit {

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

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Stage Wise Rate Fixing Approval',
    redirectURL: '/subcontractor-stage-wise-rate-fixing-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  activeTab: 'pending' | 'approved' = 'pending';

  // ─── Columns ───────────────────────────────────────────────────────────────
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'stageRateFixNo', label: 'Entry No' },
    { key: 'stageRateFixDate', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractName', label: 'Sub Contractor' },
    { key: 'rateFixMainCategoryName', label: 'Main Category' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'createName', label: 'Prepared By' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'stageRateFixNo', label: 'Entry No' },
    { key: 'stageRateFixDate', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractName', label: 'Sub Contractor' },
    { key: 'rateFixMainCategoryName', label: 'Main Category' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'createName', label: 'Prepared By' },
  ];

  // ─── Actions ───────────────────────────────────────────────────────────────
  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this record',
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

  // ─── Data ──────────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  approvedData: any[] = [];

  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  // ─── Filters ───────────────────────────────────────────────────────────────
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

  // ─── Computed ──────────────────────────────────────────────────────────────
  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data || data.length === 0) return {};
    return {
      netAmount: data.reduce((sum, row) => sum + (row.netAmount || 0), 0),
    };
  }

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
  }

  // ─── Date Helpers ──────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  // ─── Dropdown Helpers ──────────────────────────────────────────────────────
  fetchProjects(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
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

  fetchSubcontractors(projectId: number): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`)
      .subscribe({
        next: (res) => {
          this.subcontractors = res?.result
            ? res.result.map((s: any) => ({ value: s.id.toString(), label: s.subcontractorName }))
            : [];
          this.cdr.detectChanges();
        },
        error: () => { this.subcontractors = []; },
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
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractors = [];
    if (this.filterProjectId) this.fetchSubcontractors(this.filterProjectId);
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractors = [];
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

  // ─── Load Data ─────────────────────────────────────────────────────────────
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetSubContractorStageWiseRateToBeApproved`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.pendingData = res.result.map((item: any, index: number) => ({
              ...item,
              sno: index + 1,
              id: item.StageRateFixId,
              stageRateFixNo: item.StageRateFixNo,
              stageRateFixDate: item.StageRateFixDate,
              projectName: item.ProjectName,
              siteName: item.SiteName,
              subcontractName: item.SubcontractName,
              rateFixMainCategoryName: item.RateFixMainCategoryName,
              netAmount: item.NetAmount,
              createName: item.CreateName,
            }));
          } else {
            this.errorPending = 'No data found';
          }
          this.loadingPending = false;
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error loading pending:', err);
          this.errorPending = 'Failed to load pending approvals';
          this.toastService.error('Error loading pending approvals');
          this.loadingPending = false;
          this.cdr.detectChanges();
        },
      });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    const projectId = this.filterProjectId ?? 0;
    const subcontractorId = this.filterSubcontractorId ?? 0;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetSubContractorStageWiseRateApprovedLst?projectId=${projectId}&subcontractorId=${subcontractorId}&fromDate=${this.fromDate}&toDate=${this.toDate}`
      )
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.approvedData = res.result.map((item: any, index: number) => ({
              ...item,
              sno: index + 1,
              id: item.StageRateFixId ?? item.id,
              stageRateFixNo: item.StageRateFixNo ?? item.stageRateFixNo,
              stageRateFixDate: item.StageRateFixDate ?? item.stageRateFixDate,
              projectName: item.ProjectName ?? item.projectName,
              siteName: item.SiteName ?? item.siteName,
              subcontractName: item.SubcontractName ?? item.subcontractName,
              rateFixMainCategoryName: item.RateFixMainCategoryName ?? item.rateFixMainCategoryName,
              netAmount: item.NetAmount ?? item.netAmount,
              createName: item.CreateName ?? item.createName,
            }));
          } else {
            this.approvedData = [];
          }
          this.loadingApproved = false;
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error loading approved:', err);
          this.errorApproved = 'Failed to load approved list';
          this.toastService.error('Error loading approved list');
          this.loadingApproved = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Action Handlers ───────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view': this.handleView(row); break;
      case 'approve': this.handleApprove(row); break;
      case 'revert': this.handleRevert(row); break;
      default: console.warn('Unknown action:', action);
    }
  }

  handleView(item: any): void {
    const id = item.id ?? item.StageRateFixId;
    this.router.navigate(['/subcontractor-stage-wise-rate-fixing'], {
      queryParams: { id, mode: 'view',from:'subcontractor-stage-wise-approval-list' },
    });
  }

  handleApprove(item: any): void {
    const id = item.id ?? item.StageRateFixId;
    this.router.navigate(['/subcontractor-stage-wise-rate-fixing'], {
      queryParams: { id, mode: 'approve',from:'subcontractor-stage-wise-approval-list' },
    });
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id ?? item.StageRateFixId;
    this.revertDetails = [
      { label: 'Entry No', value: item.stageRateFixNo || '-' },
      { label: 'Date', value: item.stageRateFixDate || '-' },
      { label: 'Project', value: item.projectName || '-' },
      { label: 'Sub Contractor', value: item.subcontractName || '-' },
      { label: 'Main Category', value: item.rateFixMainCategoryName || '-' },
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

    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/RevertSubContractorStageWiseRate?id=${this.currentRevertId}`,
        {}
      )
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.revertStatus = 'success';
            this.revertMessage = res?.message || 'Reverted successfully';
            setTimeout(() => {
              this.loadApprovedList();
              this.loadPendingList();
            }, 2500);
          } else {
            this.revertStatus = 'error';
            this.revertMessage = res?.result || 'Failed to revert';
          }
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          this.revertStatus = 'error';
          this.revertMessage = err?.error?.result || err?.error?.message || 'Failed to revert';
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
