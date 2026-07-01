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
import { FormInputComponent } from "../../../../shared/form/form-input/form-input";

// Add this interface at the top of the file (after imports)
interface SelectOption {
  value: any;
  label: string;
}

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
    FormInputComponent
  ],
  templateUrl: './supplier-payment-requisition.html',
})
export class SupplierPaymentRequisition implements OnInit {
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

    // ADD type: 'currency' and align: 'right' to make them display like other currency fields
    {
      key: 'reqamt',
      label: 'Request Amt',
      width: '110px',
      editable: true,
      inputType: 'number',
      inputPlaceholder: '0.00',
      type: 'currency',  // ← ADD THIS
      align: 'right',     // ← ADD THIS
    },
    {
      key: 'TdsAmt',
      label: 'TDS Amt',
      width: '100px',
      editable: true,
      inputType: 'number',
      inputPlaceholder: '0.00',
      type: 'currency',  // ← ADD THIS
      align: 'right'     // ← ADD THIS
    },
    {
      key: 'AdjAmt',
      label: 'Adjustment Amt',
      width: '110px',
      editable: true,
      inputType: 'number',
      inputPlaceholder: '0.00',
      type: 'currency',  // ← ADD THIS
      align: 'right'     // ← ADD THIS
    },

    { key: 'AppRemarks', label: 'Request Remarks', width: '140px', editable: true, inputType: 'text', inputPlaceholder: 'Enter remarks' },
  ];

  // ─── Filter state ─────────────────────────────────────────
  selectedCompanyId: number | null = null;
  selectedProjectId: number | null = null;
  selectedSupplierId: number | null = null;

  crDaysOptions: string[] = [ '0', '11', '15', '20', '30', '150', '300'];
  selectedCrDays: string = '-All-';

  companies: SelectOption[] = [];
  projects: SelectOption[] = [];
  suppliers: SelectOption[] = [];
  originalProjects: any[] = [];

  // ─── Data ─────────────────────────────────────────────────
  tableData: any[] = [];
  loading = false;
  error = '';

  // ─── Selection ────────────────────────────────────────────
  selectedRows: any[] = [];

  // ─── Store original values before editing ─────────────────
  private originalRowValues: Map<string, { reqamt: number; TdsAmt: number; AdjAmt: number }> = new Map();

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
    }
  }

  // ─── API calls ────────────────────────────────────────────
  // Company
  fetchCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.companies = res.result.map((c: any) => ({
            value: c.id,
            label: c.companyName || c.name || ''
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching companies', err),
    });
  }

  // Project (already mostly good, but ensure consistency)
  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: p.id,
            label: p.projectName?.trim() || ''
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching projects', err),
    });
  }

  // Supplier
  fetchSuppliers(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.suppliers = res.result.map((s: any) => ({
            value: s.id,
            label: s.supplierName || s.name || ''
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching suppliers', err),
    });
  }


  fetchTableData(): void {
    this.loading = true;
    this.error = '';

    const params: any = {};
    if (this.selectedCompanyId) params['companyId'] = this.selectedCompanyId;
    if (this.selectedProjectId) params['projectId'] = this.selectedProjectId;
    if (this.selectedSupplierId) params['supplierId'] = this.selectedSupplierId;

    if (this.selectedCrDays && this.selectedCrDays !== '--ALL--') {
      params['typeId'] = this.selectedCrDays;
    }

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/GetAllSupplierBillPendingReq`,
      { params }
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res?.result)) {
          this.tableData = res.result.map((item: any, idx: number) => ({
            ...item,
            sno: idx + 1,
            reqamt: this.toFixed2(item.reqamt),
            TdsAmt: this.toFixed2(item.TdsAmt),
            AdjAmt: this.toFixed2(item.AdjAmt),
            AppRemarks: item.AppRemarks ?? '',
          }));

          // Store original values for each row
          this.originalRowValues.clear();
          this.tableData.forEach((row) => {
            const rowKey = this.getRowKey(row);
            this.originalRowValues.set(rowKey, {
              reqamt: this.toFixed2(row.reqamt),
              TdsAmt: this.toFixed2(row.TdsAmt),
              AdjAmt: this.toFixed2(row.AdjAmt),
            });
          });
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

  // ─── Helper to get unique row key ─────────────────────────
  private getRowKey(row: any): string {
    return `${row.purordbillmasid || row.id || Math.random()}`;
  }

  // ─── Store snapshot before editing ────────────────────────
  private storeRowSnapshot(row: any): void {
    const rowKey = this.getRowKey(row);

    if (!this.originalRowValues.has(rowKey)) {
      this.originalRowValues.set(rowKey, {
        reqamt: Number(row.reqamt) || 0,
        TdsAmt: Number(row.TdsAmt) || 0,
        AdjAmt: Number(row.AdjAmt) || 0,
      });
    }
  }

  get crDaysOptionsFormatted() {
    return this.crDaysOptions.map(option => ({
      value: option,
      label: option
    }));
  }

  // ─── Filter search ────────────────────────────────────────
  onSearch(): void { this.fetchTableData(); }


  onSelectedRowsChange(rows: any[]): void {
    const prevKeys = new Set(this.selectedRows.map((r) => r.purordbillmasid));

    // Handle newly selected rows
    rows.forEach((row) => {
      if (!prevKeys.has(row.purordbillmasid)) {
        // This is a newly selected row - reset to balance amount with 2 decimals
        const balAmt = this.toFixed2(row.Bal_Amt);

        // Store as number but format for display
        row.reqamt = parseFloat(balAmt.toFixed(2));
        row.TdsAmt = parseFloat((0).toFixed(2));
        row.AdjAmt = parseFloat((0).toFixed(2));

        // FORCE UPDATE the stored original values for this row (overwrite any existing)
        const rowKey = this.getRowKey(row);
        this.originalRowValues.set(rowKey, {
          reqamt: balAmt,
          TdsAmt: 0,
          AdjAmt: 0,
        });

        // Also update the data table's edited values to reflect the new values
        if (this.dataTable) {
          const rowId = JSON.stringify(row);
          this.dataTable.editedCellValues = {
            ...this.dataTable.editedCellValues,
            [rowId]: {
              reqamt: parseFloat(balAmt.toFixed(2)),
              TdsAmt: parseFloat((0).toFixed(2)),
              AdjAmt: parseFloat((0).toFixed(2)),
            },
          };
        }
      }
    });

    // Handle deselected rows
    this.selectedRows.forEach((row) => {
      if (!rows.find((r) => r.purordbillmasid === row.purordbillmasid)) {
        // This row was deselected - reset all values to 0.00
        row.reqamt = parseFloat((0).toFixed(2));
        row.TdsAmt = parseFloat((0).toFixed(2));
        row.AdjAmt = parseFloat((0).toFixed(2));

        // Update snapshot to 0 for deselected rows
        const rowKey = this.getRowKey(row);
        this.originalRowValues.set(rowKey, {
          reqamt: 0,
          TdsAmt: 0,
          AdjAmt: 0,
        });

        // Also clear the data table's edited values for deselected rows
        if (this.dataTable) {
          const rowId = JSON.stringify(row);
          this.dataTable.editedCellValues = {
            ...this.dataTable.editedCellValues,
            [rowId]: {
              reqamt: parseFloat((0).toFixed(2)),
              TdsAmt: parseFloat((0).toFixed(2)),
              AdjAmt: parseFloat((0).toFixed(2)),
            },
          };
        }
      }
    });

    this.selectedRows = rows;
    this.tableData = [...this.tableData]; // Trigger change detection
    this.cdr.detectChanges();
  }


  onCellValueChange(event: { row: any; key: string; value: any }): void {
    const { row, key, value } = event;

    this.storeRowSnapshot(row);

    let finalValue = value === '' || value === null ? 0 : parseFloat(value);

    if (key === 'reqamt' || key === 'TdsAmt' || key === 'AdjAmt') {

      if (key === 'reqamt') {
        if (isNaN(finalValue) || finalValue < 0) {
          finalValue = 0;
        }

        // === NEW LOGIC: Auto adjust to Bal_Amt if exceeded ===
        if (finalValue > row.Bal_Amt) {
          this.showAlert(
            `Request Amount cannot exceed Balance Amount. Adjusted to ${this.formatCurrency(row.Bal_Amt)}`,
            'warning'
          );
          finalValue = this.toFixed2(row.Bal_Amt);
        }

        // Check total (reqamt + TdsAmt + AdjAmt)
        const totalAmount = finalValue + (Number(row.TdsAmt) || 0) + (Number(row.AdjAmt) || 0);
        if (totalAmount > row.Bal_Amt) {
          this.showAlert(
            `Total of Request + TDS + Adjustment cannot exceed Balance Amount (${this.formatCurrency(row.Bal_Amt)}).`,
            'warning'
          );
          finalValue = this.toFixed2(row.Bal_Amt - (Number(row.TdsAmt) || 0) - (Number(row.AdjAmt) || 0));
        }

        finalValue = this.toFixed2(finalValue);

        row.reqamt = finalValue;

        // Update snapshot
        const rowKey = this.getRowKey(row);
        const snapshot = this.originalRowValues.get(rowKey);
        if (snapshot) {
          snapshot.reqamt = finalValue;
        }

        this.updateRowInTable(row, 'reqamt', finalValue);
        return;
      }

      // ==================== TDS & ADJ LOGIC (unchanged) ====================
      if (key === 'TdsAmt') {
        if (isNaN(finalValue) || finalValue < 0) finalValue = 0;

        const rowKey = this.getRowKey(row);
        const snapshot = this.originalRowValues.get(rowKey);
        if (!snapshot) return;

        const oldTdsAmt = snapshot.TdsAmt;
        const currentReqAmt = Number(row.reqamt) || 0;
        const tdsDifference = finalValue - oldTdsAmt;
        let newReqAmt = this.toFixed2(currentReqAmt - tdsDifference);

        if (newReqAmt < 0) {
          this.showAlert(`TDS Amount is too high.`, 'warning');
          row.TdsAmt = 0;
          row.reqamt = this.toFixed2(currentReqAmt + oldTdsAmt);
          this.originalRowValues.set(rowKey, { ...snapshot, TdsAmt: 0 });
          this.updateRowInTable(row, 'TdsAmt', 0, 'reqamt', row.reqamt);
          return;
        }

        const total = newReqAmt + finalValue + (Number(row.AdjAmt) || 0);
        if (total > row.Bal_Amt) {
          this.showAlert(`Total cannot exceed Balance Amount.`, 'warning');
          row.TdsAmt = 0;
          row.reqamt = this.toFixed2(currentReqAmt + oldTdsAmt);
          this.originalRowValues.set(rowKey, { ...snapshot, TdsAmt: 0 });
          this.updateRowInTable(row, 'TdsAmt', 0, 'reqamt', row.reqamt);
          return;
        }

        finalValue = this.toFixed2(finalValue);
        row.TdsAmt = finalValue;
        row.reqamt = newReqAmt;

        this.originalRowValues.set(rowKey, { ...snapshot, TdsAmt: finalValue });
        this.updateRowInTable(row, 'TdsAmt', finalValue, 'reqamt', newReqAmt);
        return;
      }

      if (key === 'AdjAmt') {
        if (isNaN(finalValue) || finalValue < 0) finalValue = 0;

        const rowKey = this.getRowKey(row);
        const snapshot = this.originalRowValues.get(rowKey);
        if (!snapshot) return;

        const oldAdjAmt = snapshot.AdjAmt;
        const currentReqAmt = Number(row.reqamt) || 0;
        const adjDifference = finalValue - oldAdjAmt;
        let newReqAmt = this.toFixed2(currentReqAmt - adjDifference);

        if (newReqAmt < 0) {
          this.showAlert(`Adjustment Amount is too high.`, 'warning');
          row.AdjAmt = 0;
          row.reqamt = this.toFixed2(currentReqAmt + oldAdjAmt);
          this.originalRowValues.set(rowKey, { ...snapshot, AdjAmt: 0 });
          this.updateRowInTable(row, 'AdjAmt', 0, 'reqamt', row.reqamt);
          return;
        }

        const total = newReqAmt + (Number(row.TdsAmt) || 0) + finalValue;
        if (total > row.Bal_Amt) {
          this.showAlert(`Total cannot exceed Balance Amount.`, 'warning');
          row.AdjAmt = 0;
          row.reqamt = this.toFixed2(currentReqAmt + oldAdjAmt);
          this.originalRowValues.set(rowKey, { ...snapshot, AdjAmt: 0 });
          this.updateRowInTable(row, 'AdjAmt', 0, 'reqamt', row.reqamt);
          return;
        }

        finalValue = this.toFixed2(finalValue);
        row.AdjAmt = finalValue;
        row.reqamt = newReqAmt;

        this.originalRowValues.set(rowKey, { ...snapshot, AdjAmt: finalValue });
        this.updateRowInTable(row, 'AdjAmt', finalValue, 'reqamt', newReqAmt);
        return;
      }
    }

    // For other fields
    row[key] = value;
    this.cdr.detectChanges();
  }

  // Add this helper method at the bottom with other helpers
  private toFixed2(value: any): number {
    const num = Number(value) || 0;
    return Math.round(num * 100) / 100;
  }

  private updateRowInTable(row: any, key1: string, value1: any, key2?: string, value2?: any): void {
    if (this.dataTable) {
      const rowId = JSON.stringify(row);
      const updates: any = {
        ...(this.dataTable.editedCellValues[rowId] || {}),
        [key1]: value1,
      };

      if (key2 && value2 !== undefined) {
        updates[key2] = value2;
      }

      this.dataTable.editedCellValues = {
        ...this.dataTable.editedCellValues,
        [rowId]: updates,
      };
    }

    this.tableData = [...this.tableData];
    this.cdr.detectChanges();
  }

  // ─── Totals ───────────────────────────────────────────────
  get totalBalanceAmount(): number {
    return this.tableData.reduce((s, r) => s + (Number(r.Bal_Amt) || 0), 0);
  }

  get totalSelectedAmount(): number {
    return this.selectedRows.reduce((sum, row) => {
      const reqamt = Number(row.reqamt) || 0;
      const tdsAmt = Number(row.TdsAmt) || 0;
      const adjAmt = Number(row.AdjAmt) || 0;
      const netAmount = reqamt - tdsAmt - adjAmt;
      return sum + netAmount;
    }, 0);
  }

  // ─── Top action buttons ───────────────────────────────────
  onPaymentRequestRaise(): void {
    if (!this.selectedRows.length) {
      this.showAlert('Please select at least one row to raise a payment request.', 'warning');
      return;
    }

    // Validate that all selected rows have reqamt >= 0.01
    const invalidRows = this.selectedRows.filter(row => {
      const reqamt = Number(row.reqamt) || 0;
      return reqamt < 0.01;
    });

    if (invalidRows.length > 0) {
      const invalidBillNos = invalidRows.map(row => row.BillNo).join(', ');
      this.showAlert(
        `Request Amount must be at least 0.01 for the following bills: ${invalidBillNos}`,
        'warning'
      );
      return;
    }

    const now = new Date().toISOString();
    const requests = this.selectedRows.map((row) => ({
      id: 0,
      materialPurOrdBillMasId: row.purordbillmasid ?? 0,
      supplierId: row.SupplierID ?? 0,
      projectId: row.ProjectID ?? 0,
      amount: Number(row.reqamt) || 0,
      approveStatus: 'N',
      approvedBy: 0,
      approvedDate: now,
      preparedBy: 0,
      preparedDate: now,
      reqAmount: Number(row.reqamt) || 0,
      tdsAmount: Number(row.TdsAmt) || 0,
      adjAmount: Number(row.AdjAmt) || 0,
      reqRemarks: String(row.AppRemarks ?? ''),
      approveRemarks: '',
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
              message: results[0]?.message || 'Payment request raised successfully.',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/supplier-payment-requisition-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/supplier-payment-requisition-list',
            });
          });
          this.fetchTableData();
        } else {
          const failed = results.find((r) => !r?.success);
          this.showAlert(failed?.message || 'Some requests failed. Please try again.', 'error');
        }

        this.cdr.detectChanges();
      })
      .catch((err) => {
        this.loading = false;
        this.showAlert(err?.error?.message || 'Failed to raise payment request.', 'error');
        this.cdr.detectChanges();
      });
  }

  onPrintPending(): void { console.log('Print pending list'); }
  onPrintApproved(): void { console.log('Print approved list'); }

  // ─── Bill View ────────────────────────────────────────────
  onBillView(row: any): void {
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

          // console.log("res :",res)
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
    return (val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }


  get customActions() {
    return [
      {
        type: 'billView',
        label: 'Bill View',
        tooltip: 'View Bill',
        colorClass: 'text-blue-600 hover:bg-blue-50',
        iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>`
      },
      {
        type: 'revert',
        label: 'Revert',
        tooltip: 'Revert Record',
        colorClass: 'text-yellow-600 hover:bg-yellow-50',
        iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 14L4 9M4 9L9 4M4 9H14C17.3137 9 20 11.6863 20 15C20 18.3137 17.3137 21 14 21H12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
      },
    ];
  }


}
