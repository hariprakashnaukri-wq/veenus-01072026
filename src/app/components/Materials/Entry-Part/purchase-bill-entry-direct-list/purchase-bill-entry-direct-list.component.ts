import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { TableConfig, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { PurchaseBillEntryDirectService } from '../purchase-bill-entry-direct/purchase-bill-entry-direct.service';
import { PurchaseBillEntryDirectListService } from './purchase-bill-entry-direct-list.service';

@Component({
  selector: 'app-purchase-bill-entry-direct-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, FilterPipe],
  templateUrl: './purchase-bill-entry-direct-list.component.html',
})
export class PurchaseBillEntryDirectListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Purchase',
    breadcrumbSuffix: 'Direct Bill Entry List',
    redirectURL: '/purchase-bill-entry-direct',
    rightButtonText: 'Add New',
    isListScreen: true,
  };
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'billDateDisplay', label: 'Bill Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'billTypeLabel', label: 'Bill Type' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    // { key: 'approveStatusLabel', label: 'Approved Status' },
  ];

  viewModalTableConfig: TableConfig = {
    dataKey: 'materialPurOrdBilldetLink',
    showSerialNumber: true,
    showTotal: true,

    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'poBillDescription', label: 'DESCRIPTION', type: 'text', align: 'left' },
      { key: 'qty', label: 'BILL QTY', type: 'number', align: 'center' },
      { key: 'scaleName', label: 'UNIT', type: 'text', align: 'center' },
      { key: 'rate', label: 'RATE', type: 'currency', align: 'center' },
      { key: 'amount', label: 'AMOUNT', type: 'currency', align: 'center' },
      { key: 'netAmount', label: 'NET AMOUNT', type: 'currency', align: 'center', showSum: true },
    ],
  };

  get columnTotals(): { [key: string]: number } {
    if (!this.data || this.data.length === 0) return {};
    return {
      netAmount: this.data.reduce((sum, row) => sum + (parseFloat(row.netAmount) || 0), 0),
    };
  }

  // Data
  data: any[] = [];
  allItems: any[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();
  dateValidationError: string = '';

  // Project filter
  projectId: number | null = null;
  selectedProjectName: string = '';
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];

  // Supplier filter
  supplierId: number | null = null;
  selectedSupplierName: string = '';
  supplierSearchText: string = '';
  supplierDropdownOpen: boolean = false;
  suppliers: { value: string; label: string }[] = [];
  originalSuppliers: any[] = [];

  // Modals
  viewModalOpen = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  constructor(
    private purchaseBillService: PurchaseBillEntryDirectService,
    private listService: PurchaseBillEntryDirectListService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.fetchSuppliers();
      this.loadList();

      if (typeof document !== 'undefined') {
        document.addEventListener('click', () => {
          this.projectDropdownOpen = false;
          this.supplierDropdownOpen = false;
          this.cdr.detectChanges();
        });
      }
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
    // Ensure To Date is not before From Date
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  getFirstDayOfMonth(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}-01`;
  }

  fetchProjects(): void {
    this.purchaseBillService.getProjects().subscribe({
      next: (response: any) => {
        if (response && response.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
      },
      complete: () => this.cdr.detectChanges(),
    });
  }

  fetchSuppliers(): void {
    this.purchaseBillService.getAllSuppliers().subscribe({
      next: (response: any) => {
        const data = response?.response || response?.result;
        if (response?.success && data) {
          this.originalSuppliers = data;
          this.suppliers = data.map((s: any) => ({
            value: s.id.toString(),
            label: (s.supplierName || '').trim(),
          }));
        }
      },
      complete: () => this.cdr.detectChanges(),
    });
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.data = [];

    let fDate = this.fromDate;
    let tDate = this.toDate;
    if (fDate && tDate && fDate > tDate) {
      [fDate, tDate] = [tDate, fDate];
    }

    const fDateQuery = this.searchClicked && fDate ? fDate : undefined;
    const tDateQuery = this.searchClicked && tDate ? tDate : undefined;
    const projQuery = this.projectId ? this.projectId : undefined;
    const supplierQuery = this.supplierId ? this.supplierId : undefined;

    this.listService
      .getAllPurchaseBillDirect(fDateQuery, tDateQuery, projQuery, supplierQuery)
      .subscribe({
        next: (response: any) => {
          let rawData: any[] = [];
          if (response && response.success && Array.isArray(response.result)) {
            rawData = response.result;
          } else if (response && Array.isArray(response.data)) {
            rawData = response.data;
          } else if (Array.isArray(response)) {
            rawData = response;
          }

          if (
            !response ||
            response.success === false ||
            !response.result ||
            (Array.isArray(response.result) && response.result.length === 0)
          ) {
            this.data = [];
            this.allItems = [];
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          this.allItems = rawData.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            billDateDisplay: item.billDate ? item.billDate.split('T')[0] : item.entrydate || '',
            billTypeLabel: this.getBillTypeLabel(item.billType),
            approveStatusLabel: this.getApproveStatusLabel(item.approveStatus),
            netAmount: (item.netAmount || 0).toFixed(2),
          }));

          this.data = [...this.allItems];
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error: HttpErrorResponse) => {
          const errorMessage = error.error?.message?.toLowerCase() || '';
          if (
            error.status === 404 ||
            errorMessage.includes('no data') ||
            errorMessage.includes('no record')
          ) {
            this.data = [];
            this.allItems = [];
            this.error = '';
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          console.error('Error loading list', error);
          this.error = error.error?.message || 'Failed to load list';
          this.data = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  getBillTypeLabel(billType: string): string {
    switch (billType) {
      case 'C':
        return 'Company';
      case 'I':
        return 'Client';
      case 'P':
        return 'Purchase';
      case 'G':
        return 'General';
      case 'W':
        return 'Work Order';
      default:
        return billType || '-';
    }
  }

  getApproveStatusLabel(status: string): string {
    switch (status) {
      case 'Y':
        return 'Approved';
      case 'N':
        return 'Not Approved';
      default:
        return status || '-';
    }
  }

  onDateChange(): void {
    this.dateValidationError = '';
  }

  validateDates(): boolean {
    this.dateValidationError = '';
    if (this.fromDate && this.toDate && this.fromDate > this.toDate) {
      this.dateValidationError = 'From Date cannot be greater than To Date';
      return false;
    }
    return true;
  }

  onSearch(): void {
    if (!this.validateDates()) return;
    this.searchClicked = true;
    this.loadList();
  }

  // Project dropdown
  toggleProjectDropdown(event: Event): void {
    event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.supplierDropdownOpen = false;
  }

  selectProject(label: string): void {
    const proj = this.originalProjects.find((p: any) => p.projectName === label);
    if (proj) {
      this.projectId = proj.id;
      this.selectedProjectName = label;
    }
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProjectSelection(): void {
    this.projectId = null;
    this.selectedProjectName = '';
    this.projectDropdownOpen = false;
  }

  // Supplier dropdown
  toggleSupplierDropdown(event: Event): void {
    event.stopPropagation();
    this.supplierDropdownOpen = !this.supplierDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectSupplier(label: string): void {
    const supplier = this.originalSuppliers.find(
      (s: any) => (s.supplierName || '').trim() === label,
    );
    if (supplier) {
      this.supplierId = supplier.id;
      this.selectedSupplierName = label;
    }
    this.supplierDropdownOpen = false;
    this.supplierSearchText = '';
  }

  clearSupplierSelection(): void {
    this.supplierId = null;
    this.selectedSupplierName = '';
    this.supplierDropdownOpen = false;
  }

  handleView(item: any): void {
    this.selectedRowForView = item;
    this.viewModalFirstRowConfig = [
      { label: 'BILL NO', value: item.billNo, class: 'font-bold' },
      { label: 'PROJECT NAME', value: item.projectName },
      { label: 'SITE NAME', value: item.siteName },
      { label: 'SUPPLIER NAME', value: item.supplierName },
      { label: 'BILL DATE', value: item.billDateDisplay },
      { label: 'INVOICE NO', value: item.invoiceNo },
      { label: 'BILLING TYPE', value: item.billTypeLabel },
      { label: 'PREPARED BY', value: item.createdName },
      { label: 'DC NO', value: item.dcNo },
      { label: 'DC DATE', value: item.dcDate },
      { label: 'ENTRY DATE', value: item.entrydate },
      { label: 'REMARKS', value: item.remarks },
    ];
    this.viewModalOpen = true;
  }

  handleEdit(item: any): void {
    this.router.navigate(['/purchase-bill-entry-direct'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.listService.deletePurchaseBillDirect(item.id).subscribe({
      next: () => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
        console.error('Delete error:', error);
      },
    });
  }
}
