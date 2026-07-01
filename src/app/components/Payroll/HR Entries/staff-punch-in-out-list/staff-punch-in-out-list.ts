import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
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

const DEMO_IMAGE_URL =
  'https://images.unsplash.com/photo-1599110364868-364162848518?q=80&w=687&auto=format&fit=crop';

@Component({
  selector: 'app-staff-punch-in-out-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './staff-punch-in-out-list.html',
})
export class PunchInOutList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Staff Punch In Out List',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'punchNo', label: 'Punch No' },
    { key: 'inImage', label: 'In Image', align: 'center', imageSize: 'xl' },
    { key: 'staffname', label: 'Staff Name' },
    { key: 'designation', label: 'Designation' },
    { key: 'inLocation', label: 'In Location' },
    { key: 'inAddress', label: 'In Address', wrapText: true },
    { key: 'punchInDate', label: 'Punch In Date', align: 'center' },
    { key: 'punchInTime', label: 'Punch In Time', align: 'center' },
    { key: 'outImage', label: 'Out Image', align: 'center', imageSize: 'xl' },
    { key: 'outLoaction', label: 'Out Location', align: 'center' },
    { key: 'outAddress', label: 'Out Address', wrapText: true },
    { key: 'punchOutDate', label: 'Punch Out Date' },
    { key: 'punchOutTime', label: 'Punch Out Time', align: 'center' },
  ];

  punchData: any[] = [];
  loading = false;
  error = '';

  fromDate: string = this.getCurrentDate();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Employee filter
  employees: { value: string; label: string }[] = [];
  selectedEmployeeId: number | null = null;
  selectedEmployeeName: string = '';

  // Image popup state
  showImageModal = false;
  modalImageUrl = '';
  modalImageCaption = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchEmployees();
      this.loadPunchList();
    }
  }

  fetchEmployees(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/StaffRequisition/GetStaffDd`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.employees = response.result.map((emp: any) => ({
            value: String(emp.id),
            label: (emp.staffName || '').trim(),
          }));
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
  }

  clearEmployeeSelection(): void {
    this.selectedEmployeeId = null;
    this.selectedEmployeeName = '';
    this.onSearch();
  }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }
  resolveImage(imgVal: string | null | undefined): string {
    if (!imgVal || imgVal.trim() === '' || imgVal.toLowerCase().trim() === 'image') {
      return DEMO_IMAGE_URL;
    }
    if (
      imgVal.startsWith('data:') ||
      imgVal.startsWith('http') ||
      imgVal.startsWith('assets')
    ) {
      return imgVal;
    }
    return 'data:image/jpeg;base64,' + imgVal;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  loadPunchList(): void {
    this.loading = true;
    this.error = '';
    this.punchData = [];

    const params: string[] = [];
    if (this.fromDate) params.push(`FromDate=${this.fromDate}`);
    if (this.toDate) params.push(`ToDate=${this.toDate}`);
    if (this.selectedEmployeeId) params.push(`employeeID=${this.selectedEmployeeId}`);
    params.push('isweb=true');

    const apiUrl = `${environment.apiBaseUrl}/api/PunchInandOut/GetAllPunInAndOut${params.length ? '?' + params.join('&') : ''}`;

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;

        if (!response?.success || !Array.isArray(response.result) || response.result.length === 0) {
          this.punchData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.punchData = response.result.map((item: any, index: number) => ({
          sno: index + 1,
          punchNo: item.punchNo,
          staffname: (item.staffname || item.staffName || '').trim(),
          employeeId: item.employeeId || 0,
          designation: item.designation || '-',
          punchInDate: item.punchInDate ? this.formatDate(item.punchInDate) : '-',
          punchInTime: item.punchInTime || '-',
          punchOutDate: item.punchOutDate ? this.formatDate(item.punchOutDate) : '-',
          punchOutTime: item.punchOutTime || '-',

          // ==================== IN LOGIC ====================
          inLocation: item.instatus === "OnDuty"
            ? "On Duty"
            : (item.inLocation || '-'),

          inAddress: item.instatus === "OnDuty"
            ? (item.onPinInAddress || item.projectAddress || '-')
            : (item.projectAddress || '-'),

          // ==================== OUT LOGIC ====================
          outLoaction: item.outstatus === "OnDuty"
            ? "On Duty"
            : (item.outLocation || '-'),

          outAddress: item.outstatus === "OnDuty"
            ? (item.onPinOutAddress || item.outProjectAddress || '-')
            : (item.outProjectAddress || '-'),

          inImage: this.resolveImage(item.inImageUrl || item.inImage),
          outImage: this.resolveImage(item.outImageUrl || item.outImage),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },

      error: (error: HttpErrorResponse) => {
        if (
          error.status === 404 &&
          error.error?.success === false
        ) {
          this.punchData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        this.error = error.error?.message || 'Failed to connect to server. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.loadPunchList();
  }

  // Called by (imageClick) output from DataTableComponent
  handleImageClick(event: { imageUrl: string; row: any }): void {
    const isInImage = event.imageUrl === event.row.inImage;
    this.modalImageUrl = event.imageUrl;
    this.modalImageCaption = `${event.row.staffname || ''} — ${isInImage ? 'Punch In' : 'Punch Out'}`;
    this.showImageModal = true;
    this.cdr.detectChanges();
  }

  closeImageModal(): void {
    this.showImageModal = false;
    this.modalImageUrl = '';
    this.modalImageCaption = '';
    this.cdr.detectChanges();
  }
}
