import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import {
  ProjectData,
  MaterialRequest,
  MaterialRequestListItem,
} from './material-request-list.interfaces';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../../environment/environment';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { forkJoin } from 'rxjs';
import { printMaterialIndent } from './material-request-mrn-print.service';
import { FormInputComponent } from "../../../../shared/form/form-input/form-input";

@Component({
  selector: 'app-material-request-list',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    ViewModalComponent,
    FormInputComponent
  ],
  templateUrl: './material-request-list.component.html',
})
export class MaterialRequestListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  viewModalFirstRowConfig: FirstRowField[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  showBalQty: boolean = false;
  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';
  selectedProjectId: string = '';
  private deleteErrorModalInstance: any;

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Material Request List',
    redirectURL: '/material-request',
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

  // Table Columns
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Date' },
    { key: 'reqdueDate', label: 'Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Req Type' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [],
  };

  isFilterApplied = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private entryPartApiServices: EntryPartApiServices,
    private balQtyVisibility: BalQtyVisibilityService,
    private approvalWorkflow: ApprovalWorkflowService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  materialRequest: MaterialRequest = {
    projectId: null,
    projectName: '',
  };

  projectsLoading: boolean = false;
  projectsError = '';
  originalProjects: ProjectData[] | any = [];
  projects: { value: string; label: string }[] = [];
  projectsLoaded = false;
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  materialRequestList: MaterialRequestListItem[] = [];
  materialRequestData: any[] = [];
  loading = false;
  error = '';
  allItems: MaterialRequestListItem[] = [];

  // Modal state for viewing details
  isModalOpen: boolean = false;
  selectedMaterialRequestItem: MaterialRequestListItem | null = null;

  // Confirmation modal state
  private viewModalInstance: any;
  private confirmModalInstance: any;
  private itemToDelete: MaterialRequestListItem | null = null;

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      // ← add this
      this.balQtyVisibility.getShowBalQty().subscribe(visible => {
        this.showBalQty = visible;
        this.updateTableConfig();
        this.cdr.detectChanges();
      });

      this.fetchProjects();
      this.loadMaterialRequestList();
      this.setupDropdownClickListener();
    } else {
      this.loading = false;
    }
  }

  private updateTableConfig(): void {
    const baseColumns = [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '150px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right', width: '100px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '100px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '150px' },
    ];

    const balQtyColumn = {
      key: 'balQty', label: 'Bal Qty', type: 'number', align: 'right', width: '100px'
    };

    // Insert balQty after stockQty only when visible
    if (this.showBalQty) {
      const stockQtyIndex = baseColumns.findIndex(c => c.key === 'stockQty');
      baseColumns.splice(stockQtyIndex + 1, 0, balQtyColumn);
    }

    this.materialsTableConfig = {
      ...this.materialsTableConfig,
      columns: baseColumns as any
    };
  }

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

  onFromDateChange(): void {
    // Ensure To Date is not before From Date
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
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
    this.loadMaterialRequestList();
  }

  loadMaterialRequestList(): void {
    this.loading = true;
    this.error = ''; // Clear previous errors
    this.materialRequestData = [];
    this.allItems = [];

    const params: string[] = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Swap dates if from > to
    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    // Always include date filters (even on initial load)
    if (fromDate) params.push(`FromDate=${fromDate}`);
    if (toDate) params.push(`ToDate=${toDate}`);

    // Include project filter if selected
    if (this.materialRequest.projectId) {
      params.push(`projectId=${this.materialRequest.projectId}`);
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetAllReqOrdMas${params.length ? '?' + params.join('&') : ''}`;

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;

        // Handle cases where there's no data (gracefully — no red error)
        if (
          !response ||
          response.success === false ||
          !response.result ||
          (Array.isArray(response.result) && response.result.length === 0)
        ) {
          this.materialRequestData = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Success with actual data
        const data: MaterialRequestListItem[] = response.result;

        this.allItems = data.map((item: any) => ({
          id: item.id,
          reqOrdNo: (item.reqOrdNo || '').trim(),
          reqOrdDate: item.reqOrdDate,
          reqdueDate: item.reqdueDate,
          projectName: item.projectName,
          siteName: item.siteName,
          requestType: item.requestType,
          reqRemarks: item.reqRemarks,
          createdBy: item.createdBy,
          createdName: item.createdName,
          createdDt: item.createdDt,
          approveStatus: item.approveStatus,
          verifyStatus: item.verifyStatus,
          mMatReqMasLink: item.mMatReqMasLink || [],
        }));

        this.materialRequestData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          reqOrdDate: this.formatDate(item.reqOrdDate),
          reqdueDate: this.formatDate(item.reqdueDate),
          requestType: this.getRequestTypeLabel(item.requestType),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading material requests:', error);

        // Special case: 404 or backend returns "No Data Available" in error body
        if (
          error.status === 404 ||
          (error.error?.success === false && error.error?.message?.includes('No Data'))
        ) {
          this.materialRequestData = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Real error (500, network, etc.) — show error message
        this.error =
          error.error?.message ||
          error.message ||
          'Failed to connect to server. Please try again later.';

        this.materialRequestData = [];
        this.allItems = [];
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
    this.materialRequest.projectId = null;
    this.materialRequest.projectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  handleView(item: any): void {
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
          { label: 'REQ NO', value: data.reqOrdNo || '-', class: 'font-bold' },
          { label: 'REQ DATE', value: data.reqOrdDate ? this.formatDate(data.reqOrdDate) : '-', isDate: true },
          { label: 'DUE DATE', value: data.reqdueDate ? this.formatDate(data.reqdueDate) : '-', isDate: true },
          { label: 'PROJECT NAME', value: data.projectName || '-' },
          { label: 'SITE NAME', value: data.siteName || '-' },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.requestType) || '-' },
          {
            label: 'REMARKS', value: data.reqRemarks, truncate: true,
            maxWidth: '320px',
            truncateLength: 80
          }
        ];

        const materials = (data.mMatReqMasLink || []).map((material: any) => ({
          materialName: material.materialName || '-',
          scaleName: material.scaleName || '-',
          reqDescription: material.reqDescription || '-',
          stockQty: Number(material.stockQty) || 0,
          ...(this.showBalQty ? { balQty: Number(material.balQty) || 0 } : {}),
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

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  handleEdit(item: any): void {
    if (item.id) {
      this.router.navigate(['/material-request'], {
        queryParams: { id: item.id },
      });
    } else {
      this.router.navigate(['/material-request']);
    }
  }

  handleDelete(item: any): void {
    this.loading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/Delete/${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        this.loadMaterialRequestList();

        if (response.success) {
          console.log('Material request deleted successfully!');
        } else {
          this.error = response.message || 'Failed to delete material request.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting material request:', err);
        this.error = err?.error?.message || 'Failed to delete material request. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  hideDeleteError(): void {
    this.showDeleteErrorModal = false;
    this.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }

  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges(); 
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/Delete/${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        // console.log('✅ Delete successful:', response);

        // Success - set status immediately
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
        }

        // Force change detection IMMEDIATELY
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes (2.5 seconds)
        setTimeout(() => {
          this.loadMaterialRequestList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        console.error('❌ Delete error:', error);

        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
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
    this.selectedMaterialRequestItem = null;
  }

  getSelectedItemsCount(): number {
    return this.selectedMaterialRequestItem?.mMatReqMasLink?.length || 0;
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

  selectProject(value: string): void {
    if (!value) {
      this.selectedProjectId = '';
      this.materialRequest.projectId = null;
      this.materialRequest.projectName = '';
      return;
    }
    const proj = this.originalProjects?.find((p: any) => p.id.toString() === value);
    if (proj) {
      this.selectedProjectId = value;
      this.materialRequest.projectId = proj.id;
      this.materialRequest.projectName = proj.projectName;
    }
  }

}
