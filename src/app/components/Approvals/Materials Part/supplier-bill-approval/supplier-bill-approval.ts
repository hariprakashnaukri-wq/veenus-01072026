import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
  HostListener,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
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

interface DropdownOption {
  value: string;
  label: string;
}

interface PendingBillItem {
  sno?: number;
  id: number;
  billNo: string;
  billDate: string;
  invoiceNo: string;
  billType: string;
  purOrdNo: string;
  poDate: string;
  projectName: string;
  siteName: string;
  supplierName: string;
  netAmount: number;
  NetPayAmount?: string;
  preparedBy: string;
  appStatus: string;
  type: string;
  purOrdMasID?: number;     // from PurOrdMasId
  projectID?: number;       // from ProjectID
  siteID?: number;          // from SiteID
}

@Component({
  selector: 'app-pending-po-list',
  standalone: true,
  imports: [MatIconModule, FormsModule, CommonModule, DataTableComponent, SmartContainerComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './supplier-bill-approval.html',
})
export class SupplierBillApproval implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Bills',
    breadcrumbSuffix: 'Supplier Bill Approval',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'purOrdNo', label: 'PO No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'invoiceNo', label: 'Invoice No' },
    // { key: 'invoiceNo', label: 'Invoice No' }, // Invoice Date needed
    { key: 'billType', label: 'Bill Type' },
    // { key: 'billDate', label: 'Bill Date' },   // told to remove
    // { key: 'poDate', label: 'PO Date' },       // told to remove
    { key: 'NetPayAmount', label: 'Net Amount', align: 'right', type: 'currency' },
    { key: 'preparedBy', label: 'Prepared By' },
    // { key: 'appStatus', label: 'Status' },     // told to remove
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      tooltip: 'Approve Purchase Order',
      colorClass:
        'bg-green-600 text-white hover:bg-green-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  pendingBillData: PendingBillItem[] = [];
  loading = false;
  error = '';

  // Company dropdown
  companyOptions: DropdownOption[] = [];
  companiesLoading = false;
  companyDropdownOpen = false;
  companySearchText = '';
  selectedCompanyId = '';
  selectedCompanyName = '';

  // Project dropdown
  projectOptions: DropdownOption[] = [];
  projectsLoading = false;
  projectDropdownOpen = false;
  projectSearchText = '';
  selectedProjectId = '';
  selectedProjectName = '';

  get filteredCompanies(): DropdownOption[] {
    const q = this.companySearchText.toLowerCase();
    return q
      ? this.companyOptions.filter((c) => c.label.toLowerCase().includes(q))
      : this.companyOptions;
  }

  get filteredProjects(): DropdownOption[] {
    const q = this.projectSearchText.toLowerCase();
    return q
      ? this.projectOptions.filter((p) => p.label.toLowerCase().includes(q))
      : this.projectOptions;
  }

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadPendingBills();
      this.fetchCompanies();
      this.fetchProjects();
    }
  }

  get currentColumnTotals(): { [key: string]: number } {
    if (!this.pendingBillData || this.pendingBillData.length === 0) {
      return {};
    }

    const total = this.pendingBillData.reduce((sum, row) => {
      return sum + (Number(row.netAmount) || 0);
    }, 0);

    return {
      NetPayAmount: total,
    };
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.companyDropdownOpen = false;
    this.projectDropdownOpen = false;
  }

  // ── Company ──────────────────────────────────────────
  fetchCompanies(): void {
    this.companiesLoading = true;
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.companyOptions = res.result.map((c: any) => ({
            value: c.id.toString(),
            label: c.companyName?.trim() || '',
          }));
        }
        this.companiesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.companiesLoading = false;
      },
    });
  }

  toggleCompanyDropdown(e: MouseEvent): void {
    e.stopPropagation();
    this.companyDropdownOpen = !this.companyDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectCompany(c: DropdownOption): void {
    this.selectedCompanyId = c.value;
    this.selectedCompanyName = c.label;
    this.companyDropdownOpen = false;
    this.companySearchText = '';
  }

  clearCompanySelection(): void {
    this.selectedCompanyId = '';
    this.selectedCompanyName = '';
    this.companyDropdownOpen = false;
    this.companySearchText = '';
  }

  // ── Project ──────────────────────────────────────────
  fetchProjects(): void {
    this.projectsLoading = true;
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.projectOptions = res.result.map((p: any) => ({
              value: p.id.toString(),
              label: p.projectName?.trim() || '',
            }));
          }
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.projectsLoading = false;
        },
      });
  }

  toggleProjectDropdown(e: MouseEvent): void {
    e.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.companyDropdownOpen = false;
  }

  selectProject(p: DropdownOption): void {
    this.selectedProjectId = p.value;
    this.selectedProjectName = p.label;
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProjectSelection(): void {
    this.selectedProjectId = '';
    this.selectedProjectName = '';
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  // ── Search ───────────────────────────────────────────
  onSearch(): void {
    this.loadPendingBills();
  }

  loadPendingBills(): void {
    this.loading = true;
    this.error = '';

    // Base endpoint
    let apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetBillToBeApprovedNotifctn`;

    // Build query params only if values are selected (non-empty)
    const params: { [key: string]: string } = {};

    if (
      this.selectedCompanyId &&
      this.selectedCompanyId.trim() !== '' &&
      this.selectedCompanyId !== '0'
    ) {
      params['companyId'] = this.selectedCompanyId.trim();
    }

    if (
      this.selectedProjectId &&
      this.selectedProjectId.trim() !== '' &&
      this.selectedProjectId !== '0'
    ) {
      params['projectId'] = this.selectedProjectId.trim();
    }

    // If we have parameters → append them correctly
    if (Object.keys(params).length > 0) {
      const queryString = new URLSearchParams(params).toString();
      apiUrl += `?${queryString}`;
    }

    console.log('Calling API with filters:', apiUrl); // ← Debug: check what URL is actually sent

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.pendingBillData = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.Id,
            billNo: (item.billno || '-').trim(),
            billDate: this.formatDate(item.Entrydate),
            invoiceNo: (item.InvoiceNo || '-').trim(),
            billType: item.BillTypeName || item.BillType || '-',
            purOrdNo: (item.OrderNo || '-').trim(),
            poDate: this.formatDate(item.Orderdate),
            projectName: (item.ProjectName || '-').trim(),
            siteName: (item.SiteName || '-').trim(),
            supplierName: (item.SupplierName || '-').trim(),
            netAmount: item.InvoiceAmt || item.NetPayAmount || 0,
            NetPayAmount: item.NetPayAmount,
            preparedBy: (item.PreparedByName || '-').trim(),
            appStatus: 'Pending',
            type: item.PoBillType || 'P',

            purOrdMasID: item.PurOrdMasId || item.purOrdMasId || 0,
            projectID: item.ProjectID || item.projectID || 0, // ← uppercase!
            siteID: item.SiteID || item.siteID || 0, // ← uppercase!
          }));
        } else {
          this.pendingBillData = [];
          this.error = response?.message || 'No pending bills found';
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('API error:', err);
        this.error = err?.error?.message || 'Failed to load pending bills';
        this.pendingBillData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Helper to format date consistently (dd-MMM-yyyy or your preferred format)
  private formatDate(dateStr: string): string {
    if (!dateStr) return '-';

    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;

      const day = date.getDate().toString().padStart(2, '0');
      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      const month = monthNames[date.getMonth()];
      const year = date.getFullYear();

      return `${day}-${month}-${year}`;
    } catch {
      return dateStr;
    }
  }

  private getTodayString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  onCustomAction(event: any) {
    const actionType: string = event?.action || '';
    const row: PendingBillItem = event?.row || event;
    switch (actionType) {
      case 'approve':
        this.handleApprove(row);
        break;
      case 'delete-bill':
        this.handleDeleteBill(row);
        break;
      default:
        console.warn('Unknown action:', actionType);
    }
  }

  handleView(item: any): void {
    // this.router.navigate(['/purchase-bill-entry/view', item.id]);
    this.router.navigate(['/purchase-bill-entry'], {
      queryParams: { id: item.id, mode: 'view' },
      state: {
        data: item,
        mode: 'view',
        from: 'purchase-bill-entry-list', // or wherever you're coming from
      },
    });
  }

  handleApprove(item: PendingBillItem): void {
    const queryParams: any = {
      id: item.id.toString(),
      mode: 'approve',
      from: 'supplier-bill-approval',
      Type: '0',
    };

    // Safe access — will only add if value exists and is truthy
    if (item.purOrdMasID) queryParams.PONO = item.purOrdMasID.toString();
    if (item.projectID) queryParams.Projectid = item.projectID.toString();
    if (item.siteID) queryParams.Siteid = item.siteID.toString();
    if (item.type) queryParams.BillType = item.type;

    console.log('Navigating with query params:', queryParams);

    const routePath = item.type === 'G' ? '/purchase-bill-entry-direct' : '/purchase-bill-entry';

    this.router.navigate([routePath], {
      queryParams,
      state: {
        id: item.id,
        mode: 'approve',
        from: 'supplier-bill-approval',
      },
    });
  }

  handleDeleteBill(item: PendingBillItem): void {
    if (this.dataTableRef) {
      this.dataTableRef.deleteStatus = 'deleting';
      this.dataTableRef.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/DeletematerialPurOrdBillMas?id=${item.id}`;
    this.http.delete<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success) {
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'success';
            this.dataTableRef.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => this.loadPendingBills(), 2500);
        } else {
          if (this.dataTableRef) {
            this.dataTableRef.deleteStatus = 'error';
            this.dataTableRef.deleteErrorMessage = response?.message || 'Failed to delete bill';
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        let errorMessage = 'Failed to delete bill';
        if (err?.error?.message) errorMessage = err.error.message;
        else if (err?.error?.result) errorMessage = err.error.result;
        else if (err?.message) errorMessage = err.message;
        if (this.dataTableRef) {
          this.dataTableRef.deleteStatus = 'error';
          this.dataTableRef.deleteErrorMessage = errorMessage;
        }
        this.cdr.detectChanges();
      },
    });
  }

  showAlert(message: string): void {}
}
