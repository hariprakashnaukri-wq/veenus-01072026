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
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";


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
    RevertModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './rental-workorder-approval.html',
})
export class RentalWorkorderApproval implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  public pendingAction: 'revert' | 'cancel' | null = null;
  private currentRevertId: number | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Purchase Order',
    breadcrumbSuffix: 'Rentel Work Order Pending Approval',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  activeTab: 'pending' | 'approved' | 'cancelled' = 'pending';

  baseColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'purchaseOrdNo', label: 'Wo No' },
    { key: 'purchaseOrdDate', label: 'Wo Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  pendingColumns: TableColumn[] = [...this.baseColumns];

  approvedColumns: TableColumn[] = [
    ...this.baseColumns,
    { key: 'approvedName', label: 'Approved By' },
    { key: 'approveStatus', label: 'Approved Status' },
  ];

  cancelledColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'purchaseOrdNo', label: 'Po No' },
    { key: 'purchaseOrdDate', label: 'Po Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'netAmount', label: 'Net Amount', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'approvedName', label: 'Approved By' },
    { key: 'approveStatus', label: 'Status' },
  ];

  get currentColumns(): TableColumn[] {
    switch (this.activeTab) {
      case 'pending':
        return this.pendingColumns;
      case 'approved':
        return this.approvedColumns;
      case 'cancelled':
        return this.cancelledColumns;
      default:
        return this.baseColumns;
    }
  }


  pendingActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      tooltip: 'Approve Purchase Order',
      colorClass: 'bg-green-600 text-white hover:bg-green-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  approvedActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      tooltip: 'Revert Approval',
      colorClass: 'text-orange-600 hover:bg-orange-50',
    },
    {
      type: 'cancel',
      label: 'Cancel',
      icon: 'cancel-action',
      tooltip: 'Cancel Purchase Order',
      colorClass: 'text-red-600 hover:bg-red-50',
      show: (row: any) =>
        (row.approveStatusRaw || row.approveStatus)?.toUpperCase() === 'Y' ||
        row.approveStatus?.toUpperCase() === 'APPROVED'

    },
  ];

  cancelledActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      tooltip: 'Revert Cancellation',
      colorClass: 'text-orange-600 hover:bg-orange-50',
    },
  ];

  get currentActions(): ActionButton[] {
    switch (this.activeTab) {
      case 'pending':
        return this.pendingActions;
      case 'approved':
        return this.approvedActions;
      case 'cancelled':
        return this.cancelledActions;
      default:
        return [];
    }
  }

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.currentData;
    if (!data || data.length === 0) return {};
    return {
      netAmount: data.reduce((sum, row) => sum + (Number(row.netAmount) || 0), 0)
    };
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

  // Filters for Approved tab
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
  private itemToProcess: POApprovalItem | null = null;
  private actionType: 'approve' | 'revert' | 'cancel' = 'approve';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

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
      case 'cancelled':
        if (this.cancelledData.length === 0) {
          this.loadCancelledPOs();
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


  loadPendingPOs(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetAllVerifiedAndToBeApprovedWOList`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          this.allPendingItems = response.result;
          this.pendingData = this.allPendingItems.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            purchaseOrdNo: (item.workOrdNo || '').trim(),
            purchaseOrdDate: this.formatDate(item.workOrdDate),
            projectName: item.projectName || '-',
            siteName: item.siteName || '-',
            supplierName: item.supplierName || '-',
            createdName: item.createdName || '-',
          }));
        } else {
          this.pendingData = [];
          this.allPendingItems = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching pending WOs:', error);
        this.error = 'Failed to load pending work orders';
        this.pendingData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApprovedPOs(): void {
    this.loading = true;
    this.error = '';

    const params: string[] = [];

    if (this.fromDate) params.push(`fromDate=${this.formatDateForAPI(this.fromDate)}`);
    if (this.toDate) params.push(`toDate=${this.formatDateForAPI(this.toDate)}`);
    if (this.selectedProjectId) params.push(`projectId=${this.selectedProjectId}`);
    if (this.selectedSupplierId) params.push(`supplierId=${this.selectedSupplierId}`);

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetAllApprovedRentalWorkList?${params.join('&')}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          this.allApprovedItems = response.result;
          this.approvedData = this.allApprovedItems.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            purchaseOrdNo: (item.workOrdNo || '').trim(),
            purchaseOrdDate: this.formatDate(item.workOrdDate),
            projectName: item.projectName || '-',
            siteName: item.siteName || '-',
            supplierName: item.supplierName || '-',
            createdName: item.createdName || '-',
            approvedName: item.approvedName || '-',
            approveStatusRaw: item.approveStatus,
            approveStatus: this.getApproveStatusLabel(item.approveStatus?.toLowerCase()?.trim() || ''),
          }));
        } else {
          this.approvedData = [];
          this.allApprovedItems = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching approved WOs:', error);
        this.error = 'Failed to load approved work orders';
        this.approvedData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadCancelledPOs(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetCancelList`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && response.result?.length > 0) {
          this.allCancelledItems = response.result;
          this.cancelledData = this.allCancelledItems.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            purchaseOrdNo: (item.workOrdNo || '').trim(),
            purchaseOrdDate: this.formatDate(item.workOrdDate),
            projectName: item.projectName || '-',
            siteName: item.siteName || '-',
            supplierName: item.supplierName || '-',
            netAmount: item.netAmount != null
              ? Number(item.netAmount).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
              : '-',
            createdName: item.createdName || '-',
            approvedName: item.approvedName || (item.approvedBy ? `User #${item.approvedBy}` : '-'),
            approveStatus: this.getApproveStatusLabel(item.approveStatus?.toLowerCase()?.trim() || ''),
          }));
        } else {
          this.loading = true;
          this.cancelledData = [];
          this.allCancelledItems = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading cancelled WOs:', err);
        this.error = 'Failed to load cancelled work orders';
        this.cancelledData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleRevert(item: any): void {
    const originalItem =
      this.activeTab === 'approved'
        ? this.allApprovedItems.find((i: any) => i.id === item.id)
        : this.allCancelledItems.find((i: any) => i.id === item.id);

    if (!originalItem) return;

    this.itemToProcess = originalItem;
    this.pendingAction = 'revert';

    this.revertDetails = [
      { label: 'WO NO', value: (originalItem as any).workOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: originalItem.projectName || '-' },
      { label: 'SITE', value: originalItem.siteName || '-' },
      { label: 'SUPPLIER', value: originalItem.supplierName || '-' },
    ];

    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  handleCancel(item: any): void {
    const originalItem =
      this.activeTab === 'approved'
        ? this.allApprovedItems.find((i: any) => i.id === item.id)
        : this.allPendingItems.find((i: any) => i.id === item.id);

    if (!originalItem) return;

    this.itemToProcess = originalItem;
    this.pendingAction = 'cancel';

    this.revertDetails = [
      { label: 'WO NO', value: (originalItem as any).workOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: originalItem.projectName || '-' },
      { label: 'SITE', value: originalItem.siteName || '-' },
      { label: 'SUPPLIER', value: originalItem.supplierName || '-' },
    ];

    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  onSearch(): void {
    if (this.activeTab === 'approved') {
      this.loadApprovedPOs();
    }
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.currentRevertId = null;
    this.revertDetails = [];
    this.cdr.detectChanges();
  }


  performCancel(item: POApprovalItem): void {
    const poId = item.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/CancelRentalWO?id=${poId}`;

    this.http.put(apiUrl, {}).subscribe({
      next: (response) => {
        console.log('Cancel success:', response);

        this.loadPendingPOs();
        this.loadApprovedPOs();
        this.loadCancelledPOs();

        this.itemToProcess = null;
      },
      error: (err) => {
        console.error('Cancel failed:', err);
        this.error = 'Failed to cancel purchase order.';
      }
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
    /*  if (this.activeTab === 'approved') {
       this.onSearch();
     } */
  }

  clearSupplierSelection(): void {
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
    /* if (this.activeTab === 'approved') {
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
    const project = this.originalProjects.find(
      (p) => p.projectName.trim() === projectName.trim()
    );

    if (project) {
      this.selectedProjectId = project.id;
      this.selectedProjectName = projectName;
    }

    this.projectSearchText = '';
    this.projectDropdownOpen = false;

  }

  selectSupplier(supplierName: string): void {
    const supplier = this.originalSuppliers.find(
      (s) => s.supplierName.trim() === supplierName.trim()
    );

    if (supplier) {
      this.selectedSupplierId = supplier.id;
      this.selectedSupplierName = supplierName;
    }

    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;

  }

  handleEdit(item: any): void {
    this.router.navigate(['/purchase-order'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  handleDelete(item: any): void {
    console.log('Delete PO:', item);
  }

  handlePrint(item: any): void {
    console.log('Print PO:', item);
    window.print();
  }

  handleMail(item: any): void {
    console.log('Send mail for PO:', item);
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SendMail/${item.id}`;
    this.http.post(apiUrl, {}).subscribe({
      next: (response) => {
        console.log('Mail sent successfully');
        this.switchTab(this.activeTab); // Refresh current tab
      },
      error: (error) => {
        console.error('Error sending mail:', error);
        this.error = 'Failed to send mail. Please try again.';
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'approve':
        this.handleApprove(row);
        break;
      case 'revert':
        this.handleRevert(row);
        break;
      case 'print':
        this.handlePrint(row);
        break;
      case 'mail':
        this.handleMail(row);
        break;
      case 'cancel':
        this.handleCancel(row);
        break;
      default:
        console.log('Unknown action:', action, row);
    }
  }


  handleView(item: any): void {
    this.router.navigate(['/rental-workorder'], {
      queryParams: {
        data: item,
        mode: 'view',
        from: 'wo-approval'
      },
      state: {
        data: item,
        mode: 'view',
        from: 'wo-approval'
      }
    });
  }



  handleApprove(item: any): void {
    const originalItem = this.allPendingItems.find((i: any) => i.id === item.id);
    if (!originalItem) return;

    this.router.navigate(['/rental-workorder'], {
      queryParams: {
        id: originalItem.id,
        mode: 'approve',
        from: 'wo-approval'
      },
      state: {
        data: originalItem,
        mode: 'approve',
        from: 'wo-approval'
      }
    });
  }



  hideRevertModal(): void {
    this.showRevertModal = false;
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
        this.loadCancelledPOs();

        this.itemToProcess = null;
        if (this.confirmModalInstance) {
          this.confirmModalInstance.hide();
        }
      },
      error: (err) => {
        console.error('Approve failed:', err);
        this.error = 'Failed to approve purchase order.';
      }
    });
  }

  confirmRevert(): void {
    if (!this.itemToProcess) return;

    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    const poId = this.itemToProcess.id;

    const apiUrl = this.pendingAction === 'cancel'
      ? `${environment.apiBaseUrl}/api/MaterialRentalWork/CancelRentalWO?id=${poId}`
      : `${environment.apiBaseUrl}/api/MaterialRentalWork/RevertApproval?RentalId=${poId}`;

    const request$ = this.pendingAction === 'cancel'
      ? this.http.put(apiUrl, {})
      : this.http.put(apiUrl, {});

    request$.subscribe({
      next: (response: any) => {
        if (response && response.success !== false) {
          this.revertStatus = 'success';
          this.revertMessage = this.pendingAction === 'cancel'
            ? 'Purchase order cancelled successfully'
            : 'Purchase order reverted successfully';

          setTimeout(() => {
            this.loadPendingPOs();
            this.loadApprovedPOs();
            this.loadCancelledPOs();
            this.itemToProcess = null;
            this.pendingAction = null;
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = response?.result || `Failed to ${this.pendingAction} purchase order`;
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        let errorMessage = `Failed to ${this.pendingAction} purchase order`;
        if (err?.error?.result) errorMessage = err.error.result;
        else if (err?.error?.message) errorMessage = err.error.message;
        else if (err?.message) errorMessage = err.message;
        else if (typeof err?.error === 'string') errorMessage = err.error;

        this.revertStatus = 'error';
        this.revertMessage = errorMessage;
        this.cdr.detectChanges();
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
