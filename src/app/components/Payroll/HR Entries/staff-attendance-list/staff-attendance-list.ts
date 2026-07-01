import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { environment } from '../../../../../environment/environment';
import {
  ViewModalComponent,
  FirstRowField,
  TableConfig,
} from '../../../../shared/form/modal/view-modal/view-modal';

@Component({
  selector: 'app-staff-attendance-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent],
  templateUrl: './staff-attendance-list.html',
})
export class StaffAttendanceListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Staff Attendance List',
    redirectURL: '/staff-attendance',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'punchNo', label: 'Punch In No' },
    { key: 'staffname', label: 'Staff Name' },
    { key: 'inLocation', label: 'In Location' },
    { key: 'punchInDate', label: 'PunchIn Date', align: 'center' },
    { key: 'punchInTime', label: 'PunchIn Time', align: 'center' },
    { key: 'outLoaction', label: 'Out Location' },
    { key: 'punchOutDate', label: 'PunchOut Date', align: 'center' },
    { key: 'punchOutTime', label: 'PunchOut Time', align: 'center' },
    { key: 'entryType', label: 'Entry Type', align: 'center' },
    { key: 'status', label: 'Status', align: 'center' },
  ];

  // View modal config (no nested sub-table — attendance is flat)
  viewModalTableConfig: TableConfig = {
    dataKey: '_empty',
    showSerialNumber: false,
    showTotal: false,
    columns: [],
  };

  attendanceData: any[] = [];
  loading = false;
  error = '';

  fromDate: string = this.getCurrentDate();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  employees: { value: string; label: string }[] = [];
  selectedEmployeeId: number | null = null;
  selectedEmployeeName: string = '';
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  // View modal
  viewModalOpen = false;
  loadingViewData = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchEmployees();
      this.loadList();
    }
  }

  // ─── Employees ───────────────────────────────────────────────────────────────

  fetchEmployees(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetEmployee`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.employees = res.result.map((e: any) => ({
            value: String(e.id),
            label: (e.employeeName || '').trim(),
          }));
          this.updateFilterDropdowns();
          this.cdr.detectChanges();
        }
      },
      error: () => { },
    });
  }

  selectEmployee(label: string): void {
    const found = this.employees.find(e => e.label.trim() === label.trim());
    if (found) {
      this.selectedEmployeeId = Number(found.value);
      this.selectedEmployeeName = found.label;
    }
    this.updateFilterDropdowns();
  }

  clearEmployeeSelection(): void {
    this.selectedEmployeeId = null;
    this.selectedEmployeeName = '';
    this.updateFilterDropdowns();
  }

  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.employees, label: 'Employee Name', selectedLabel: this.selectedEmployeeName || '' },
    ];
  }

  // Handle dropdown selection
  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;

    if (dropdownIndex === 0) {
      // Employee dropdown
      this.selectEmployee(option.label);
    }
  }

  // Handle dropdown clear
  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    const { dropdownIndex } = event;

    if (dropdownIndex === 0) {
      // Clear employee
      this.clearEmployeeSelection();
    }
  }


  // ─── List ─────────────────────────────────────────────────────────────────────

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.attendanceData = [];

    const params: string[] = [];
    if (this.fromDate) params.push(`FromDate=${this.fromDate}`);
    if (this.toDate) params.push(`ToDate=${this.toDate}`);
    if (this.selectedEmployeeId) params.push(`employeeID=${this.selectedEmployeeId}`);

    const apiUrl = `${environment.apiBaseUrl}/api/PunchInandOut/GetAllStaffAttendance${params.length ? '?' + params.join('&') : ''}`;

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpRes) => {
        const res = httpRes.body;

        if (!res?.success || !Array.isArray(res.result) || res.result.length === 0) {
          this.attendanceData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.attendanceData = res.result.map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
          punchInDate: this.formatDate(item.punchInDate),
          punchOutDate: this.formatDate(item.punchOutDatr),
          inLocation: item.inLocation || item.projectAddress || '-',
          outLoaction: item.outLoaction || item.outProjectAddress || '-',
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },

      error: (err: HttpErrorResponse) => {
        if (err.status === 404 && err.error?.success === false) {
          this.attendanceData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        this.error = err.error?.message || 'Failed to connect to server. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.loadList();
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  // ─── View ─────────────────────────────────────────────────────────────────────

  handleView(item: any): void {
    if (!item?.id) return;

    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.selectedRowForView = null;
    this.cdr.detectChanges();

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/PunchInandOut/GetByIdPunchInandOut?id=${item.id}`)
      .subscribe({
        next: (res: any) => {
          if (!res?.success || !res?.result) {
            this.loadingViewData = false;
            this.cdr.detectChanges();
            return;
          }

          const d = res.result;

          this.viewModalFirstRowConfig = [
            { isConfig: true, maxFieldsInFirstRow: 3 },
            { label: 'PUNCH NO', value: d.punchNo || '-', class: 'font-bold text-blue-700', truncate: false },
            { label: 'ENTRY TYPE', value: d.entryType || '-', truncate: false },
            { label: 'EMPLOYEE', value: d.employeeName || '-', truncate: true, maxWidth: '280px', truncateLength: 60 },
            { label: 'IN LOCATION', value: d.inLocName || '-', truncate: true, maxWidth: '240px', truncateLength: 50 },
            { label: 'PUNCH IN DATE', value: this.formatDate(d.inDate || ''), truncate: false },
            { label: 'PUNCH IN TIME', value: d.inTime || '-', truncate: false },
            { label: 'OUT LOCATION', value: d.outLocName || '-', truncate: true, maxWidth: '240px', truncateLength: 50 },
            { label: 'PUNCH OUT DATE', value: this.formatDate(d.outDate || ''), truncate: false },
            { label: 'PUNCH OUT TIME', value: d.outTime || '-', truncate: false },
            { label: 'TODAY TASK', value: d.toDayTask || '-', truncate: true, maxWidth: '320px', truncateLength: 80 },
            { label: 'TOMORROW TASK', value: d.tomorrowTask || '-', truncate: true, maxWidth: '320px', truncateLength: 80 },
            { label: 'REMARKS', value: d.remarks || '-', truncate: true, maxWidth: '320px', truncateLength: 80 },
          ];

          this.selectedRowForView = { _empty: [] };
          this.loadingViewData = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loadingViewData = false;
          this.cdr.detectChanges();
        },
      });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();
  }

  // ─── Edit ─────────────────────────────────────────────────────────────────────

  handleEdit(item: any): void {
    this.router.navigate(['/staff-attendance'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  // ─── Delete ───────────────────────────────────────────────────────────────────

  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    const apiUrl = `${environment.apiBaseUrl}/api/PunchInandOut/DelPunchinAndOut?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (res: any) => {
        if (res && res?.success === false) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          this.cdr.detectChanges();
          return;
        }
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        setTimeout(() => this.loadList(), 2500);
      },
      error: (err: HttpErrorResponse) => {
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
  }
}
