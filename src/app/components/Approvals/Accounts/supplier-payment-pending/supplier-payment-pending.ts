import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  NgZone,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { environment } from '../../../../../environment/environment';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { PaymentRequisitionViewModal } from "../../../ui/Approvals/payment-requisition-view-modal/payment-requisition-view-modal";


@Component({
  selector: 'app-supplier-payment-pending',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    PaymentRequisitionViewModal
  ],
  templateUrl: './supplier-payment-pending.html',
})
export class SupplierPaymentPending implements OnInit {

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Supplier Payment Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // ─── Approval Flow State ──────────────────────────────────
  isRequisitionFlow = false;
  isApprovalEnabled = false;

  // ─── Table columns (default flow) ─────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'Sno', width: '50px', align: 'center' },
    { key: 'pur_ord_no', label: 'PO No', width: '160px' },
    { key: 'billno', label: 'Entry No', width: '140px' },
    { key: 'ProjectName', label: 'Project', width: '140px' },
    { key: 'SiteName', label: 'Site', width: '120px' },
    { key: 'SupplierName', label: 'Supplier', width: '140px' },
    { key: 'invoiceno', label: 'Invoice No', width: '110px' },
    { key: 'BillDate', label: 'Invoice Date', width: '110px' },
    { key: 'DueOn', label: 'Due Date', width: '110px' },
    { key: 'CrDays', label: 'CrDays', width: '70px', align: 'center' },
    { key: 'DelayDays', label: 'Delay Counts', width: '90px', align: 'center' },
    { key: 'net_pay_amt', label: 'Net Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'PaidAmt', label: 'Paid Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'Bal_Amt', label: 'Balance Amount', width: '110px', align: 'right', type: 'currency' },
  ];

  // ─── Table columns (requisition flow) ────────────────────
  requisitionColumns: TableColumn[] = [
    { key: 'sno', label: 'Sno', width: '50px', align: 'center' },
    { key: 'CompanyName', label: 'Company Name', width: '220px' },
    { key: 'SupplierName', label: 'Supplier Name', width: '220px' },
    { key: 'ProjectName', label: 'Project Name', width: '220px' },
    { key: 'ReqAmt', label: 'Requisition Amt', width: '130px', align: 'right', type: 'currency' },
  ];

  // ─── Filter state ─────────────────────────────────────────
  selectedCompanyId: number | null = null;
  selectedCompanyName: string = '';
  companyDropdownOpen = false;
  companySearchText = '';
  companies: { id: number; companyName: string }[] = [];

  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  projectDropdownOpen = false;
  projectSearchText = '';
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];

  // ─── Data ─────────────────────────────────────────────────
  tableData: any[] = [];
  loading = false;
  error = '';

  // ─── Alert modal ──────────────────────────────────────────
  showAlertModal = false;
  alertMessage = '';
  alertType: 'error' | 'warning' | 'info' = 'error';

  // ─── Stock Modal ──────────────────────────────────────────
  showStockModal = false;
  stockModalData: any[] = [];
  stockModalLoading = false;

  // ─── Payment Requisition View Details Modal ───────────────
  showViewDetailsModal = false;
  paymentReqSupplierId: number = 0;
  paymentReqCompanyId: number = 0;
  paymentReqProjectId: number = 0;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    private approvalService: ApprovalWorkflowService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.checkApprovalFlow();
    }
  }

  // ─── Check Approval Flow ──────────────────────────────────
  // checkApprovalFlow(): void {
  //   this.approvalService.getSupplierRequisitionApprovalConfig().subscribe({
  //     next: (config) => {
  //       this.isRequisitionFlow = config?.isApproval || false;

  //       console.log("this.isRequisitionFlow :",this.isRequisitionFlow);

  //       this.fetchCompanies();
  //       this.fetchProjects();
  //       this.fetchTableData();
  //       this.setupClickListener();
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => {
  //       console.error('Error fetching approval config', err);
  //       this.isRequisitionFlow = false;
  //       this.fetchCompanies();
  //       this.fetchProjects();
  //       this.fetchTableData();
  //       this.setupClickListener();
  //     },
  //   });
  // }


  checkApprovalFlow(): void {
    this.approvalService.getSupplierRequisitionApprovalConfig().subscribe({
      next: (config) => {
        this.isRequisitionFlow = config?.isApproval || false;
        this.isApprovalEnabled = config?.isApproval || false;

        this.fetchCompanies();
        this.fetchProjects();
        this.fetchTableData();
        this.setupClickListener();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching approval config', err);
        this.isRequisitionFlow = false;
        this.isApprovalEnabled = false;
        this.fetchCompanies();
        this.fetchProjects();
        this.fetchTableData();
        this.setupClickListener();
      },
    });
  }

  // ─── API calls ────────────────────────────────────────────
  fetchCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.result) this.companies = res.result;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching companies', err),
    });
  }

  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName.trim(),
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching projects', err),
    });
  }

  fetchTableData(): void {
    this.loading = true;
    this.error = '';

    const companyId = this.selectedCompanyId ?? 0;
    const projectId = this.selectedProjectId ?? 0;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/GetAllSupplierPaymentPending?companyId=${companyId}&projectId=${projectId}`
      )
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res?.result)) {
            this.tableData = res.result.map((item: any, idx: number) => ({
              ...item,
              sno: idx + 1,
            }));
          } else {
            this.tableData = [];
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching table data', err);
          this.error = 'Failed to load data.';
          this.tableData = [];
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Filter search ────────────────────────────────────────
  onSearch(): void {
    this.fetchTableData();
  }

  // Company dropdown
  toggleCompanyDropdown(e?: Event): void {
    e?.stopPropagation();
    this.companyDropdownOpen = !this.companyDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectCompany(c: { id: number; companyName: string }): void {
    this.selectedCompanyId = c.id;
    this.selectedCompanyName = c.companyName;
    this.companyDropdownOpen = false;
    this.companySearchText = '';
  }

  clearCompany(): void {
    this.selectedCompanyId = null;
    this.selectedCompanyName = '';
    this.companyDropdownOpen = false;
  }

  // Project dropdown
  toggleProjectDropdown(e?: Event): void {
    e?.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.companyDropdownOpen = false;
  }

  selectProject(label: string): void {
    const p = this.originalProjects.find((x) => x.projectName.trim() === label.trim());
    if (p) {
      this.selectedProjectId = p.id;
      this.selectedProjectName = label;
    }
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProject(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectDropdownOpen = false;
  }

  // ─── Actions (Default Flow) ───────────────────────────────
  onClickToPayment(row: any): void {
    this.router.navigate(['/office-voucher'], {
      queryParams: {
        id: row.id,
        supplierId: row.SupplierId,
        companyId: row.companyid,
        fromPage: 'supplier-payment-pending',
        type: this.isApprovalEnabled ? '1' : '0',
      },
    });
  }

  // ─── Actions (Requisition Flow) ───────────────────────────
  onViewDetails(row: any): void {
    console.log("Opening payment requisition modal...");

    const supplierId = row.SupplierId || row.supplierid || 0;
    const companyId = row.companyId || row.companyid || 0;
    const projectId = row.projectid || 0;

    if (!supplierId || !companyId || !projectId) {
      this.showAlert('Missing required parameters', 'error');
      return;
    }

    // Set parameters and open modal
    this.paymentReqSupplierId = supplierId;
    this.paymentReqCompanyId = companyId;
    this.paymentReqProjectId = projectId;
    this.showViewDetailsModal = true;

    this.cdr.detectChanges();
  }

  onStockDetails(row: any): void {
    console.log('Row Data:', row);

    const supplierId = row.SupplierId || row.supplierid || 0;
    const companyId = row.companyId || row.companyid || 0;
    const projectId = row.projectid || 0;

    console.log('supplierId:', supplierId);
    console.log('companyId:', companyId);
    console.log('projectId:', projectId);

    if (!supplierId || !companyId || !projectId) {
      console.log('Missing required parameters');
      this.showAlert('Missing required parameters for stock data', 'error');
      return;
    }

    // Open stock modal and show loading
    this.showStockModal = true;
    this.stockModalLoading = true;
    this.stockModalData = [];

    console.log('Stock modal opened');
    console.log('API Calling Started...');

    this.cdr.detectChanges();

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/GetByIdSupplierPaymentPendingAfterReq?supplierId=${supplierId}&companyId=${companyId}&projectId=${projectId}`
      )
      .subscribe({
        next: (res) => {
          console.log('API Response:', res);

          if (res?.success && Array.isArray(res?.result)) {
            this.stockModalData = res.result;

            console.log('Stock Modal Data:', this.stockModalData);
            console.log('Total Records:', this.stockModalData.length);
          } else {
            console.log('No data found');
            this.stockModalData = [];
          }

          this.stockModalLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching stock data:', err);

          this.stockModalData = [];
          this.stockModalLoading = false;

          this.showAlert('Failed to load stock data', 'error');
          this.cdr.detectChanges();
        },
      });
  }

  closeViewDetailsModal(): void {
    this.showViewDetailsModal = false;
    this.paymentReqSupplierId = 0;
    this.paymentReqCompanyId = 0;
    this.paymentReqProjectId = 0;
  }

  onPaymentReqDeleted(): void {
    // Refresh table data after successful save
    this.fetchTableData();
  }

  onRequisitionPayment(row: any): void {
    this.router.navigate(['/office-voucher'], {
      queryParams: {
        id: row.pobillmasid || row.MaterialPurOrdBillMasId || row.id,
        supplierId: row.SupplierId || row.supplierid,
        companyId: row.CompanyId || row.companyid,
        fromPage: 'supplier-payment-pending',
        type: this.isApprovalEnabled ? '1' : '0',
      },
    });
  }

  closeStockModal(): void {
    this.showStockModal = false;
    this.stockModalData = [];
    this.stockModalLoading = false;
  }

  // ─── Custom action dispatcher ─────────────────────────────
  onCustomAction(event: { action: string; row: any }): void {
    if (this.isRequisitionFlow) {
      switch (event.action) {
        case 'viewDetails':
          this.onViewDetails(event.row);
          break;
        case 'stockDetails':
          this.onStockDetails(event.row);
          break;
        case 'clickToPayment':
          this.onRequisitionPayment(event.row);
          break;
      }
    } else {
      if (event.action === 'clickToPayment') {
        this.onClickToPayment(event.row);
      }
    }
  }

  // ─── Alert ────────────────────────────────────────────────
  showAlert(msg: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.ngZone.run(() => {
      this.alertMessage = msg;
      this.alertType = type;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertMessage = '';
  }

  // ─── Helpers ──────────────────────────────────────────────
  formatCurrency(val: number): string {
    return (val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  get totalNetAmount(): number {
    return this.tableData.reduce((s, r) => s + (Number(r.net_pay_amt) || 0), 0);
  }

  get totalBalanceAmount(): number {
    return this.tableData.reduce((s, r) => s + (Number(r.Bal_Amt) || 0), 0);
  }

  private setupClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.companyDropdownOpen = false;
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  get activeColumns(): TableColumn[] {
    return this.isRequisitionFlow ? this.requisitionColumns : this.columns;
  }

  get customActions() {
    if (this.isRequisitionFlow) {
      return [
        {
          type: 'viewDetails',
          label: 'View',
          tooltip: 'View Details',
          iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>`,
          colorClass: 'text-green-600 hover:bg-green-50',
        },
        {
          type: 'stockDetails',
          label: 'Stock',
          tooltip: 'View Stock Details',
          iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
          colorClass: 'text-blue-600 hover:bg-blue-50',
        },
        {
          type: 'clickToPayment',
         label: 'Click to Payment',
          tooltip: 'Create Payment Voucher',
          colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-2 py-1 rounded-md text-xs font-medium',
        },
      ];
    }
    return [
      {
        type: 'clickToPayment',
        label: 'Click to Payment',
        tooltip: 'Create Payment Voucher',
        colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-2 py-1 rounded-md text-xs font-medium border-full',
      },
    ];
  }

  get filteredCompanies() {
    return !this.companySearchText
      ? this.companies
      : this.companies.filter((c) =>
        c.companyName.toLowerCase().includes(this.companySearchText.toLowerCase())
      );
  }

  get filteredProjects() {
    return !this.projectSearchText
      ? this.projects
      : this.projects.filter((p) =>
        p.label.toLowerCase().includes(this.projectSearchText.toLowerCase())
      );
  }


  // ─── Stock Modal Helper Methods ───────────────────────────
  getStockTableHeaders(): string[] {
    // Define the exact fields to display in the order shown in the image
    return [
      'PurchaseOrdNo',
      'Billno',
      'Invoiceno',
      'BillDate',
      'ProjectName',
      'SiteName',
      'SupplierName',
      'Bal_Amt',
      'ReqAmt'
    ];
  }

  formatKey(key: string): string {
    // Map technical field names to display labels
    const keyMap: { [key: string]: string } = {
      'PurchaseOrdNo': 'PO No',
      'Billno': 'Entry No',
      'Invoiceno': 'Invoice No',
      'BillDate': 'Invoice Date',
      'ProjectName': 'Project Name',
      'SiteName': 'Site Name',
      'SupplierName': 'Supplier Name',
      'Bal_Amt': 'Balance Amt',
      'ReqAmt': 'Requisition Amt'
    };

    return keyMap[key] || key;
  }

  formatValue(value: any, key?: string): string {
    if (value === null || value === undefined) return '-';

    // Format currency fields
    if (key === 'Bal_Amt' || key === 'ReqAmt') {
      const numValue = Number(value);
      if (!isNaN(numValue)) {
        return numValue.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
      }
    }

    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number') {
      return value.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    return String(value);
  }
}
