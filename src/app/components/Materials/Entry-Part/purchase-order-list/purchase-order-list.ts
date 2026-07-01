import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild, NgZone, CUSTOM_ELEMENTS_SCHEMA, DOCUMENT } from '@angular/core';
import { Router } from '@angular/router';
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
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { environment } from '../../../../../environment/environment';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { MailConfirmModalComponent } from "../../../../shared/form/modal/mail-modal/mail-confirm-modal";
import { PoReportService } from '../../Report-Part/po-invoice/po-report-service';
import { generatePoInvoicePdfBlob } from '../../Report-Part/po-invoice/po-invoice-pdf-service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AppConfigService } from '../../../../app-config.service';

declare var bootstrap: any;

interface PurchaseOrderListItem {
  id: number;
  purchaseOrdNo: string;
  purchaseOrdDate: string;
  projectID: number;
  siteID: number;
  supplierID: number;
  netAmount: number;
  projectName: string;
  siteName: string;
  supplierName: string;
  createdName: string | null;
  approveStatus: string;
  mailStatus: string;
  preparedBy: number;
  remarks: string;
  verifyStatus: string;
}


interface SupplierData {
  id: number;
  supplierName: string;
}

@Component({
  selector: 'app-purchase-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, AlertModalComponent, MailConfirmModalComponent],
  templateUrl: './purchase-order-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PurchaseOrderListComponent implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  grandTotalFromApi: number = 0;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  showValidationErrors: boolean = false;
  approvalConfig: any = null;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Purchase Order List',
    redirectURL: '/purchase-order',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  successMessage: string = '';
  mailStatus: 'idle' | 'sending' | 'success' | 'error' = 'idle';
  isMailModalOpen: boolean = false;
  public pendingMailItem: any = null;

  columns: TableColumn[] = [];

  private initTableColumns(): void {
    this.columns = [
      { key: 'sno', label: 'S.No' },
      { key: 'purchaseOrdNo', label: 'Po No' },
      { key: 'purchaseOrdDate', label: 'Po Date' },

      ...(this.appConfigService.showListScreenReqNo
        ? [{ key: 'reqOrdNo', label: 'Req No', type: 'text', fullText: true, wrapMode: 'comma' } as TableColumn]
        : []),
      // { key: 'reqOrdNo', label: 'Req No', type: 'text',fullText: true, wrapMode: 'comma' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'siteName', label: 'Site Name' },
      { key: 'supplierName', label: 'Supplier Name' },
      { key: 'netAmount', label: 'Net Amt', align: 'right', type: 'number' },
      { key: 'createdName', label: 'Prepared By' },
      { key: 'against', label: 'Against' },

      {
        key: 'approveStatus',
        label: 'Approved Status',
        align: 'center',
        width: '140px'
      },

      { key: 'mailStatus', label: 'Mail Status' },
    ];
  }

  // columns: TableColumn[] = [
  //   { key: 'sno', label: 'S.No' },
  //   { key: 'purchaseOrdNo', label: 'Po No' },
  //   { key: 'purchaseOrdDate', label: 'Po Date' },
  //   // { key: 'reqOrdNo', label: 'Req No', type: 'text',fullText: true, wrapMode: 'comma' },
  //   { key: 'projectName', label: 'Project Name' },
  //   { key: 'siteName', label: 'Site Name' },
  //   { key: 'supplierName', label: 'Supplier Name' },
  //   { key: 'netAmount', label: 'Net Amt', align: 'right', type: 'number' },
  //   { key: 'createdName', label: 'Prepared By' },
  //   { key: 'against', label: 'Against' },

  //   {
  //     key: 'approveStatus',
  //     label: 'Approved Status',
  //     align: 'center',
  //     width: '140px'
  //   },

  //   { key: 'mailStatus', label: 'Mail Status' },
  // ];

  // Data
  purchaseOrderData: any[] = [];
  allItems: PurchaseOrderListItem[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  selectedSupplierId: number | null = null;
  selectedSupplierName: string = '';

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Projects
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  projectsError = '';

  // Suppliers
  suppliers: { value: string; label: string }[] = [];
  originalSuppliers: SupplierData[] = [];
  suppliersLoading: boolean = false;
  suppliersError = '';

  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  // Modal instances
  private confirmModalInstance: any;
  private itemToDelete: PurchaseOrderListItem | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private approvalWorkflowService: ApprovalWorkflowService,
    private poReportService: PoReportService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
    private appConfigService: AppConfigService
  ) { }


  ngOnInit(): void {
    this.initTableColumns();
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.fetchSuppliers();

      this.approvalWorkflowService.getPoApprovalConfig().subscribe({
        next: (config) => {
          this.approvalConfig = config;
          this.loadPurchaseOrderList();
        },
        error: () => {
          this.approvalConfig = null;
          this.loadPurchaseOrderList();
        }
      });
    }
  }


  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.selectedProjectName || '' },
      { options: this.suppliers, label: 'Supplier Name', selectedLabel: this.selectedSupplierName || '' },
    ];
  }

  // Handle dropdown selection
  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;

    if (dropdownIndex === 0) {
      // Project dropdown
      this.selectProject(option.label);
    } else if (dropdownIndex === 1) {
      // Supplier dropdown
      this.selectSupplier(option.label);
    }
  }

  // Handle dropdown clear
  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    const { dropdownIndex } = event;

    if (dropdownIndex === 0) {
      // Clear project
      this.clearProjectSelection();
    } else if (dropdownIndex === 1) {
      // Clear supplier
      this.clearSupplierSelection();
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
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }


  get currentColumnTotals(): { [key: string]: number } {
    if (!this.allItems || this.allItems.length === 0) {
      return {};
    }

    const total = this.allItems.reduce((sum, row) => {
      return sum + (Number(row.netAmount) || 0);
    }, 0);

    return {
      netAmount: total
    };
  }

  getApproveStatusClass(status: string): string {
    if (!status) {
      return 'bg-gray-100 text-gray-700 border-gray-300';
    }

    const val = status.toLowerCase().trim();

    if (val === 'approved' || val === 'verified' || val === 'y') {
      return 'bg-green-50 text-green-800 border-green-200';
    }

    if (val === 'pending' || val === 'n') {
      return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    }

    if (
      val === 'cancelled' ||
      val === 'inactive' ||
      val === 'rejected' ||
      val.includes('cancel') ||
      val.includes('inactive') ||
      val === 'c' ||
      val === 'i' ||
      val === 'r'
    ) {
      return 'bg-red-50 text-red-800 border-red-200';
    }

    // Fallback gray
    return 'bg-gray-100 text-gray-700 border-gray-300';
  }

  getApproveStatusText(status: string): string {
    if (!status) return '—';

    const value = status.toString().toLowerCase().trim();

    if (value === 'y') return 'Approved';
    if (value === 'n') return 'Pending';

    // Capitalize if unknown
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }

  isApproved(status: string): boolean {
    return status?.toLowerCase().trim() === 'y' ||
      status?.toLowerCase().trim() === 'approved';
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          this.updateFilterDropdowns();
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

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    this.suppliersError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          this.originalSuppliers = response.result;
          this.suppliers = response.result.map((supplier: SupplierData) => ({
            value: supplier.id.toString(),
            label: supplier.supplierName,
          }));
          this.updateFilterDropdowns();
        } else {
          this.suppliersError = 'Failed to load suppliers';
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching suppliers:', error);
        this.suppliersError = 'Error loading suppliers. Please try again.';
      },
      complete: () => {
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }


  onDeleteConfirm(item: PurchaseOrderListItem): void {
    const originalItem = this.allItems.find((i) => i.id === item.id);

    if (originalItem?.verifyStatus === 'Y' || originalItem?.approveStatus === 'Approved') {
      // ← Close the DataTable's internal delete modal first
      if (this.dataTable) {
        this.dataTable.closeDeleteModal();
      }
      this.showVerifiedAlert();
      return; // ← no need to reset deleteStatus since modal is now closed
    }

    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/DeletePurchaseOrder?poId=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        this.mailStatus = 'success';
        this.successMessage = response?.message || 'Mail sent successfully.';
        this.cdr.detectChanges();

        setTimeout(() => {
          this.isMailModalOpen = false;
          this.mailStatus = 'idle';
          this.pendingMailItem = null;
          this.loadPurchaseOrderList();
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err: HttpErrorResponse) => {
        let errorMsg = 'Failed to delete purchase order.';
        if (err.error?.message) {
          errorMsg = err.error.message;
        } else if (err.status === 404) {
          errorMsg = 'Purchase order not found.';
        } else if (err.status === 403 || err.status === 401) {
          errorMsg = 'You do not have permission to delete this PO.';
        }

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      }
    });
  }

  loadPurchaseOrderList(): void {
    this.loading = true;
    this.error = '';
    this.purchaseOrderData = [];
    this.allItems = [];

    const params: string[] = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Swap if from > to
    if (this.searchClicked && fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    if (this.searchClicked) {
      if (fromDate) params.push(`FromDate=${this.formatDateForAPI(fromDate)}`);
      if (toDate) params.push(`ToDate=${this.formatDateForAPI(toDate)}`);
    }

    if (this.selectedProjectId) {
      params.push(`ProjectId=${this.selectedProjectId}`);
    }

    if (this.selectedSupplierId) {
      params.push(`supplierId=${this.selectedSupplierId}`);
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetAllPurchaseOrderList${params.length > 0 ? '?' + params.join('&') : ''
      }`;

    console.log('Calling API:', apiUrl);

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;
        console.log('Response body:', response);

        if (
          !response ||
          response.success === false ||
          !response.result ||
          (Array.isArray(response.result) && response.result.length === 0)
        ) {
          this.purchaseOrderData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const rawArray = Array.isArray(response.result) ? response.result : [];
        this.grandTotalFromApi = response.totalNetAmount || 0;

        this.allItems = rawArray.map((item: any) => ({
          id: item.id,
          purchaseOrdNo: (item.purchaseOrdNo || '').trim(),
          purchaseOrdDate: item.purchaseOrdDate || '',
          projectID: item.projectID,
          siteID: item.siteID,
          supplierID: item.supplierID,
          netAmount: item.netAmount || 0,
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          supplierName: item.supplierName || '-',
          createdName: item.createdName || '-',
          against: item.against || '-',
          approveStatus: this.getApproveStatusLabel(item.approveStatus, item.verifyStatus), // ← pass both
          mailStatus: this.getMailStatusLabel(item.mailStatus),
          preparedBy: item.preparedBy,
          remarks: item.remarks || '-',
          verifyStatus: item.verifyStatus,
          reqOrdNo: item.reqOrdNo
        }));

        this.purchaseOrderData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          purchaseOrdDate: this.formatDate(item.purchaseOrdDate),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('HTTP Error:', error);

        if (
          error.status === 404 &&
          error.error?.success === false &&
          error.error?.message?.includes('No data')
        ) {
          this.purchaseOrderData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.error = error.error?.message || 'Failed to connect to server. Please try again.';
        this.purchaseOrderData = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatDateForAPI(dateString: string): string {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${month}/${day}/${year}`;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  getApproveStatusLabel(approveStatus: string | null, verifyStatus: string | null): string {

    console.log('Determining status label for approveStatus:', approveStatus, 'and verifyStatus:', verifyStatus);


    const approve = (approveStatus || '').trim().toUpperCase();
    const verify = (verifyStatus || '').trim().toUpperCase();

    if (approve === 'C' || approve === 'I' ||
      approve === 'CANCELLED' || approve === 'INACTIVE' ||
      approve === 'CAN') {
      return 'Cancelled';
    }

    if (approve === 'Y') {
      return 'Approved';
    }


    if (this.approvalConfig?.isVerification && verify === 'Y') {
      return 'Verified';
    }

    if (approve === 'R' || approve === 'REJECTED') {
      return 'Rejected';
    }

    return 'Pending';
  }

  getMailStatusLabel(status: string): string {
    if (status === 'Y') return 'Sent';
    if (status === 'N') return 'Not Sent';
    return status || '-';
  }

  onSearch(): void {
    this.searchClicked = true;
    this.loadPurchaseOrderList();
  }


  clearProjectSelection(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.updateFilterDropdowns();
  }

  clearSupplierSelection(): void {
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
    this.updateFilterDropdowns();
  }


  selectProject(projectName: string): void {
    const project = this.originalProjects.find(
      (p) => p.projectName.trim() === projectName.trim()
    );
    if (project) {
      this.selectedProjectId = project.id;
      this.selectedProjectName = projectName;
      this.updateFilterDropdowns();
    }
  }


  selectSupplier(supplierName: string): void {
    const supplier = this.originalSuppliers.find(
      (s) => s.supplierName.trim() === supplierName.trim()
    );
    if (supplier) {
      this.selectedSupplierId = supplier.id;
      this.selectedSupplierName = supplierName;
      this.updateFilterDropdowns();
    }
  }


  handleView(item: any): void {

    console.log("item :", item);

    if (item.against === "QuotePO") {
      this.router.navigate(['/supplier-quotation'], {
        queryParams: {
          id: item.id,
          mode: 'view',
          from: 'supplier-quotation-list'
        }
      });
    } else {

      this.router.navigate(['/purchase-order'], {
        queryParams: {
          id: item.id,
          mode: 'view',
          from: 'po-list'
        }
      });
    }

  }

  private showVerifiedAlert(): void {
    this.showAlert('This Purchase Order has already been verified/approved and cannot be edited or deleted.');
  }

  handleEdit(item: any): void {
    console.log("item edit:", item);
    if (item.approveStatus === 'Approved') {
      this.showVerifiedAlert();
      return;
    }

    if (this.approvalConfig?.isVerification && item.verifyStatus === 'Y') {
      this.showVerifiedAlert();
      return;
    }

    this.router.navigate(['/purchase-order'], {
      queryParams: {
        id: item.id,
        mode: 'edit',
        from: 'po-list'
      }
    });
  }

  handleDelete(item: any): void {
    console.log("item delete:", item);
    if (item.approveStatus === 'Approved') {
      this.showVerifiedAlert();
      return;
    }
    this.itemToDelete = this.allItems.find((i) => i.id === item.id) || null;
    const modalElement = document.getElementById('confirmModal');
    if (modalElement) {
      this.confirmModalInstance = new bootstrap.Modal(modalElement);
      this.confirmModalInstance.show();
    }
  }

  confirmDelete(): void {
    if (this.itemToDelete) {

      if (this.itemToDelete.verifyStatus === 'Y') {
        this.showVerifiedAlert();
        if (this.confirmModalInstance) {
          this.confirmModalInstance.hide();
        }
        this.itemToDelete = null;
        return;
      }

      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/Delete/${this.itemToDelete.id}`;
      this.http.delete(apiUrl).subscribe({
        next: () => {
          this.loadPurchaseOrderList();
          this.itemToDelete = null;
          if (this.confirmModalInstance) {
            this.confirmModalInstance.hide();
          }
        },
        error: (error) => {
          console.error('Error deleting purchase order:', error);
          this.error = 'Failed to delete purchase order. Please try again.';
        },
      });
    }
  }

  // handlePrint(item: any): void {
  //   const status = (item?.approveStatus || '').trim().toLowerCase();

  //   if (status === 'approved' || status === 'y') {
  //     const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';

  //     const urlTree = this.router.createUrlTree(['/po-invoice-report-vrindhavana'], {
  //       queryParams: { id: item.id }
  //     });

  //     const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');

  //     const fullUrl = `${window.location.origin}${baseHref}${routePath}`;

  //     window.open(fullUrl, '_blank');
  //   } else {
  //     this.showAlert('Purchase Order cannot be printed.');
  //   }
  // }

  handlePrint(item: any): void {
    const status = (item?.approveStatus || '').trim().toLowerCase();

    if (status === 'approved' || status === 'y') {
      const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';

      const useVrindhavana = !!this.appConfigService.showVrindhavanaPoInvoice;
      const routeSegment = useVrindhavana
        ? '/po-invoice-report-vrindhavana'
        : '/po-invoice-report';

      const urlTree = this.router.createUrlTree([routeSegment], {
        queryParams: { id: item.id }
      });

      const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');

      const fullUrl = `${window.location.origin}${baseHref}${routePath}`;

      window.open(fullUrl, '_blank');
    } else {
      this.showAlert('Purchase Order cannot be printed.');
    }
  }

  // handleMail(item: any): void {
  //   console.log('Send mail for PO:', item);
  //   const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SendMail/${item.id}`;
  //   this.http.post(apiUrl, {}).subscribe({
  //     next: (response) => {
  //       console.log('Mail sent successfully');
  //       this.loadPurchaseOrderList();
  //     },
  //     error: (error) => {
  //       console.error('Error sending mail:', error);
  //       this.error = 'Failed to send mail. Please try again.';
  //     },
  //   });
  // }

  handleMail(item: any): void {
    const status = (item?.approveStatus || '').trim().toLowerCase();
    if (status !== 'approved') {
      this.showAlert('Purchase Order cannot be sent by mail.');
      return;
    }
    this.pendingMailItem = item;
    this.mailStatus = 'idle';
    this.isMailModalOpen = true;
  }

  onMailConfirmed(): void {
    if (!this.pendingMailItem) return;

    this.mailStatus = 'sending';
    this.cdr.detectChanges();

    const poId: number = this.pendingMailItem.id;
    const supplierId: number = this.pendingMailItem.supplierID;

    this.poReportService.getPOReportMass(poId).subscribe({
      next: (res) => {
        if (!res.result?.[0]) {
          this.mailStatus = 'error';
          this.cdr.detectChanges();
          return;
        }

        const first = res.result[0];
        const poData: any = { ...first };
        poData.deliveryAddress = first.ProjectAddress?.trim() ?? '';
        poData.billingAddress = first.AddressLine1?.trim() ?? '';
        poData.CreatedBy = (first.preparedby ?? '').trim().replace(/^-+$/, '');
        poData.verifiedby = (first.verifiedby ?? '').trim().replace(/^-+$/, '');
        poData.TermsAndCondition = res.result
          .map((r: any) => ({ termsCond: r.TermsAndCondition }))
          .filter((t: any) => t.termsCond);

        forkJoin({
          items: this.poReportService.getItemsByReportByPoID(poId),
          companyList: this.poReportService.getCompanyLogoById().pipe(catchError(() => of({ result: [] }))),
        }).subscribe({
          next: ({ items, companyList }) => {
            poData.items = items.result ?? [];
            const poCompanyName = poData.CompanyName?.toLowerCase().trim();
            const matchedCompany = companyList.result?.find(
              (c: any) => c.companyName?.toLowerCase().trim() === poCompanyName
            );
            if (matchedCompany?.logoBase64) {
              const mime = matchedCompany.logoBase64.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg';
              poData.logoBase64 = `data:${mime};base64,${matchedCompany.logoBase64}`;
            }

            generatePoInvoicePdfBlob(poData).then((pdfBlob: any) => {
              const filename = `Purchase_Order_${(poData.PurchaseOrdNo ?? 'PO').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

              const formData = new FormData();
              formData.append('file', pdfBlob, filename);
              const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SendMailToSupplier?supplierId=${supplierId}&poId=${poId}`;

              this.http.post(apiUrl, formData).subscribe({
                next: () => {
                  this.mailStatus = 'success';
                  this.cdr.detectChanges();
                  setTimeout(() => {
                    this.isMailModalOpen = false;
                    this.mailStatus = 'idle';
                    this.pendingMailItem = null;
                    this.loadPurchaseOrderList();
                    this.cdr.detectChanges();
                  }, 3000);
                },
                error: () => {
                  this.mailStatus = 'error';
                  this.cdr.detectChanges();
                  setTimeout(() => {
                    this.isMailModalOpen = false;
                    this.mailStatus = 'idle';
                    this.pendingMailItem = null;
                    this.cdr.detectChanges();
                  }, 3000);
                }
              });
            }).catch(() => {
              this.mailStatus = 'error';
              this.cdr.detectChanges();
              setTimeout(() => {
                this.isMailModalOpen = false;
                this.mailStatus = 'idle';
                this.pendingMailItem = null;
                this.cdr.detectChanges();
              }, 3000);
            });
          },
          error: () => {
            this.mailStatus = 'error';
            this.cdr.detectChanges();
            setTimeout(() => {
              this.isMailModalOpen = false;
              this.mailStatus = 'idle';
              this.pendingMailItem = null;
              this.cdr.detectChanges();
            }, 3000);
          }
        });
      },
      error: () => {
        this.mailStatus = 'error';
        this.cdr.detectChanges();
        setTimeout(() => {
          this.isMailModalOpen = false;
          this.mailStatus = 'idle';
          this.pendingMailItem = null;
          this.cdr.detectChanges();
        }, 3000);
      }
    });
  }


  onMailCancelled(): void {
    if (this.mailStatus === 'sending') return; // block close while sending
    this.isMailModalOpen = false;
    this.pendingMailItem = null;
    this.mailStatus = 'idle';
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'print':
        this.handlePrint(row);
        break;
      case 'mail':
        this.handleMail(row);
        break;
      default:
        console.log('Unknown action:', action, row);
    }
  }



  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.showValidationErrors = false;
    this.cdr.detectChanges();
  }
}
