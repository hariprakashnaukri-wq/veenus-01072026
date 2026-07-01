import {
  Component,
  OnInit,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
  HostListener,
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
import { environment } from '../../../../../environment/environment';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { FormsModule } from '@angular/forms';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { MailConfirmModalComponent } from "../../../../shared/form/modal/mail-modal/mail-confirm-modal";

@Component({
  selector: 'app-mrn-pre-approval',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, RevertModalComponent, FormsModule, FilterPipe],
  templateUrl: './purchase-bill-entry-approval.html',
})
export class PurchaseBillEntryApproval implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;

  private readonly PENDING_API = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetBillToBeApprovedList`;
  private readonly APPROVED_API = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetBillApprovedList`;


  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Purchase Bill Entry Approval',
    redirectURL: '/mrn-pre-approval',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';
  activeTab: 'pending' | 'verified' = 'pending';
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  private pendingAction: (() => void) | null = null;
  showViewModal: boolean = false;
  viewModalData: any = null;
  viewMaterials: any[] = [];
  paginatedViewMaterials: any[] = [];

  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  modalGrandTotal: number = 0;

  // Supplier dropdown
  supplierOptions: { value: string; label: string }[] = [];
  originalSuppliers: any[] = [];
  suppliersLoading: boolean = false;
  supplierDropdownOpen: boolean = false;
  supplierSearchText: string = '';
  selectedSupplierId: string = '';
  selectedSupplierName: string = '';


  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Project dropdown properties
  projects: { value: string; label: string }[] = [];
  projectDropdownOpen: boolean = false;
  projectSearchText: string = '';
  openingStock: { projectId: number | null; projectName: string } = {
    projectId: null,
    projectName: '',
  };
  selectedProjectId: number = 0;

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.currentData;
    if (!data || data.length === 0) return {};
    return {
      netAmount: data.reduce((sum, row) => sum + (Number(row.netAmount) || 0), 0)
    };
  }

  toggleSupplierDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.supplierDropdownOpen = !this.supplierDropdownOpen;
    this.projectDropdownOpen = false; // close project if open
  }

  onSearch(): void {
    this.loadApprovedList();
  }

  selectSupplier(supplier: { value: string; label: string }): void {
    this.selectedSupplierId = supplier.value;
    this.selectedSupplierName = supplier.label;
    this.supplierDropdownOpen = false;
    this.supplierSearchText = '';
  }

  clearSupplierSelection(): void {
    this.selectedSupplierId = '';
    this.selectedSupplierName = '';
    this.supplierDropdownOpen = false;
    this.supplierSearchText = '';
  }

  toggleProjectDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.supplierDropdownOpen = false;
  }

  selectProject(projectName: string): void {
    const found = this.projects.find((p) => p.label === projectName);
    this.openingStock.projectName = projectName;
    this.openingStock.projectId = found ? Number(found.value) : null;
    this.selectedProjectId = found ? Number(found.value) : 0;
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProjectSelection(): void {
    this.openingStock.projectName = '';
    this.openingStock.projectId = null;
    this.selectedProjectId = 0;
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  fetchProjects(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.projects = response.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName.trim(),
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.projects = [];
      },
    });
  }

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.originalSuppliers = response.result;
          this.supplierOptions = response.result.map((supplier: any) => ({
            value: supplier.id.toString(),
            label: supplier.supplierName.trim(),
          }));
        } else {
          this.supplierOptions = [];
        }
      },
      error: () => {
        this.supplierOptions = [];
      },
      complete: () => {
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'billDate', label: 'Bill Date' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'billType', label: 'Bill Type' },
    { key: 'purOrdNo', label: 'Po No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier' },
    { key: 'netAmount', label: 'Net Amount', align: 'right' },
    { key: 'preparedBy', label: 'Prepared By' },
    // { key: 'appStatus', label: 'Status' },
  ];

  approvedColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'billDate', label: 'Bill Date' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'billType', label: 'Bill Type' },
    { key: 'purOrdNo', label: 'Po No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier' },
    { key: 'netAmount', label: 'Net Amount', align: 'right' },
    { key: 'preparedBy', label: 'Prepared By' },
    // { key: 'appStatus', label: 'Status' },
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this bill',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this bill',
    },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '100px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '100px' },
      { key: 'balQty', label: 'Bal Qty', type: 'number', align: 'right', width: '100px' },  // ← NEW
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '150px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '150px' },
    ],
  };

  approvedCustomActions: ActionButton[] = [
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert pre-approval',
    },
    // {
    //   type: 'delete',
    //   label: 'Delete',
    //   icon: 'delete-action',
    //   colorClass: 'text-red-600 hover:bg-red-50',
    //   tooltip: 'Delete this bill',
    // },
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


  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
    private paginationService: PaginationService,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
    this.loadApprovedList();
    this.fetchProjects();
    this.fetchSuppliers();
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.projectDropdownOpen = false;
    this.supplierDropdownOpen = false;
  }

  handleView(item: any): void {
    this.router.navigate(['/purchase-bill-entry'], {
      queryParams: { id: item.id, mode: 'view' },
      state: {
        data: item,
        mode: 'view',
        from: 'purchase-bill-entry-approval'
      }
    });
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.viewModalData = null;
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

    this.http.get<any>(this.PENDING_API).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            billNo: item.billNo?.trim() || '-',
            billDate: item.billDate?.trim() || '-',
            invoiceNo: item.invoiceno?.trim() || '-',
            billType: item.BillType?.trim() || '-',
            purOrdNo: item.Pur_ord_No?.trim() || '-',
            projectName: item.projectName?.trim() || '-',
            siteName: item.siteName?.trim() || '-',
            supplierName: item.supplierName?.trim() || '-',
            netAmount: Number(item.NetAmount || item.netAmount || 0).toFixed(2),
            preparedBy: item.PreparedName?.trim() || '-',
            appStatus: item.appstatus?.trim() || '-',
          }));
        } else {
          this.errorPending = 'Invalid response format';
          this.toastService.error('Failed to load pending bills');
        }
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading pending bills:', err);
        this.errorPending = 'Failed to load pending bills';
        this.toastService.error('Error loading pending bills');
        this.loadingPending = false;
        this.cdr.detectChanges();
      },
    });
  }

  private getTodayString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadApprovedList(): void {

    this.loadingApproved = true;
    this.errorApproved = null;

    const today = this.getTodayString();
    const fromDate = this.fromDate || today;
    const toDate = this.toDate || today;
    const apiUrl = `${this.APPROVED_API}?fromDate=${fromDate}&toDate=${toDate}&projectId=${this.selectedProjectId || 0}&supplierId=${this.selectedSupplierId || 0}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.approvedData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            billNo: item.billNo?.trim() || '-',
            billDate: item.billDate?.trim() || '-',
            invoiceNo: item.invoiceNo?.trim() || '-',
            billType: item.BillType?.trim() || '-',
            purOrdNo: item.Pur_ord_No?.trim() || '-',
            projectName: item.projectName?.trim() || '-',
            siteName: item.SiteName?.trim() || '-',
            supplierName: item.supplierName?.trim() || '-',
            netAmount: Number(item.NetAmount || item.netAmount || 0).toFixed(2),
            preparedBy: item.PreparedName?.trim() || '-',
            appStatus: item.appstatus?.trim() || '-',
          }));
        } else {
          this.errorApproved = 'Invalid response format';
          this.toastService.error('Failed to load approved bills');
        }
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading approved bills:', err);
        this.errorApproved = 'Failed to load approved bills';
        this.toastService.error('Error loading approved bills');
        this.loadingApproved = false;
        this.cdr.detectChanges();
      },
    });
  }


  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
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

  handleApprove(item: any): void {

    const queryParams = {
      id: item.id, mode: 'approve', from: 'purchase-order-approval'
    };


    if (item.type === "G") {
      this.router.navigate(['/purchase-bill-entry-direct'], {
        queryParams: queryParams,
        state: { id: item.id, mode: 'approve', from: 'supplier-bill-approval' },
      });
    } else {
      this.router.navigate(['/purchase-bill-entry'], {
        queryParams: queryParams,
        state: { id: item.id, mode: 'approve', from: 'supplier-bill-approval' },
      });
    }

    // this.router.navigate(['/purchase-bill-entry'], {
    //   state: { id: item.id, mode: 'approve', from: 'purchase-order-approval' },
    // });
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

  // Handle Pre-Approve
  handlePreApprove(item: any): void {
    this.router.navigate(['/mrn-pre-approval-request'], {
      queryParams: {
        id: item.id,
        reqOrdNo: item.reqOrdNo,
      },
    });
  }


  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/DeletematerialPurOrdBillMas?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        console.log('Delete response:', response);

        if (response && response.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }

          this.cdr.detectChanges();

          setTimeout(() => {
            // ✅ Refresh the correct list based on active tab
            if (this.activeTab === 'pending') {
              this.loadPendingList();
            } else {
              this.loadApprovedList();
            }
          }, 2500);
        } else {
          const errorMessage = response?.result || 'Failed to delete request';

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

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }

        this.cdr.detectChanges();
      },
    });
  }

  // Handle Print
  handlePrint(item: any): void {
    const printColumns: ExportColumn[] = [
      { key: 'reqOrdNo', label: 'REQ NO', selected: true },
      { key: 'reqOrdDate', label: 'REQ DATE', selected: true },
      { key: 'reqdueDate', label: 'REQ DUE DATE', selected: true },
      { key: 'projectName', label: 'PROJECT NAME', selected: true },
      { key: 'siteName', label: 'SITE NAME', selected: true },
      { key: 'requestType', label: 'REQ TYPE', selected: true },
      { key: 'createdBy', label: 'PREPARED BY', selected: true },
      { key: 'preApprovedBy', label: 'APPROVED BY', selected: true },
    ];

    const printData = [item];
    this.exportService.printTable(printData, printColumns, {
      filename: `MRN Pre-Approval - ${item.reqOrdNo}`,
    });

    this.toastService.success('Print dialog opened');
  }

  // Handle Revert
  handleRevert(item: any): void {
    this.currentRevertId = item.id;

    // Set modal details
    this.revertDetails = [
      { label: 'REQ NO', value: item.billNo?.trim() || '-' },
      { label: 'PROJECT', value: item.projectName || '-' },
      { label: 'SITE', value: item.siteName || '-' },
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

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/RevertApprove?id=${this.currentRevertId}`;

    this.http.put(apiUrl, "").subscribe({
      next: (response: any) => {
        if (response && response.success) {
          this.revertStatus = 'success';
          this.revertMessage = 'Bill reverted successfully';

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

  showAlert(): void {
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
