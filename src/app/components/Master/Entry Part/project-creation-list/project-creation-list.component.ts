import { Component, OnInit, ChangeDetectorRef, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { ProjectItem, ProjectResponse } from '../project-creation/project-creation.interfaces';
import { ProjectService } from '../project-creation/project.service';
import { SelectOption, FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ViewModalComponent, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-project-creation-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, ViewModalComponent, FormsModule,FormInputComponent],
  templateUrl: './project-creation-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class ProjectCreationListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Project Creation List',
    redirectURL: '/project-creation',
    listRoute: '/project-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };


  // Filter state
  filterCompanyId: string = '';
  filterStatus: string = '';
  companyOptions: SelectOption[] = [];


  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', align: 'center' },
    { key: 'projectName', label: 'PROJECT NAME', wrapText: true, align: 'center' },
    { key: 'startingDate', label: 'START DATE', wrapText: true, align: 'center' },
    { key: 'buildingTypeName', label: 'BUILDING TYPE', wrapText: true, align: 'center', hideFromDelete: true },
    { key: 'cityName', label: 'CITY', wrapText: true, align: 'center' },
    { key: 'companyName', label: 'COMPANY NAME', wrapText: true, align: 'center' },
    { key: 'projectStatus', label: 'PROJECT STATUS', align: 'center' },
  ];

  projectData: ProjectItem[] = [];
  loading = true;
  error: string | null = null;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // View details modal
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedProject: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  projectStatuses: SelectOption[] = [
    { value: 'R', label: 'OnGoing' },
    { value: 'D', label: 'Dropped' },
    { value: 'C', label: 'Completed' },
  ];

  constructor(
    private projectService: ProjectService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit() {
    this.loadProjects();
    this.loadCompanies();
  }

  getStatusLabel(value: string): string {
    const trimmedValue = value?.trim();
    if (trimmedValue === 'R') return 'ongoing';
    if (trimmedValue === 'D') return 'dropped';
    if (trimmedValue === 'C') return 'completed';
    return trimmedValue || '';
  }

loadCompanies(): void {
  this.projectService.getCompany().subscribe({
    next: (companies) => {
      this.companyOptions = (companies.result || []).map((c: any) => ({
        value: String(c.id),   // ← cast to string
        label: c.companyName,
      }));
    },
    error: (err) => console.error('Error fetching companies', err),
  });
}

  applyFilter(): void {
    this.loadProjects();
  }


  handleRedirect(): void {
    this.router.navigate(['/project-creation']);
  }

  loadProjects() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    const params: any = {};
    if (this.filterCompanyId) params['CompanyId'] = this.filterCompanyId;
    if (this.filterStatus) params['Status'] = this.filterStatus;

    console.log('Loading projects with params:', params);

    this.projectService.getAllProjectsList(params).subscribe({
      next: (response) => {
        const projects = response?.success && response?.result ? response.result : (response || []);

        if (projects && Array.isArray(projects)) {
          this.projectData = projects.map((project: any, index: number) => ({
            ...project,
            projectStatus: this.getStatusLabel(project.projectStatus),
            sno: index + 1,
            startingDate: this.formatDate(project.startingDate),
          }));
        } else {
          this.projectData = [];
        }

        this.loading = false;
        setTimeout(() => this.cdr.detectChanges(), 0);
      },
      error: (err) => {
        const errorMessage = err?.error?.message?.toLowerCase() || '';
        if (err.status === 404 || errorMessage.includes('no data') || errorMessage.includes('no record')) {
          this.projectData = [];
          this.error = null;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        this.error = err?.error?.message || 'Failed to load projects. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';

    try {
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = date.toLocaleString('en-US', { month: 'short' });
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    } catch (e) {
      return dateString;
    }
  }

  navigateToCreate() {
    this.router.navigate(['/project-creation']);
  }

  handleView(row: ProjectItem) {
    if (!row?.id) return;
    this.loadingViewData = true;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();

    this.projectService.getProjectById(row.id).subscribe({
      next: (response: any) => {
        const data = response?.success && response?.result ? response.result : response;
        if (!data) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const project = Array.isArray(data) ? data[0] : data;

        this.selectedProject = project;
        this.prepareViewModalData(project);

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
    this.selectedProject = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }

  prepareViewModalData(project: any): void {
    const orderedFields: { key: string; label: string }[] = [
      { key: 'projectName', label: 'Project Name' },
      { key: 'prefix', label: 'Prefix' },
      { key: 'contactPerson', label: 'Contact Person' },
      { key: 'contactNo', label: 'Contact Number' },
      { key: 'startingDate', label: 'Start Date' },
      { key: 'companyName', label: 'Company Name' },
      { key: 'workTypeName', label: 'Type of Work' },
      { key: 'projectInchargeName', label: 'Project Incharge' },
      { key: 'projectAddress', label: 'Project Address' },
      { key: 'cityName', label: 'City' },
      { key: 'projectStatus', label: 'Project Status' },
    ];

    this.viewModalHeaderFields = orderedFields
      .filter(({ key }) => project[key] !== undefined && project[key] !== '' && project[key] !== null)
      .map(({ key, label }) => ({
        label,
        value: this.formatViewValue(key, project[key]),
        isDate: key === 'startingDate'
      }));
  }

  formatViewValue(key: string, value: any): string {
    if (value === null || value === undefined) return 'N/A';
    if (key === 'startingDate' || key === 'createdDt') {
      return this.formatDateForView(value);
    }
    if (key === 'projectStatus') {
      const status = value?.toString().trim();
      const match = this.projectStatuses.find(s => s.value === status);
      return match ? match.label : status;
    }
    return value?.toString().trim() || '';
  }

  formatDateForView(dateString: string): string {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  }

  handleEdit(row: ProjectItem) {
    console.log('Edit row:', row);
    this.router.navigate(['/project-creation'], {
      queryParams: { id: row.id },
    });
  }
  handleDelete(row: ProjectItem): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.projectService.deleteProject(row.id).subscribe({
      next: (response: any) => {
        if (response?.success) {
          // Success - set status immediately
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';

          // Trigger change detection
          this.cdr.detectChanges();

          // Refresh list after modal auto-closes
          setTimeout(() => {
            this.loadProjects();
          }, 2500);
        } else {
          // Handle API returning success: false
          const errorMsg = response?.message || 'Failed to delete project.';

          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
          this.cdr.detectChanges();

          console.error('Delete failed:', response);
        }
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete project. Please try again.';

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

      const rows = this.projectData.map((row) =>
        this.columns
          .map((col) => {
            const value = row[col.key as keyof ProjectResponse] || '';
            return `"${String(value).replace(/"/g, '""')}"`;
          })
          .join(',')
      );

      const csvContent = [headers, ...rows].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);

      link.setAttribute('href', url);
      link.setAttribute('download', `projects_${new Date().getTime()}.csv`);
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
      const rows = this.projectData.map((row) =>
        this.columns.map((col) => row[col.key as keyof ProjectResponse] || '').join('\t')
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

  handleSearch(term: string) {
    console.log('Search term:', term);
  }

  handleEntriesChange(count: number) {
    console.log('Entries per page:', count);
  }
}
