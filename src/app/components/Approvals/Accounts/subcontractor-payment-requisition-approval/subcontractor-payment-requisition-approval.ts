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
  selector: 'app-subcontractor-payment-requisition-approval',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
  ],
  templateUrl: './subcontractor-payment-requisition-approval.html',
})
export class SubcontractorPaymentRequisitionApproval implements OnInit {
  @ViewChild('dataTable') dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Subcontractor Payment Approval',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // ─── Table columns ───────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'Sno', width: '50px', align: 'center' },
    { key: 'ProjectName', label: 'Project', width: '140px' },
    { key: 'SiteName', label: 'Site Name', width: '130px' },
    { key: 'SubcontractName', label: 'SubContractor', width: '130px' },
    { key: 'work_no', label: 'Work No', width: '140px' },
    { key: 'InvoiceNo', label: 'Inv No', width: '130px' },
    { key: 'BillTypeName', label: 'Bill Type', width: '130px' },
    { key: 'InvoicDate', label: 'Inv Date', width: '110px' },
    { key: 'selectRow', label: 'Select', width: '60px', align: 'center', type: 'checkbox' },
    { key: 'NetPayAmount', label: 'Net Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'PaidAmt', label: 'Paid Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'BalAmt', label: 'Balance Amount', width: '120px', align: 'right', type: 'currency' },
    { key: 'reqamt', label: 'Request Amt', width: '110px', align: 'right', type: 'currency' },
    { key: 'App_Amt', label: 'Approve Amt', width: '120px', editable: true, inputType: 'number', inputPlaceholder: '0.00' },
  ];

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
      this.fetchTableData();
    }
  }

  // ─── Fetch list ───────────────────────────────────────────
  fetchTableData(): void {
    this.loading = true;
    this.error = '';

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/GetAllAppSubContPayReq`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res?.result)) {
            this.tableData = res.result.map((item: any, idx: number) => ({
              ...item,
              sno: idx + 1,
              ProjectName: item.ProjectName?.trim() ?? '',
              SiteName: item.SiteName?.trim() ?? '',
              SubcontractName: item.SubcontractName?.trim() ?? '',
              App_Amt: item.App_Amt ?? 0,
            }));
          } else {
            this.tableData = [];
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching approval data', err);
          this.error = 'Failed to load data.';
          this.tableData = [];
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }


  // ─── Checkbox / selection ─────────────────────────────────
  onSelectedRowsChange(rows: any[]): void {
    const prevKeys = new Set(this.selectedRows.map((r) => r.Id));
    const newKeys = new Set(rows.map((r) => r.Id));

    // Handle newly selected rows - Set App_Amt to reqamt
    rows.forEach((row) => {
      if (!prevKeys.has(row.Id)) {
        // Newly checked → Set Approve Amount to Request Amount
        row.App_Amt = parseFloat((row.reqamt || 0).toFixed(2));

        // Sync with DataTable edited values
        if (this.dataTable) {
          const rowId = JSON.stringify(row);
          this.dataTable.editedCellValues = {
            ...this.dataTable.editedCellValues,
            [rowId]: {
              App_Amt: row.App_Amt,
            },
          };
        }
      }
    });

    // Handle deselected rows - Reset App_Amt to 0
    this.selectedRows.forEach((row) => {
      if (!newKeys.has(row.Id)) {
        row.App_Amt = 0;

        if (this.dataTable) {
          const rowId = JSON.stringify(row);
          this.dataTable.editedCellValues = {
            ...this.dataTable.editedCellValues,
            [rowId]: {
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

    if (key !== 'App_Amt') return;

    let inputStr = String(value || '').trim();

    inputStr = inputStr.replace(/[^0-9.]/g, '');

    const parts = inputStr.split('.');
    if (parts.length > 2) {
      inputStr = parts[0] + '.' + parts.slice(1).join('');
    }

    let numVal = inputStr === '' ? 0 : parseFloat(inputStr);

    if (isNaN(numVal)) {
      numVal = 0;
    }

    if (numVal > row.BalAmt) {
      this.showAlert(
        `Approve Amount cannot be greater than Balance Amount (${this.formatCurrency(row.BalAmt)}).`,
        'warning'
      );
      this.resetAppAmt(row, row.BalAmt);
      return;
    }


    row.App_Amt = numVal;

    if (this.dataTable) {
      const rowId = JSON.stringify(row);
      this.dataTable.editedCellValues = {
        ...this.dataTable.editedCellValues,
        [rowId]: {
          ...(this.dataTable.editedCellValues[rowId] || {}),
          App_Amt: numVal,
        },
      };
    }

    this.tableData = [...this.tableData];
    this.cdr.detectChanges();
  }

private resetAppAmt(row: any, resetValue: number): void {
  const safeValue = Math.min(resetValue, row.BalAmt || 0);

  row.App_Amt = parseFloat(safeValue.toFixed(2));

  if (this.dataTable) {
    const rowId = JSON.stringify(row);
    this.dataTable.editedCellValues = {
      ...this.dataTable.editedCellValues,
      [rowId]: {
        ...(this.dataTable.editedCellValues[rowId] || {}),
        App_Amt: row.App_Amt,
      },
    };
  }

  this.tableData = [...this.tableData];
  this.cdr.detectChanges();
}



  // ─── Totals ───────────────────────────────────────────────
  get totalRequestAmount(): number { return this.tableData.reduce((s, r) => s + (Number(r.reqamt) || 0), 0); }
  get totalSelectedAmount(): number { return this.selectedRows.reduce((s, r) => s + (Number(r.App_Amt) || 0), 0); }

  // ─── Approve ──────────────────────────────────────────────
  onApprove(): void {
    if (!this.selectedRows.length) {
      this.showAlert('Please select at least one row to approve.', 'warning');
      return;
    }

    // NEW: Check for zero Approve Amount at save time
    const zeroAmountRows = this.selectedRows.filter(row =>
      !row.App_Amt || parseFloat(row.App_Amt) <= 0
    );

    if (zeroAmountRows.length > 0) {
      this.showAlert('Approve Amount cannot be zero. Please enter a valid amount.', 'warning');
      return;
    }

    const now = new Date().toISOString();

    const payload = this.selectedRows.map((row) => ({
      id: row.Id ?? 0,
      workId: row.WorkId ?? 0,
      billTypeID: row.BILLTYPEID ?? '',
      projectId: row.Projectid ?? 0,
      siteId: row.Siteid ?? 0,
      subContId: row.SubContId ?? 0,
      amount: row.App_Amt ?? 0,
      createdBy: 0,
      createdDate: now,
      approveStatus: 'Y',
      approvedBy: 0,
      approvedDate: now,
      reqAmount: row.reqamt ?? 0,
    }));

    this.loading = true;
    this.cdr.detectChanges();

    this.http
      .post<any>(
        `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/AddOrUpdateSubContractPaymentRequisition`,
        payload
      )
      .subscribe({
        next: (res) => {
          this.loading = false;

          if (res?.success !== false) {
            this.selectedRows = [];
            this.ngZone.run(() => {
              this.successModalService.show({
                message: res?.message || 'Payment approved successfully.',
                ctaText: 'Go to List Page',
                onCTA: () => this.router.navigate(['/subcontractor-payment-requisition-approval']),
                autoHideDuration: 2000,
                autoRedirectUrl: '/subcontractor-payment-requisition-approval',
              });
            });
            this.fetchTableData();
          } else {
            this.showAlert(res?.message || 'Approval failed. Please try again.', 'error');
          }

          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.showAlert(err?.error?.message || 'Failed to approve payment.', 'error');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Bill View ────────────────────────────────────────────
  onBillView(row: any): void {
    console.log("row data :", row);

    const billType = row.BILLTYPEID;
    const entryType = row.EntryType;

    if (billType === 'W') {
      if (entryType === 'D') {
        this.router.navigate(['/subcontractor-bill-direct-generation'], {
          queryParams: {
            id: row.WorkId,
            mode: 'view',
            fromPage: 'subcontractor-payment-requisition-list',
          },
        });
      } else if (entryType === 'B') {
        this.router.navigate(['/subcontractor-bill-generation'], {
          queryParams: {
            id: row.WorkId,
            mode: 'view',
            fromPage: 'subcontractor-payment-requisition-list',
          },
        });
      }
    } else if (billType === 'N') {
      this.router.navigate(['/subcontractor-nmr-bill-generation'], {
        queryParams: {
          id: row.WorkId,
          mode: 'view',
          fromPage: 'subcontractor-payment-requisition-list',
        },
      });
    }
  }

  // ─── Revert modal ─────────────────────────────────────────
  get revertItemDetails(): { label: string; value: string }[] {
    if (!this.revertRow) return [];
    return [
      { label: 'Work No', value: this.revertRow.work_no?.trim() || '—' },
      { label: 'Inv No', value: this.revertRow.InvoiceNo || '—' },
      { label: 'Subcontractor', value: this.revertRow.SubcontractName?.trim() || '—' },
      { label: 'Request Amt', value: this.formatCurrency(this.revertRow.reqamt) },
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
      .delete<any>(
        `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/RevertApprovalSubContPayRequisition?id=${this.revertRow.Id}`
      )
      .subscribe({
        next: (res) => {
          this.revertStatus = 'success';
          this.revertResponseMessage = res?.result || res?.message || 'Reverted Successfully';
          this.cdr.detectChanges();
          setTimeout(() => this.fetchTableData(), 2600);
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

  hideAlert(): void { this.showAlertModal = false; this.alertMessage = ''; }

  // ─── Helpers ──────────────────────────────────────────────
  formatCurrency(val: number): string {
    return (val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  get customActions() {
    return [
      {
        type: 'billView', label: 'Bill View', tooltip: 'View Bill',
        colorClass: 'text-blue-600 hover:bg-blue-50',
        iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>`,
      },
      {
        type: 'revert', label: 'Revert', tooltip: 'Revert Record',
        colorClass: 'text-yellow-600 hover:bg-yellow-50',
        iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 14L4 9M4 9L9 4M4 9H14C17.3137 9 20 11.6863 20 15C20 18.3137 17.3137 21 14 21H12"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
      },
    ];
  }

}
