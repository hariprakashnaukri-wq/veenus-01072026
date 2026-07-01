import { Component, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent } from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AdvanceReqVoucherListService } from './advance-requisition-voucher.service';


@Component({
  selector: 'app-advance-req-voucher-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
  ],
  templateUrl: './advance-requisition-voucher-list.html',
})
export class AdvanceReqVoucherList {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Alert modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Project filter
  filterProjectId: number | null = null;
  filterProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  // Container config
  containerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Advance Request Voucher List',
    redirectURL: '/adv-req-voucher',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // Table columns mapped to API response fields
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'vocNo', label: 'Voc No' },
    { key: 'vocDate', label: 'Voc Date', type: 'date' },
    { key: 'vocType', label: 'Voc Type' },
    { key: 'projectName', label: 'Project' },
    { key: 'accountTypeName', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Pay For' },
    { key: 'status', label: 'Status' },
    { key: 'voucherAmount', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  columnTotals: { [key: string]: number } = {};
  voucherList: any[] = [];

  // ── Custom action buttons ──
  customActions: ActionButton[] = [
    {
      type: 'print',
      label: 'Print',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 9V2H18V9"/>
        <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
        <rect x="6" y="14" width="12" height="8"/>
      </svg>`,
      colorClass: 'text-gray-600 hover:bg-gray-50',
      tooltip: 'Print Voucher',
    },
  ];

  // Date filters
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getFutureDate(365);

  loading = false;
  error = '';
  isFilterApplied = false;

  constructor(
    private advanceReqVoucherListService: AdvanceReqVoucherListService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProjects();
      this.loadVoucherList();
      this.setupDropdownClickListener();
    } else {
      this.loading = false;
    }
  }

  // ─── Projects ────────────────────────────────────────────────────────────────

  loadProjects(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
        next: (response) => {
          if (response?.success && response.result) {
            this.projects = response.result.map((p: any) => ({
              value: p.id.toString(),
              label: p.projectName,
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Failed to load projects', err),
      });
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectName: string): void {
    const found = this.projects.find((p) => p.label === projectName);
    this.filterProjectName = projectName;
    this.filterProjectId = found ? Number(found.value) : null;
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProjectSelection(): void {
    this.filterProjectId = null;
    this.filterProjectName = '';
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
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

  // ─── Date helpers ────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  getFutureDate(daysAhead: number): string {
    const today = new Date();
    today.setDate(today.getDate() + daysAhead);
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  // ─── Search & Validation ─────────────────────────────────────────────────────

  onSearch(): void {
    this.isFilterApplied = true;
    if (!this.validateDateRange()) return;
    this.loadVoucherList();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required');
      return false;
    }
    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date');
      return false;
    }
    return true;
  }

  // ─── Load Data ───────────────────────────────────────────────────────────────

  loadVoucherList(): void {
    this.loading = true;
    this.error = '';
    this.voucherList = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    const projectId = this.filterProjectId ?? 0;

    this.advanceReqVoucherListService
      .getAllAdvanceReqVouchers(fromDate, toDate, projectId)
      .subscribe({
        next: (response) => {
          if (!response?.result?.length) {
            this.voucherList = [];
            this.columnTotals = { voucherAmount: 0 };
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          this.voucherList = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            vocNo: item.advanceReqVoucherNo || '-',
            vocDate: this.formatDate(item.advanceReqVoucherDate),
            vocType: item.accountVoucherType || '-',
            projectName: item.projectName || '-',
            accountTypeName: item.accountTypeName || '-',
            accountName: item.accountName || '-',
            payFor: item.accountPayForName || '-',
            status: item.status || '-',
            voucherAmount: item.actualVoucherAmount ?? 0,
            createdName: item.createdName || '-',
            // raw fields kept for edit/delete logic
            verifyStatus: item.verifyStatus,
            approveStatus: item.approveStatus,
          }));

          this.columnTotals = {
            voucherAmount: this.voucherList.reduce(
              (sum, row) => sum + (row.voucherAmount || 0), 0
            ),
          };

          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading voucher list:', error);
          this.error = 'Failed to load voucher list. Please try again.';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Actions ─────────────────────────────────────────────────────────────────

  handleEdit(item: any): void {
    if (!item.id) return;
    this.router.navigate(['/adv-req-voucher'], {
      queryParams: {
        id: item.id,
        mode: 'edit',
        fromPage: 'adv-req-voucher-list',
      },
    });
  }

  handleView(item: any): void {
    if (!item.id) return;
    this.router.navigate(['/adv-req-voucher'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'adv-req-voucher-list',
      },
    });
  }

  handlePrint(item: any): void {
    if (!item?.id) return;

    const approveStatus = (item?.approveStatus || '').trim().toLowerCase();
    const isApproved = approveStatus === 'approved' || approveStatus === 'y'
      || (item?.status || '').trim().toLowerCase().includes('approved');
    if (!isApproved) {
      this.showAlert('Advance Requisition Voucher cannot be printed.');
      return;
    }

    const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';
    const urlTree = this.router.createUrlTree(['/adv-req-voucher-print'], { queryParams: { id: item.id } });
    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
    window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'print') this.handlePrint(event.row);
  }

  onDeleteConfirm(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.advanceReqVoucherListService.deleteAdvanceReqVoucher(item.id).subscribe({
      next: (res: any) => {
        if (res && res.success === false) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';

          }
          this.cdr.detectChanges();
          return;
        }

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
          this.dataTable.deleteSuccessMessage = res?.message;
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadVoucherList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Dropdown listener ───────────────────────────────────────────────────────

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
