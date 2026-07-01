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
  selector: 'app-subcontractor-payment-requisition',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent,
  ],
  templateUrl: './subcontractor-payment-requisition.html',
})
export class SubcontractorPaymentRequisition implements OnInit {
  @ViewChild('dataTable') dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Subcontractor Payment Requisition',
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
    { key: 'WorkNo', label: 'Work No', width: '140px' },
    { key: 'billno', label: 'Inv No', width: '130px' },
    { key: 'BILLTYPE', label: 'Bill Type', width: '130px' },
    { key: 'WorkDate1', label: 'Inv Date', width: '110px' },
    { key: 'selectRow', label: 'Select', width: '60px', align: 'center', type: 'checkbox' },
    { key: 'NetPayAmount', label: 'Net Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'PaidAmt', label: 'Paid Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'BalAmt', label: 'Balance Amt', width: '110px', align: 'right', type: 'currency' },
    { key: 'ReqAmt', label: 'Request Amt', width: '120px', editable: true, inputType: 'number', inputPlaceholder: '0.00' },
  ];

  // ─── Filter state ─────────────────────────────────────────
  selectedCompanyId: number | null = null;
  selectedCompanyName: string = '';
  companyDropdownOpen = false;
  companySearchText = '';
  companies: { id: number; companyName: string }[] = [];
  private originalRowValues = new Map<string, { ReqAmt: number }>();
  private manuallyEditedRows = new Set<number>();

  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  projectDropdownOpen = false;
  projectSearchText = '';
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];

  // Subcontractor list is populated only after a project is chosen
  selectedSubcontractorId: number | null = null;
  selectedSubcontractorName: string = '';
  subcontractorDropdownOpen = false;
  subcontractorSearchText = '';
  subcontractors: { value: string; label: string }[] = [];
  subcontractorsLoading = false;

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
      this.fetchTableData();
      this.setupClickListener();
    }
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

  fetchSubcontractors(projectId: number): void {
    this.subcontractorsLoading = true;
    this.subcontractors = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.result) {
          this.subcontractors = response.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.subcontractorName,
          }));
        } else {
          this.subcontractors = [];
        }
        this.subcontractorsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching subcontractors:', err);
        this.subcontractors = [];
        this.subcontractorsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchTableData(): void {
    this.loading = true;
    this.error = '';

    const params: Record<string, string> = {};
    if (this.selectedCompanyId) params['companyId'] = this.selectedCompanyId.toString();
    if (this.selectedProjectId) params['projectId'] = this.selectedProjectId.toString();
    if (this.selectedSubcontractorId) params['subContId'] = this.selectedSubcontractorId.toString();

    const queryString = new URLSearchParams(params).toString();
    const url = `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/GetAllSubContractRequisitionPaymentPending${queryString ? '?' + queryString : ''}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res?.result)) {
          this.tableData = res.result.map((item: any, idx: number) => ({
            ...item,
            sno: idx + 1,
            ProjectName: item.ProjectName?.trim() ?? '',
            SiteName: item.SiteName?.trim() ?? '',
            SubcontractName: item.SubcontractName?.trim() ?? '',
            createdByName: item.createdByName?.trim() ?? '',
            ReqAmt: item.ReqAmt ?? 0,
            AppRemarks: item.AppRemarks ?? '',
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

  // ─── Company dropdown ─────────────────────────────────────
  toggleCompanyDropdown(e?: Event): void {
    e?.stopPropagation();
    this.companyDropdownOpen = !this.companyDropdownOpen;
    this.projectDropdownOpen = false;
    this.subcontractorDropdownOpen = false;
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

  // ─── Project dropdown ─────────────────────────────────────
  toggleProjectDropdown(e?: Event): void {
    e?.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.companyDropdownOpen = false;
    this.subcontractorDropdownOpen = false;
  }

  selectProject(label: string): void {
    const p = this.originalProjects.find((x) => x.projectName.trim() === label.trim());
    if (p) {
      this.selectedProjectId = p.id;
      this.selectedProjectName = label;
      this.clearSubcontractor();
      this.fetchSubcontractors(p.id);
    }
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProject(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectDropdownOpen = false;
    this.clearSubcontractor();
    this.subcontractors = [];
  }

  // ─── Subcontractor dropdown ───────────────────────────────
  toggleSubcontractorDropdown(e?: Event): void {
    if (!this.selectedProjectId) return;
    e?.stopPropagation();
    this.subcontractorDropdownOpen = !this.subcontractorDropdownOpen;
    this.companyDropdownOpen = false;
    this.projectDropdownOpen = false;
  }

  selectSubcontractor(s: { value: string; label: string }): void {
    this.selectedSubcontractorId = Number(s.value);
    this.selectedSubcontractorName = s.label;
    this.subcontractorDropdownOpen = false;
    this.subcontractorSearchText = '';
  }

  clearSubcontractor(): void {
    this.selectedSubcontractorId = null;
    this.selectedSubcontractorName = '';
    this.subcontractorDropdownOpen = false;
    this.subcontractorSearchText = '';
  }


  onSelectedRowsChange(rows: any[]): void {
    const prevKeys = new Set(this.selectedRows.map((r) => r.id));

    rows.forEach((row) => {
      if (!prevKeys.has(row.id)) {
        if (!this.manuallyEditedRows.has(row.id)) {
          row.ReqAmt = row.BalAmt;
          const rowKey = this.getRowKey(row);
          this.originalRowValues.set(rowKey, {
            ReqAmt: row.BalAmt,
          });
          // Update in data table
          this.updateRowInTable(row, 'ReqAmt', row.BalAmt);
        }
      }
    });

    // For deselected rows, reset ReqAmt to 0 and clear manual edit flag
    this.selectedRows.forEach((row) => {
      if (!rows.find((r) => r.id === row.id)) {
        row.ReqAmt = 0;
        this.manuallyEditedRows.delete(row.id); // Clear the manual edit flag
        this.originalRowValues.delete(this.getRowKey(row.id)); // Clear the snapshot
        this.updateRowInTable(row, 'ReqAmt', 0);
      }
    });

    this.selectedRows = rows;
    this.cdr.detectChanges();
  }


  onCellValueChange(event: { row: any; key: string; value: any }): void {
    const { row, key, value } = event;

    if (key === 'ReqAmt') {
      // Parse and validate the input value
      let finalValue = parseFloat(value);

      // Allow 0 or positive numbers, including decimals
      if (isNaN(finalValue) || finalValue < 0) {
        this.showAlert('Request Amount must be a valid positive number.', 'warning');
        // Restore to BalAmt (not snapshot)
        row.ReqAmt = row.BalAmt;
        this.updateRowInTable(row, 'ReqAmt', row.BalAmt);
        return;
      }

      // Round to 2 decimal places
      finalValue = Math.round(finalValue * 100) / 100;

      // Check if reqamt exceeds balance amount
      if (finalValue > row.BalAmt) {
        this.showAlert(
          `Request Amount cannot be greater than Balance Amount (${this.formatCurrency(row.BalAmt)}).`,
          'warning'
        );
        // Restore to BalAmt (not snapshot)
        row.ReqAmt = row.BalAmt;
        this.updateRowInTable(row, 'ReqAmt', row.BalAmt);
        return;
      }

      // Mark this row as manually edited (after validation passes)
      this.manuallyEditedRows.add(row.id);

      // Update the value (allow 0.00 during entry)
      row.ReqAmt = finalValue;

      // Store/update snapshot with the new valid value
      const rowKey = this.getRowKey(row);
      this.originalRowValues.set(rowKey, {
        ReqAmt: finalValue,
      });

      this.updateRowInTable(row, 'ReqAmt', finalValue);
      return;
    }

    // For other fields
    row[key] = value;
  }

  // ─── Helper to get unique row key ─────────────────────────
  private getRowKey(row: any): string {
    return `${row.id || Math.random()}`;
  }

  // ─── Store snapshot before editing ────────────────────────
  private storeRowSnapshot(row: any): void {
    const rowKey = this.getRowKey(row);

    if (!this.originalRowValues.has(rowKey)) {
      this.originalRowValues.set(rowKey, {
        ReqAmt: Number(row.ReqAmt) || 0,
      });
    }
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

  private resetReqAmt(row: any, resetValue: number): void {
    row.ReqAmt = resetValue;

    if (this.dataTable) {
      const rowId = JSON.stringify(row);
      this.dataTable.editedCellValues = {
        ...this.dataTable.editedCellValues,
        [rowId]: {
          ...(this.dataTable.editedCellValues[rowId] || {}),
          ReqAmt: resetValue,
        },
      };
    }

    this.tableData = [...this.tableData];
    this.cdr.detectChanges();
  }

  // ─── Totals ───────────────────────────────────────────────
  get totalBalanceAmount(): number { return this.tableData.reduce((s, r) => s + (Number(r.BalAmt) || 0), 0); }
  get totalSelectedAmount(): number { return this.selectedRows.reduce((s, r) => s + (Number(r.ReqAmt) || 0), 0); }

  // ─── Payment Request Raise ────────────────────────────────
  onPaymentRequestRaise(): void {
    if (!this.selectedRows.length) {
      this.showAlert('Please select at least one row to raise a payment request.', 'warning');
      return;
    }

    const now = new Date().toISOString();

    const requests = this.selectedRows.map((row) => ({
      id: 0,
      workId: row.id ?? 0,
      billTypeID: row.BILLTYPEID ?? '',
      projectId: row.ProjectId ?? 0,
      siteId: row.siteid ?? 0,
      subContId: row.SubContractorId ?? 0,
      amount: row.ReqAmt ?? 0,
      createdBy: 0,
      createdDate: now,
      approveStatus: 'N',
      approvedBy: 0,
      approvedDate: now,
      reqAmount: row.ReqAmt ?? 0,
    }));

    this.loading = true;
    this.cdr.detectChanges();

    // Send the entire array in a single POST
    this.http
      .post<any>(
        `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/AddOrUpdateSubContractPaymentRequisition`,
        requests
      )
      .subscribe({
        next: (res) => {
          this.loading = false;

          if (res?.success !== false) {
            this.selectedRows = [];
            this.ngZone.run(() => {
              this.successModalService.show({
                message: res?.message || 'Payment request raised successfully.',
                ctaText: 'Go to List Page',
                onCTA: () => this.router.navigate(['/subcontractor-payment-requisition-list']),
                autoHideDuration: 2000,
                autoRedirectUrl: '/subcontractor-payment-requisition-list',
              });
            });
            this.fetchTableData();
          } else {
            this.showAlert(res?.message || 'Some requests failed. Please try again.', 'error');
          }

          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.showAlert(err?.error?.message || 'Failed to raise payment request.', 'error');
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
            id: row.id,
            mode: 'view',
            fromPage: 'subcontractor-payment-requisition-list',
          },
        });
      } else if (entryType === 'B') {
        this.router.navigate(['/subcontractor-bill-generation'], {
          queryParams: {
            id: row.id,
            mode: 'view',
            fromPage: 'subcontractor-payment-requisition-list',
          },
        });
      }
    } else if (billType === 'N') {
      this.router.navigate(['/subcontractor-nmr-bill-generation'], {
        queryParams: {
          id: row.id,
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
      { label: 'Work No', value: this.revertRow.WorkNo?.trim() || '—' },
      { label: 'Bill No', value: this.revertRow.billno || '—' },
      { label: 'Subcontractor', value: this.revertRow.SubcontractName?.trim() || '—' },
      { label: 'Balance Amt', value: this.formatCurrency(this.revertRow.BalAmt) },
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

    const url = `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/RevertSubContPayRequisition?workId=${this.revertRow.id}&billType=${this.revertRow.BILLTYPEID}`;

    this.http.post<any>(url, {}).subscribe({
      next: (res) => {
        this.revertStatus = 'success';
        this.revertResponseMessage = res?.message || 'Reverted Successfully';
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

  private setupClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.companyDropdownOpen = false;
        this.projectDropdownOpen = false;
        this.subcontractorDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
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

  get filteredCompanies() { return !this.companySearchText ? this.companies : this.companies.filter(c => c.companyName.toLowerCase().includes(this.companySearchText.toLowerCase())); }
  get filteredProjects() { return !this.projectSearchText ? this.projects : this.projects.filter(p => p.label.toLowerCase().includes(this.projectSearchText.toLowerCase())); }
  get filteredSubcontractors() { return !this.subcontractorSearchText ? this.subcontractors : this.subcontractors.filter(s => s.label.toLowerCase().includes(this.subcontractorSearchText.toLowerCase())); }
}
