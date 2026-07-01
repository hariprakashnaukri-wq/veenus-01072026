import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  NgZone,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { environment } from '../../../../../environment/environment';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { RevertModalComponent } from '../../../../shared/form/modal/revert-modal/revert-modal';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';

@Component({
  selector: 'app-supplier-payment-requisition',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
  ],
  templateUrl: './supplier-payment-requisition-approval.html',
})
export class SupplierPaymentRequisitionApproval implements OnInit {

  @ViewChild('dataTable') dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Supplier Payment Requisition',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // ─── Table columns ───────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'Sno', width: '50px', align: 'center' },
    { key: 'PurchaseOrdNo', label: 'PO No', width: '140px' },
    { key: 'BillNo', label: 'Entry No', width: '130px' },
    { key: 'ProjectName', label: 'Project', width: '120px' },
    { key: 'SupplierName', label: 'Supplier', width: '130px' },
    { key: 'InvoiceNo', label: 'Invoice No', width: '110px', align: 'right' },
    { key: 'BillDate', label: 'Invoice Date', width: '100px' },
    { key: 'DueOn', label: 'Due Date', width: '100px' },
    { key: 'CrDays', label: 'CrDays', width: '70px', align: 'center' },
    { key: 'DelayDays', label: 'Delay Counts', width: '90px', align: 'center' },
    { key: 'selectRow', label: 'Select', width: '60px', align: 'center', type: 'checkbox' },
    { key: 'netpayamt', label: 'Net Amount', width: '100px', align: 'right', type: 'currency' },
    { key: 'PaidAmt', label: 'Paid Amount', width: '100px', align: 'right', type: 'currency' },
    { key: 'Bal_Amt', label: 'Balance Amt', width: '100px', align: 'right', type: 'currency' },

    { key: 'reqamt', label: 'Request Amt', width: '110px', editable: true, inputType: 'number', inputPlaceholder: '0.00', disabled: true },
    { key: 'App_Amt', label: 'Approve Amt', width: '110px', editable: true, inputType: 'number', inputPlaceholder: '0.00' }, // NEW
    { key: 'TdsAmt', label: 'TDS Amt', width: '100px', editable: true, inputType: 'number', inputPlaceholder: '0.00', disabled: true },
    { key: 'AdjAmt', label: 'Adjustment Amt', width: '110px', editable: true, inputType: 'number', inputPlaceholder: '0.00', disabled: true },

    { key: 'ReqRemarks', label: 'Request Remarks', width: '140px', editable: true, inputType: 'text', inputPlaceholder: 'Enter remarks' }, // CHANGED from AppRemarks
    { key: 'ApproveRemarks', label: 'Approval Remarks', width: '140px', editable: true, inputType: 'text', inputPlaceholder: 'Enter approval remarks' }, // NEW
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

  selectedSupplierId: number | null = null;
  selectedSupplierName: string = '';
  supplierDropdownOpen = false;
  supplierSearchText = '';
  suppliers: { value: number; label: string }[] = [];

  crDaysOptions: string[] = ['-All-', '0', '11', '15', '20', '30', '150', '300'];
  selectedCrDays: string = '-All-';

  // ─── Data ─────────────────────────────────────────────────
  tableData: any[] = [];
  loading = false;
  error = '';

  // ─── Selection ────────────────────────────────────────────
  selectedRows: any[] = [];

  // ─── Alert modal ──────────────────────────────────────────
  showAlertModal = false;
  alertMessage = '';
  alertType: 'error' | 'warning' | 'info' = 'error';

