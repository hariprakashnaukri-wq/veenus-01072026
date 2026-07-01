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
import { FormsModule } from '@angular/forms';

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
import { MrnPreApprovalApiResponse } from './mrn-pre-approval.interfaces';
import { environment } from '../../../../../environment/environment';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';
import { ApprovalConfig, ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { forkJoin } from 'rxjs';
import { printMaterialIndent } from '../material-request-list/material-request-mrn-print.service';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";

@Component({
  selector: 'app-mrn-pre-approval',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    DataTableComponent,
    CommonModule,
    SmartContainerComponent,
    RevertModalComponent,
    FormsModule,
    ViewModalComponent,
    AlertModalComponent,
  ],
  templateUrl: './mrn-pre-approval.component.html',
})
export class MrnPreApprovalComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;
  viewModalLoading: boolean = false;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'MRN Pre-Approval List',
    redirectURL: '/mrn-pre-approval',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  showAlertModal: boolean = false;
  alertType: 'error' | 'warning' | 'info' = 'error';
  alertMessage: string = '';

  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';
  activeTab: 'pending' | 'verified' = 'pending';
  alertModalMessage: string = '';
  private pendingAction: (() => void) | null = null;
  showViewModal: boolean = false;
  viewModalData: any = null;
  viewMaterials: any[] = [];
  paginatedViewMaterials: any[] = [];

  visibleIcons = ['view', 'preapprove', 'delete', 'print'];

  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  modalGrandTotal: number = 0;

  showBalQty: boolean = false;

  showVerifiedBy: boolean = false;
  showPreapprovedBy: boolean = false;
  approvalConfig: ApprovalConfig | null = null;

  // Filter state
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];


  pendingColumns: TableColumn[] = [];
  approvedColumns: TableColumn[] = [];

  private buildColumns(): void {
    // Pending Columns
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
      this.pendingColumns.push({ key: 'verifyBy', label: 'Verified By' });
    }

    // Approved Columns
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
      this.approvedColumns.push({ key: 'verifyName', label: 'Verified By' });
    }

    if (this.showPreapprovedBy) {
      this.approvedColumns.push({ key: 'preApprovedName', label: 'Pre-Approved By' });
    }

    this.cdr.detectChanges();
  }

  pendingCustomActions: ActionButton[] = [
    {
      type: 'preapprove',
      label: 'Pre-Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Pre-approve this request',
    },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    width: 'max-w-7xl',
    columns: [],
  };

  approvedCustomActions: ActionButton[] = [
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

  private readonly PENDING_API = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetAllTobePreApproval`;
  private readonly APPROVED_API = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetPreApprovedList`;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
    private paginationService: PaginationService,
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

  // Update onFromDateChange to be a proper event handler
  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }
  onSearch(): void {
    this.loadApprovedList();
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

        // IMPORTANT: Rebuild columns after config is loaded
        this.buildColumns();

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load approval config:', err);
        this.showVerifiedBy = false;
        this.showPreapprovedBy = false;
        this.buildColumns();
        this.cdr.detectChanges();
      },
    });

    this.balQtyVisibility.getShowBalQty().subscribe((visible) => {
      this.showBalQty = visible;
      this.updateMaterialsTableConfig();
      this.cdr.detectChanges();
    });

    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
  }

  private updateMaterialsTableConfig(): void {
    const baseColumns = [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '80px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '130px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right', width: '90px' },
      ...(this.showBalQty
        ? [{ key: 'balQty', label: 'Bal Qty', type: 'number', align: 'right', width: '90px' }]
        : []),
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '130px' },
    ];

    this.materialsTableConfig = {
      dataKey: 'mMatReqMasLink',
      showSerialNumber: true,
      showTotal: false,
      width: 'max-w-7xl',
      columns: baseColumns as any,
    };
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();
  }

  handleView(item: any): void {
    if (this.activeTab === 'pending') {
      this.handlePendingView(item);
    } else {
      this.handleApprovedView(item);
    }
  }

  private handlePendingView(item: any): void {
    this.viewModalOpen = true;
    this.viewModalLoading = true;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetTobeApprovalByIDS?id=${item.id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        console.log('🔍 API Response:', response);

        if (!response?.success || !response?.result) {
          console.error('❌ Invalid response');
          this.viewModalOpen = false;
          this.viewModalLoading = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;
        console.log('✅ Data:', data);

        // ✅ FIX: Build fields array properly WITHOUT nested spread
        const fields: FirstRowField[] = [
          { isConfig: true, maxFieldsInFirstRow: 4 },
          { label: 'REQ NO', value: data.ReqOrdNo?.trim() || '-', class: 'font-bold' },
          { label: 'REQ DATE', value: this.formatDate(data.ReqOrdDate) || '-' },
          { label: 'DUE DATE', value: this.formatDate(data.ReqdueDate) || '-' },
          {
            label: 'PROJECT NAME',
            value: data.ProjectName?.trim() || '-',
            truncate: true,
            maxWidth: '300px',
            truncateLength: 100,
          },
          {
            label: 'SITE NAME',
            value: data.SiteName?.trim() || '-',
            truncate: true,
            maxWidth: '300px',
            truncateLength: 100,
          },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.RequestType) || '-' },
          { label: 'PREPARED BY', value: data.CreatedName?.trim() || '-' },
        ];

        // ✅ FIX: Add verified by AFTER array construction
        if (this.showVerifiedBy) {
          fields.push({ label: 'VERIFIED BY', value: data.VerifyName?.trim() || '-' });
        }

        // ✅ FIX: Remarks always goes last
        fields.push({ label: 'REMARKS', value: data.ReqRemarks?.trim() || '-' });

        this.viewModalFirstRowConfig = fields;
        console.log('🎯 viewModalFirstRowConfig:', this.viewModalFirstRowConfig);

        // ✅ FIX: Handle NULL stockQty properly
        const materials = (data.mMatReqMasLink || []).map((d: any) => ({
          materialName: d.MaterialName?.trim() || '-',
          scaleName: d.ScaleName?.trim() || '-',
          stockQty: Number(d.StockQty ?? 0) || 0, // ← Use ?? nullish coalescing
          balQty: Number(d.BalQty ?? 0) || 0,
          reqQty: Number(d.req_qty ?? 0) || 0,
          qty: Number(d.qty ?? 0) || 0,
          remarks: d.remarks?.trim() || '',
          reqDescription: d.Description?.trim() || '',
        }));

        console.log('📦 Mapped Materials:', materials);

        // ✅ Set data and open modal
        this.selectedRowForView = { mMatReqMasLink: materials };
        console.log('👁️ selectedRowForView:', this.selectedRowForView);

        this.viewModalLoading = false;
        this.viewModalOpen = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Pending view error:', err);
        this.viewModalOpen = false;
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  public handleApprovedView(item: any): void {
    this.viewModalOpen = true;
    this.viewModalLoading = true;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetFinalApproveMasById/${item.id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.viewModalOpen = false;
          this.viewModalLoading = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;

        // ✅ FIX: Build array properly
        const fields: FirstRowField[] = [
          { isConfig: true, maxFieldsInFirstRow: 4 },
          { label: 'REQ NO', value: data.reqOrdNo?.trim() || '-', class: 'font-bold' },
          { label: 'REQ DATE', value: this.formatDate(data.reqOrdDate) },
          { label: 'DUE DATE', value: this.formatDate(data.reqdueDate) },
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
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.requestType?.trim() || '') },
          { label: 'PREPARED BY', value: data.createdName?.trim() || '-' },
        ];

        // ✅ Add conditional fields AFTER
        if (this.showVerifiedBy) {
          fields.push({ label: 'VERIFIED BY', value: data.verifyName?.trim() || '-' });
        }

        if (this.showPreapprovedBy) {
          fields.push({ label: 'PRE-APPROVED BY', value: data.preApprovedName?.trim() || '-' });
        }

        fields.push({ label: 'REMARKS', value: data.reqRemarks?.trim() || '-' });

        this.viewModalFirstRowConfig = fields;

        // ✅ Fix materials mapping
        const materials = (data.mMatReqMasLink || []).map((m: any) => ({
          materialName: m.materialName?.trim() || '-',
          scaleName: m.scaleName?.trim() || '-',
          stockQty: Number(m.stockQty ?? 0) || 0,
          ...(this.showBalQty ? { balQty: Number(m.balQty ?? 0) || 0 } : {}),
          reqQty: Number(m.reqQty ?? 0) || 0,
          qty: Number(m.qty ?? 0) || 0,
          remarks: m.remarks?.trim() || '',
          reqDescription: m.reqDescription?.trim() || '',
        }));

        this.selectedRowForView = { mMatReqMasLink: materials };
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.viewModalOpen = false;
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.viewMaterials = [];
    this.paginatedViewMaterials = [];
    this.cdr.detectChanges();
  }

  onViewPaginationChange(state: PaginationState): void {
    this.paginatedViewMaterials = this.paginationService.getPaginatedData(this.viewMaterials);
    this.cdr.detectChanges();
  }

  getViewDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http.get<MrnPreApprovalApiResponse>(this.PENDING_API).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: item.reqOrdNo?.trim() || '',
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            projectName: item.projectName || '',
            siteName: item.siteName || '',
            verifyBy: item.verifyName || '',
            createdBy: item.createdName || '',
            preApprovalStatus: item.preApprovalStatus || 'N',
            requestType: this.getRequestTypeLabel(item.requestType),
            reqRemarks: item.reqRemarks,
          }));
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending pre-approvals');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading pending pre-approvals:', err);
        this.errorPending = 'Failed to load pending pre-approvals';
        this.toastService.error('Error loading pending pre-approvals');
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Load Approved List
  loadApprovedList(): void {
    this.loadingApproved = true;
    this.errorApproved = null;

    const params: string[] = [`fromDate=${this.fromDate}`, `toDate=${this.toDate}`];
    if (this.filterProjectId) params.push(`projectId=${this.filterProjectId}`);
    const url = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetPreApprovedList?${params.join('&')}`;

    this.http.get<MrnPreApprovalApiResponse>(url).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.approvedData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: (item.reqOrdNo || '').trim(),
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            projectName: item.projectName?.trim() || 'N/A',
            siteName: item.siteName?.trim() || 'N/A',
            createdBy: item.createdName?.trim() || 'N/A',
            verifyName: item.verifyName?.trim() || 'N/A',
            preApprovedBy: item.preApprovedName || 'N/A',
            preApprovedName: item.preApprovedName?.trim() || item.verifyName?.trim() || 'N/A', // ← priority to preApprovedName
            preApprovalStatus: item.preApprovalStatus || item.preApproveStatus || 'Y',
            requestType: this.getRequestTypeLabel(item.requestType),
          }));

          console.log('approvedData sample:', this.approvedData[0]);
        } else {
          this.errorApproved = 'Invalid response format';
          this.toastService.error('Failed to load pre-approved list');
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading pre-approved list:', err);
        this.errorApproved = 'Failed to load pre-approved list';
        this.toastService.error('Error loading pre-approved list');
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Format date helper
  // Format date helper
  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  // Get request type label - FIXED
  getRequestTypeLabel(requestType: string): string {
    const types: { [key: string]: string } = {
      PO: 'General Items',
      CP: 'Asset Materials',
      G: 'General Items',
      T: 'Transfer',
    };
    return types[requestType?.trim()] || requestType?.trim() || 'N/A';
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
      case 'preapprove':
        this.handlePreApprove(row);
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

  // Handle Pre-Approve
  handlePreApprove(item: any): void {
    this.router.navigate(['/mrn-pre-approval-request'], {
      queryParams: {
        id: item.id,
        reqOrdNo: item.reqOrdNo,
      },
    });
  }

  // Handle Delete
  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/Delete/${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        console.log('Delete response:', response);

        if (response && response.success) {
          // Success - set status immediately
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
            this.dataTable.deleteSuccessMessage = response.message;
          }

          // Trigger change detection
          this.cdr.detectChanges();

          // Refresh list after modal auto-closes
          setTimeout(() => {
            this.loadPendingList();
          }, 2500);
        } else {
          // Handle the error response when success is false
          const errorMessage = response?.message || 'Failed to delete request';

          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }

          this.cdr.detectChanges();
          console.error('Delete failed:', errorMessage);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting request:', err);

        // Extract error message from different possible locations
        let errorMessage = 'Failed to delete request';

        if (err?.error?.result) {
          errorMessage = err.error.result;
        } else if (err?.error?.message) {
          errorMessage = err.error.message;
        } else if (err?.message) {
          errorMessage = err.message;
        } else if (typeof err?.error === 'string') {
          errorMessage = err.error;
        }

        // Set error status
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }

        // Force change detection
        this.cdr.detectChanges();
      },
    });
  }

  // Handle Print
  // Handle Print
  handlePrint(item: any): void {
    this.viewModalLoading = true; // optional: show loading if you want

    const printApi = this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialReqOrdMas/PrintMRN?reqOrdMasId=${item.id}`,
    );

    forkJoin([printApi, this.approvalWorkflowService.getApprovalConfig()]).subscribe({
      next: ([printData, approvalConfig]) => {
        this.viewModalLoading = false;

        if (!printData?.success || !printData?.result?.length) {
          this.showAlert(printData?.message || 'No print data found.');
          return;
        }

        // FIXED: Pass approvalConfig as second argument
        printMaterialIndent(printData, approvalConfig).catch((error) => {
          console.error('Print preview error:', error);
          this.showAlert('Failed to open print preview.');
        });
      },
      error: (err: HttpErrorResponse) => {
        this.viewModalLoading = false;
        console.error('Error in print forkJoin:', err);
        this.showAlert(err?.error?.message || 'Failed to load print data.');
      },
    });
  }

  // Handle Revert
  handleRevert(item: any): void {
    this.currentRevertId = item.id;

    // Set modal details
    this.revertDetails = [
      { label: 'REQ NO', value: item.reqOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: item.projectName || '-' },
      { label: 'SITE', value: item.siteName || '-' },
      { label: 'REQ TYPE', value: item.requestType || '-' },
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

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/RevertMRNPreApproval/${this.currentRevertId}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        if (response && response.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Pre-approval reverted successfully';

          // Refresh lists after modal auto-closes
          setTimeout(() => {
            this.loadApprovedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || 'Failed to revert pre-approval';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error reverting pre-approval:', err);

        let errorMessage = 'Failed to revert pre-approval';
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

  // === UPDATE showAlert method ===
  showAlert(message: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  // === UPDATE hideAlert method ===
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
