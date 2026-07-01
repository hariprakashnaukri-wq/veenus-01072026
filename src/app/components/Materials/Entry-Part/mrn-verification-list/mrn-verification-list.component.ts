import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { MaterialRequestVerificationService } from './mrn-request.service';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { ExportColumn, ExportService } from '../../../../services/form/export.service';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../../environment/environment';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';
import { forkJoin } from 'rxjs';
import { printMaterialIndent } from '../material-request-list/material-request-mrn-print.service';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';


interface MaterialRequest {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectName: string;
  siteName: string;
  requestType: string;
  createdName: string;
  verifyStatus: string;
  approveStatus: string;
  verifyName: string;
  mMatReqMasLink: any[];
  [key: string]: any;
}

@Component({
  selector: 'app-mrn-verification-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, RevertModalComponent, ViewModalComponent, AlertModalComponent, FormsModule],
  templateUrl: './mrn-verification-list.component.html',
})
export class MrnVerificationListComponent implements OnInit {
  // Revert modal properties
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;

  selectedRowForView: any = null;
  viewModalOpen = false;
  loadingViewData = false;
  viewModalFirstRowConfig: FirstRowField[] = [];

  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';
  showBalQty: boolean = false;

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'MRN Verification List',
    redirectURL: '/mrn-request-verification',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Tab management
  activeTab: 'pending' | 'verified' = 'pending';
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  private pendingRevertAction: (() => void) | null = null;

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    width: 'max-w-7xl',
    columns: [],
  }

  private updateTableConfig(): void {
    const baseColumns = [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '150px' },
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

  // Columns for To Be Verified tab
  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Date' },
    { key: 'reqdueDate', label: 'Req Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Req Type' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  // Columns for Verified tab
  verifiedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Date' },
    { key: 'reqdueDate', label: 'Req Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Req Type' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifyName', label: 'Verified By' },
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this request',
    }
  ];

  verifiedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert verification',
    },
  ];

  // Data arrays
  pendingData: any[] = [];
  verifiedData: any[] = [];

  // Loading states
  loadingPending: boolean = false;
  loadingVerified: boolean = false;

  // Error states
  errorPending: string | null = null;
  errorVerified: string | null = null;

  // Filter state
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  filterProjectId: number | null = null;
  filterProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];


  constructor(
    private http: HttpClient,
    private verificationService: MaterialRequestVerificationService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
    private entryPartApiService: EntryPartApiServices,
    private balQtyVisibility: BalQtyVisibilityService,
    private approvalWorkflow: ApprovalWorkflowService,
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

  onSearch(): void {
    this.loadVerifiedList();
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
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
    this.updateTableConfig();

    this.balQtyVisibility.getShowBalQty().subscribe(visible => {
      this.showBalQty = visible;
      this.updateTableConfig();
      this.cdr.detectChanges();
    });

    this.loadPendingList();
    this.loadVerifiedList();
    this.fetchProjects();
  }

  // Switch between tabs
  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  // Load To Be Verified List
  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.verificationService.getTobeVerified().subscribe({
      next: (response) => {
        if (response.success) {
          const result = Array.isArray(response.result) ? response.result : [];

          this.pendingData = result.map((item: MaterialRequest, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: item.reqOrdNo?.trim(),
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            requestType: this.getRequestTypeLabel(item.requestType),
          }));

          console.log('pendingData :', this.pendingData);
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending verifications');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading pending verifications:', err);
        this.errorPending = 'Failed to load pending verifications';
        this.toastService.error('Error loading pending verifications');
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Load Verified List
  loadVerifiedList(): void {
    this.loadingVerified = true;
    this.errorVerified = null;

    this.verificationService.getVerifiedWithFilters(this.fromDate, this.toDate, this.filterProjectId).subscribe({
      next: (response: any) => {
        if (response.success && Array.isArray(response.result)) {
          this.verifiedData = response.result.map((item: MaterialRequest, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: item.reqOrdNo?.trim(),
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            requestType: this.getRequestTypeLabel(item.requestType),
            verifyName: item.verifyName || 'N/A',
          }));

          console.log('verifiedData :', this.verifiedData);
        } else {
          this.errorVerified = 'Invalid response format';
          this.toastService.error('Failed to load verified list');
        }
        this.loadingVerified = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading verified list:', err);
        this.errorVerified = 'Failed to load verified list';
        this.toastService.error('Error loading verified list');
        this.loadingVerified = false;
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
    return this.activeTab === 'pending' ? this.pendingCustomActions : this.verifiedCustomActions;
  }

  getRequestTypeLabel(requestType: string | null | undefined): string {
    if (!requestType) return 'N/A';

    const key = requestType.trim().toUpperCase();
    const types: Record<string, string> = {
      PO: 'General Items',
      CP: 'Asset Materials',
      G: 'General Items',
      T: 'Transfer',
    };

    return types[key] || requestType.trim() || 'N/A';
  }

  handleStockAction(row: any) {
    console.log('Fetching stock for row:', row);

    const materialId = row.mMatReqMasLink?.[0]?.materialID;

    if (!materialId) {
      this.toastService.error('Material ID not found');
      return;
    }

    // Show loading modal
    this.dataTable.updateStockData([], true);
    this.dataTable.isStockModalOpen = true; // Open with loading state

    this.entryPartApiService.getApproveStockList(materialId).subscribe({
      next: (response) => {
        console.log('Stock data response:', response);

        let stockData = [];

        if (response && response.success && Array.isArray(response.result)) {
          stockData = response.result;
        } else if (Array.isArray(response)) {
          stockData = response;
        } else {
          this.toastService.error('Invalid stock data format');
          this.dataTable.closeStockModal();
          return;
        }

        console.log('Actual Stock Data :', stockData);

        // Update with actual data
        this.dataTable.updateStockData(stockData, false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading stock data:', err);
        this.toastService.error('Failed to load stock data');
        this.dataTable.closeStockModal();
        this.cdr.detectChanges();
      },
    });
  }

  handleView(item: any): void {
    if (this.activeTab === 'verified') {
      this.handleVerifiedView(item);
    } else {
      this.handlePendingView(item);
    }
  }

  private handlePendingView(item: any): void {
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.selectedRowForView = null;
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetReqOrdMasById/${item.id}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response || response.success === false) {
          this.showAlert(response?.message || 'Failed to load request details.');
          this.viewModalOpen = false;
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;

        this.viewModalFirstRowConfig = [
          { isConfig: true, maxFieldsInFirstRow: 4 },
          { label: 'REQ NO', value: data.reqOrdNo?.trim() || '-', class: 'font-bold' },
          { label: 'REQ DATE', value: data.reqOrdDate ? this.formatDate(data.reqOrdDate) : '-', isDate: true },
          { label: 'DUE DATE', value: data.reqdueDate ? this.formatDate(data.reqdueDate) : '-', isDate: true },
          { label: 'PROJECT NAME', value: data.projectName || '-' },
          { label: 'SITE NAME', value: data.siteName || '-' },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.requestType) || '-' },
          { label: 'REMARKS', value: data.reqRemarks },
        ];

        const materials = (data.mMatReqMasLink || []).map((material: any) => ({
          materialName: material.materialName || '-',
          scaleName: material.scaleName || '-',
          reqDescription: material.reqDescription || '',
          stockQty: material.stockQty || '-',
          ...(this.showBalQty ? { balQty: Number(material.balQty) || 0 } : {}),  // ← conditional
          reqQty: Number(material.reqQty) || 0,
          qty: Number(material.qty) || 0,
          remarks: material.remarks || '',
        }));

        this.selectedRowForView = { ...data, mMatReqMasLink: materials };
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading request details:', error);
        this.showAlert(error?.error?.message || 'Failed to load request details.');
        this.viewModalOpen = false;
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  private handleVerifiedView(item: any): void {
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.selectedRowForView = null;
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest/GetTobeApprovalByIDS?id=${item.id}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response || response.success === false) {
          this.showAlert(response?.message || 'Failed to load request details.');
          this.viewModalOpen = false;
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;
        const details = data.mMatReqMasLink || [];

        this.viewModalFirstRowConfig = [
          { isConfig: true, maxFieldsInFirstRow: 4 },
          { label: 'REQ NO', value: data.ReqOrdNo?.trim() || '-', class: 'font-bold' },
          { label: 'REQ DATE', value: data.ReqOrdDate ? this.formatDate(data.ReqOrdDate) : '-', isDate: true },
          { label: 'DUE DATE', value: data.ReqdueDate ? this.formatDate(data.ReqdueDate) : '-', isDate: true },
          { label: 'PROJECT NAME', value: data.ProjectName || '-' },
          { label: 'SITE NAME', value: data.SiteName || '-' },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.RequestType) || '-' },
          { label: 'VERIFIED BY', value: data.VerifyName || '-' },
          { label: 'REMARKS', value: data.ReqRemarks },
        ];

        const materials = details.map((d: any) => ({
          materialName: d.MaterialName || '-',
          scaleName: d.ScaleName || '-',
          stockQty: d.StockQty ?? '-',
          ...(this.showBalQty ? { balQty: Number(d.BalQty) || 0 } : {}),
          reqQty: Number(d.req_qty) || 0,
          qty: Number(d.qty) || 0,
          remarks: d.remarks || '',
          reqDescription: d.Description || '',
        }));

        this.selectedRowForView = { mMatReqMasLink: materials };
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading verified request details:', error);
        this.showAlert(error?.error?.message || 'Failed to load request details.');
        this.viewModalOpen = false;
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'verify':
        this.handleVerify(row);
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

  // Your existing handler methods...
  handleVerify(item: any): void {
    this.router.navigate(['/mrn-request-verification'], {
      queryParams: { id: item.id },
    });
  }


  handleDelete(item: any): void {
    // Set status to deleting IMMEDIATELY
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    // Use the EXISTING deleteReqOrdMas API call
    this.verificationService.deleteReqOrdMas(item.id).subscribe({
      next: (response) => {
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
        }
      },
      error: (err) => {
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

  handlePrint(item: any): void {
    const printApi = this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialReqOrdMas/PrintMRN?reqOrdMasId=${item.id}`
    );
    forkJoin([printApi, this.approvalWorkflow.getApprovalConfig()]).subscribe({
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

  // Handle Revert (for verified tab)
  handleRevert(item: any): void {
    this.currentRevertId = item.id;

    // Set modal details
    this.revertDetails = [
      { label: 'REQ NO', value: item.reqOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: item.projectName || '-' },
      { label: 'SITE', value: item.siteName || '-' },
    ];

    // Reset status and open modal
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  confirmVerify(): void {
    if (!this.currentRevertId) return;

    // Set processing state
    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    this.verificationService.revertOrdMas(this.currentRevertId).subscribe({
      next: (response) => {
        if (response && response.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Verification reverted successfully';

          // Refresh lists after modal auto-closes
          setTimeout(() => {
            this.loadVerifiedList();
            this.loadPendingList();
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || 'Failed to revert verification';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error reverting verification:', err);
        this.revertStatus = 'error';
        this.revertMessage =
          err?.error?.result || err?.error?.message || 'Failed to revert verification';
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

  confirmAlertAction(): void {
    if (this.pendingRevertAction) {
      this.pendingRevertAction();
      this.pendingRevertAction = null;
    } else {
      this.hideAlert();
    }
  }

  // Get current data based on active tab
  get currentData(): any[] {
    return this.activeTab === 'pending' ? this.pendingData : this.verifiedData;
  }

  // Get current columns based on active tab
  get currentColumns(): TableColumn[] {
    return this.activeTab === 'pending' ? this.pendingColumns : this.verifiedColumns;
  }

  // Get current loading state
  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingVerified;
  }

  // Get current error state
  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorVerified;
  }

  // Update hideAlert to clear pending action
  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.pendingRevertAction = null;
    this.cdr.detectChanges();
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }
}
