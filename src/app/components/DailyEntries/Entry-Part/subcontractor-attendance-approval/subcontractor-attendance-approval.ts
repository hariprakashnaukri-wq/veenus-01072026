import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { CommonModule } from '@angular/common';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { MaterialTransferItem } from '../../../Materials/Entry-Part/material-transfer-request/material-transfer-request.interfaces';
import { environment } from '../../../../../environment/environment';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ToastService } from '../../../../services/ui/toast/toast.service';
import { ExportService } from '../../../../services/form/export.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { FormsModule, ReactiveFormsModule, FormGroup, FormBuilder } from '@angular/forms';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { SubcontractorattendanceService } from '../subcontractor-attendance/subcontractorattendance-service';
import { SubcontLabourAttendanceApprovalService } from './subcontractor-attendance-approval-service';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
import { SafeUrlPipe } from '../../../../pipes/safe-url.pipe';

interface SubContLabourAttendDet {
  id: number;
  labourCategoryName: string;
  nos: number;
  rate: number;
  otNos: number;
  otHrs: number;
  totalAmount: number;
  morotHrs: number;
  morotAmt: number;
  eveotHrs: number;
  eveotAmt: number;
  extra: number;
  extraAmt: number;
  shift: string;
  remarks: string;
}

interface SubContLabourAttendance {
  id: number;
  labourAttendanceNo: string;
  labourAttendanceDate: string;
  totNos: number;
  totAmt: number;
  projectName: string;
  siteName: string;
  subContractorName: string;
  employeeName: string;
  workShift: string;
  subContLabourAttendDetS: SubContLabourAttendDet[];
}

@Component({
  selector: 'app-subcontractor-attendance-approval',
  imports: [
    DataTableComponent,
    CommonModule,
    SmartContainerComponent,
    RevertModalComponent,
    ViewModalComponent,
    AlertModalComponent,
    FormsModule,
    ReactiveFormsModule,
    FilterPipe,
    ImageModalComponent,
    SafeUrlPipe,
  ],
  templateUrl: './subcontractor-attendance-approval.html',
})
export class SubcontractorAttendanceApproval {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Subcontractor Attendance Approval List',
    redirectURL: '/',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Add these properties to the class (near other modal/alert properties)
  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;
  viewModalOpen = false;
  loadingViewData: boolean = false;

  revertModalOpen: boolean = false;
  revertModalStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertModalMessage: string = '';
  revertModalDetails: { label: string; value: string }[] = [];
  private pendingRevertId: number | null = null;


  pendingColumnTotals: any = { TotNos: 0, TotAmt: 0 };
  approvedColumnTotals: any = { TotNos: 0, TotAmt: 0 };

  // ── Image Modal ──────────────────────────────────────────────────────────
  showInwardImageModal: boolean = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading: boolean = false;
  inwardImagesError: string | null = null;
  currentInwardId: number = 0;

  showImageViewerModal: boolean = false;
  selectedImageUrl: string = '';
  selectedImageName: string = '';

  // Tab management

  // Alert Modal properties
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  private pendingAction: (() => void) | null = null;

  columnTotals: any = {};

