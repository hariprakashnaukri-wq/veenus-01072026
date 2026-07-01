import { Component, OnInit, ChangeDetectorRef, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { CompanyCreationListService, CompanyResponse } from './company-creation-list.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ViewModalComponent, ModalColumn, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
@Component({
  selector: 'app-company-creation-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, ViewModalComponent, ImageModalComponent, AlertModalComponent],
  templateUrl: './company-creation-list.component.html',
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})

export class CompanyCreationListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  // Container configuration for list page

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Company Creation List',
    redirectURL: '/company-creation',
    listRoute: '/company-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true, // Hide Save/Clear buttons for list page
    skipValidation: true
  };

  companyData: CompanyResponse[] = [];
  loading = true;
  error: string | null = null;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Image preview modal
  showImageModal: boolean = false;
  selectedImageUrl: string = '';
  selectedImageCompanyName: string = '';

  // View details modal
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedCompany: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', wrapText: true, align: 'center' },
    { key: 'logoBase64', label: 'LOGO', align: 'center' },
    { key: 'companyName', label: 'COMPANY NAME', wrapText: true, align: 'center' },
    { key: 'contactPerson', label: 'CONTACT PERSON', wrapText: true, align: 'center' },
    { key: 'cityName', label: 'CITY', wrapText: true, align: 'center' },
    { key: 'gstno', label: 'GST NUMBER', wrapText: true, align: 'center' },
    { key: 'email', label: 'EMAIL', wrapText: true, align: 'center' },
  ];

  constructor(
    private companyService: CompanyCreationListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService,
    private sanitizer: DomSanitizer
  ) { }


  ngOnInit() {
    this.loadCompanies();
  }

  handleRedirect(): void {
    this.router.navigate(['/company-creation']);
  }

  loadCompanies() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    this.companyService.getAllCompanies().subscribe({
      next: (companies: CompanyResponse[]) => {
        console.log('Companies loaded:', companies);
        this.companyData = companies
          .sort((a, b) => b.id - a.id) // Sort by ID descending
          .map((company, index) => ({
            sno: index + 1,
            ...company,
            companyName: (company.companyName || '').trim(),
            contactPerson: (company.contactPerson || '').trim(),
            cityName: (company.cityName || '').trim(),
          }));
        this.loading = false;

        // Force change detection after data is loaded
        setTimeout(() => {
          this.cdr.detectChanges();
        }, 0);

        console.log('Loading set to false, data count:', this.companyData.length);
      },
      error: (err) => {
        const errorMessage = err?.error?.message?.toLowerCase() || '';
        if (err.status === 404 || errorMessage.includes('no data') || errorMessage.includes('no record')) {
          this.companyData = [];
          this.error = null;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        console.error('Error loading companies:', err);
        this.error = err?.error?.message || 'Failed to load companies. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  navigateToCreate() {
    this.router.navigate(['/company-creation']);
  }

  handleView(row: CompanyResponse) {
    if (!row?.id) return;
    this.loadingViewData = true;
    this.viewModalHeaderFields = [];
     this.showViewModal = true;
    this.cdr.detectChanges();
    this.companyService.getCompanyById(row.id).subscribe({
      next: (response: any) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }
        const company = Array.isArray(response.result) ? response.result[0] : response.result;

        this.selectedCompany = company;
        this.prepareViewModalData(company);

        this.showViewModal = true;
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
          this.loadingViewData = false;
    this.showViewModal = false;
    this.viewModalHeaderFields = [];
    this.alertModalMessage = err?.error?.message || 'Failed to load company details. Please try again.';
    this.showAlertModal = true;
    this.cdr.detectChanges();
      }
    });
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedCompany = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }
prepareViewModalData(company: CompanyResponse): void {
  const fieldMapping: { label: string; key: string; isCurrency?: boolean; isDate?: boolean }[] = [
    { key: 'companyName', label: 'Company Name' },
    { key: 'prefix', label: 'Prefix' },
    { key: 'contactPerson', label: 'Contact Person' },
    { key: 'email', label: 'Email' },
    { key: 'startDate', label: 'Start Date', isDate: true },
    { key: 'gstno', label: 'GST Number' },
    { key: 'website', label: 'Website' },
    { key: 'active', label: 'Status' },
    { key: 'companyAddress', label: 'Company Address' },
    { key: 'contactNo', label: 'Contact Number' },
    { key: 'cityName', label: 'City' },
    { key: 'opBalType', label: 'Opening Balance Type' },
    { key: 'opBalance', label: 'Opening Balance', isCurrency: true },
  ];

  this.viewModalHeaderFields = fieldMapping
    .filter(({ key }) => {
      const value = company[key as keyof CompanyResponse];
      return value !== null && value !== undefined && value !== '';
    })
    .map(({ key, label, isCurrency, isDate }) => ({
      label,
      value: this.formatValue(key, company[key as keyof CompanyResponse]),
      isCurrency,
      isDate
    }));
}

  formatValue(key: string, value: any): string {
    if (key === 'active') {
      return value === 'Y' ? 'Active' : 'Inactive';
    }
    if (key === 'opBalType') {
      return value === 'C' ? 'Credit' : 'Debit';
    }
    if (key === 'startDate' || key === 'createdDt') {
      return this.formatDate(value);
    }
    if (key === 'opBalance') {
      return value; // Pass raw value, let ViewModal handle formatting
    }
    // Trim all string values to remove trailing spaces
    return value?.toString().trim() || '';
  }

  formatDate(dateString: string): string {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  handleEdit(row: CompanyResponse) {
    console.log('Edit row:', row);
    this.router.navigate(['/company-creation'], {
      queryParams: { id: row.id },
    });
  }


  handleDelete(row: CompanyResponse) {
    if (!this.dataTable) {
      console.warn('DataTable reference not found');
      return;
    }

    // Immediately show deleting state
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    // Force UI update right away
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/Company/Delete/${row.id}`;

    this.companyService.deleteCompany(row.id!).subscribe({
      next: (response: any) => {
        // ── Success ────────────────────────────────────────
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Force UI update
        this.cdr.detectChanges();

        // Refresh list after some delay (modal closing animation)
        setTimeout(() => {
          this.loadCompanies();
        }, 2500);
      },

      error: (err: HttpErrorResponse) => {
        // ── Error ──────────────────────────────────────────
        const errorMsg = err?.error?.message || 'Failed to delete company. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force UI update
        this.cdr.detectChanges();

        console.error('Delete company error:', err);
      }
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  handleImageClick(event: { imageUrl: string; row: any }): void {
    this.selectedImageUrl = event.imageUrl;
    this.selectedImageCompanyName = event.row.companyName || 'Company Logo';
    this.showImageModal = true;
  }

  closeImageModal(): void {
    this.showImageModal = false;
    this.selectedImageUrl = '';
    this.selectedImageCompanyName = '';
  }

  isLogoImage(): boolean {
    // Company logos are always images
    return !!this.selectedImageUrl;
  }

  getSafeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
