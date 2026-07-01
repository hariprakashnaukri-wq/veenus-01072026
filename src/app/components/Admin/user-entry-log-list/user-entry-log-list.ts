import {
  Component,
  OnInit,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  DataTableComponent,
  TableColumn,
} from '../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../wrappers/container/container';
import { environment } from '../../../../environment/environment';
import { FormsModule } from '@angular/forms';
import { FilterPipe } from '../../../pipes/filter.pipe';
import { UserEntryLogService } from './user-entry-log-service';


@Component({
  selector: 'app-user-entry-log-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, FormsModule, FilterPipe],
  templateUrl: './user-entry-log-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class UserEntryLogList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'User Entry Log List',
    redirectURL: '',
    listRoute: '/user-entry-log-list',
    rightButtonText: '',
    isListScreen: true,
    skipValidation: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', align: 'center' },
    { key: 'entryNo', label: 'ENTRY NO', align: 'center', wrapText: true },
    { key: 'entryMode', label: 'ENTRY MODE', align: 'center' },
    { key: 'userName', label: 'USER NAME', align: 'center' },
    { key: 'menuName', label: 'MENU NAME', align: 'left', wrapText: true },
    { key: 'employeeName', label: 'EMPLOYEE NAME', align: 'center' },
    { key: 'userInfo', label: 'IP / INFO', align: 'center' },
    { key: 'createdDt', label: 'DATE & TIME', align: 'center',type: 'datetime' },
  ];

  logData: any[] = [];
  loading = true;
  error: string | null = null;

  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getFutureDate(365);

  attendanceFilter: any = {
    userId: null,
    userName: '',
  };

  users: { value: string; label: string }[] = [];
  originalUsers: any = [];
  userDropdownOpen: boolean = false;
  userSearchText: string = '';
  usersLoaded = false;
  usersLoading: boolean = false;
  usersError: string = '';

  showAlertModal: boolean = false;

  alertModalMessage: string = '';

  isFilterApplied = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private userentrylogService: UserEntryLogService,
  ) { }

  ngOnInit() {
    this.fetchUsers();
    this.loadUserEntryLog();
  }

formatDateTime(dateStr: string): string {
  if (!dateStr) return '—';

  try {
    // Handle both cases: with or without 'Z'
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
      console.warn('Invalid date received:', dateStr);
      return 'Invalid Date';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;

    console.log("date and time ",`${day}-${month}-${year} ${hours}:${minutes} ${ampm}`);

    return `${day}-${month}-${year} ${hours}:${minutes} ${ampm}`;
  } catch (error) {
    console.error('Date formatting error:', error);
    return 'Invalid Date';
  }
}

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getDateBeforeDays(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  getFutureDate(daysAhead: number): string {
    const today = new Date();
    today.setDate(today.getDate() + daysAhead);
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  fetchUsers(): void {
    this.usersLoading = true;
    this.usersError = '';

    this.userentrylogService.getUsers().subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalUsers = response;
          this.users = response.result.map((user: any) => ({
            value: user.id.toString(),
            label: user.userName,
          }));
          this.usersLoaded = true;
        } else {
          this.usersError = 'Failed to load users';
        }
      },
      error: (err) => {
        console.error('Error fetching users:', err);
        this.usersError = 'Error loading users. Please try again.';
      },
      complete: () => {
        this.usersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  toggleUserDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.userDropdownOpen = !this.userDropdownOpen;
  }

  clearUserSelection(): void {
    this.attendanceFilter.userName = '';
    this.attendanceFilter.userId = null;

    this.userSearchText = '';
    this.userDropdownOpen = false;
  }

  selectUser(userName: string, userId: number): void {
    this.attendanceFilter.userName = userName;
    this.attendanceFilter.userId = userId;

    this.userSearchText = '';
    this.userDropdownOpen = false;
  }

  onSearch(): void {
    this.isFilterApplied = true;

    if (!this.validateDateRange()) return;
    console.log('Filters applied:', {
      fromDate: this.fromDate,
      toDate: this.toDate,
      userId: this.attendanceFilter.userId,
      userName: this.attendanceFilter.userName,
    });

    this.loadUserEntryLog();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required');
      return false;
    }

    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date');
      return false;
    }

    return true;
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


loadUserEntryLog() {
  this.loading = true;
  this.error = null;

  if (!this.fromDate || !this.toDate) {
    this.showAlert('Both From Date and To Date are required');
    this.loading = false;
    return;
  }

  if (new Date(this.toDate) < new Date(this.fromDate)) {
    this.showAlert('To Date cannot be earlier than From Date');
    this.loading = false;
    return;
  }

  const DrpUserID = this.attendanceFilter.userId || '';

  this.userentrylogService.getUserEntryLog(this.fromDate, this.toDate, DrpUserID).subscribe({
    next: (response: any) => {
      console.log('API Response:', response);

      const result = response?.success && response?.result ? response.result : [];

      this.logData = result.map((item: any, index: number) => ({
        sno: index + 1,
        entryNo: (item.entryNo || '').trim(),
        entryMode: item.entryMode || '—',
        userName: item.userName || '—',
        menuName: item.menuName || '—',
        employeeName: item.employeeName || '—',
        userInfo: item.userInfo || '—',
        createdDt: this.formatDateTime(item.createdDt),   // ← This is correct
      }));

      console.log('Final logData:', this.logData);  // Debug

      this.loading = false;

      // 🔥 Force Change Detection
      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error('Error loading user entry log:', err);
      this.error = err?.error?.message || 'Failed to load user entry log.';
      this.loading = false;
      this.cdr.detectChanges();
    },
  });
}

}
