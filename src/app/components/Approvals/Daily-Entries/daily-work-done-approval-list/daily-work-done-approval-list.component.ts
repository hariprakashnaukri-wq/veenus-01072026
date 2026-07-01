import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  DataTableComponent,
  TableColumn,
  ActionButton,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { DailyWorkDoneApprovalListService } from './daily-work-done-approval-list.service';

@Component({
  selector: 'app-daily-work-done-approval-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './daily-work-done-approval-list.component.html',
})
export class DailyWorkDoneApprovalListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'DPR Approval',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  activeTab: 'pending' | 'approved' = 'pending';

  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'entryType', label: 'Entry Type' },
    // { key: 'status', label: 'Status' },
    { key: 'preparedBy', label: 'Prepared By' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'entryType', label: 'Entry Type' },
    { key: 'preparedBy', label: 'Prepared By' },
    { key: 'status', label: 'Status' },
  ];

  pendingActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      tooltip: 'Approve DPR',
      colorClass: 'bg-green-600 text-white hover:bg-green-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  approvedActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      tooltip: 'Revert Approval',
      colorClass: 'text-orange-600 hover:bg-orange-50',
    },
  ];

  pendingData: any[] = [];
  approvedData: any[] = [];
  loading = false;
  error = '';

  // Approved tab filters
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  projects: { value: string; label: string }[] = [];
  selectedProjectId: number | null = null;
  selectedProjectLabel = '';

  subContractors: { value: string; label: string }[] = [];
  selectedSubContractorId: number | null = null;
  selectedSubContractorLabel = '';


  constructor(
    private service: DailyWorkDoneApprovalListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProjects();
      this.loadSubContractors();
      this.loadPendingList();
      this.loadApprovedListSilently();
    }
  }

  loadApprovedListSilently(): void {
    this.service.getApprovedDPRList(this.fromDate, this.toDate).subscribe({
      next: (res: any) => {
        if (res?.success && res.result?.length) {
          this.approvedData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            workNo: (item.workNo || '').trim(),
            workDate: item.workDate || '',
            projectName: (item.projectName || '-').trim(),
            siteName: (item.siteName || '-').trim(),
            subContractorName: (item.subcontractName || item.subcontractorName || '-').trim(),
            entryType: item.workType || item.entryType || '-',
            preparedBy: item.preparedby || item.preparedBy || '-',
            status: 'Approved',
          }));
        } else {
          this.approvedData = [];
        }
        this.cdr.detectChanges();
      },
    });
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
    this.error = '';
    if (tab === 'pending' && this.pendingData.length === 0) this.loadPendingList();
    if (tab === 'approved') this.loadApprovedList();
    this.cdr.detectChanges();
  }

  // ── Loaders ────────────────────────────────────────────────────────────────
  loadProjects(): void {
    this.service.getProjects().subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: (p.projectName || '').trim(),
          }));
        }
        this.cdr.detectChanges();
      },
    });
  }

  loadSubContractors(): void {
    this.service.getSubContractors().subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.subContractors = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: (s.subcontractName || s.subContractorName || '').trim(),
          }));
        }
        this.cdr.detectChanges();
      },
    });
  }

  loadPendingList(): void {
    this.loading = true;
    this.error = '';
    this.service.getToBeApprovedDPR().subscribe({
      next: (res: any) => {
        if (res?.success && res.result?.length) {
          this.pendingData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            workNo: (item.workNo || '').trim(),
            workDate: item.workDate || '',
            projectName: (item.projectName || '-').trim(),
            siteName: (item.siteName || '-').trim(),
            subContractorName: (item.subcontractName || '-').trim(),
            entryType: item.worktype || item.entryType || '-',
            status: 'Pending',
            preparedBy: item.preparedby || '-',
            dprType: item.DPRType || item.dprType || 1,
          }));
        } else {
          this.pendingData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load pending DPR list.';
        this.pendingData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loading = true;
    this.error = '';
    this.service
      .getApprovedDPRList(
        this.fromDate,
        this.toDate,
        this.selectedProjectId ?? undefined,
        this.selectedSubContractorId ?? undefined,
      )
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result?.length) {
            this.approvedData = res.result.map((item: any, i: number) => ({
              ...item,
              sno: i + 1,
              workNo: (item.workNo || '').trim(),
              workDate: item.workDate || '',
              projectName: (item.projectName || '-').trim(),
              siteName: (item.siteName || '-').trim(),
              subContractorName: (item.subcontractName || item.subcontractorName || '-').trim(),
              entryType: item.workType || item.entryType || '-',
              preparedBy: item.preparedByName || '-',
              status: 'Approved',
            }));
          } else {
            this.approvedData = [];
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.error = 'Failed to load approved DPR list.';
          this.approvedData = [];
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onSearch(): void {
    if (this.activeTab === 'approved') this.loadApprovedList();
  }

  // ── Project filter ─────────────────────────────────────────────────────────
  selectProject(label: string): void {
    const found = this.projects.find((p) => p.label === label);
    if (found) {
      this.selectedProjectId = parseInt(found.value);
      this.selectedProjectLabel = found.label;
    }
  }

  clearProjectFilter(): void {
    this.selectedProjectId = null;
    this.selectedProjectLabel = '';
    this.onSearch();
  }

  // ── Sub-Contractor filter ──────────────────────────────────────────────────
  selectSubContractor(label: string): void {
    const found = this.subContractors.find((s) => s.label === label);
    if (found) {
      this.selectedSubContractorId = parseInt(found.value);
      this.selectedSubContractorLabel = found.label;
    }
  }

  clearSubContractorFilter(): void {
    this.selectedSubContractorId = null;
    this.selectedSubContractorLabel = '';
    this.onSearch();
  }

  // ── Custom Actions ─────────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') this.handleApprove(event.row);
    if (event.action === 'revert') this.handleRevert(event.row);
  }

  handleApprove(item: any): void {
    const route = item.dprType === 2 ? '/daily-work-done-new' : '/daily-work-done';
    this.router.navigate([route], { queryParams: { id: item.id, mode: 'approve' } });
  }

  handleRevert(item: any): void {
    const route = item.dprType === 2 ? '/daily-work-done-new' : '/daily-work-done';
    this.router.navigate([route], { queryParams: { id: item.id, mode: 'revert' } });
  }
}
