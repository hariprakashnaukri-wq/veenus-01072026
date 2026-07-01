import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { SubcontractorLabourAttendanceService } from '../subcontractor-labour-attendance/subcontractor-labour-attendance-service';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-subcontractor-labour-attendance-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, AlertModalComponent],
  templateUrl: './subcontractor-labour-attendance-list.html',
})
export class SubcontractorLabourAttendanceList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container Config ────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'SubContractor Labour Attendance List',
    redirectURL: '/subcontractor-labour-attendance',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // ─── Table Columns ───────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno',                 label: 'S.No',            align: 'center'              },
    { key: 'labourAttendanceNo',  label: 'Attendance No',   align: 'left'                },
    { key: 'labourAttendanceDate',label: 'Attendance Date', align: 'center'              },
    { key: 'projectName',         label: 'Project Name',    align: 'left'                },
    { key: 'siteName',            label: 'Site Name',       align: 'left'                },
    { key: 'subContractorName',   label: 'Sub Contractor',  align: 'left'                },
    { key: 'labourCount',         label: 'Labour Count',    align: 'center'              },
    { key: 'employeeName',        label: 'Prepared By',     align: 'left'                },
    { key: 'workTypName',         label: 'Type',            align: 'center'              },
    { key: 'billStatusDesc',             label: 'Bill Status',     align: 'center' },
    { key: 'appType',  label: 'Approval Status', align: 'center' },
  ];

  // ─── State ───────────────────────────────────────────────────────────────
  tableData: any[]    = [];
  loading             = false;
  error               = '';
  searchClicked       = true;

  showAlertModal    = false;
  alertModalMessage = '';

  // ─── Filters ─────────────────────────────────────────────────────────────
  fromDate  = this.getSevenDaysAgo();
  toDate    = this.today();
  maxDate   = this.today();

  projects:        { value: string; label: string }[] = [];
  selectedProjectId   = 0;
  selectedProjectName = '';
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private svc: SubcontractorLabourAttendanceService,
  ) {}

  // ─── Lifecycle ────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.fetchProjects();
    this.loadList();
  }

  // ─── Project dropdown for filter ─────────────────────────────────────────
  fetchProjects(): void {
    this.svc.getProjects().subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
          this.updateFilterDropdowns();
        }
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Filter dropdowns config for DataTable ────────────────────────────────
  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.selectedProjectName || '' },
    ];
  }

  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    if (event.dropdownIndex === 0) {
      this.selectedProjectId   = Number(event.option.value);
      this.selectedProjectName = event.option.label;
    }
    this.updateFilterDropdowns();
  }

  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    if (event.dropdownIndex === 0) {
      this.selectedProjectId   = 0;
      this.selectedProjectName = '';
    }
    this.updateFilterDropdowns();
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  onSearch(): void {
    this.searchClicked = true;
    this.loadList();
  }

  // ─── Load List ────────────────────────────────────────────────────────────
  loadList(): void {
    this.loading   = true;
    this.error     = '';
    this.tableData = [];

    this.svc.getList(this.fromDate, this.toDate, this.selectedProjectId).subscribe({
      next: (res) => {
        this.loading = false;
        if (!res?.success || !Array.isArray(res.result) || res.result.length === 0) {
          this.tableData = [];
          this.cdr.detectChanges();
          return;
        }

        this.tableData = res.result.map((item: any, i: number) => ({
          ...item,
          sno:                 i + 1,
          labourAttendanceDate: this.formatDate(item.labourAttendanceDate),
          labourCount:         item.labourCount ?? '-',
          amount:              item.amount != null ? item.amount : '-',
          approveStatusLabel:  this.getApproveLabel(item.approveStatus),
        }));

        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.error   = err?.error?.message || 'Failed to load data. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  handleView(item: any): void {
    this.router.navigate(['/subcontractor-labour-attendance'], {
      queryParams: { id: item.id, mode: 'view' },
    });
  }

  handleEdit(item: any): void {
    this.svc.getById(item.id, true).subscribe({
      next: (res) => {
        if (res?.success === false) {
          this.alertModalMessage = res.message || 'This record cannot be edited.';
          this.showAlertModal = true;
          this.cdr.detectChanges();
          return;
        }
        this.router.navigate(['/subcontractor-labour-attendance'], {
          queryParams: { id: item.id, mode: 'edit' },
        });
      },
      error: (err) => {
        this.alertModalMessage = err?.error?.message || 'Failed to open record. Please try again.';
        this.showAlertModal = true;
        this.cdr.detectChanges();
      },
    });
  }

  onAlertClose(): void {
    this.showAlertModal = false;
    this.cdr.detectChanges();
  }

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

  // ─── Helpers ──────────────────────────────────────────────────────────────
  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day   = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}-${month}-${d.getFullYear()}`;
  }

  getApproveLabel(status: string): string {
    const map: Record<string, string> = {
      N: 'Pending',
      A: 'Approved',
      R: 'Rejected',
    };
    return map[status] ?? status ?? '-';
  }

  today(): string {
    return new Date().toISOString().split('T')[0];
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }
}
