import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../../environment/environment';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";

declare var bootstrap: any;

interface POApprovalItem {
  id: number;
  purchaseOrdNo: string;
  purchaseOrdDate: string;
  projectID: number;
  siteID: number;
  supplierID: number;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  netAmount: number;
  preparedBy: number;
  createdName?: string;
  approvedBy?: number;
  approvedName?: string;
  approveStatus: string;
  remarks: string;
  amdId?: string;
  amdNo?: string;
  poAmdDate?: string;
  amdType?: string;
  amdTypeName?: string;
}

interface ProjectData {
  id: number;
  projectName: string;
}

interface SupplierData {
  id: number;
  supplierName: string;
}

@Component({
  selector: 'app-po-approval',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    RevertModalComponent,
    AlertModalComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './purchase-order-amd-list.html',
})
export class PurchaseOrderAmdList implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;
  showRevertModal = false;
  private pendingAction: 'revert' | 'cancel' | null = null;

  alertModalOpen: boolean = false;
  alertModalMessage: string = '';
  revertModalStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertResponseMessage: string = '';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Purchase Order Amendment',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  activeTab: 'pending' | 'approved' | 'cancelled' = 'pending';
  baseColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'purchaseOrdNo', label: 'Po No' },
    { key: 'purchaseOrdDate', label: 'Po Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'approveStatus', label: 'Approve Status' },
  ];

  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'amdNo', label: 'Amd No' },
    { key: 'poAmdDate', label: 'Amd Date' },
    { key: 'purchaseOrdNo', label: 'Po No' },
    { key: 'purchaseOrdDate', label: 'Po Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'AmdAgainst', label: 'Against' },
    { key: 'amdTypeName', label: 'Amd Type' },
    // { key: 'approveStatus', label: 'Status' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'amdNo', label: 'Amd No' },
    { key: 'poAmdDate', label: 'Amd Date' },
    { key: 'purchaseOrdNo', label: 'Po No' },
    { key: 'purchaseOrdDate', label: 'Po Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'AmdAgainst', label: 'Against' },
    { key: 'amdTypeName', label: 'Amd Type' },
    // { key: 'approveStatus', label: 'Amd Status' },
  ];

  get currentColumns(): TableColumn[] {
    switch (this.activeTab) {
      case 'pending':
        return this.pendingColumns;
      case 'approved':
        return this.approvedColumns;
      default:
        return this.baseColumns;
    }
  }

  pendingActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this amendment',
    },
  ];

  approvedTabActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert verification',
    },
  ];

  get currentActions(): ActionButton[] {
    switch (this.activeTab) {
      case 'pending':
        return this.pendingActions;
      case 'approved':
        return this.approvedTabActions;
      default:
        return [];
    }
  }

  // Data arrays
  pendingData: any[] = [];
  approvedData: any[] = [];
  cancelledData: any[] = [];
  allPendingItems: POApprovalItem[] = [];
  allApprovedItems: POApprovalItem[] = [];
  allCancelledItems: POApprovalItem[] = [];

  // Current data based on active tab
  get currentData(): any[] {
    switch (this.activeTab) {
      case 'pending':
        return this.pendingData;
      case 'approved':
        return this.approvedData;
      case 'cancelled':
        return this.cancelledData;
      default:
        return [];
    }
  }

  // Loading and error states
  loading = false;
  error = '';

  // Filters - Now for Pending tab
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  selectedSupplierId: number | null = null;
  selectedSupplierName: string = '';

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Projects and Suppliers
  projects: { value: string; label: string }[] = [];
  originalProjects: ProjectData[] = [];
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  suppliers: { value: string; label: string }[] = [];
  originalSuppliers: SupplierData[] = [];
  supplierSearchText: string = '';
  supplierDropdownOpen: boolean = false;

  // Modal instances
  private confirmModalInstance: any;
  itemToProcess: POApprovalItem | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.fetchSuppliers();
      this.loadPendingPOs();
      this.setupDropdownClickListener();
    }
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

  switchTab(tab: 'pending' | 'approved' | 'cancelled'): void {
    this.activeTab = tab;
    this.error = '';

    switch (tab) {
      case 'pending':
        if (this.pendingData.length === 0) {
          this.loadPendingPOs();
        }
        break;
      case 'approved':
        if (this.approvedData.length === 0) {
          this.loadApprovedPOs();
        }
        break;
    }
  }

  fetchProjects(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
      },
    });
  }

  fetchSuppliers(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          this.originalSuppliers = response.result;
          this.suppliers = response.result.map((supplier: SupplierData) => ({
            value: supplier.id.toString(),
            label: supplier.supplierName,
          }));
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching suppliers:', error);
      },
    });
  }

  get revertItemDetails(): { label: string; value: string }[] {
    if (!this.itemToProcess) return [];
    return [
      { label: 'AMD No', value: this.itemToProcess.amdNo || '-' },
      { label: 'PO No', value: this.itemToProcess.purchaseOrdNo || '-' },
      { label: 'Supplier', value: this.itemToProcess.supplierName || '-' },
    ];
  }

  loadPendingPOs(): void {
    this.loading = true;
    this.error = '';

    // Build query parameters (keep your existing filters)
    const params: string[] = [];

    if (this.selectedProjectId) {
      params.push(`ProjectId=${this.selectedProjectId}`);
    }

    if (this.selectedSupplierId) {
      params.push(`SupplierId=${this.selectedSupplierId}`);
    }

    if (this.fromDate) {
      params.push(`FromDate=${this.formatDateForAPI(this.fromDate)}`);
    }

    if (this.toDate) {
      params.push(`ToDate=${this.formatDateForAPI(this.toDate)}`);
    }

    const queryString = params.length > 0 ? `?${params.join('&')}` : '';
    // ────────────────────────────────────────────────
    // NEW ENDPOINT for "To be Amendment" tab
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/GetPoAmendmentApproved${queryString}`;
    // ────────────────────────────────────────────────

    console.log('To be Amendment API URL:', apiUrl);

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.pendingData = [];
        this.allPendingItems = [];

        if (response?.success && response.result?.length > 0) {
          this.allPendingItems = response.result.map((item: any, index: number) => ({
            id: item.PONO,
            amdId: item.pur_ordAmd_id,
            purchaseOrdNo: (item.PurchaseOrdNo || '').trim(),
            purchaseOrdDate: item.PODate || '-',
            projectID: item.ProjectID || 0,
            siteID: item.SiteID || 0,
            supplierID: item.SupplierID || 0,
            projectName: item.ProjectName,
            siteName: (item.SiteName || '').trim() || '-',
            supplierName: (item.supplier || '').trim() || '-',
            approveStatus: item.Amd_status || 'PENDING',
            amdNo: item.AmdNo || '-',
            poAmdDate: item.POAmdDate || '-',
            amdType: item.AmdType || '-',
            amdTypeName: item.AmdTypeName || item.AmdType || '-',
            sno: index + 1,
            AmdAgainst: item.AmdAgainst,
            netAmount: 0,
            preparedBy: 0,
            createdName: this.authService.getEmployeeName(),
            remarks: '',
          }));

          this.pendingData = [...this.allPendingItems];
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading To be Amendment list:', err);
        this.error = 'Failed to load amendments to be processed';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedPOs(): void {
    this.loading = true;
    this.error = '';

    // Build query parameters
    const params: string[] = [];

    if (this.selectedProjectId) {
      params.push(`ProjectId=${this.selectedProjectId}`);
    }
    if (this.selectedSupplierId) {
      params.push(`SupplierId=${this.selectedSupplierId}`);
    }
    if (this.fromDate) {
      params.push(`FromDate=${this.formatDateForAPI(this.fromDate)}`);
    }
    if (this.toDate) {
      params.push(`ToDate=${this.formatDateForAPI(this.toDate)}`);
    }

    const queryString = params.length > 0 ? `?${params.join('&')}` : '';
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/AmdApprovedList${queryString}`;

    console.log('Approved Amendments API URL:', apiUrl);

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.approvedData = [];
        this.allApprovedItems = [];

        // Handle both success with data and success with empty result
        if (response?.success) {
          const result = response.result || []; // Safeguard against null/undefined

          this.allApprovedItems = result.map((item: any, index: number) => ({
            id: item.PONO,
            amdId: item.pur_ordAmd_id,
            amdNo: item.AmdNo || '-',
            poAmdDate: item.POAmdDate || '-',
            purchaseOrdNo: (item.PurchaseOrdNo || '').trim(),
            purchaseOrdDate: item.PODate || '-',
            supplierName: (item.supplier || '').trim() || '-',
            siteName: (item.SiteName || '').trim() || '-',
            projectName: item.ProjectName || '-',
            approveStatus: item.Amd_status || 'APPROVED',
            amdType: item.AmdType || '-',
            amdTypeName: item.AmdTypeName || '-',
            sno: index + 1,
            AmdAgainst: item.AmdAgainst,
            netAmount: 0,
            preparedBy: 0,
            createdName: this.authService.getEmployeeName(),
            remarks: '',
          }));

          this.approvedData = [...this.allApprovedItems];
        }
        // If response.success is false, you can set error message here if needed
        else if (response?.message) {
          this.error = response.message;
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading approved amendments:', err);
        this.error = 'Failed to load approved amendments';
        this.approvedData = [];
        this.allApprovedItems = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    if (this.activeTab === 'pending') {
      this.loadPendingPOs();
    } else if (this.activeTab === 'approved') {
      this.loadApprovedPOs();
    }
  }

  handleCancel(item: any): void {
    const originalItem =
      this.activeTab === 'approved'
        ? this.allApprovedItems.find((i) => i.id === item.id)
        : this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) {
      console.warn('Cannot find item to cancel:', item.id);
      return;
    }

    this.itemToProcess = originalItem;
  }

  onDeleteConfirm(item: any): void {
    if (!this.itemToProcess || this.itemToProcess.id !== item.id) {
      console.warn('Item mismatch in delete confirm');
      return;
    }

    // Tell DataTable: we are processing
    this.dataTableRef.deleteStatus = 'deleting';
    this.dataTableRef.deleteErrorMessage = '';
    this.cdr.detectChanges();

    // Step 2: Perform actual cancel
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/RevertAndInwardDeleteAmendment?AmdId=${this.itemToProcess!.id}`;

    this.http.delete(apiUrl, {}).subscribe({
      next: () => {
        this.dataTableRef.deleteStatus = 'success';
        this.dataTableRef.deleteErrorMessage = '';
        this.cdr.detectChanges();

        // Refresh data
        setTimeout(() => {
          this.loadPendingPOs();
          this.loadApprovedPOs();
          this.itemToProcess = null;
        }, 1800); // give user time to see success message
      },
      error: (err: HttpErrorResponse) => {
        this.dataTableRef.deleteStatus = 'error';
        this.dataTableRef.deleteErrorMessage =
          err?.error?.message || 'Failed to cancel purchase order amendment.';
        this.cdr.detectChanges();
        console.error('Cancel failed:', err);
        this.itemToProcess = null;
      },
    });
  }

  performCancel(item: POApprovalItem): void {
    const poId = item.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/CancelPoApproved?poId=${poId}`;

    this.http.put(apiUrl, {}).subscribe({
      next: (response) => {
        console.log('Cancel success:', response);

        // Refresh ALL tabs
        this.loadPendingPOs();
        this.loadApprovedPOs();

        this.itemToProcess = null;
      },
      error: (err) => {
        console.error('Cancel failed:', err);
        this.error = 'Failed to cancel purchase order.';
      },
    });
  }

  formatDateForAPI(dateString: string): string {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${year}-${month}-${day}`;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  getApproveStatusLabel(status: string): string {
    if (status === 'y') return 'Approved';
    if (status === 'n') return 'Pending';
    if (status === 'c') return 'Cancelled';
    return status || '-';
  }

  clearProjectSelection(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
    /*  // Changed from 'approved' to 'pending'
     if (this.activeTab === 'pending') {
       this.onSearch();
     } */
  }

  clearSupplierSelection(): void {
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
    // Changed from 'approved' to 'pending'
    /* if (this.activeTab === 'pending') {
      this.onSearch();
    } */
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.supplierDropdownOpen = false;
  }

  toggleSupplierDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.supplierDropdownOpen = !this.supplierDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectProject(projectName: string): void {
    const project = this.originalProjects.find((p) => p.projectName.trim() === projectName.trim());

    if (project) {
      this.selectedProjectId = project.id;
      this.selectedProjectName = projectName;
    }

    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  selectSupplier(supplierName: string): void {
    const supplier = this.originalSuppliers.find(
      (s) => s.supplierName.trim() === supplierName.trim(),
    );

    if (supplier) {
      this.selectedSupplierId = supplier.id;
      this.selectedSupplierName = supplierName;
    }

    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
  }

  handleEdit(item: any): void {
    const originalItem =
      this.activeTab === 'approved'
        ? this.allApprovedItems.find((i) => i.id === item.id)
        : this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) return;

    const isRate =
      (originalItem.amdType || '').toUpperCase().trim() === 'R' ||
      (originalItem.amdType || '').toUpperCase().trim() === 'RATE';
    const route = isRate ? '/purchase-order-amd-rate' : '/purchase-order-amd';

    this.router.navigate([route], {
      queryParams: {
        PONO: originalItem.id,
        AMDID: originalItem.amdId,
        mode: 'edit',
      },
      state: {
        PONO: originalItem.id,
        projectID: originalItem.projectID,
        AMDID: originalItem.amdId,
        data: originalItem,
      },
    });
  }

  handleRevert(item: any): void {
    const originalItem =
      this.activeTab === 'approved'
        ? this.allApprovedItems.find((i) => i.id === item.id)
        : this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) return;

    const isRate =
      (originalItem.amdType || '').toUpperCase().trim() === 'R' ||
      (originalItem.amdType || '').toUpperCase().trim() === 'RATE';
    const route = isRate ? '/purchase-order-amd-rate' : '/purchase-order-amd';

    this.router.navigate([route], {
      queryParams: {
        PONO: originalItem.id,
        AMDID: originalItem.amdId,
        mode: 'edit',
      },
      state: {
        PONO: originalItem.id,
        projectID: originalItem.projectID,
        AMDID: originalItem.amdId,
        data: originalItem,
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    let originalItem: POApprovalItem | undefined;

    if (this.activeTab === 'pending') {
      originalItem = this.allPendingItems.find(
        (i) => String(i.amdId) === String(row.amdId ?? row.id),
      );
    } else if (this.activeTab === 'approved') {
      originalItem = this.allApprovedItems.find(
        (i) => String(i.amdId) === String(row.amdId ?? row.id),
      );
    }

    if (!originalItem) {
      console.warn('Cannot find original item for action:', row);
      return;
    }

    // console.log('handleCustomAction → found item:', originalItem.amdId, originalItem.amdNo);

    const amdTypeUpper = (originalItem.amdType || '').toUpperCase().trim();
    const isRate = amdTypeUpper === 'RATE' || amdTypeUpper === 'R';
    const routePath = isRate ? '/purchase-order-amd-rate' : '/purchase-order-amd';

    switch (action) {
      case 'approve':
        this.router.navigate([routePath], {
          queryParams: {
            PONO: originalItem.id,
            AMDID: originalItem.amdId,
            mode: 'approve',
          },
          state: {
            PONO: originalItem.id,
            projectID: originalItem.projectID,
            AMDID: originalItem.amdId,
            data: originalItem,
            from: 'po-amd-list-pending',
            actionType: 'approve',
          },
        });
        break;

      case 'revert':
        // ← CHANGED: use modal instead of routing
        this.itemToProcess = originalItem;
        this.revertModalStatus = 'idle';
        this.revertResponseMessage = '';
        this.showRevertModal = true;
        this.cdr.detectChanges();
        break;

      case 'delete':
        this.handleDelete(originalItem);
        break;

      default:
        console.log('Unhandled action:', action, row);
    }
  }

  performRevert(): void {
    if (!this.itemToProcess) return;

    const amdId = this.itemToProcess.amdId;

    console.log('amdId :', amdId);

    if (!amdId) {
      this.revertModalStatus = 'error';
      this.revertResponseMessage = 'Invalid amendment ID.';
      this.cdr.detectChanges();
      return;
    }

    this.revertModalStatus = 'processing';
    this.cdr.detectChanges();

    const url = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/RevertPOAmd?AmdId=${amdId}`;

    this.http.put<any>(url, {}).subscribe({
      next: (response) => {
        if (response?.success === true) {
          this.revertModalStatus = 'success';
          this.revertResponseMessage = response?.message || '';
          this.cdr.detectChanges();

          setTimeout(() => {
            this.showRevertModal = false;
            this.itemToProcess = null;
            this.loadApprovedPOs();
            this.cdr.detectChanges();
          }, 2500);
        } else {
          // success=false — show exact backend message
          this.revertModalStatus = 'error';
          this.revertResponseMessage = response?.message || 'Revert failed.';
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.revertModalStatus = 'error';
        this.revertResponseMessage = err?.error?.message || err?.message || 'Revert failed.';
        this.cdr.detectChanges();
      },
    });
  }

  handleDelete(item: any): void {
    const id = Number(item?.amdId);
    if (!id || isNaN(id)) return;

    const url = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/DeleteAmd?id=${id}`;

    this.http.delete<any>(url).subscribe({
      next: (response) => {
        if (response?.success === true) {
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'success';
            this.dataTableRef.deleteErrorMessage = response?.message || 'Deleted successfully';
          }
          this.cdr.detectChanges();

          setTimeout(() => {
            // ← Clear arrays before reload to avoid stale data
            this.pendingData = [];
            this.approvedData = [];
            this.allPendingItems = [];
            this.allApprovedItems = [];
            this.cdr.detectChanges();

            // ← Reload both tabs always
            this.loadPendingPOs();
            this.loadApprovedPOs();
          }, 2500);
        } else {
          // ← Show in alert modal instead of dataTable
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'idle';
          }
          this.showAlertModal(
            response?.result || response?.message || 'Failed to delete amendment',
          );
        }
      },
      error: (err) => {
        if (this.dataTableRef) {
          this.dataTableRef.deleteStatus = 'idle';
        }

        const errorMessage =
          err?.error?.result || err?.error?.message || err?.message || 'Failed to delete amendment';

        // ← Show server error in alert modal
        this.showAlertModal(errorMessage);
        this.cdr.detectChanges();
      },
    });
  }

  handleQtyAmendment(item: any): void {
    const originalItem = this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) {
      console.warn('Cannot find PO for Qty Amendment:', item.id);
      return;
    }

    // Navigate to /purchase-order-amd with PONO in params and projectID in state
    this.router.navigate(['/purchase-order-amd'], {
      queryParams: {
        PONO: originalItem.id,
      },
      state: {
        PONO: originalItem.id,
        projectID: originalItem.projectID,
        data: originalItem,
      },
    });
  }

  handleRateAmendment(item: any): void {
    const originalItem = this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) {
      console.warn('Cannot find PO for Rate Amendment:', item.id);
      return;
    }

    // Navigate to /purchase-order-amd-rate with PONO in params and projectID in state
    this.router.navigate(['/purchase-order-amd-rate'], {
      queryParams: {
        PONO: originalItem.id,
      },
      state: {
        PONO: originalItem.id,
        projectID: originalItem.projectID,
        data: originalItem,
      },
    });
  }

  handleApprove(item: any): void {
    const originalItem = this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) {
      console.warn('Cannot find PO to approve:', item.id);
      return;
    }

    this.router.navigate(['/purchase-order'], {
      queryParams: {
        id: originalItem.id,
        mode: 'approve',
      },
      state: {
        data: originalItem,
        mode: 'approve',
        from: 'purchase-order-approval',
      },
    });
  }

  handleView(item: any): void {
    const originalItem = this.allPendingItems.find((i) => i.id === item.id);

    if (!originalItem) {
      console.warn('Cannot find PO to view:', item.id);
      return;
    }

    this.router.navigate(['/purchase-order'], {
      queryParams: {
        id: originalItem.id,
        mode: 'view',
        from: 'purchase-order-amd-list',
      },
      state: {
        data: originalItem,
        mode: 'view',
        from: 'purchase-order-amd-list',
      },
    });
  }

  hideRevertModal(): void {
    this.showRevertModal = false;
    this.revertModalStatus = 'idle';
    this.revertResponseMessage = '';
    this.itemToProcess = null;
    this.cdr.detectChanges();
  }

  showAlertModal(message: string): void {
    this.alertModalMessage = message;
    this.alertModalOpen = true;
    this.cdr.detectChanges();
  }

  hideAlertModal(): void {
    this.alertModalOpen = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  confirmApprove(): void {
    if (!this.itemToProcess) return;

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/ApprovePO/${this.itemToProcess.id}`;

    this.http.post(apiUrl, {}).subscribe({
      next: () => {
        // Refresh ALL tabs after approve
        this.loadPendingPOs();
        this.loadApprovedPOs();

        this.itemToProcess = null;
        if (this.confirmModalInstance) {
          this.confirmModalInstance.hide();
        }
      },
      error: (err) => {
        console.error('Approve failed:', err);
        this.error = 'Failed to approve purchase order.';
      },
    });
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.supplierDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