  // ─── Revert modal ─────────────────────────────────────────
  showRevertModal = false;
  revertRow: any = null;
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertResponseMessage = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchCompanies();
      this.fetchProjects();
      this.fetchSuppliers();
      this.fetchTableData();
      this.setupClickListener();
    }
  }

  // ─── API calls ────────────────────────────────────────────
  fetchCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => { if (res?.result) this.companies = res.result; this.cdr.detectChanges(); },
      error: (err) => console.error('Error fetching companies', err),
    });
  }

  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({ value: p.id.toString(), label: p.projectName.trim() }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching projects', err),
    });
  }

  fetchSuppliers(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`).subscribe({
      next: (res) => {
        if (res?.result) this.suppliers = res.result.map((s: any) => ({ value: s.id, label: s.supplierName }));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching suppliers', err),
    });
  }


  fetchTableData(): void {
    this.loading = true;
    this.error = '';

    this.http.get<any>(`${environment.apiBaseUrl}/api/SupplierPaymentRequisition/GetPendingApproveList`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res?.result)) {
            this.tableData = res.result.map((item: any, idx: number) => ({
              ...item,
              sno: idx + 1,
              // Map API field names → column keys
              PurchaseOrdNo: item.PurchaseOrdNo ?? '',
              BillNo: item.billno ?? '',
              InvoiceNo: item.invoiceno ?? '',
              BillDate: item.bill_Date ?? '',
              ProjectName: (item.ProjectName ?? '').trim(),
              SupplierName: (item.SupplierName ?? '').trim(),
              DueOn: item.DueOn ?? '',
              CrDays: item.CrDays ?? 0,
              DelayDays: item.DelayDays ?? 0,
              netpayamt: item.net_pay_amt ?? 0,
              PaidAmt: item.PaidAmt ?? 0,
              Bal_Amt: item.Bal_Amt ?? 0,
              reqamt: item.reqamt ?? 0,
              App_Amt: item.App_Amt ?? 0,
              TdsAmt: item.TDSAmount ?? 0,
              AdjAmt: item.AdjAmount ?? 0,
              ReqRemarks: item.ReqRemarks ?? '',
              ApproveRemarks: item.ApproveRemarks ?? '',
              purordbillmasid: item.purordbillmasid ?? 0,
              SupplierID: item.supplierid ?? 0,
              ProjectID: item.Projectid ?? 0,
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
  onSearch(): void { this.fetchTableData(); }

  // Company dropdown
  toggleCompanyDropdown(e?: Event): void { e?.stopPropagation(); this.companyDropdownOpen = !this.companyDropdownOpen; this.projectDropdownOpen = false; this.supplierDropdownOpen = false; }
  selectCompany(c: { id: number; companyName: string }): void { this.selectedCompanyId = c.id; this.selectedCompanyName = c.companyName; this.companyDropdownOpen = false; this.companySearchText = ''; }
  clearCompany(): void { this.selectedCompanyId = null; this.selectedCompanyName = ''; this.companyDropdownOpen = false; }

  // Project dropdown
  toggleProjectDropdown(e?: Event): void { e?.stopPropagation(); this.projectDropdownOpen = !this.projectDropdownOpen; this.companyDropdownOpen = false; this.supplierDropdownOpen = false; }
  selectProject(label: string): void {
    const p = this.originalProjects.find((x) => x.projectName.trim() === label.trim());
    if (p) { this.selectedProjectId = p.id; this.selectedProjectName = label; }
    this.projectDropdownOpen = false; this.projectSearchText = '';
  }
  clearProject(): void { this.selectedProjectId = null; this.selectedProjectName = ''; this.projectDropdownOpen = false; }

  // Supplier dropdown
  toggleSupplierDropdown(e?: Event): void { e?.stopPropagation(); this.supplierDropdownOpen = !this.supplierDropdownOpen; this.companyDropdownOpen = false; this.projectDropdownOpen = false; }
  selectSupplier(s: { value: number; label: string }): void { this.selectedSupplierId = s.value; this.selectedSupplierName = s.label; this.supplierDropdownOpen = false; this.supplierSearchText = ''; }
  clearSupplier(): void { this.selectedSupplierId = null; this.selectedSupplierName = ''; this.supplierDropdownOpen = false; }

  // ─── Checkbox / selection ─────────────────────────────────
  onSelectedRowsChange(rows: any[]): void {
    const prevKeys = new Set(this.selectedRows.map((r) => r.purordbillmasid));

    // Handle newly selected rows → ALWAYS reset App_Amt to reqamt
    rows.forEach((row) => {
      if (!prevKeys.has(row.purordbillmasid)) {
        const newAppAmt = parseFloat(row.reqamt) || 0;

        row.App_Amt = newAppAmt;

        // Force update in DataTable's edited values
        if (this.dataTable) {
          const rowId = JSON.stringify(row);
          this.dataTable.editedCellValues = {
            ...this.dataTable.editedCellValues,
            [rowId]: {
              ...(this.dataTable.editedCellValues[rowId] || {}),
              App_Amt: newAppAmt,
            },
          };
        }
      }
    });

    // Handle deselected rows → Reset App_Amt to 0
    this.selectedRows.forEach((row) => {
      if (!rows.find((r) => r.purordbillmasid === row.purordbillmasid)) {
        row.App_Amt = 0;

        if (this.dataTable) {
          const rowId = JSON.stringify(row);
          this.dataTable.editedCellValues = {
            ...this.dataTable.editedCellValues,
            [rowId]: {
              ...(this.dataTable.editedCellValues[rowId] || {}),
              App_Amt: 0,
            },
          };
        }
      }
    });

    this.selectedRows = [...rows];
    this.tableData = [...this.tableData];
    this.cdr.detectChanges();
  }


  onCellValueChange(event: { row: any; key: string; value: any }): void {
    const { row, key, value } = event;

    let finalValue = value === '' || value === null ? 0 : parseFloat(value);

    if (key === 'reqamt' || key === 'App_Amt' || key === 'TdsAmt' || key === 'AdjAmt') {

      if (key === 'reqamt') {
        if (isNaN(finalValue) || finalValue === 0) {
          this.showAlert('Request Amount cannot be zero.', 'warning');
          this.resetFieldValue(row, 'reqamt', row.reqamt);
          return;
        }
        if (finalValue > row.Bal_Amt) {
          this.showAlert(
            `Request Amount cannot be greater than Balance Amount (${this.formatCurrency(row.Bal_Amt)}).`,
            'warning'
          );
          this.resetFieldValue(row, 'reqamt', row.reqamt);
          return;
        }

        // If reqamt is changed and App_Amt was equal to old reqamt, update App_Amt too
        if (row.App_Amt === row.reqamt) {
          row.App_Amt = finalValue;
        }
      }

      // === FIXED App_Amt Validation ===
      if (key === 'App_Amt') {
        if (isNaN(finalValue)) {
          finalValue = 0;
        }

        if (finalValue > row.Bal_Amt) {
          this.showAlert(
            `Approve Amount cannot be greater than Balance Amount (${this.formatCurrency(row.Bal_Amt)}).`,
            'warning'
          );
          this.resetFieldValue(row, 'App_Amt', row.App_Amt);
          return;
        }

        // Allow 0 and any value <= Bal_Amt during editing
        row.App_Amt = finalValue;
      }
    }

    row[key] = finalValue;
  }

  private resetFieldValue(row: any, fieldKey: string, resetValue: number): void {
    row[fieldKey] = resetValue;

    if (this.dataTable) {
      const rowId = JSON.stringify(row);
      if (this.dataTable.editedCellValues[rowId]) {
        this.dataTable.editedCellValues[rowId][fieldKey] = resetValue;
      }
    }

    this.tableData = [...this.tableData];
    this.cdr.detectChanges();
  }

  private resetReqAmt(row: any, resetValue: number): void {
    row.reqamt = resetValue;

    if (this.dataTable) {
      const rowId = JSON.stringify(row);
      if (this.dataTable.editedCellValues[rowId]) {
        this.dataTable.editedCellValues[rowId]['reqamt'] = resetValue;
      }
    }

    this.tableData = [...this.tableData];
    this.cdr.detectChanges();
  }

  // ─── Totals ───────────────────────────────────────────────
  get totalBalanceAmount(): number { return this.tableData.reduce((s, r) => s + (Number(r.Bal_Amt) || 0), 0); }
  get totalSelectedAmount(): number {
    return this.selectedRows.reduce((s, r) => s + (Number(r.App_Amt) || 0), 0);
  }

  // ─── Top action buttons ───────────────────────────────────
  onPaymentRequestApproved(): void {
    if (!this.selectedRows.length) {
      this.showAlert('Please select at least one row to approve a payment request.', 'warning');
      return;
    }

    const zeroAmountRows = this.selectedRows.filter(row =>
      !row.App_Amt || parseFloat(row.App_Amt) <= 0
    );

    if (zeroAmountRows.length > 0) {
      this.showAlert('Approve Amount cannot be zero. Please enter a valid amount.', 'warning');
      return;
    }

    const now = new Date().toISOString();

    const requests = this.selectedRows.map((row) => ({
      id: row.id,
      materialPurOrdBillMasId: row.purordbillmasid ?? 0,
      supplierId: row.SupplierID ?? 0,
      projectId: row.ProjectID ?? 0,
      amount: row.App_Amt ?? 0,
      approveStatus: 'Y',
      approvedBy: 0,
      approvedDate: now,
      preparedBy: 0,
      preparedDate: now,
      reqAmount: row.reqamt ?? 0,
      tdsAmount: row.TdsAmt ?? 0,
      adjAmount: row.AdjAmt ?? 0,
      reqRemarks: row.ReqRemarks ?? '',
      approveRemarks: row.ApproveRemarks ?? '',
      createdBy: 0,
      createdDate: now,
      billNo: row.BillNo ?? '',
    }));

    this.loading = true;
    this.cdr.detectChanges();

    const calls = requests.map((payload) =>
      this.http
        .post<any>(
          `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/AddSupplierBillPendingReq`,
          payload
        )
        .toPromise()
    );

    Promise.all(calls)
      .then((results) => {
        this.loading = false;
        const allSuccess = results.every((r) => r?.success !== false);
        if (allSuccess) {
          this.selectedRows = [];
          this.ngZone.run(() => {
            this.successModalService.show({
              message: results[0]?.message || 'Payment request approved successfully.',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/supplier-payment-requisition-approval']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/supplier-payment-requisition-approval',
            });
          });
          this.fetchTableData();
        } else {
          const failed = results.find((r) => !r?.success);
          this.showAlert(failed?.message || 'Some approvals failed. Please try again.', 'error');
        }

        this.cdr.detectChanges();
      })
      .catch((err) => {
        this.loading = false;
        this.showAlert(err?.error?.message || 'Failed to approve payment request.', 'error');
        this.cdr.detectChanges();
      });
  }

  onPrintPending(): void { console.log('Print pending list'); }
  onPrintApproved(): void { console.log('Print approved list'); }

  // ─── Bill View ────────────────────────────────────────────
  onBillView(row: any): void {

    console.log("purordbillmasid :", row);
    this.router.navigate(['/purchase-bill-entry'], {
      queryParams: {
        id: row.purordbillmasid,
        mode: 'view',
        from: 'supplier-bill-pending'
      }
    });
  }

  // ─── Revert modal ─────────────────────────────────────────
  get revertItemDetails(): { label: string; value: string }[] {
    if (!this.revertRow) return [];
    return [
      { label: 'PO No', value: this.revertRow.PurchaseOrdNo || '—' },
      { label: 'Bill No', value: this.revertRow.BillNo || '—' },
      { label: 'Supplier', value: this.revertRow.SupplierName || '—' },
      { label: 'Balance Amt', value: this.formatCurrency(this.revertRow.Bal_Amt) },
    ];
  }

  openRevertModal(row: any): void {
    this.revertRow = row;
    this.revertStatus = 'idle';
    this.revertResponseMessage = '';
    this.showRevertModal = true;
  }

  onRevertConfirm(): void {
    if (!this.revertRow) return;
    this.revertStatus = 'processing';
    this.cdr.detectChanges();
    this.http
      .post<any>(`${environment.apiBaseUrl}/api/SupplierPaymentRequisition/RevertSupplierPending?poBillId=${this.revertRow.purordbillmasid}`, {})
      .subscribe({
        next: (res) => {
          if (res.success === true) {
            this.revertStatus = 'success';
            this.revertResponseMessage = res?.message;
            this.cdr.detectChanges();
            setTimeout(() => this.fetchTableData(), 2600);
          } else if (res.success === false) {
            this.revertStatus = 'error';
            this.revertResponseMessage = res?.message;
            this.cdr.detectChanges();
          }
        },
        error: (err) => {
          this.revertStatus = 'error';
          this.revertResponseMessage = err?.error?.message || 'Revert failed. Please try again.';
          this.cdr.detectChanges();
        },
      });
  }



  onRevertCancel(): void {
    this.showRevertModal = false;
    this.revertRow = null;
    this.revertStatus = 'idle';
    this.revertResponseMessage = '';
  }

  // ─── Custom action dispatcher ─────────────────────────────
  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'billView') this.onBillView(event.row);
    if (event.action === 'revert') this.openRevertModal(event.row);
  }

  // ─── Alert ────────────────────────────────────────────────
  showAlert(msg: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.ngZone.run(() => { this.alertMessage = msg; this.alertType = type; this.showAlertModal = true; this.cdr.detectChanges(); });
  }
  hideAlert(): void { this.showAlertModal = false; this.alertMessage = ''; }

  // ─── Helpers ──────────────────────────────────────────────
  formatCurrency(val: number): string {
    return (val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private setupClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.companyDropdownOpen = false;
        this.projectDropdownOpen = false;
        this.supplierDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  get customActions() {
    return [
      {
        type: 'billView', label: 'Bill View', tooltip: 'View Bill',
        colorClass: 'text-blue-600 hover:bg-blue-50',
        iconSvg: `<svg
  width="20"
  height="20"
  viewBox="0 0 24 24"
  fill="none"
  stroke="#22c55e"
  stroke-width="2"
>
  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
  <circle cx="12" cy="12" r="3" />
</svg>`,
      },
      {
        type: 'revert', label: 'Revert', tooltip: 'Revert Record',
        colorClass: 'text-yellow-600 hover:bg-yellow-50',
        iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 14L4 9M4 9L9 4M4 9H14C17.3137 9 20 11.6863 20 15C20 18.3137 17.3137 21 14 21H12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
      },
    ];
  }

  get filteredCompanies() { return !this.companySearchText ? this.companies : this.companies.filter(c => c.companyName.toLowerCase().includes(this.companySearchText.toLowerCase())); }
  get filteredProjects() { return !this.projectSearchText ? this.projects : this.projects.filter(p => p.label.toLowerCase().includes(this.projectSearchText.toLowerCase())); }
  get filteredSuppliers() { return !this.supplierSearchText ? this.suppliers : this.suppliers.filter(s => s.label.toLowerCase().includes(this.supplierSearchText.toLowerCase())); }
}
