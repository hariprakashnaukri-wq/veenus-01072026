import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  DOCUMENT,
} from '@angular/core';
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
import { AppConfigService } from '../../../../app-config.service';

interface PurchaseBill {
  id: number;
  billNo: string;
  billDate: string;
  projectName: string;
  siteName: string;
  supplierName: string;
  purOrdMasNo: string | null;
  invoiceNo: string;
  billType: string;
  netAmount: number;
  netPayAmount: number
  createdName: string;
  approveStatus: string;
  entrydate?: string;
  purchaseOrdDate?: string;
  workOrdDate?: string;
}

interface Project {
  id: number;
  projectName: string;
}

interface Supplier {
  id: number;
  supplierName: string;
}

@Component({
  selector: 'app-purchase-bill-entry-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, FilterPipe, AlertModalComponent],
  templateUrl: './purchase-bill-entry-list.html',
})
export class PurchaseBillEntryListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  showValidationErrors: boolean = false;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Purchase Bill Entry List',
    redirectURL: '/purchase-bill-entry',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'billDate', label: 'Bill Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'purOrdMasNo', label: 'PO/WO No' },
    { key: 'poDate', label: 'PO/WO Date' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'poBillDesc', label: 'Bill Type' },
    { key: 'netAmount', label: 'Net Amount', align: 'right', type: 'currency' },
    { key: 'createdName', label: 'Prepared by' },
    { key: 'approveStatusDisplay', label: 'Status' },
  ];

  get columnTotals(): { [key: string]: number } {
    if (!this.billData || this.billData.length === 0) return {};
    return {
      netAmount: this.billData.reduce((sum, row) => sum + (row.netAmount || 0), 0)
    };
  }

  // Data
  billData: any[] = [];
  allBills: PurchaseBill[] = [];
  loading = false;
  error = '';

  // Filters
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Project filter
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  projects: { value: string; label: string }[] = [];
  originalProjects: Project[] = [];
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  // Supplier filter
  selectedSupplierId: number | null = null;
  selectedSupplierName: string = '';
  suppliers: { value: string; label: string }[] = [];
  originalSuppliers: Supplier[] = [];
  supplierSearchText: string = '';
  supplierDropdownOpen: boolean = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
    private appConfigService: AppConfigService
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.fetchSuppliers();
      this.loadBills();
      this.setupDropdownClickListener();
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

  fetchProjects(): void {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: Project) => ({
            value: p.id.toString(),
            label: p.projectName
          }));
        }
      },
      error: (err) => console.error('Projects fetch failed', err)
    });
  }

  fetchSuppliers(): void {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.success && res?.result) {
          this.originalSuppliers = res.result;
          this.suppliers = res.result.map((s: Supplier) => ({
            value: s.id.toString(),
            label: s.supplierName
          }));
        }
      },
      error: (err) => console.error('Suppliers fetch failed', err)
    });
  }

  handleEdit(item: any): void {
    this.canEdit(item.id, item);
  }

  canEdit(id: number, item?: any): void {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetMaterialPurchaseOrdBillById?Id=${id}&IsEdit=true`;
    this.http.get<any>(apiUrl).subscribe({
      next: (res: any) => {
        console.log('canEdit response:', res);
        if (res && res.success === true) {
          this.router.navigate(['/purchase-bill-entry'], {
            queryParams: { id: id, mode: 'edit' },
            state: { id: id, mode: 'edit', billData: item }
          });
        } else {
          const msg = res?.message;

          this.alertModalMessage = msg;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.alertModalMessage = err.error.message;
        this.showAlertModal = true;
        this.cdr.detectChanges();
      }
    });
  }


  // handlePrint(item: any): void {
  //   const status = (item?.approveStatus || '').trim().toLowerCase();

  //   if (status === 'approved' || status === 'y') {
  //     const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';

  //     const useVrindhavana = !!this.appConfigService.showVrindhavanaPoInvoice;
  //     const routeSegment = useVrindhavana
  //       ? '/purchase-bill-invoice'
  //       : '/purchase-bill-invoice';

  //     const urlTree = this.router.createUrlTree([routeSegment], {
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
    const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';

    const useVrindhavana = !!this.appConfigService.showVrindhavanaPoInvoice;
    const routeSegment = useVrindhavana
      ? '/purchase-bill-invoice'
      : '/purchase-bill-invoice';

    const urlTree = this.router.createUrlTree([routeSegment], {
      queryParams: { id: item.id }
    });

    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');

    const fullUrl = `${window.location.origin}${baseHref}${routePath}`;

    window.open(fullUrl, '_blank');
  }

  loadBills(): void {
    this.loading = true;
    this.error = '';
    this.billData = [];
    this.allBills = [];

    const params: string[] = [];

    if (this.fromDate) params.push(`FromDate=${this.fromDate}`);
    if (this.toDate) params.push(`ToDate=${this.toDate}`);
    if (this.selectedProjectId) params.push(`ProjectId=${this.selectedProjectId}`);
    if (this.selectedSupplierId) params.push(`SupplierId=${this.selectedSupplierId}`);

    const query = params.length > 0 ? '?' + params.join('&') : '';
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetAllMaterialPurchaseOrdBill${query}`;

    console.log('Purchase Bills API:', apiUrl);

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.allBills = response.result;

          this.billData = this.allBills.map((item, idx) => ({
            ...item,
            sno: idx + 1,
            billDate: this.formatDate(item.billDate || item.entrydate || ''),
            poDate: item.purchaseOrdDate || item.workOrdDate,
            purOrdMasNo: item.purOrdMasNo || '-',
            billTypeDisplay: this.getBillTypeLabel(item.billType),
            approveStatusDisplay: this.getApproveStatusLabel(item.approveStatus),
            netAmount: Number(item.netPayAmount) || 0,
          }));
        } else {
          this.billData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.error = 'Failed to load purchase bills';
        this.loading = false;
        this.cdr.detectChanges();
        console.error(err);
      }
    });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '-';
      return [
        String(d.getDate()).padStart(2, '0'),
        String(d.getMonth() + 1).padStart(2, '0'),
        d.getFullYear()
      ].join('-');
    } catch {
      return '-';
    }
  }

  getBillTypeLabel(type: string): string {
    const map: Record<string, string> = {
      'C': 'Cash',
      'A': 'Advance',
      'G': 'GRN',
    };
    return map[type] || type || '-';
  }

  getApproveStatusLabel(status: string): string {
    const map: Record<string, string> = {
      'y': 'Approved',
      'n': 'Pending',
      'p': 'Partial',
      'r': 'Rejected',
    };
    return map[status?.toLowerCase()] || status || 'Pending';
  }

  onSearch(): void {
    this.loadBills();
  }

  // ────────────────────────────────────────────────
  //  Project Dropdown Handlers
  // ────────────────────────────────────────────────
  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.supplierDropdownOpen = false;
  }

  selectProject(projectName: string): void {
    const proj = this.originalProjects.find(p => p.projectName.trim() === projectName.trim());
    if (proj) {
      this.selectedProjectId = proj.id;
      this.selectedProjectName = proj.projectName;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  // ────────────────────────────────────────────────
  //  Supplier Dropdown Handlers
  // ────────────────────────────────────────────────
  toggleSupplierDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.supplierDropdownOpen = !this.supplierDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectSupplier(supplierName: string): void {
    const supp = this.originalSuppliers.find(s => s.supplierName.trim() === supplierName.trim());
    if (supp) {
      this.selectedSupplierId = supp.id;
      this.selectedSupplierName = supp.supplierName;
    }
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
  }

  clearSupplierSelection(): void {
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
  }

  handleView(item: any): void {
    // this.router.navigate(['/purchase-bill-entry/view', item.id]);
    this.router.navigate(['/purchase-bill-entry'], {
      queryParams: { id: item.id, mode: 'view' },
      state: {
        data: item,
        mode: 'view',
        from: 'purchase-bill-entry-list'  // or wherever you're coming from
      }
    });
  }


  handleDelete(item: any): void {

    if (item.approveStatus?.toLowerCase() === 'y') {
      this.showAlert('This bill has already been approved and cannot be deleted.');
      this.dataTable.deleteStatus = 'idle';
      this.dataTable.deleteErrorMessage = '';
      return;
    }

    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    const url = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/DeletematerialPurOrdBillMas?id=${item.id}`;
    this.http.delete(url).subscribe({
      next: (response: any) => {

        if (response && response?.success === false) {
          this.dataTable.deleteErrorMessage = response?.message || 'Failed to delete.';
          this.dataTable.deleteStatus = 'error';
          this.cdr.detectChanges();
          return;
        }

        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadBills()
        }, 2500);

      },
      error: (error: any) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force change detection
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      }
    });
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


  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.supplierDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
