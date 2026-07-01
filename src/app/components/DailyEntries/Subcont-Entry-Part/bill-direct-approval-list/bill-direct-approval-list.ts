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
  selector: 'app-nmr-approval-list',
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
  templateUrl: './bill-direct-approval-list.html',
})
export class BillDirectApprovalList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Alert modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Revert modal
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;

  // Container config
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Bill Direct Approval List',
    redirectURL: '/subcontractor-nmr-approval-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Tab management
  activeTab: 'pending' | 'approved' = 'pending';

  // Columns: To Be Approved
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractorName', label: 'Sub Contractor' },
    { key: 'billType', label: 'Bill Type' },
    { key: 'billStatus', label: 'Bill Status' },
    { key: 'netPayAmount', label: 'Net Pay Amount', type: 'currency', align: 'right' },
    { key: 'preparedByName', label: 'Prepared By' },
    { key: 'verifiedByName', label: 'Verified By' },
  ];

  // Columns: Approved List
  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractName', label: 'Sub Contractor' },
    { key: 'netPayAmount', label: 'Net Pay Amount', type: 'currency', align: 'right' },
    { key: 'preparedByName', label: 'Prepared By' },
    { key: 'verifiedByName', label: 'Verified By' },
    { key: 'approvedByName', label: 'Approved By' },
  ];

  // Actions: To Be Approved (view, approve, delete)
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

  // Actions: Approved List (view, revert)
  approvedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert approval',
    },
  ];

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.activeTab === 'pending' ? this.pendingData : this.approvedData;
    if (!data || data.length === 0) return {};
    return {
      netPayAmount: data.reduce((sum, row) => sum + (row.netPayAmount || 0), 0),
    };
  }


  // Data arrays
  pendingData: any[] = [];
  approvedData: any[] = [];

  // Loading states
  loadingPending: boolean = false;
  loadingApproved: boolean = false;

  // Error states
  errorPending: string | null = null;
  errorApproved: string | null = null;

  // Filter state (Approved List)
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  filterSubcontractorId: number | null = null;
  filterSubcontractorName: string = '';
  subcontractors: { value: string; label: string }[] = [];
  subcontractorSearchText: string = '';
  subcontractorDropdownOpen: boolean = false;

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

  // ─── Date Helpers ────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  // ─── Dropdown Helpers ─────────────────────────────────────────────────────────

  fetchProjects(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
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

  fetchSubcontractors(projectId: number): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.result) {
          this.subcontractors = response.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.subcontractorName,
          }));
        } else {
          this.subcontractors = [];
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching subcontractors:', err);
        this.subcontractors = [];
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

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.subcontractorDropdownOpen = false;
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectLabel: string): void {
    const found = this.projects.find((p) => p.label === projectLabel);
    this.filterProjectName = projectLabel;
    this.filterProjectId = found ? Number(found.value) : null;
    this.projectDropdownOpen = false;

    // Reset subcontractor and reload for selected project
    this.filterSubcontractorId = null;
    this.filterSubcontractorName = '';
    this.subcontractors = [];
    if (this.filterProjectId) {
      this.fetchSubcontractors(this.filterProjectId);
    }
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
    // Also clear subcontractor when project is cleared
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

  // ─── Tab ─────────────────────────────────────────────────────────────────────

  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  // ─── Load Data ────────────────────────────────────────────────────────────────
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    const apiUrl = `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetSubContractorToBeApproved`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            // id is already present in response; no remapping needed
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
    const subcontractId = this.filterSubcontractorId ?? 0;
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetSubcontractorBillDirectApprovedList?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${projectId}&subcontractId=${subcontractId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.approvedData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            workNo: (item.workNo || '').trim(),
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
        this.errorApproved = 'Failed to load approved list';
        this.toastService.error('Error loading approved list');
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Action Handlers ──────────────────────────────────────────────────────────

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  handleView(item: any): void {
    const id = item.workId ?? item.id;
    this.router.navigate(['/subcontractor-bill-direct-generation'], {
      queryParams: { id, mode: 'view', fromPage: 'subcontractor-bill-direct-approval-list'   },
    });
  }

handleApprove(item: any): void {
  const id = item.workId ?? item.id;
  this.router.navigate(['/subcontractor-bill-direct-generation'], {
    queryParams: {
      id,
      mode: 'approve',
      fromPage: 'subcontractor-bill-direct-approval-list'
    },
  });
}

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const id = item.workId ?? item.id;
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractorWorkQty/DeleteSubContractorWorkQty?id=${id}`;

    this.http.delete<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success) {

          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = response?.message;
          }

          this.cdr.detectChanges();
          setTimeout(() => {
            this.loadPendingList();
          }, 2500);

        } else {
          const errorMessage = response?.result || 'Failed to delete record';
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting NMR bill:', err);
        let errorMessage = 'Failed to delete record';
        if (err?.error?.result) errorMessage = err.error.result;
        else if (err?.error?.message) errorMessage = err.error.message;
        else if (err?.message) errorMessage = err.message;

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }
        this.cdr.detectChanges();
      },
    });
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id ?? item.workId;
    this.revertDetails = [
      { label: 'Work No', value: item.workNo?.trim() || '-' },
      { label: 'Bill No', value: item.billno || item.billNo || '-' },
      { label: 'Project', value: item.projectName || '-' },
      { label: 'Sub Contractor', value: item.subcontractName || '-' },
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

    const apiUrl = `${environment.apiBaseUrl}/api/SubContractorWorkQty/RevertSubContractorWorkQty?id=${this.currentRevertId}`;
    this.http.put<any>(apiUrl, {}).subscribe({
      next: (response) => {
        if (response?.success) {
          this.revertStatus = 'success';
          this.revertMessage = response?.message;
          setTimeout(() => {
            this.loadApprovedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || 'Failed to revert approval';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error reverting NMR approval:', err);
        this.revertStatus = 'error';
        this.revertMessage = err?.error?.result || err?.error?.message || 'Failed to revert approval';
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

  // ─── Computed Getters ─────────────────────────────────────────────────────────

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  // ─── Alert ────────────────────────────────────────────────────────────────────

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
