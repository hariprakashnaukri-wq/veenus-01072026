import { Component, OnInit, ChangeDetectorRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import {
  FormInputComponent,
  SelectOption,
} from '../../../../shared/form/form-input/form-input';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-adv-requisition-payment-pending',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    FormInputComponent,
  ],
  templateUrl: './adv-requisition-payment-pending.html',
})
export class AdvRequisitionPaymentPending implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ───────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Container ───────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Finance',
    breadcrumbSuffix: 'Advance Requisition Payment Pending',
    redirectURL: '/adv-req-voucher-list',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Dropdowns ───────────────────────────────────────────────────────────────
  companyOptions: SelectOption[] = [];
  projectOptions: SelectOption[] = [];
  selectedCompanyId: number | null = null;
  selectedProjectId: number | null = null;
  searchText = '';

  // ─── State ───────────────────────────────────────────────────────────────────
  isLoading = false;
  isPaymentProcessing = false;
  tableData: any[] = [];

  // ─── Columns ─────────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '60px' },
    { key: 'VoucherNo', label: 'Voc No' },
    { key: 'VoucherDate', label: 'Voc Date' },
    { key: 'VoucherType', label: 'Voc Type' },
    { key: 'ProjectName', label: 'Project Name' },
    { key: 'AccountTypeName', label: 'Account Type' },
    { key: 'AccountName', label: 'Account Name' },
    { key: 'PreparedName', label: 'Prepared By' },
    { key: 'ApprovedName', label: 'Approved By' },
    { key: 'AdvanceReqVoucherAmount', label: 'Approved Amount', type: 'currency', align: 'right' },
  ];

  // ─── Payment icon SVG ─────────────────────────────────────────────────────────
  readonly paymentIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`;

  // ─── Computed ─────────────────────────────────────────────────────────────────
  get filteredData(): any[] {
    if (!this.searchText.trim()) return this.tableData;
    const s = this.searchText.toLowerCase();
    return this.tableData.filter(row =>
      Object.values(row).some(v => String(v ?? '').toLowerCase().includes(s))
    );
  }

  get columnTotals(): { [key: string]: number } {
    if (!this.filteredData.length) return {};
    return {
      AdvanceReqVoucherAmount: this.filteredData.reduce(
        (sum, r) => sum + (r.AdvanceReqVoucherAmount || 0), 0
      ),
    };
  }

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadCompanies();
    this.loadTableData();
  }

  // ─── Load Dropdowns ───────────────────────────────────────────────────────────
  loadCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.companyOptions = res.result.map((c: any) => ({
            value: c.id,
            label: c.companyName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => { },
    });
  }

  loadProjects(): void {
    if (!this.selectedCompanyId) return;
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation?companyId=${this.selectedCompanyId}`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.projectOptions = res.result.map((p: any) => ({
            value: p.id,
            label: p.projectName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => { },
    });
  }

  // ─── Filter Changes ───────────────────────────────────────────────────────────
  onCompanyChange(): void {
    this.selectedProjectId = null;
    this.projectOptions = [];
    this.tableData = [];
    if (this.selectedCompanyId) {
      this.loadProjects();
    } else {
      this.loadTableData();
    }
  }

  onProjectChange(): void {
    if (!this.selectedProjectId && this.selectedCompanyId) {
      return
    }
    this.loadTableData();
  }

  onSearchClick(): void {
    this.loadTableData();
  }

  get customActions() {
    return [
      {
        type: 'clickToPayment',
        label: 'Click to Payment',
        tooltip: 'Create Office Payment Voucher',
        colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-3 py-1 rounded-md text-xs font-medium',
      },
    ];
  }

  // ─── Load Table ───────────────────────────────────────────────────────────────
  loadTableData(): void {
    this.isLoading = true;
    this.tableData = [];

    // Build query params only if selected
    let params = '';
    if (this.selectedCompanyId && this.selectedProjectId) {
      params = `?companyId=${this.selectedCompanyId}&projectId=${this.selectedProjectId}`;
    }
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvanceReqPaymentPending${params}`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.tableData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
          }));
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Payment Action ───────────────────────────────────────────────────────────
  handlePayment(row: any): void {

    console.log('Navigating to payment with row data:', row);

    const isSU = row.PayForType === 'SU';

    this.router.navigate(['/office-voucher'], {
      queryParams: {
        mode: 'advReqPayment',
        fromPage: 'adv-requisition-payment-pending',
        voucherId: row.id,

        supplierId: !isSU && row.AccountTypeId === 4
          ? row.AccountNameId
          : 0,

        subconId: !isSU && row.AccountTypeId === 5
          ? row.AccountNameId
          : 0,
      },
    });
  }

// ─── Custom Action Handler ─────────────────────────────────────
handleCustomAction(event: { action: string; row: any }): void {
  console.log('Custom Action Triggered:', event.action, event.row); // ← Helpful for debugging

  if (event.action === 'clickToPayment') {
    this.handlePayment(event.row);
  }
}

  // ─── Alert ───────────────────────────────────────────────────────────────────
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
}
