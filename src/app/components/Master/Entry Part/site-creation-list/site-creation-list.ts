import { Component, OnInit, ChangeDetectorRef, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SiteCreationListService, SiteResponse } from './site-creation-list.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SelectOption, FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { ViewModalComponent, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-site-creation-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, ViewModalComponent, FormInputComponent, FormsModule],
  templateUrl: './site-creation-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class SiteCreationListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Site Creation List',
    redirectURL: '/site-creation',
    listRoute: '/site-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  // Filter state
  selectedProjectId: string = '';
  filterStatus: string = '';
  projectOptions: SelectOption[] = [];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', align: 'center' },
    { key: 'siteName', label: 'SITE NAME', wrapText: true, align: 'center' },
    { key: 'projectName', label: 'PROJECT NAME', wrapText: true, align: 'center' },
    { key: 'workTypeName', label: 'Building Type', wrapText: true, align: 'center', hideFromDelete: true },
    { key: 'siteStatus', label: 'SITE STATUS', align: 'center' },
  ];

  siteData: SiteResponse[] = [];
  loading = true;
  error: string | null = null;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // View details modal
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedSite: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  siteStatuses: SelectOption[] = [
    { value: 'R', label: 'OnGoing' },
    { value: 'D', label: 'Dropped' },
    { value: 'C', label: 'Completed' },
  ];

  constructor(
    private siteService: SiteCreationListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit() {
    this.loadProjects();
    this.loadSites();
  }

  getStatusLabel(value: string): string {
    const status = this.siteStatuses.find((s) => s.value === value?.trim());
    return status ? status.label : value;
  }

  loadProjects(): void {
    this.siteService.getProjects().subscribe({
      next: (response: any) => {
        this.projectOptions = (response.result || []).map((p: any) => ({
          value: String(p.id),
          label: p.projectName,
        }));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching projects', err),
    });
  }

  onFilterSearch(): void {
    this.loadSites();
  }


  loadSites() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    const params: any = {};
    if (this.selectedProjectId) params['projectId'] = this.selectedProjectId;  // ← lowercase 'd'
    if (this.filterStatus) params['Status'] = this.filterStatus;

    this.siteService.getAllSites(params).subscribe({
      next: (sites: any) => {
        // Service already unwraps result, so sites is the array directly
        if (sites && Array.isArray(sites)) {
          this.siteData = sites.map((site: any, index: number) => ({
            sno: index + 1,
            ...site,
            siteName: (site.siteName || '').trim(),
            projectName: (site.projectName || '').trim(),
            // workTypeName: (site.workTypeName || '').trim(),
              workTypeName: (site.buildingTypeName || '').trim(),
            cityName: (site.cityName || '').trim(),
            siteStatus: this.getStatusLabel(site.siteStatus),
          }));
        } else {
          this.siteData = [];
        }

        this.loading = false;
        setTimeout(() => this.cdr.detectChanges(), 0);
      },
      error: (err) => {
        console.error('Error loading sites:', err);
        this.error = err?.message || 'Failed to load sites. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  navigateToCreate() {
    this.router.navigate(['/site-creation']);
  }

  handleRedirect(): void {
    this.router.navigate(['/site-creation']);
  }

  handleView(row: SiteResponse) {
    if (!row?.id) return;
    this.loadingViewData = true;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();

    this.siteService.getSiteById(row.id).subscribe({
      next: (response: any) => {
        const data = response?.success && response?.result ? response.result : response;
        if (!data) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const site = Array.isArray(data) ? data[0] : data;

        this.selectedSite = site;
        this.prepareViewModalData(site);

        this.showViewModal = true;
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingViewData = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedSite = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }

  prepareViewModalData(site: any): void {
    // Define fields and their labels in desired order
    const fields = [
      { key: 'siteName', label: 'Site Name' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'workTypeName', label: 'Type of Work' },
      { key: 'nameofWork', label: 'Name of Work' },
      { key: 'startdate', label: 'Start Date', isDate: true },
      { key: 'contractValue', label: 'Contract Value', isCurrency: true },
      { key: 'opAmtRecd', label: 'Opening Amount Received', isCurrency: true },
      { key: 'opAmtExp', label: 'Opening Amount Expense', isCurrency: true },
      { key: 'siteAddress', label: 'Site Address' },
      { key: 'cityName', label: 'City' },
      { key: 'siteStatus', label: 'Site Status' },
      // { key: 'createdName', label: 'Created By' }
    ];

    this.viewModalHeaderFields = fields.map(field => {
      let value = site[field.key];

      // Format specific values if needed, BUT pass raw numbers for currency
      if (field.isDate) {
        value = this.formatDateForView(value);
      } else if (field.key === 'siteStatus') {
        value = this.getStatusLabel(value); // Use getStatusLabel instead of just trimming
      } else if (!field.isCurrency) {
        // Only trim string values that are NOT currency
        value = value?.toString().trim() || '';
      }

      return {
        label: field.label,
        value: value,
        isCurrency: field.isCurrency,
        isDate: field.isDate
      };
    });
  }

  formatViewValue(key: string, value: any): string {
    return value?.toString().trim() || '';
  }

  formatDateForView(dateString: string): string {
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

  handleEdit(row: SiteResponse) {
    console.log('Edit row:', row);
    this.router.navigate(['/site-creation'], {
      queryParams: { id: row.id },
    });
  }

  handleDelete(row: SiteResponse): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.siteService.deleteSite(row.id!).subscribe({
      next: (response: any) => {
        if (response?.success) {
          // Success - set status immediately
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';

          // Trigger change detection
          this.cdr.detectChanges();

          // Refresh list after modal auto-closes
          setTimeout(() => {
            this.loadSites();
          }, 2500);
        } else {
          // Handle API returning success: false
          const errorMsg = response?.message || 'Failed to delete site.';

          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
          this.cdr.detectChanges();

          console.error('Delete failed:', response);
        }
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete site. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      },
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  handleExport(action: string) {
    console.log('Export action:', action);

    switch (action) {
      case 'pdf':
        this.exportToPDF();
        break;
      case 'excel':
        this.exportToExcel();
        break;
      case 'csv':
        this.exportToCSV();
        break;
      case 'print':
        this.printTable();
        break;
      case 'copy':
        this.copyToClipboard();
        break;
    }
  }

  exportToPDF() {
    console.log('Exporting to PDF...');
    // alert('PDF export functionality will be implemented with a library like jsPDF');
  }

  exportToExcel() {
    console.log('Exporting to Excel...');
    // alert('Excel export functionality will be implemented with a library like xlsx');
  }

  exportToCSV() {
    console.log('Exporting to CSV...');

    try {
      const headers = this.columns.map((col) => col.label).join(',');

      const rows = this.siteData.map((row) =>
        this.columns
          .map((col) => {
            const value = row[col.key as keyof SiteResponse] || '';
            return `"${String(value).replace(/"/g, '""')}"`;
          })
          .join(',')
      );

      const csvContent = [headers, ...rows].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);

      link.setAttribute('href', url);
      link.setAttribute('download', `sites_${new Date().getTime()}.csv`);
      link.style.visibility = 'hidden';

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log('CSV exported successfully');
    } catch (error) {
      console.error('Error exporting CSV:', error);
      // alert('Failed to export CSV');
    }
  }

  printTable() {
    console.log('Printing table...');
    window.print();
  }

  copyToClipboard() {
    console.log('Copying to clipboard...');

    try {
      const headers = this.columns.map((col) => col.label).join('\t');
      const rows = this.siteData.map((row) =>
        this.columns.map((col) => row[col.key as keyof SiteResponse] || '').join('\t')
      );

      const textContent = [headers, ...rows].join('\n');

      navigator.clipboard
        .writeText(textContent)
        .then(() => {
          // alert('Table data copied to clipboard!');
        })
        .catch((err) => {
          console.error('Failed to copy:', err);
          // alert('Failed to copy to clipboard');
        });
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      // alert('Failed to copy to clipboard');
    }
  }
}
