import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableColumn,
  ActionButton,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { environment } from '../../../../../environment/environment';

declare var bootstrap: any;

interface RentalWorkOrderListItem {
  id: number;
  workOrdNo: string;
  workOrdDate: string;
  projectID: number;
  siteID: number;
  supplierID: number;
  netAmount: number;
  projectName: string;
  siteName: string;
  supplierName: string;
  createdName: string | null;
  approveStatus: string;
  verifyStatus: string;
  mailStatus: string;
  remarks: string;
  deliveryDate: string;
  purchaseType: string;
}

interface SupplierData {
  id: number;
  supplierName: string;
}

@Component({
  selector: 'app-rental-workorder-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, FilterPipe],
  templateUrl: './rental-workorder-list.html',
})
export class RentalWorkOrderListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  grandTotalFromApi: number = 0;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Rental Work Order List',
    redirectURL: '/rental-workorder',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workOrdNo', label: 'Wo No' },
    { key: 'workOrdDate', label: 'Wo Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'netAmount', label: 'Net Amt', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifyStatus', label: 'Verify Status' },
    { key: 'approveStatus', label: 'Approved Status' },
    { key: 'mailStatus', label: 'Mail Status' },
  ];

  // Data
  rentalWorkOrderData: any[] = [];
  allItems: RentalWorkOrderListItem[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  // Filters
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  selectedSupplierId: number | null = null;
  selectedSupplierName: string = '';

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Projects
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  projectsError = '';
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  // Suppliers
  suppliers: { value: string; label: string }[] = [];
  originalSuppliers: SupplierData[] = [];
  suppliersLoading: boolean = false;
  suppliersError = '';
  supplierSearchText: string = '';
  supplierDropdownOpen: boolean = false;

  // Modal instances
  private confirmModalInstance: any;
  private itemToDelete: RentalWorkOrderListItem | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.fetchSuppliers();
      this.loadRentalWorkOrderList();
      this.setupDropdownClickListener();
    }
  }

  get columnTotals(): { [key: string]: number } {
    if (!this.rentalWorkOrderData || this.rentalWorkOrderData.length === 0) return {};
    return {
      netAmount: this.grandTotalFromApi
    };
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
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
        } else {
          this.projectsError = 'Failed to load projects';
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
        this.projectsError = 'Error loading projects. Please try again.';
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    this.suppliersError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          this.originalSuppliers = response.result;
          this.suppliers = response.result.map((supplier: SupplierData) => ({
            value: supplier.id.toString(),
            label: supplier.supplierName,
          }));
        } else {
          this.suppliersError = 'Failed to load suppliers';
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching suppliers:', error);
        this.suppliersError = 'Error loading suppliers. Please try again.';
      },
      complete: () => {
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onDeleteConfirm(item: RentalWorkOrderListItem): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/DeleteWO?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadRentalWorkOrderList();
        }, 2500);
      },
      error: (err: HttpErrorResponse) => {
        let errorMsg = 'Failed to delete rental work order.';

        if (err.error?.message) {
          errorMsg = err.error.message;
        } else if (err.status === 404) {
          errorMsg = 'Rental work order not found.';
        } else if (err.status === 403 || err.status === 401) {
          errorMsg = 'You do not have permission to delete this WO.';
        }

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        this.cdr.detectChanges();
        console.error('Delete failed:', err);
      }
    });
  }

  loadRentalWorkOrderList(): void {
    this.loading = true;
    this.error = '';
    this.rentalWorkOrderData = [];
    this.allItems = [];

    const params: string[] = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Swap if from > to
    if (this.searchClicked && fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    if (this.searchClicked) {
      if (fromDate) params.push(`fromDate=${fromDate}`);
      if (toDate) params.push(`toDate=${toDate}`);
    }

    if (this.selectedProjectId) {
      params.push(`ProjectId=${this.selectedProjectId}`);
    }

    if (this.selectedSupplierId) {
      params.push(`supplierId=${this.selectedSupplierId}`);
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetAllRentalWorkOrdMas${params.length > 0 ? '?' + params.join('&') : ''
      }`;

    console.log('Calling API:', apiUrl);

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;
        console.log('Response body:', response);

        // 👉 Handle No Record Found (normal empty case)
        if (response?.success === false && response?.message === 'No Record Found') {
          this.rentalWorkOrderData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // 👉 Safety check for empty result
        if (!response || !Array.isArray(response.result) || response.result.length === 0) {
          this.rentalWorkOrderData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const rawArray = response.result;

        // Calculate grand total
        this.grandTotalFromApi = rawArray.reduce((sum: number, item: any) => {
          return sum + (item.netAmount || 0);
        }, 0);

        this.allItems = rawArray.map((item: any) => ({
          id: item.id,
          workOrdNo: (item.workOrdNo || '').trim(),
          workOrdDate: item.workOrdDate || '',
          projectID: item.projectID,
          siteID: item.siteID,
          supplierID: item.supplierID,
          netAmount: item.netAmount || 0,
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          supplierName: item.supplierName || '-',
          createdName: item.createdName || '-',
          verifyStatus: this.getVerifyStatusLabel(item.verifyStatus),
          approveStatus: this.getApproveStatusLabel(item.approveStatus),
          mailStatus: this.getMailStatusLabel(item.mailStatus),
          remarks: item.remarks || '-',
          deliveryDate: item.deliveryDate || '',
          purchaseType: item.purchaseType || '-',
        }));

        this.rentalWorkOrderData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          workOrdDate: this.formatDate(item.workOrdDate),
          netAmount: this.formatIndianNumber(item.netAmount),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('HTTP Error:', error);
        console.log('ERROR STATUS:', error.status);
        if (
          error.status === 404 &&
          error.error?.success === false &&
          error.error?.message?.includes('No data')
        ) {
          this.rentalWorkOrderData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.error = error.error?.message || 'Failed to connect to server. Please try again.';
        this.rentalWorkOrderData = [];
        this.allItems = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatIndianNumber(num: number): string {
    if (num === null || num === undefined) return '0.00';
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  handleView(item: any): void {
    this.router.navigate(['/rental-workorder'], {
      state: {
        data: item,
        mode: 'view',
        from: 'rental-workorder-list'
      }
    });
  }

  getVerifyStatusLabel(status: string): string {
    if (status === 'Y') return 'Verified';
    if (status === 'N') return 'Pending';
    return status || '-';
  }

  getApproveStatusLabel(status: string): string {
    if (status === 'Y') return 'Approved';
    if (status === 'N') return 'Pending';
    return status || '-';
  }

  getMailStatusLabel(status: string): string {
    if (status === 'Y') return 'Sent';
    if (status === 'N') return 'Not Sent';
    return status || '-';
  }

  onSearch(): void {
    this.searchClicked = true;
    this.loadRentalWorkOrderList();
  }

  clearProjectSelection(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearSupplierSelection(): void {
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.supplierDropdownOpen = false;
  }

  toggleSupplierDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.supplierDropdownOpen = !this.supplierDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectProject(projectName: string): void {
    const project = this.originalProjects.find(
      (p) => p.projectName.trim() === projectName.trim()
    );

    if (project) {
      this.selectedProjectId = project.id;
      this.selectedProjectName = projectName;
    }

    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  selectSupplier(supplierName: string): void {
    const supplier = this.originalSuppliers.find(
      (s) => s.supplierName.trim() === supplierName.trim()
    );

    if (supplier) {
      this.selectedSupplierId = supplier.id;
      this.selectedSupplierName = supplierName;
    }

    this.supplierSearchText = '';
    this.supplierDropdownOpen = false;
  }

  handleEdit(item: any): void {
    this.router.navigate(['/rental-workorder'], {
      queryParams: { id: item.id, mode: 'edit' },
    });
  }

  handleDelete(item: any): void {
    this.itemToDelete = this.allItems.find((i) => i.id === item.id) || null;
    const modalElement = document.getElementById('confirmModal');
    if (modalElement) {
      this.confirmModalInstance = new bootstrap.Modal(modalElement);
      this.confirmModalInstance.show();
    }
  }

  confirmDelete(): void {
    if (this.itemToDelete) {
      const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/DeleteWO?id=${this.itemToDelete.id}`;
      this.http.delete(apiUrl).subscribe({
        next: () => {
          this.loadRentalWorkOrderList();
          this.itemToDelete = null;
          if (this.confirmModalInstance) {
            this.confirmModalInstance.hide();
          }
        },
        error: (error) => {
          console.error('Error deleting rental work order:', error);
          this.error = 'Failed to delete rental work order. Please try again.';
        },
      });
    }
  }

  handlePrint(item: any): void {
    console.log('Print WO:', item);
    window.print();
  }

  handleMail(item: any): void {
    console.log('Send mail for WO:', item);
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/SendMail/${item.id}`;
    this.http.post(apiUrl, {}).subscribe({
      next: (response) => {
        console.log('Mail sent successfully');
        this.loadRentalWorkOrderList(); // Refresh to update mail status
      },
      error: (error) => {
        console.error('Error sending mail:', error);
        this.error = 'Failed to send mail. Please try again.';
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'print':
        this.handlePrint(row);
        break;
      case 'mail':
        this.handleMail(row);
        break;
      default:
        console.log('Unknown action:', action, row);
    }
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
