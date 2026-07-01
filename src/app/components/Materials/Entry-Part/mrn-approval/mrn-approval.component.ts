import {
  Component,
  OnInit,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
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
import { ExportColumn, ExportService } from '../../../../services/form/export.service';
import { MaterialRequestApproval } from './mrn-approval.service';
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { environment } from '../../../../../environment/environment';
import { FormsModule } from '@angular/forms';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';
import { ApprovalConfig, ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { forkJoin } from 'rxjs';
import { printMaterialIndent } from '../material-request-list/material-request-mrn-print.service';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";

@Component({
  selector: 'app-mrn-approval',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [DataTableComponent, CommonModule, FormsModule, SmartContainerComponent, RevertModalComponent, AlertModalComponent],
  templateUrl: './mrn-approval.component.html',
})
export class MrnApprovalComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;
  showBalQty: boolean = false;
  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  modalGrandTotal: number = 0;

  showAlertModal: boolean = false;
  alertType: 'error' | 'warning' | 'info' = 'error';
  alertMessage: string = '';

  showVerifiedBy: boolean = false;
  showPreapprovedBy: boolean = false;
  approvalConfig: ApprovalConfig | null = null;

  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    width: "max-w-7xl",
    columns: [],
  };

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'MRN Final Approval List',
    redirectURL: '/mrn-final-approval',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  activeTab: 'pending' | 'approved' = 'pending';
  alertModalMessage: string = '';
  private pendingAction: (() => void) | null = null;

  pendingColumns: TableColumn[] = [];
  approvedColumns: TableColumn[] = [];

  private buildColumns(): void {
    // Pending Columns (To Be Approved)
    this.pendingColumns = [
      { key: 'sno', label: 'S.No' },
      { key: 'reqOrdNo', label: 'Req No' },
      { key: 'reqOrdDate', label: 'Req Date' },
      { key: 'reqdueDate', label: 'Req Due Date' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'siteName', label: 'Site Name' },
      { key: 'requestType', label: 'Req Type' },
      { key: 'createdBy', label: 'Prepared By' },
    ];

    if (this.showVerifiedBy) {
      this.pendingColumns.push({ key: 'verifiedBy', label: 'Verified By' });
    }

    if (this.showPreapprovedBy) {
      this.pendingColumns.push({ key: 'preApprovedBy', label: 'Pre-Approved By' });
    }

    // Approved Columns (Final Approved)
    this.approvedColumns = [
      { key: 'sno', label: 'S.No' },
      { key: 'reqOrdNo', label: 'Req No' },
      { key: 'reqOrdDate', label: 'Req Date' },
      { key: 'reqdueDate', label: 'Req Due Date' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'siteName', label: 'Site Name' },
      { key: 'requestType', label: 'Req Type' },
      { key: 'createdBy', label: 'Prepared By' },
    ];

    if (this.showVerifiedBy) {
      this.approvedColumns.push({ key: 'verifiedBy', label: 'Verified By' });
    }

    if (this.showPreapprovedBy) {
      this.approvedColumns.push({ key: 'preApprovedName', label: 'Pre-Approved By' });
    }

    // Final Approved By should always show in approved tab
    this.approvedColumns.push({ key: 'approvedBy', label: 'Final Approved By' });

    this.cdr.detectChanges();
  }

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Final Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Final approve this request',
    },
  ];

  approvedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert final approval',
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

  // Filter state
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];



  constructor(
    private materialRequestService: MaterialRequestApproval,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
    private http: HttpClient,
    private balQtyVisibility: BalQtyVisibilityService,
    private approvalWorkflowService: ApprovalWorkflowService,
  ) { }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }


  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  fetchProjects(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.result) {
          this.projects = response.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
          this.updateFilterDropdowns();
        }
      },
      error: (err) => console.error('Error fetching projects:', err),
    });
  }

  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.filterProjectName || '' },
    ];
  }

  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;
    if (dropdownIndex === 0) {
      this.selectProject(option.label);
    }
  }

  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    const { dropdownIndex } = event;
    if (dropdownIndex === 0) {
      this.clearProjectSelection();
    }
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  selectProject(projectLabel: string): void {
    const found = this.projects.find((p) => p.label === projectLabel);
    this.filterProjectName = projectLabel;
    this.filterProjectId = found ? Number(found.value) : null;
    this.updateFilterDropdowns();
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.updateFilterDropdowns();
  }


  ngOnInit(): void {

    this.approvalWorkflowService.getApprovalConfig().subscribe({
      next: (config: ApprovalConfig) => {
        this.approvalConfig = config;
        this.showVerifiedBy = config?.isVerification || false;
        this.showPreapprovedBy = config?.isPreApproval || false;

        console.log('Approval Config loaded:', config);

        // Rebuild columns after getting config
        this.buildColumns();

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load approval config:', err);
        this.showVerifiedBy = false;
        this.showPreapprovedBy = false;
        this.buildColumns();   // ← Important
        this.cdr.detectChanges();
      }
    });

    this.balQtyVisibility.getShowBalQty().subscribe(visible => {
      this.showBalQty = visible;
      this.updateMaterialsTableConfig();
      this.cdr.detectChanges();
    });

    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();

    // Fallback call (in case config takes time)
    this.buildColumns();
  }

  // ADD this method (same pattern as pre-approval)
  private updateMaterialsTableConfig(): void {
    const baseColumns = [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '180px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '130px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right', width: '100px' },
      ...(this.showBalQty ? [{ key: 'balQty', label: 'Bal Qty', type: 'number', align: 'right', width: '100px' }] : []),
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '100px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '100px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '150px' },
    ];

    this.materialsTableConfig = {
      ...this.materialsTableConfig,
      columns: baseColumns as any,
    };
  }

  // Switch between tabs
  switchTab(tab: 'pending' | 'approved'): void {
    this.activeTab = tab;
  }

  // Load To Be Final Approved List
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.materialRequestService.getAllToBeFinalApproval().subscribe({
      next: (response) => {
        console.log('Pending final approvals response:', response);

        // Handle nested response structure
        let resultData = response?.result || response;

        if (resultData && Array.isArray(resultData)) {
          this.pendingData = resultData.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: item.reqOrdNo?.trim() || '',
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            requestType: this.getRequestTypeLabel(item.requestType),
            projectName: item.projectName?.trim() || 'N/A',
            siteName: item.siteName?.trim() || 'N/A',
            // prepared by
            verifiedBy: item.verifyName || 'N/A', // pre-approved / verified by
            createdBy: item.createdName || 'N/A', // PREPARED BY
            preApprovedBy: item.preApprovedName || 'N/A', // PRE-APPROVED BY (priority to preApprovedName)
            approvedBy: item.approvedName || item.ApprovedName || '-', // FINAL APPROVED BY                 // ← new
            verifyStatus: item.verifyStatus || 'N',
            approveStatus: item.approveStatus || 'N',
            // keep mMatReqMasLink as-is
          }));
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending final approvals');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error loading pending final approvals:', err);
        this.errorPending = 'Failed to load pending final approvals';
        this.toastService.error('Error loading pending final approvals');
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Load Final Approved List
  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    this.materialRequestService.getAllFinalApprovalWithFilters(this.fromDate, this.toDate, this.filterProjectId).subscribe({
      next: (response) => {
        console.log('Final approved list response:', response);

        // Handle nested response structure
        let resultData = response?.result || response;

        if (resultData && Array.isArray(resultData)) {
          this.approvedData = resultData.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,

            reqOrdNo: (item.ReqOrdNo || item.reqOrdNo)?.trim() || '',
            reqOrdDate: this.formatDate(item.ReqOrdDate || item.reqOrdDate),
            reqdueDate: this.formatDate(item.ReqdueDate || item.reqdueDate),

            requestType: this.getRequestTypeLabel(item.requestType || item.RequestType),

            projectName: item.projectName?.trim() || item.ProjectName?.trim(),

            siteName: item.siteName?.trim() || item.SiteName?.trim(),

            createdBy: item.createdName || item.CreatedName,

            // Pre-approval (verification) fields – use consistent name
            verifiedBy: item.verifyName || item.VerifiedName || item.preApprovedName,

            // Final approval fields
            approvedBy: item.approvedName || item.ApprovedName || item.approveName,

            approvedName: item.approvedName || item.ApprovedName || item.approveName,

            // Optional extra fields if needed later
            approvalNo: item.approveNo || item.ApprovalNo || '',
            approvalDate: this.formatDate(item.approveDate || item.ApprovalDate),

            verifyStatus: item.verifyStatus || 'Y',
            approveStatus: item.approveStatus || item.ApproveStatus || 'Y',
          }));
        } else {
          this.errorApproved = 'Invalid response format';
          this.toastService.error('Failed to load final approved list');
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error loading final approved list:', err);
        this.errorApproved = 'Failed to load final approved list';
        this.toastService.error('Error loading final approved list');
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Get human-readable label for request/purchase type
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


  handleView(item: any): void {
    const id = item.id;
    if (!id) return;

    // Fetch fresh data from API for view modal
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetFinalApproveMasById/${id}`
      )
      .subscribe({
        next: (response) => {
          if (!response?.success || !response?.result?.materialReqOrdMas) return;

          const data = response.result.materialReqOrdMas;

          this.viewModalFirstRowConfig = [
            { isConfig: true, maxFieldsInFirstRow: 4 },
            { label: 'REQ NO', value: data.reqOrdNo?.trim() || '-', class: 'font-bold' },
            { label: 'REQ DATE', value: this.formatDate(data.reqOrdDate), isDate: false },
            { label: 'DUE DATE', value: this.formatDate(data.reqdueDate), isDate: false },
            {
              label: 'PROJECT NAME',
              value: data.projectName?.trim() || '-',
              truncate: true,
              maxWidth: '300px',
              truncateLength: 100,
            },
            {
              label: 'SITE NAME',
              value: data.siteName?.trim() || '-',
              truncate: true,
              maxWidth: '300px',
              truncateLength: 100,
            },
            {
              label: 'REQ TYPE',
              value: this.getRequestTypeLabel(data.requestType?.trim() || ''),
            },
            { label: 'PREPARED BY', value: data.createdName?.trim() || '-' },
            {
              label: 'VERIFIED BY',
              value: data.preApprovedName?.trim() || data.verifyName?.trim() || '-',
            },
            {
              label: 'REMARKS',
              value: data.reqRemarks?.trim(),
            },
          ];

          if (this.activeTab === 'approved') {
            this.viewModalFirstRowConfig.push({
              label: 'FINAL APPROVED BY',
              value: data.approvedName?.trim() || '-',
            });
          }



          this.selectedRowForView = {
            mMatReqMasLink: (data.mMatReqMasLink || []).map((m: any) => ({
              ...m,
              qty: Number(m.qty ?? 0).toFixed(2),
              reqQty: Number(m.reqQty ?? 0).toFixed(2),
              ...(this.showBalQty ? { balQty: Number(m.balQty ?? 0).toFixed(2) } : {}),
            })),
          };

          this.viewModalOpen = true;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching view details:', err);
        },
      });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';

    const datePart = dateString.split('T')[0];
    const parts = datePart.split('-');

    if (parts.length !== 3) return '';

    const year = parts[0];
    const month = parts[1];
    const day = parts[2];

    return `${day}-${month}-${year}`;
  }

  get currentCustomActions(): ActionButton[] {
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.approvedCustomActions;
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'print':
        this.handlePrint(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  // Handle Export
  handleExport(format: string): void {
    console.log('Export as:', format);
    this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  // Handle Final Approve
  handleApprove(item: any): void {
    this.router.navigate(['/mrn-approval-form'], {
      queryParams: {
        id: item.id,
      },
    });
  }


  handlePrint(item: any): void {
    const printApi = this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialReqOrdMas/PrintMRN?reqOrdMasId=${item.id}`
    );
    forkJoin([printApi, this.approvalWorkflowService.getApprovalConfig()]).subscribe({
      next: ([printData, approvalConfig]) => {
        if (!printData?.success || !printData?.result?.length) {
          this.showAlert(printData?.message || 'No print data found.');
          return;
        }
        printMaterialIndent(printData, approvalConfig)
          .catch(() => this.showAlert('Failed to open print preview.'));
      },
      error: (err: HttpErrorResponse) => {
        this.showAlert(err?.error?.message || 'Failed to load print data.');
      },
    });
  }


  handleRevert(item: any): void {
    this.currentRevertId = item.id;

    // Set modal details
    this.revertDetails = [
      { label: 'REQ NO', value: item.reqOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: item.projectName || '-' },
      { label: 'SITE', value: item.siteName || '-' },
      { label: 'REQ TYPE', value: item.requestType || '-' },
      { label: 'APPROVED BY', value: item.approvedBy || '-' },
    ];

    // Reset status and open modal
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  confirmRevert(): void {
    if (!this.currentRevertId) return;

    // Set processing state
    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    this.materialRequestService.revertMRNFinalApproval(this.currentRevertId).subscribe({
      next: (response: any) => {
        if (response && response.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Final approval reverted successfully';

          // Refresh lists after modal auto-closes
          setTimeout(() => {
            this.loadApprovedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || 'Failed to revert final approval';
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error reverting final approval:', err);

        let errorMessage = 'Failed to revert final approval';
        if (err?.error?.result) {
          errorMessage = err.error.result;
        } else if (err?.error?.message) {
          errorMessage = err.error.message;
        } else if (err?.message) {
          errorMessage = err.message;
        } else if (typeof err?.error === 'string') {
          errorMessage = err.error;
        }

        this.revertStatus = 'error';
        this.revertMessage = errorMessage;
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


  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/Delete/${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        console.log('Final Approval Delete Response:', response);

        if (response && response.success) {
          // Success
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();

          // Refresh both tabs after modal auto-closes
          setTimeout(() => {
            this.loadPendingList();
            this.loadApprovedList();
          }, 2500);
        } else {
          // Backend returned success: false
          const errorMessage = response?.message || 'Failed to delete request';

          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting final approval:', err);

        let errorMessage = 'Failed to delete request';

        if (err?.error?.result) errorMessage = err.error.result;
        else if (err?.error?.message) errorMessage = err.error.message;
        else if (err?.message) errorMessage = err.message;
        else if (typeof err?.error === 'string') errorMessage = err.error;

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }
        this.cdr.detectChanges();
      },
    });
  }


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

  showAlert(message: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.alertMessage = message || 'Something went wrong';
    this.alertType = type;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertMessage = '';
    this.alertType = 'error';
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
