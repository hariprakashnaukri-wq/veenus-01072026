import { Component, OnInit, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DataTableComponent, TableColumn } from '../../../shared/form/app-data-table/app-data-table';
import { MailSetupListService, MailSetupResponse } from './mail-setup-list.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { ViewModalComponent, FirstRowField } from '../../../shared/form/modal/view-modal/view-modal';

@Component({
  selector: 'app-mail-setup-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, ViewModalComponent],
  templateUrl: './mail-setup-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class MailSetupList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Container configuration for list page

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Mail Setup List',
    redirectURL: '/mail-setup',
    listRoute: '/mail-setup-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  mailSetupData: MailSetupResponse[] = [];
  loading = true;
  error: string | null = null;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // View Modal State
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedMailSetup: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', align: 'center' },
    { key: 'emailAddress', label: 'MAIL ID', align: 'center' },
    { key: 'smtpServer', label: 'SMTP SERVER', align: 'center' },
    { key: 'smtpPort', label: 'SMTP PORT', align: 'center' },
    { key: 'ccMail', label: 'CC MAIL ID', align: 'center' },
    { key: 'departmentName', label: 'DEPARTMENT', align: 'center' },
    { key: 'activeStatus', label: 'ACTIVE', align: 'center' },
  ];

  constructor(
    private mailSetupService: MailSetupListService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadMailSetup();
  }

  handleRedirect(): void {
    this.router.navigate(['/mail-setup']);
  }

  loadMailSetup() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    this.mailSetupService.getAllMailSetup().subscribe({
      next: (mailSetups: MailSetupResponse[]) => {
        console.log('Mail setups loaded:', mailSetups);
        this.mailSetupData = mailSetups.map((mailSetup, index) => ({
          sno: index + 1,
          ...mailSetup,
          emailAddress: (mailSetup.emailAddress || '').trim(),
          smtpServer: (mailSetup.smtpServer || '').trim(),
          departmentName: (mailSetup.departmentName || '').trim(),
          activeStatus: mailSetup.active ? 'Active' : 'Inactive',
        }));
        this.loading = false;

        // Force change detection after data is loaded
        setTimeout(() => {
          this.cdr.detectChanges();
        }, 0);

        console.log('Loading set to false, data count:', this.mailSetupData.length);
      },
      error: (err) => {
        console.error('Error loading mail setup:', err);
        this.error = err?.error?.message || 'Failed to load mail setup. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  handleView(row: any): void {
    if (!row?.id) return;
    this.loadingViewData = true;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();

    this.mailSetupService.getMailSetupById(row.id).subscribe({
      next: (response: any) => {
        const data = response?.success && response?.result ? response.result : response;
        if (!data) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const mailSetup = Array.isArray(data) ? data[0] : data;

        this.selectedMailSetup = mailSetup;
        this.prepareViewModalData(mailSetup);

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
    this.selectedMailSetup = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }

  prepareViewModalData(mail: any): void {
    const fieldMapping: { [key: string]: string } = {
      emailAddress: 'Email Address',
      smtpServer: 'SMTP Server',
      smtpPort: 'SMTP Port',
      ccMail: 'CC Mail',
      departmentName: 'Department',
      enableSSL: 'Enable SSL'
    };

    const excludeKeys = ['id', 'departmentID', 'createdBy', 'createdDt', 'emailPassword'];

    this.viewModalHeaderFields = Object.entries(mail)
      .filter(([key, value]) => !excludeKeys.includes(key) && value !== undefined && value !== '')
      .map(([key, value]) => ({
        label: fieldMapping[key] || key,
        value: this.formatViewValue(key, value),
        isDate: false
      }));
  }

  formatViewValue(key: string, value: any): string {
    if (value === null || value === undefined) return 'N/A';
    if (key === 'active') return value ? 'Active' : 'Inactive';
    if (key === 'enableSSL') return value ? 'Yes' : 'No';
    return value?.toString().trim() || '';
  }

  handleEdit(mailSetup: MailSetupResponse) {
    console.log('Edit mail setup:', mailSetup);
    // Navigate to edit page with ID
    this.router.navigate(['/mail-setup'], {
      queryParams: { id: mailSetup.id }
    });
  }

  handleDelete(mailSetup: MailSetupResponse) {
    if (!mailSetup.id) {
      this.showAlert('Cannot delete: Invalid mail setup');
      return;
    }

    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.mailSetupService.deleteMailSetup(mailSetup.id).subscribe({
      next: (response: any) => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadMailSetup();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      }
    });
  }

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