  // Columns for To Be Approved tab
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'LabourAttendanceNo', label: 'ATTENDANCE NO' },
    { key: 'LabourAttendanceDate', label: 'DATE' },
    { key: 'ProjectName', label: 'PROJECT NAME' },
    { key: 'SiteName', label: 'SITE NAME' },
    { key: 'SubcontractName', label: 'SUB CONTRACTOR NAME' },
    { key: 'Type', label: 'WORK TYPE' },
    { key: 'TotNos', label: 'TOTAL NOS', align: 'right', type: 'number' },
    { key: 'TotAmt', label: 'TOTAL AMOUNT', align: 'right', type: 'currency' },
    { key: 'preparedby', label: 'PREPARED BY' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' }, // Serial Number
    { key: 'LabourAttendanceNo', label: 'ATTENDANCE NO' },
    { key: 'LabourAttendanceDate', label: 'DATE' },
    { key: 'ProjectName', label: 'PROJECT NAME' },
    { key: 'SiteName', label: 'SITE NAME' },
    { key: 'SubcontractName', label: 'SUB CONTRACTOR NAME' },
    { key: 'WorkTypeName', label: 'WORK TYPE' },
    { key: 'TotNos', label: 'TOTAL NOS', align: 'right', type: 'number' },
    { key: 'TotAmt', label: 'TOTAL AMOUNT', align: 'right', type: 'currency' },
    //{ key: 'AppStatus', label: 'APPROVAL STATUS' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'details', // matches API array
    showSerialNumber: true,
    showTotal: true,
    columns: [
      {
        key: 'subContractorname',
        label: 'Sub Contractor Name',
        type: 'text',
        align: 'left',
        width: '220px',
      },
      {
        key: 'labourCategoryName',
        label: 'Category Name',
        type: 'text',
        align: 'left',
        width: '160px',
      },
      //{ key: 'siteName', label: 'Site', type: 'text', align: 'left', width: '200px' },
      { key: 'nos', label: 'Nos', type: 'number', align: 'right', width: '100px', showSum: true },
      {
        key: 'rate',
        label: 'Rate',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },

      {
        key: 'extra',
        label: 'Extra',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },
      {
        key: 'morotHrs',
        label: 'MOR OT Hrs',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },
      {
        key: 'morotAmt',
        label: 'MOR OT AMT',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },
      {
        key: 'eveotHrs',
        label: 'EVE OT Hrs',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },
      {
        key: 'eveotAmt',
        label: 'EVE OT AMT',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },
      {
        key: 'extraAmt',
        label: 'Extra Amt',
        type: 'number',
        align: 'right',
        width: '100px',
        showSum: false,
      },
      {
        key: 'totalAmount',
        label: 'Total Amt',
        type: 'number',
        align: 'right',
        width: '120px',
        showSum: true,
      },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '180px' },
    ],
  };

  pendingCustomActions: ActionButton[] = [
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
    {
      type: 'view',
      label: 'View List',
      icon: 'view',
      tooltip: 'View Subcontractor Attendance',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve Subcontractor Attendance',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete Subcontractor Attendance',
    },
  ];

  approvedCustomActions: ActionButton[] = [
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
    {
      type: 'view',
      label: 'View List',
      icon: 'view',
      tooltip: 'View Attendance Details',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert pre-approval',
    },
  ];

  // Data arrays
  pendingData: any[] = [];
  approvedData: any[] = [];

  // Loading states
  loadingPending: boolean = false;
  loadingApproved: boolean = false;

  // Error states
  errorPending: string | null = null;
  errorApproved: string | null = null;

  private pendingRevertApproveStatus: string | null = null;
  private pendingRevertSubContLabAttendanceId: number | null = null;

  approvedFilterForm!: FormGroup;

  activeTab: 'pending' | 'verified' | 'approved' = 'pending';

  maxDate: string = new Date().toISOString().split('T')[0];

  typeOptions = [
    { value: 'N', label: 'NMR' },
    { value: 'R', label: 'RATE ' },
  ];

  projectDropdownOpen = false;
  selectedProjectName: string | null = null;
  selectedProjectId: number | null = null;
  projectSearchText = '';
  projects: { id: number; label: string }[] = []; // populate with your projects

  projectsLoading: boolean = false;
  originalProjects: { id: number; projectName: string }[] = [];

  originalSites: { id: number; siteName: string }[] = [];
  originalSubContractors: { id: number; subcontractorName: string }[] = [];

  projectOptions: any[] = [];
  siteOptions: any[] = [];
  subContractorOptions: any[] = [];

  subcontractors: { id: number; label: string }[] = []; // dropdown
  originalSubcontractors: { id: number; subcontractorName: string }[] = []; // raw API
  selectedSubcontractorName: string | null = null;
  selectedSubcontractorId: number | null = null;
  subcontractorDropdownOpen = false;
  subcontractorSearchText = '';

  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private subcontractorattendanceService: SubcontractorattendanceService,
    private approvalAttendanceService: SubcontLabourAttendanceApprovalService,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
    this.loadProjects();
    this.loadApprovedList();
  }


  get currentColumnTotals(): any {
    return this.activeTab === 'pending'
      ? this.pendingColumnTotals
      : this.approvedColumnTotals;
  }

  getDateBeforeDays(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // ── Load Projects ────────────────────────────────────────────────────────────
  loadProjects(): void {
    this.projectsLoading = true;

    this.subcontractorattendanceService.getProjects().subscribe({
      next: (projectsResponse) => {
        console.log(projectsResponse);

        this.originalProjects = projectsResponse.result || [];

        // 🔥 Fill the correct array used in HTML
        this.projects = this.originalProjects.map((p: any) => ({
          id: p.id,
          label: p.projectName,
        }));

        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load projects', err);
        this.projectsLoading = false;
        this.showAlert('Failed to load projects');
      },
    });
  }

  selectProject(label: string): void {
    const selected = this.projects.find((p) => p.label === label);
    this.selectedProjectName = label;
    this.selectedProjectId = selected?.id || null;
    this.projectDropdownOpen = false;

    // Reset subcontractor selection
    this.selectedSubcontractorName = null;
    this.selectedSubcontractorId = null;
    this.subcontractorSearchText = '';
    this.subcontractors = [];

    if (this.selectedProjectId) {
      this.onProjectChange(this.selectedProjectId);
    }
  }


  // ── When a Project is Selected ───────────────────────────────────────────────
  onProjectChange(projectId: number): void {
    this.subcontractorattendanceService.getSubContractors(projectId).subscribe({
      next: (res: any) => {
        console.log('Subcontractor API response:', res);

        // store original API data
        this.originalSubcontractors = res.result || [];

        // map data for dropdown
        this.subcontractors = this.originalSubcontractors.map((s: any) => ({
          id: s.id,
          label: s.subcontractorName,
        }));

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load subcontractors', err);
        this.showAlert('Failed to load subcontractors');
      },
    });
  }

  toggleProjectDropdown(event: Event) {
    event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  clearProjectSelection(): void {
    this.selectedProjectName = null;
    this.selectedProjectId = null;
    this.projectDropdownOpen = false;

    // Also reset subcontractors
    this.selectedSubcontractorName = null;
    this.selectedSubcontractorId = null;
    this.subcontractorSearchText = '';
    this.subcontractors = [];
  }

  toggleSubcontractorDropdown(event: Event) {
    event.stopPropagation();
    this.subcontractorDropdownOpen = !this.subcontractorDropdownOpen;
  }

  selectSubcontractor(label: string) {
    const selected = this.subcontractors.find((s) => s.label === label);

    this.selectedSubcontractorName = label;
    this.selectedSubcontractorId = selected?.id || null;

    this.subcontractorDropdownOpen = false;
  }

  clearSubcontractorSelection() {
    this.selectedSubcontractorName = null;
    this.selectedSubcontractorId = null;
    this.subcontractorDropdownOpen = false;
  }
  // ── When a Project is Selected ───────────────────────────────────────────────

  onStockAction(row: any): void {
    if (!row || !row.id) {
      this.showAlert('Invalid transfer request selected.');
      return;
    }

    const transferRequestId = row.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestVerify/MTRStockList?id=${transferRequestId}`;
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.approvalAttendanceService.getToBeApproved().subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.pendingData = res.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
          }));

          // Calculate totals for PENDING tab only
          this.pendingColumnTotals = {
            TotNos: this.pendingData.reduce((sum, row) => sum + (Number(row.TotNos) || 0), 0),
            TotAmt: this.pendingData.reduce((sum, row) => sum + (Number(row.TotAmt) || 0), 0),
          };
        } else {
          this.pendingData = [];
          this.pendingColumnTotals = { TotNos: 0, TotAmt: 0 };
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.errorPending = 'Failed to load pending attendance';
        this.pendingColumnTotals = { TotNos: 0, TotAmt: 0 };
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    console.log('Search clicked');

    if (this.activeTab === 'verified') {
      this.loadApprovedList();
    } else {
      this.loadPendingList();
    }
  }


  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    const filters = {
      fromDate: this.fromDate,
      toDate: this.toDate,
      projectId: this.selectedProjectId ?? undefined,
      subContractorId: this.selectedSubcontractorId ?? undefined,
    };

    this.approvalAttendanceService
      .getApprovedList(filters.fromDate, filters.toDate, filters.projectId, filters.subContractorId)
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.approvedData = res.result.map((item: any, index: number) => ({
              id: item.id,
              sno: index + 1,
              LabourAttendanceNo: item.LabourAttendanceNo,
              LabourAttendanceDate: item.LabourAttendanceDate,
              ProjectName: item.ProjectName,
              SiteName: item.SiteName,
              SubcontractName: item.SubcontractName,
              WorkTypeName: item.WorkTypeName,
              WorkShiftName: item.WorkShiftName,
              TotNos: item.TotNos,
              TotAmt: item.TotAmt,
              AppStatus: item.AppStatus,
              original: item,
            }));

            // Calculate totals for APPROVED tab only
            this.approvedColumnTotals = {
              TotNos: this.approvedData.reduce((sum, row) => sum + (Number(row.TotNos) || 0), 0),
              TotAmt: this.approvedData.reduce((sum, row) => sum + (Number(row.TotAmt) || 0), 0),
            };
          } else {
            this.approvedData = [];
            this.approvedColumnTotals = { TotNos: 0, TotAmt: 0 };
          }

          this.loadingApproved = false;
          this.cdr.detectChanges();
        },

        error: (err) => {
          console.error('Error loading approved attendance:', err);
          this.errorApproved = 'Failed to load approved attendance';
          this.approvedColumnTotals = { TotNos: 0, TotAmt: 0 };
          this.loadingApproved = false;
          this.cdr.detectChanges();
        },
      });
  }

  // Format date helper
  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  get currentCustomActions(): ActionButton[] {
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.approvedCustomActions;
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'view-images':
        this.openInwardImageModal(row.id);
        break;
      case 'view':
        this.handleView(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'delete':
        this.onDeleteConfirm(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      default:
        console.warn('Unknown action:', action);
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

    this.approvalAttendanceService.getSubContAttImages(id).subscribe({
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

    this.approvalAttendanceService.getSubContAttImages(this.currentInwardId).subscribe({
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

  handleView(item: any): void {

    this.router.navigate(['/subcontractor-attendance'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'subcontractor-attendance-approval-list',
      },
    });
  }

  // handleView(item: any): void {
  //   console.log(item);

  //   if (!item) {
  //     this.showAlert('Invalid attendance record selected.');
  //     return;
  //   }

  //   // Extract the correct record ID based on tab / structure
  //   const recordId =
  //     item.id || item.SubContLabAttendanceId || item.original?.SubContLabAttendanceId;

  //   if (!recordId) {
  //     this.showAlert('Invalid attendance record selected.');
  //     return;
  //   }

  //   this.openViewModal(recordId);
  // }

  private openViewModal(recordId: number): void {
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.selectedRowForView = null;
    this.cdr.detectChanges();

    this.approvalAttendanceService.getSubContLabAttById(recordId).subscribe({
      next: (res) => {
        this.loadingViewData = false;

        if (!res?.success || !res.result) {
          return;
        }

        const data = res.result;

        // Header info
        this.viewModalFirstRowConfig = [
          { label: 'ATTENDANCE NO', value: data.labourAttendanceNo },
          { label: 'DATE', value: this.formatDate(data.labourAttendanceDate) },
          { label: 'PROJECT NAME', value: data.projectName },
          { label: 'SITE NAME', value: data.siteName },
          { label: 'SUB CONTRACTOR NAME', value: data.subContractorName },
          { label: 'WORK TYPE', value: this.getWorkTypeLabel(data.workType) },
          { label: 'TOTAL NOS', value: data.totNos.toFixed(2) },
          { label: 'TOTAL AMOUNT', value: data.totAmt.toFixed(2) },
          { label: 'PREPARED BY', value: data.employeeName },
          { label: 'REMARKS', value: data.remarks },
        ];

        // Map table details
        this.selectedRowForView = {
          details: (data.subContLabourAttendDetS || []).map((row: any) => {
            const mappedRow: any = {};
            this.materialsTableConfig.columns.forEach((col) => {
              const key = col.key;
              mappedRow[key] = col.type === 'number' ? Number(row[key] ?? 0) : (row[key] ?? '-');
            });
            return mappedRow;
          }),
        };

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleExport(format: string): void {
    console.log('Export as:', format);
    //  this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  // handleApprove(item: any): void {
  //   this.router.navigate(['/subcontractor-attendance'], {
  //     queryParams: {
  //       id: item.id,
  //       mode: 'approve',
  //       fromPage: 'subcontractor-attendance-approval-list',
  //     },
  //   });
  // }

  handleApprove(item: any): void {
    if (!item?.id) {
      this.showAlert('Invalid record selected.');
      return;
    }

    const labrAttdId = item.id;

    this.approvalAttendanceService
      .getSubContLabAttById(labrAttdId, true)
      .subscribe({
        next: (response: any) => {
          if (response?.success !== true || !response?.result) {
            const errorMsg = response?.message || 'This record cannot be approved at this time.';
            this.showAlert(errorMsg);
            return;
          }

          const data = response.result;
          const details = data?.subContLabourAttendDetS || [];

          // ====================== UPDATED VALIDATION ======================
          // At least ONE of nos, morotHrs, or eveotHrs must be > 0 in any row
          const hasValidEntry = details.some((row: any) => {
            const nos = Number(row?.nos) || 0;
            const morotHrs = Number(row?.morotHrs) || 0;
            const eveotHrs = Number(row?.eveotHrs) || 0;

            return nos > 0 || morotHrs > 0 || eveotHrs > 0;
          });

          if (!hasValidEntry) {
            this.showAlert(
              'Cannot approve this attendance. At least one of Nos, MOR OT Hrs, or EVE OT Hrs must be greater than 0.'
            );
            return;
          }
          // ===========================================================

          // If validation passes, navigate to approve screen
          this.router.navigate(['/subcontractor-attendance'], {
            queryParams: {
              id: labrAttdId,
              mode: 'approve',
              fromPage: 'subcontractor-attendance-approval-list',
            },
          });
        },

        error: (err) => {
          console.error('CheckEdit API error:', err);
          const errorMsg =
            err?.error?.message ||
            err?.message ||
            'Failed to check approval permission. Please try again.';
          this.showAlert(errorMsg);
        }
      });
  }

  handleRevert(item: any): void {
    const subLabourId = item.id || item.original?.id;

    if (!subLabourId) {
      this.showAlert('Invalid attendance record selected.');
      return;
    }

    // ← Remove AppStatus check — approved list items are always approvable for revert
    this.pendingRevertSubContLabAttendanceId = subLabourId;

    this.revertModalOpen = true;
    this.revertModalStatus = 'idle';
    this.revertModalMessage = '';

    // ← Populate revertModalDetails for the modal to display
    this.revertModalDetails = [
      { label: 'Attendance No', value: item.LabourAttendanceNo || '-' },
      { label: 'Date', value: item.LabourAttendanceDate1 || item.LabourAttendanceDate || '-' },
      { label: 'Project', value: item.ProjectName || '-' },
      { label: 'Sub Contractor', value: item.SubcontractName || '-' },
      { label: 'Total Nos', value: String(item.TotNos || 0) },
      { label: 'Total Amt', value: String(item.TotAmt || 0) },
    ];

    this.cdr.detectChanges();
  }

  onRevertConfirm(): void {
    if (!this.pendingRevertSubContLabAttendanceId) {
      this.showAlert('Cannot revert: missing SubContractor Labour Attendance ID.');
      return;
    }

    this.revertModalStatus = 'processing';
    this.cdr.detectChanges();

    // Call service with only SubContLabAttendanceId
    this.approvalAttendanceService
      .revertApproved(this.pendingRevertSubContLabAttendanceId)
      .subscribe({
        next: (res: any) => {
          if (res?.success) {
            this.revertModalStatus = 'success';
            this.revertModalMessage = 'Approval reverted successfully.';

            // Refresh both pending & approved lists
            setTimeout(() => {
              this.loadPendingList();
              this.loadApprovedList();
              this.onRevertCancel();
            }, 1500);
          } else {
            this.revertModalStatus = 'error';
            this.revertModalMessage = res?.result || res?.message || 'Failed to revert approval';
          }
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.log(err);
          let errorMsg = 'Failed to revert approval';
          if (err?.error?.result) errorMsg = err.error.result;
          else if (err?.error?.message) errorMsg = err.error.message;
          else if (err?.message) errorMsg = err.message;

          this.revertModalStatus = 'error';
          this.revertModalMessage = errorMsg;
          this.cdr.detectChanges();
        },
      });
  }

  onRevertCancel(): void {
    this.revertModalOpen = false;
    this.revertModalStatus = 'idle';
    this.revertModalMessage = '';
    this.pendingRevertId = null;
    this.cdr.detectChanges();
  }

  onDeleteConfirm(item: any): void {
    if (!item || !item.id) {
      this.dataTableRef.deleteStatus = 'error';
      this.dataTableRef.deleteErrorMessage = 'Invalid attendance record selected.';
      this.cdr.detectChanges();
      return;
    }

    // Set status to deleting immediately
    this.dataTableRef.deleteStatus = 'deleting';
    this.dataTableRef.deleteErrorMessage = '';
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/SubContLabourAttendance/DeleteSubContLabAtt?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        console.log('Delete response:', response);

        if (response?.success) {
          // Success
          this.dataTableRef.deleteStatus = 'success';
          this.dataTableRef.deleteErrorMessage = '';
          this.cdr.detectChanges();

          // Refresh lists after modal auto-closes
          setTimeout(() => {
            if (this.activeTab === 'pending') {
              this.loadPendingList();
            } else {
              this.loadApprovedList();
            }
          }, 2500);
        } else {
          // API returned success: false
          const errorMsg =
            response?.result || response?.message || 'Failed to delete attendance record';
          this.dataTableRef.deleteStatus = 'error';
          this.dataTableRef.deleteErrorMessage = errorMsg;
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting attendance record:', err);

        let errorMsg = 'Failed to delete attendance record';

        if (err?.error?.result) {
          errorMsg = err.error.result;
        } else if (err?.error?.message) {
          errorMsg = err.error.message;
        } else if (err?.message) {
          errorMsg = err.message;
        } else if (typeof err?.error === 'string') {
          errorMsg = err.error;
        } else if (err.status === 404) {
          errorMsg = 'Attendance record not found.';
        } else if (err.status === 403 || err.status === 401) {
          errorMsg = 'You do not have permission to delete this attendance record.';
        }

        this.dataTableRef.deleteStatus = 'error';
        this.dataTableRef.deleteErrorMessage = errorMsg;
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

  getWorkTypeLabel(value: string): string {
    const option = this.typeOptions.find((opt) => opt.value === value);
    return option ? option.label : value || '-';
  }

  // Get current data based on active tab
  get currentData(): any[] {
    return this.activeTab === 'pending' ? this.pendingData : this.approvedData;
  }

  // Get current columns based on active tab
  get currentColumns(): TableColumn[] {
    return this.activeTab === 'pending' ? this.pendingColumns : this.approvedColumns;
  }

  // Get current loading state
  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingApproved;
  }

  // Get current error state
  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorApproved;
  }

  showAlert(message?: string): void {
    if (message) {
      this.alertModalMessage = message;
    }
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.pendingAction = null;
    this.cdr.detectChanges();
  }

  confirmAlertAction(): void {
    if (this.pendingAction) {
      this.pendingAction();
      this.pendingAction = null;
    } else {
      this.hideAlert();
    }
  }
}
