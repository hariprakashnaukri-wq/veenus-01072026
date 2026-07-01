import { ChangeDetectorRef, Component, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subcontractorlistservice } from './subcontractorlistservice';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
import { SafeUrlPipe } from '../../../../pipes/safe-url.pipe';

@Component({
  selector: 'app-subcontractor-attendance-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
    ViewModalComponent,
    ImageModalComponent,
    SafeUrlPipe,
  ],
  templateUrl: './subcontractor-attendance-list.html',
})
export class SubcontractorAttendanceList {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  viewModalFirstRowConfig: FirstRowField[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';
  private deleteErrorModalInstance: any;
  modalDetailTableTitle: string = 'Material Details';

  // ── Image Modal ──────────────────────────────────────────────────────────
  showInwardImageModal: boolean = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading: boolean = false;
  inwardImagesError: string | null = null;
  currentInwardId: number = 0;

  showImageViewerModal: boolean = false;
  selectedImageUrl: string = '';
  selectedImageName: string = '';

  // Container Configuration
  containerConfig = {
    breadcrumbPrefix: 'Labour',
    breadcrumbSuffix: 'Subcontractor Attendance List',
    redirectURL: '/subcontractor-attendance',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  getRequestTypeLabel(requestType: string): string {
    const types: { [key: string]: string } = {
      PO: 'General Items',
      CP: 'Asset Materials',
      G: 'General Items',
      T: 'Transfer',
    };

    const key = requestType?.trim()?.toUpperCase() || '';
    return types[key] || requestType?.trim() || 'N/A';
  }

  columnTotals: { [key: string]: number } = {};

  imageCustomAction: ActionButton[] = [
    {
      type: 'view-images',
      label: 'Images',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
    </svg>`,
      colorClass: 'text-purple-600 hover:bg-purple-50',
      tooltip: 'View Images',
    },
  ];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'labourAttendanceNo', label: 'ATTENDANCE NO' },
    { key: 'labourAttendanceDate', label: 'DATE' },
    { key: 'projectName', label: 'PROJECT NAME' },
    { key: 'siteName', label: 'SITE NAME' },
    { key: 'contractorName', label: 'SUB CONTRACTOR NAME' },
    { key: 'workType', label: 'WORK TYPE' },
    { key: 'totNos', label: 'TOTAL NOS', type: 'number', align: 'right' },
    { key: 'totAmt', label: 'TOTAL AMOUNT', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'PREPARED BY' },
    { key: 'status', label: 'STATUS' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: true,

    columns: [
      { key: 'category', label: 'Sub Contractor Name', type: 'text', align: 'left', width: '220px' },
      { key: 'labour', label: 'Category Name', type: 'text', align: 'left', width: '160px' },
      //{ key: 'siteName', label: 'Site', type: 'text', align: 'left', width: '200px' },
      { key: 'nos', label: 'Nos', type: 'number', align: 'right', width: '100px', showSum: true },
      { key: 'rate', label: 'Rate', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'extra', label: 'Extra', type: 'number', align: 'right', width: '100px', showSum: false },/*
      { key: 'otNos', label: 'OT Nos', type: 'number', align: 'right', width: '80px', showSum: false },
      { key: 'otHrs', label: 'OT Hrs', type: 'number', align: 'right', width: '80px', showSum: false }, */
      { key: 'morotHrs', label: 'MOR OT Hrs', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'morotAmt', label: 'MOR OT AMT', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'eveotHrs', label: 'EVE OT Hrs', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'eveotAmt', label: 'EVE OT AMT', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'extraAmt', label: 'Extra Amt', type: 'number', align: 'right', width: '100px', showSum: false },
      { key: 'totalAmount', label: 'Total Amt', type: 'number', align: 'right', width: '120px', showSum: true },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '180px' },
    ]

  };

  isFilterApplied = false;

  workTypeDropdownOpen: boolean = false;
  workTypeSearchText: string = '';

  selectedWorkType: any = {
    value: '',
    label: '',
  };

  constructor(
    private subcontractorlistService: Subcontractorlistservice,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  attendanceFilter: any = {
    projectId: null,
    projectName: '',
  };

  selectedProjectId: string = '';

  projectsLoading: boolean = false;
  projectsError = '';
  originalProjects: any = [];
  projects: { value: string; label: string }[] = [];
  projectsLoaded = false;
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  attendanceListData: any[] = [];
  loading = false;
  error = '';
  allItems: any = [];

  // Modal state for viewing details
  isModalOpen: boolean = false;
  selectedAttendanceItem: any | null = null;

  // Confirmation modal state
  private viewModalInstance: any;
  private confirmModalInstance: any;
  private itemToDelete: any | null = null;

  //maxDate: string = this.getCurrentDate();

  maxDate: string = this.getFutureDate(365);

  typeOptions = [
    { value: 'N', label: 'NMR' },
    { value: 'R', label: 'RATE ' },
  ];

  shiftOptions = [
    { value: 'D', label: 'Full Day (9 AM - 6 PM)' },
    { value: 'M', label: 'Half Morning (5 AM - 9 AM)' },
    { value: 'N', label: 'Half Night (6 PM - 10 PM)' },
    { value: 'F', label: 'Full Night (6 PM - 2 AM)' },
  ];

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const navState = history.state as { alertMessage?: string; alertType?: 'success' | 'danger' };

      this.fetchProjects();
      this.loadAttendanceList();
      this.setupDropdownClickListener();
    } else {
      this.loading = false;
    }
  }

  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();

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

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }


  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'view-images') {
      this.openInwardImageModal(event.row.id);
    }
  }

  openInwardImageModal(id: number): void {
    if (this.inwardImagesLoading) return;
    this.currentInwardId = id;
    this.showInwardImageModal = true;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.subcontractorlistService.getSubContAttImages(id).subscribe({
      next: (response: any[]) => {
        this.inwardImages = Array.isArray(response) ? response : [];
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.inwardImagesError = 'Failed to load images. Please try again.';
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  retryLoadImages(): void {
    if (!this.currentInwardId || this.inwardImagesLoading) return;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.subcontractorlistService.getSubContAttImages(this.currentInwardId).subscribe({
      next: (response: any[]) => {
        this.inwardImages = Array.isArray(response) ? response : [];
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.inwardImagesError = 'Failed to load images. Please try again.';
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeInwardImageModal(): void {
    if (this.inwardImagesLoading) return;
    this.showInwardImageModal = false;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.currentInwardId = 0;
    this.cdr.detectChanges();
  }

  openImageViewer(img: { id: number; name: string; url: string }): void {
    this.selectedImageUrl = img.url;
    this.selectedImageName = img.name;
    this.showImageViewerModal = true;
    this.showInwardImageModal = false;
    this.cdr.detectChanges();
  }

  closeImageViewer(): void {
    this.showImageViewerModal = false;
    this.selectedImageUrl = '';
    this.selectedImageName = '';
    this.showInwardImageModal = true;
    this.cdr.detectChanges();
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  getDateBeforeDays(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  //show future dates

  getFutureDate(daysAhead: number): string {
    const today = new Date();
    today.setDate(today.getDate() + daysAhead);
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          this.projectsLoaded = true;
        } else {
          this.projectsError = 'Failed to load projects';
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
        this.projectsError = 'Error loading projects. Please try again.';
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.isFilterApplied = true;
    if (!this.validateDateRange()) return;
    this.loadAttendanceList();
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

  loadAttendanceList(): void {
    this.loading = true;
    this.error = '';
    this.attendanceListData = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    const projectId = this.attendanceFilter.projectId || undefined;
    const workType = this.selectedWorkType?.value || undefined;

    this.subcontractorlistService
      .getAllSubContLabAtt(fromDate, toDate, projectId, workType)
      .subscribe({
        next: (response) => {
          if (!response || !response.result || response.result.length === 0) {
            this.attendanceListData = [];
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          const data = response.result;

          this.attendanceListData = data.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,

            labourAttendanceNo: item.labourAttendanceNo || '-',
            labourAttendanceDate: this.formatDate(item.labourAttendanceDate),

            workType: this.getWorkTypeLabel(item.workType),
            workShift: this.getShiftLabel(item.workShift),

            projectName: item.projectName || '-',
            siteName: item.siteName || '-',

            contractorName: item.subContractorName || '-',

            createdName: item.employeeName || '-',

            totNos: item.totNos ?? 0,
            totAmt: item.totAmt ?? 0,

            status: item.appType || '-',
          }));

          this.columnTotals = {
            totNos: this.attendanceListData.reduce((sum, row) => sum + (row.totNos || 0), 0),
            totAmt: this.attendanceListData.reduce((sum, row) => sum + (row.totAmt || 0), 0),
          };

          this.loading = false;
          this.cdr.detectChanges();
        },

        error: (error) => {
          console.error('Error loading attendance:', error);
          this.error = 'Failed to load attendance list';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  clearProjectSelection(): void {
    this.attendanceFilter.projectId = null;
    this.attendanceFilter.projectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;

  }

  toggleWorkTypeDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.workTypeDropdownOpen = !this.workTypeDropdownOpen;
  }

  selectWorkType(option: any): void {
    this.selectedWorkType = option;
    this.workTypeDropdownOpen = false;
  }

  clearWorkType(): void {
    this.selectedWorkType = { value: '', label: '' };
    this.workTypeDropdownOpen = false;
  }

  // Get label for work type
  getWorkTypeLabel(value: string): string {
    const option = this.typeOptions.find((opt) => opt.value === value);
    return option ? option.label : value || '-';
  }

  // Get label for shift
  getShiftLabel(value: string): string {
    const option = this.shiftOptions.find((opt) => opt.value === value);
    return option ? option.label : value || '-';
  }

  handleView(item: any): void {

    this.router.navigate(['/subcontractor-attendance'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'subcontractor-attendance-list',
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }


  handleEdit(item: any): void {
    if (!item.id) return;

    // Check with backend if editable
    this.subcontractorlistService.getSubContLabAttById(item.id, true).subscribe({
      next: (res: any) => {
        const data = res?.result;

        if (!data) {
          this.showAlert('Attendance record not found.');
          return;
        }

        // Check for backend message
        if (res?.success === false) {
          // Show backend-provided message
          this.showAlert(res.message || 'Cannot edit this attendance.');
          return;
        }

        // Otherwise, navigate to edit page
        this.router.navigate(['/subcontractor-attendance'], {
          queryParams: {
            id: item.id,
            mode: 'edit',
            fromPage: 'subcontractor-attendance-list',
          },
        });

      },
      error: (err) => {
        console.error('Error checking edit status', err);
        const message = err?.error?.message || 'Failed to check attendance status.';
        this.showAlert(message);
      }
    });
  }


  hideDeleteError(): void {
    this.showDeleteErrorModal = false;
    this.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }

  onDeleteConfirm(item: any): void {

    // Show deleting loader
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.subcontractorlistService.deleteSubContLabAtt(item.id).subscribe({

      next: (res: any) => {
        const message = res?.message || 'Attendance deleted successfully';

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
        }

        this.cdr.detectChanges();

        // Refresh list after success animation
        setTimeout(() => {
          this.loadAttendanceList();
        }, 1500);
      },

      error: (error) => {
        const errorMsg =
          error?.error?.message ||
          `Failed to delete attendance (Error ${error.status})`;

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
        }

        this.cdr.detectChanges();
      }

    });
  }

  cancelDelete(): void {
    if (this.confirmModalInstance) {
      this.confirmModalInstance.hide();
    }
    this.itemToDelete = null;
  }

  closeModal(): void {
    if (this.viewModalInstance) {
      this.viewModalInstance.hide();
    }
    this.isModalOpen = false;
    this.selectedAttendanceItem = null;
  }

  getSelectedItemsCount(): number {
    return this.selectedAttendanceItem?.mMatReqMasLink?.length || 0;
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectName: string): void {
    const project = this.originalProjects.result.find(
      (p: any) => p.projectName.trim() === projectName.trim(),
    );

    if (project) {
      this.attendanceFilter.projectId = project.id;
      this.attendanceFilter.projectName = projectName;
    } else {
      this.attendanceFilter.projectId = null;
      this.attendanceFilter.projectName = '';
    }

    this.projectSearchText = '';
    this.projectDropdownOpen = false;

  }

}
