import {
  Component,
  ChangeDetectorRef,
  OnInit,
  Inject,
  PLATFORM_ID,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

interface QuoteListItem {
  id: number;
  reqMasId?: number | null;
  projectName: string;
  siteName: string;
  supplierName: string;
  quoteNo: string;
  quoteDate: string;
  deliveryDate: string;
  createdByName: string;
  netAmount: number;
  verifyStatus: string;
  approveStatus: string;
  status: string;
  projectId: number;
  siteId: number;
  supplierId: number;
}

@Component({
  selector: 'app-supplier-quotation-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './supplier-quotation-list.html',
})
export class SupplierQuotationList implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  loading = false;
  error = '';
  listData: any[] = [];
  private allItems: QuoteListItem[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Supplier Quotation List',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // ── Filter state ────────────────────────────────────────────────────────
  fromDate = this.getDateBeforeDays(7);
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  // Project dropdown
  projectDropdownOpen = false;
  projectSearchText = '';
  projectOptions: { value: string; label: string }[] = [];
  private originalProjects: { id: number; projectName: string }[] = [];
  selectedProjectId: number | null = null;
  selectedProjectName = '';
  projectsLoading = false;

  // Supplier dropdown
  supplierDropdownOpen = false;
  supplierSearchText = '';
  supplierOptions: { value: string; label: string }[] = [];
  selectedSupplierId: number | null = null;
  selectedSupplierName = '';
  suppliersLoading = false;

  // ── Alert ────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ── Table columns ────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', width: '60px', align: 'center' },

    { key: 'reqOrdNo', label: 'ReqOrd No' },

    { key: 'quoteNo', label: 'Quote No' },
    { key: 'quoteDate', label: 'Quote Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'status', label: 'Status' },
  ];

  columnTotals: { [key: string]: number } = {};

  // ── Custom actions ───────────────────────────────────────────────────────
  visibleActions: string[] = ['view', 'edit'];

  pendingQuoteCustomActions: ActionButton[] = [
    {
      type: 'view',
      label: 'View',
      icon: 'view',
      colorClass: 'text-green-600 hover:bg-green-50 p-2',
      tooltip: 'View Details',
    },
    {
      type: 'edit',
      label: 'Edit',
      icon: 'edit',
      colorClass: 'text-blue-600 hover:bg-blue-50 p-2',
      tooltip: 'Edit Quote',
    },
  ];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.setupDropdownClickListener();
      this.loadProjects(() => this.loadSuppliers(() => this.loadList()));
    }
  }

  // ── Date helpers ─────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(date: string): string {
    if (!date || date.startsWith('0001-01-01')) return '-';
    return date.includes('T') ? date.split('T')[0] : date;
  }

  // ── Project dropdown ─────────────────────────────────────────────────────
  loadProjects(callback?: () => void): void {
    this.projectsLoading = true;
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
          this.projectOptions = this.originalProjects.map((p) => ({ value: p.projectName, label: p.projectName }));
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('loadProjects failed:', err); this.projectsLoading = false; callback?.(); },
    });
  }


  onDeleteConfirm(item: any): void {
    if (!item?.id) return;

    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'deleting';
      this.dataTableRef.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.http.delete<any>(`${environment.apiBaseUrl}/api/MaterialQuote/DeleteQuote?id=${item.id}`).subscribe({
      next: (res) => {
        if (this.dataTableRef) {
          this.dataTableRef.deleteStatus = 'success';
          this.dataTableRef.deleteErrorMessage = '';
          this.dataTableRef.deleteSuccessMessage = res.message || 'Deleted successfully.';
        }
        this.cdr.detectChanges();
        setTimeout(() => this.loadList(), 1500);
      },
      error: (err) => {
        const msg = err?.error?.message || `Failed to delete (Error ${err.status})`;
        if (this.dataTableRef) {
          this.dataTableRef.deleteStatus = 'error';
          this.dataTableRef.deleteErrorMessage = msg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  toggleProjectDropdown(event?: Event): void {
    event?.stopPropagation();
    this.supplierDropdownOpen = false;
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const proj = this.originalProjects.find(p => p.projectName.trim() === label.trim());
    if (proj) {
      this.selectedProjectId = proj.id;
      this.selectedProjectName = label;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearProject(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  // ── Supplier dropdown ────────────────────────────────────────────────────
  loadSuppliers(callback?: () => void): void {
    this.suppliersLoading = true;
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.supplierOptions = res.result.map((s: any) => ({ value: s.id.toString(), label: s.supplierName }));
        }
        this.suppliersLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('loadSuppliers failed:', err); this.suppliersLoading = false; callback?.(); },
    });
  }

  toggleSupplierDropdown(event?: Event): void {
    event?.stopPropagation();
    this.projectDropdownOpen = false;
    this.supplierDropdownOpen = !this.supplierDropdownOpen;
  }

  selectSupplier(opt: { value: string; label: string }): void {
    this.selectedSupplierId = parseInt(opt.value, 10);
    this.selectedSupplierName = opt.label;
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
  }

  clearSupplier(): void {
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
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

  // ── Search / Load ────────────────────────────────────────────────────────
  onSearch(): void {
    if (!this.validateDateRange()) return;
    this.loadList();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required.');
      return false;
    }
    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date.');
      return false;
    }
    return true;
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetAllMaterialQuote?fromDate=${this.fromDate}&toDate=${this.toDate}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.allItems = response.result.map((item: any) => ({
            id: item.id,
            reqMasId: item.materialReqOrdMasId ?? null,
            projectName: (item.projectName || '-').trim(),
            siteName: (item.siteName || '-').trim(),
            supplierName: (item.supplierName || '-').trim(),
            quoteNo: (item.quoteNo || '-').trim(),
            quoteDate: this.formatDate(item.quoteDate),
            deliveryDate: this.formatDate(item.deliveryDate),
            createdByName: (item.createdByName || '-').trim(),
            netAmount: item.netAmount ?? 0,
            verifyStatus: item.verifyStatus || 'N',
            approveStatus: item.approveStatus || 'N',
            status: this.getCombinedStatus(item.verifyStatus, item.approveStatus),
            projectId: item.projectId,
            siteId: item.siteId,
            reqOrdNo: item.reqOrdNo || '-',
            supplierId: item.supplierId,
          }));

          this.applyFiltersAndRender();
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error(err);
        this.error = 'Failed to load quotation list.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private applyFiltersAndRender(): void {
    let filtered = [...this.allItems];

    if (this.selectedProjectId !== null) {
      filtered = filtered.filter(i => i.projectId === this.selectedProjectId);
    }

    if (this.selectedSupplierId !== null) {
      filtered = filtered.filter(i => i.supplierId === this.selectedSupplierId);
    }

    this.listData = filtered.map((item, index) => ({ ...item, sno: index + 1 }));

    this.columnTotals = {
      netAmount: this.listData.reduce((s, r) => s + (r.netAmount || 0), 0),
    };
  }

  // ── Status helpers ───────────────────────────────────────────────────────
  getCombinedStatus(verifyStatus: string, approveStatus: string): string {
    const v = (verifyStatus || '').trim().toUpperCase();
    const a = (approveStatus || '').trim().toUpperCase();
    if (v === 'Y' && a === 'Y') return 'Approved';
    if (v === 'Y') return 'Pending Approval';
    return 'Pending Verification';
  }

  // ── Actions ──────────────────────────────────────────────────────────────
  onCustomAction(event: any): void {
    const actionType = event?.action || 'view';
    const row = event?.row || event;
    switch (actionType) {
      case 'view': this.handleView(row); break;
      case 'edit': this.handleEdit(row); break;
      default: console.warn('Unhandled action:', actionType);
    }
  }

  handleView(row: any): void {
    if (!row?.id) return;
    this.router.navigate(['/supplier-quotation'], {
      queryParams: { id: row.id, mode: 'view', fromPage: 'supplier-quotation-list' },
    });
  }

  handleEdit(row: any): void {
    if (!row?.id) return;
    this.router.navigate(['/supplier-quotation'], {
      queryParams: { id: row.id, mode: 'edit', fromPage: 'supplier-quotation-list' },
    });
  }

  // Print is allowed regardless of verify/approve status — no status gating here.
  handlePrint(row: any): void {
    if (!row?.id) return;

    const baseHref = document.querySelector('base')?.getAttribute('href') || '/';

    const urlTree = this.router.createUrlTree(['/quote-print'], {
      queryParams: { id: row.id },
    });

    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
    const fullUrl = `${window.location.origin}${baseHref}${routePath}`;

    window.open(fullUrl, '_blank');
  }

  // ── Alert ────────────────────────────────────────────────────────────────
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
