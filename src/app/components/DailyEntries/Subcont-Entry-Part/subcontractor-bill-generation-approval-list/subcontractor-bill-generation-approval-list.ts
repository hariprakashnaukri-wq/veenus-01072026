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
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { environment } from '../../../../../environment/environment';
import { FilterPipe } from '../../../../pipes/filter.pipe';

@Component({
  selector: 'app-subcontractor-bill-generation-approval-list',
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
  templateUrl: './subcontractor-bill-generation-approval-list.html',
})
export class SubcontractorBillGenerationApprovalList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal = false;
  alertModalMessage = '';

  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  private currentRevertId: number | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Bill Generation Approval List',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  activeTab: 'pending' | 'approved' = 'pending';

  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '60px' },
    { key: 'workNo', label: 'Entry No' },
    { key: 'workDate', label: 'Date', align: 'center' },
    { key: 'fromWorkDate', label: 'From Date', align: 'center' },
    { key: 'toWorkDate', label: 'To Date', align: 'center' },
    { key: 'billNo', label: 'Bill No', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractorName', label: 'Sub-Contractor Name' },
    { key: 'preparedByName', label: 'Prepared By' },
    { key: 'netPayAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'billType', label: 'Bill Type', align: 'center' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '60px' },
    { key: 'workNo', label: 'Entry No' },
    { key: 'workDate', label: 'Date', align: 'center' },
    { key: 'billNo', label: 'Bill No', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractorName', label: 'Sub-Contractor Name' },
    { key: 'preparedByName', label: 'Prepared By' },
    { key: 'netPayAmount', label: 'Net Amount', type: 'currency', align: 'right' },
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this bill',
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
    // {
    //   type: 'print',
    //   label: 'Print',
    //   icon: 'print',
    //   colorClass: 'text-blue-600 hover:bg-blue-50',
    //   tooltip: 'Print bill',
    // },
    // {
    //   type: 'mail',
    //   label: 'Mail',
    //   icon: 'mail',
    //   colorClass: 'text-indigo-600 hover:bg-indigo-50',
    //   tooltip: 'Send mail',
    // },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete bill',
    },
  ];

  pendingData: any[] = [];
  approvedData: any[] = [];
  loadingPending = false;
  loadingApproved = false;
  errorPending: string | null = null;
  errorApproved: string | null = null;

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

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

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    return { netPayAmount: data.reduce((s, r) => s + (r.netPayAmount || 0), 0) };
  }

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.setupDropdownClickListener();
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;
    this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetToBeApprovedBillBoq`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.pendingData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            workNo: (item.workNo || '').trim(),
          }));
        } else {
          this.pendingData = [];
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.errorPending = err?.error?.message || 'Failed to load pending approvals.';
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;
    const projectId = this.filterProjectId ?? 0;
    const subcontractId = this.filterSubcontractorId ?? 0;
    const url = `${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetBOQBillApprovedList?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${projectId}&subcontractId=${subcontractId}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.approvedData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            workNo: (item.workNo || '').trim(),
          }));
        } else {
          this.approvedData = [];
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        const msg = err?.error?.message?.toLowerCase() || '';
        if (err?.status === 404 || msg.includes('no data') || msg.includes('no record')) {
          this.approvedData = [];
          this.errorApproved = null;
        } else {
          this.errorApproved = err?.error?.message || 'Failed to load approved list.';
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.projects = res.result.map((p: any) => ({ value: p.id.toString(), label: p.projectName }));
        }
      },
    });
  }

  fetchSubcontractors(projectId: number): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`).subscribe({
      next: (res) => {
        this.subcontractors = res?.result
          ? res.result.map((s: any) => ({ value: s.id.toString(), label: s.subcontractorName }))
          : [];
        this.cdr.detectChanges();
      },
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

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.subcontractorDropdownOpen = false;
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const found = this.projects.find(p => p.label === label);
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
    const found = this.subcontractors.find(s => s.label === label);
    this.filterSubcontractorName = label;
    this.filterSubcontractorId = found ? Number(found.value) : null;
    this.subcontractorDropdownOpen = false;
  }

  clearSubcontractorSelection(): void {
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractorDropdownOpen = false;
  }

  handleView(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/subcontractor-bill-generation'], {
      queryParams: { id, mode: 'view', fromPage: 'subcontractor-bill-generation-approval-list' },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'approve': this.handleApprove(row); break;
      case 'revert':  this.handleRevert(row); break;
      case 'print':   this.handlePrint(row); break;
      case 'mail':    this.handleMail(row); break;
      case 'delete':  this.handleDelete(row); break;
    }
  }

  handleApprove(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/subcontractor-bill-generation'], {
      queryParams: { id, mode: 'approve', fromPage: 'subcontractor-bill-generation-approval-list' },
    });
  }

  handlePrint(item: any): void {
    // TODO: implement print
  }

  handleMail(item: any): void {
    // TODO: implement mail
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }
    const id = item.id ?? item.workId;
    this.http.delete<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/DeleteSubContractorWorkQty?id=${id}&isList=false`).subscribe({
      next: (res) => {
        if (res?.success) {
          if (this.dataTable) this.dataTable.deleteStatus = 'success';
          this.cdr.detectChanges();
          setTimeout(() => this.loadApprovedList(), 2500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          }
          this.cdr.detectChanges();
        }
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

  handleRevert(item: any): void {
    this.currentRevertId = item.id ?? item.workId;
    this.revertDetails = [
      { label: 'Entry No', value: (item.workNo || '').trim() },
      { label: 'Bill No', value: item.billNo || '-' },
      { label: 'Project', value: item.projectName || '-' },
      { label: 'Sub-Contractor', value: item.subcontractorName || '-' },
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
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/RevertApprove?id=${this.currentRevertId}`, {}).subscribe({
      next: (res) => {
        if (res?.success) {
          this.revertStatus = 'success';
          this.revertMessage = res?.message || 'Reverted successfully.';
          setTimeout(() => { this.loadApprovedList(); this.loadPendingList(); }, 2500);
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
