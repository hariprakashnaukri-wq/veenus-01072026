import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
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
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { SubcontractorLabourAttendanceApprovalService } from './subcontractor-labour-attendance-approval-list.service';

@Component({
  selector: 'app-subcontractor-labour-attendance-approval-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, RevertModalComponent],
  templateUrl: './subcontractor-labour-attendance-approval-list.html',
})
export class SubcontractorLabourAttendanceApprovalList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container Config ────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Sub-Contractor Labour Attendance Approval',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // ─── Tab ─────────────────────────────────────────────────────────────────
  activeTab: 'pending' | 'approved' = 'pending';

  // ─── Columns ─────────────────────────────────────────────────────────────
  pendingColumns: TableColumn[] = [
    { key: 'sno',           label: 'S.No',           align: 'center' },
    { key: 'attendanceNo',  label: 'Attendance No',  align: 'left'   },
    { key: 'attendanceDate',label: 'Attendance Date',align: 'center' },
    { key: 'projectName',   label: 'Project Name',   align: 'left'   },
    { key: 'siteName',      label: 'Site Name',      align: 'left'   },
    { key: 'teamHead',      label: 'Team Head',      align: 'left'   },
    { key: 'labourCount',   label: 'Labour Count',   align: 'center' },
    { key: 'amount',        label: 'Amount',         align: 'right'  },
    { key: 'preparedBy',    label: 'Prepared By',    align: 'left'   },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno',           label: 'S.No',           align: 'center' },
    { key: 'attendanceNo',  label: 'Attendance No',  align: 'left'   },
    { key: 'attendanceDate',label: 'Attendance Date',align: 'center' },
    { key: 'projectName',   label: 'Project Name',   align: 'left'   },
    { key: 'siteName',      label: 'Site Name',      align: 'left'   },
    { key: 'teamHead',      label: 'Team Head',      align: 'left'   },
    { key: 'labourCount',   label: 'Labour Count',   align: 'center' },
    { key: 'amount',        label: 'Amount',         align: 'right'  },
    { key: 'preparedBy',    label: 'Prepared By',    align: 'left'   },
  ];

  // ─── Actions ─────────────────────────────────────────────────────────────
  pendingActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      tooltip: 'Approve Attendance',
      colorClass:
        'bg-green-600 text-white hover:bg-green-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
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

  // ─── State ───────────────────────────────────────────────────────────────
  pendingData: any[] = [];
  approvedData: any[] = [];
  loading = false;
  error   = '';

  // ─── Revert Modal ─────────────────────────────────────────────────────────
  showRevertModal                                              = false;
  revertDetails: { label: string; value: string }[]           = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error'  = 'idle';
  revertMessage                                               = '';
  private currentRevertId: number | null                      = null;

  // ─── Approved Filters ─────────────────────────────────────────────────────
  fromDate    = this.getSevenDaysAgo();
  toDate      = this.today();
  maxDate     = this.today();

  projects:              { value: string; label: string }[] = [];
  selectedProjectId:     number | null = null;

  subContractors:             { value: string; label: string }[] = [];
  selectedSubContractorId:    number | null = null;

  constructor(
    private svc: SubcontractorLabourAttendanceApprovalService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadProjects();
    this.loadSubContractors();
    this.loadPendingList();
    this.loadApprovedListSilently();
  }

  // ─── Loaders ─────────────────────────────────────────────────────────────
  loadProjects(): void {
    this.svc.getProjects().subscribe({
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
    this.svc.getSubContractors().subscribe({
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
    this.error   = '';
    this.svc.getPendingList().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success && Array.isArray(res.result) && res.result.length) {
          this.pendingData = res.result.map((item: any, i: number) => this.mapRow(item, i));
        } else {
          this.pendingData = [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading     = false;
        this.error       = 'Failed to load pending list.';
        this.pendingData = [];
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedListSilently(): void {
    this.svc.getApprovedList(this.fromDate, this.toDate).subscribe({
      next: (res: any) => {
        if (res?.success && Array.isArray(res.result) && res.result.length) {
          this.approvedData = res.result.map((item: any, i: number) => this.mapRow(item, i));
        } else {
          this.approvedData = [];
        }
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedList(): void {
    this.loading = true;
    this.error   = '';
    this.svc
      .getApprovedList(this.fromDate, this.toDate, this.selectedProjectId, this.selectedSubContractorId)
      .subscribe({
        next: (res: any) => {
          this.loading = false;
          if (res?.success && Array.isArray(res.result) && res.result.length) {
            this.approvedData = res.result.map((item: any, i: number) => this.mapRow(item, i));
          } else {
            this.approvedData = [];
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading      = false;
          this.error        = 'Failed to load approved list.';
          this.approvedData = [];
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Row mapper ───────────────────────────────────────────────────────────
  private mapRow(item: any, i: number): any {
    return {
      ...item,
      sno:            i + 1,
      attendanceNo:   item.NMRLabourAttendanceNo  || item.nmrLabourAttendanceNo  || '-',
      attendanceDate: item.NMRLabourAttendanceDate1 || item.nmrLabourAttendanceDate1 || '-',
      projectName:    (item.ProjectName   || item.projectName   || '-').trim(),
      siteName:       (item.SiteName      || item.siteName      || '-').trim(),
      teamHead:       (item.SubcontractName || item.subcontractName || '-').trim(),
      labourCount:    item.Labcount       ?? item.labcount       ?? '-',
      amount:         item.LabAmt         ?? item.labAmt         ?? '-',
      preparedBy:     (item.CreatedByName || item.createdByName || '-').trim(),
    };
  }

  // ─── Tab Switch ───────────────────────────────────────────────────────────
  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
    this.error     = '';
    if (tab === 'pending'  && this.pendingData.length  === 0) this.loadPendingList();
    if (tab === 'approved' && this.approvedData.length === 0) this.loadApprovedList();
    this.cdr.detectChanges();
  }

  // ─── Date helpers ─────────────────────────────────────────────────────────
  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  onSearch(): void {
    if (this.activeTab === 'approved') this.loadApprovedList();
  }

  // ─── Custom Actions ───────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') this.handleApprove(event.row);
    if (event.action === 'revert')  this.handleRevert(event.row);
  }

  handleApprove(item: any): void {
    this.router.navigate(['/subcontractor-labour-attendance'], {
      queryParams: { id: item.id, mode: 'approval' },
    });
  }

  handleRevert(item: any): void {
    this.currentRevertId = item.id;
    this.revertDetails = [
      { label: 'Attendance No', value: item.attendanceNo  || '-' },
      { label: 'Date',          value: item.attendanceDate || '-' },
      { label: 'Project',       value: item.projectName   || '-' },
      { label: 'Site',          value: item.siteName      || '-' },
      { label: 'Team Head',     value: item.teamHead      || '-' },
      { label: 'Prepared By',   value: item.preparedBy    || '-' },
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

    this.svc.revertById(this.currentRevertId).subscribe({
      next: (res: any) => {
        this.revertStatus  = 'success';
        this.revertMessage = res?.message || 'Approval reverted successfully.';
        this.cdr.detectChanges();
        // Reload after the modal auto-closes (RevertModalComponent closes after 2500ms)
        setTimeout(() => {
          this.loadApprovedList();
          this.loadPendingList();
        }, 2500);
      },
      error: (err: any) => {
        this.revertStatus  = 'error';
        this.revertMessage = err?.error?.message || err?.message || 'Failed to revert. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertStatus    = 'idle';
    this.revertMessage   = '';
    this.currentRevertId = null;
    this.revertDetails   = [];
    this.cdr.detectChanges();
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus       = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.svc.deleteById(item.id).subscribe({
      next: (res) => {
        if (res?.success === false) {
          this.dataTable.deleteStatus       = 'error';
          this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          this.cdr.detectChanges();
          return;
        }
        this.dataTable.deleteStatus = 'success';
        this.cdr.detectChanges();
        setTimeout(() => {
          if (this.activeTab === 'pending') this.loadPendingList();
          else this.loadApprovedList();
        }, 2500);
      },
      error: (err) => {
        this.dataTable.deleteStatus       = 'error';
        this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Utilities ────────────────────────────────────────────────────────────
  today(): string {
    return new Date().toISOString().split('T')[0];
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }
}
