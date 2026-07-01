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
import { SubcontractorLabourAttendanceApprovalService } from '../subcontractor-labour-attendance-approval-list/subcontractor-labour-attendance-approval-list.service';

@Component({
  selector: 'app-subcontractor-labour-attendance-pending',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './subcontractor-labour-attendance-pending.html',
})
export class SubcontractorLabourAttendancePending implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container Config ────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Sub-Contractor Labour Attendance Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // ─── Columns ─────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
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
  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      tooltip: 'Approve Attendance',
      colorClass:
        'bg-green-600 text-white hover:bg-green-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  // ─── State ───────────────────────────────────────────────────────────────
  tableData: any[] = [];
  loading = false;
  error   = '';

  constructor(
    private svc: SubcontractorLabourAttendanceApprovalService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  // ─── Load ─────────────────────────────────────────────────────────────────
  loadList(): void {
    this.loading   = true;
    this.error     = '';
    this.tableData = [];

    this.svc.getPendingList().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success && Array.isArray(res.result) && res.result.length) {
          this.tableData = res.result.map((item: any, i: number) => this.mapRow(item, i));
        } else {
          this.tableData = [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading   = false;
        this.error     = 'Failed to load pending list.';
        this.tableData = [];
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Row mapper ───────────────────────────────────────────────────────────
  private mapRow(item: any, i: number): any {
    return {
      ...item,
      sno:            i + 1,
      attendanceNo:   item.NMRLabourAttendanceNo   || item.nmrLabourAttendanceNo   || '-',
      attendanceDate: item.NMRLabourAttendanceDate1 || item.nmrLabourAttendanceDate1 || '-',
      projectName:    (item.ProjectName    || item.projectName    || '-').trim(),
      siteName:       (item.SiteName       || item.siteName       || '-').trim(),
      teamHead:       (item.SubcontractName || item.subcontractName || '-').trim(),
      labourCount:    item.Labcount        ?? item.labcount        ?? '-',
      amount:         item.LabAmt          ?? item.labAmt          ?? '-',
      preparedBy:     (item.CreatedByName  || item.createdByName  || '-').trim(),
    };
  }

  // ─── Custom Actions ───────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') this.handleApprove(event.row);
  }

  handleApprove(item: any): void {
    this.router.navigate(['/subcontractor-labour-attendance'], {
      queryParams: { id: item.id, mode: 'approval' },
    });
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
        setTimeout(() => this.loadList(), 2500);
      },
      error: (err) => {
        this.dataTable.deleteStatus       = 'error';
        this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }
}
