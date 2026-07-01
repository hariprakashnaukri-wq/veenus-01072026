import { Component, OnInit, ChangeDetectorRef, NgZone, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { FormInputComponent } from '../../../shared/form/form-input/form-input';
import { DataTableComponent, TableColumn } from '../../../shared/form/app-data-table/app-data-table';
import { FinancialYearSettingsService, FinancialYear } from './financial-year-settings.service';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { ViewModalComponent, FirstRowField } from '../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../shared/form/modal/alert-modal/alert-modal';
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-financial-year-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, FormInputComponent, DataTableComponent, SmartContainerComponent, ViewModalComponent, AlertModalComponent, ClearConfirmModalComponent],
  templateUrl: './financial-year-settings.component.html',
  styleUrl: './financial-year-settings.component.css'
})
export class FinancialYearSettingsComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Financial Year Settings',
    redirectURL: '/dashboard',
    listRoute: '/dashboard',
    showRightButton: false,
    skipValidation: true,
    hideCTA: true,


  };

  // Form Data
  financialYear: FinancialYear = {
    accountYear: '',
    startDate: '',
    endDate: '',
    active: 'Y'
  };

  // Table Data
  financialYears: any[] = []; // Using any[] for flexibility

  // UI State
  loading: boolean = true;
  editMode: boolean = false;
  editItemData: FinancialYear | null = null;

  // View Modal State
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedFinancialYear: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  // Alert Modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Validation
  formValidated: boolean = false;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Table Configuration
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'accountYear', label: 'ACCOUNT YEAR' },
    { key: 'startDate', label: 'START DATE' },
    { key: 'endDate', label: 'END DATE' },
    { key: 'active', label: 'STATUS' }
  ];

  constructor(
    private financialYearService: FinancialYearSettingsService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService
  ) { }



  private initializeDefaultDates(): void {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    let startYear: number;
    let endYear: number;


    if (currentMonth <= 3) {
      startYear = currentYear - 1;
      endYear = currentYear;
    } else {
      startYear = currentYear;
      endYear = currentYear + 1;
    }

    this.financialYear.startDate = `${startYear}-04-01`;

    this.financialYear.endDate = `${endYear}-03-31`;

    const shortStart = (startYear % 100).toString().padStart(2, '0');
    const shortEnd = (endYear % 100).toString().padStart(2, '0');
  }

  ngOnInit(): void {
    this.initializeDefaultDates();
    this.fetchFinancialYears();
  }



  // Format date for input field (yyyy-MM-dd)
  private formatDateForInput(date: Date | string): string {
    if (!date) return '';

    const dateObj = typeof date === 'string' ? new Date(date) : date;

    if (isNaN(dateObj.getTime())) {
      return '';
    }

    const year = dateObj.getFullYear();
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const day = dateObj.getDate().toString().padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  fetchFinancialYears(): void {
    this.loading = true;

    // console.log('Fetching financial years...'); // Debug log

    this.financialYearService.getAllFinancialYears().subscribe({
      next: (data: any) => {
        // console.log('API Response Data:', data); // Debug log

        if (Array.isArray(data)) {
          // Format dates for display and add serial number
          this.financialYears = data.map((item: any, index: number) => {
            // console.log('Processing item:', item); // Debug log

            return {
              id: item.id,
              sno: index + 1,
              accountYear: item.accountYear || '',
              startDate: this.formatDateForDisplay(item.startDate),
              endDate: this.formatDateForDisplay(item.endDate),
              active: item.active // Let app-data-table handle the status display
            };
          });

          // console.log('Processed financial years:', this.financialYears); // Debug log
        } else {
          console.error('Expected array but got:', data);
          this.financialYears = [];
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error fetching financial years:', error);
        this.showAlert(error?.error?.message || 'Failed to load financial years. Please try again.');
        this.financialYears = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Helper method to format date for display (dd-MMM-yyyy)
  private formatDateForDisplay(dateString: string): string {
    if (!dateString) return '';

    try {
      const date = new Date(dateString);

      if (isNaN(date.getTime())) {
        return dateString;
      }

      const day = date.getDate().toString().padStart(2, '0');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = monthNames[date.getMonth()];
      const year = date.getFullYear();

      return `${day}-${month}-${year}`;
    } catch (error) {
      console.error('Error formatting date for display:', error);
      return dateString;
    }
  }
  // Validate and format account year input (XX-XX format)
  validateAccountYear(value: string): boolean {
    const pattern = /^\d{2}-\d{2}$/;
    return pattern.test(value);
  }

  onAccountYearInput(event: any): void {
    let value = event.target.value;
    const previousValue = this.financialYear.accountYear;

    // Remove non-digit characters (keep digits only)
    value = value.replace(/[^\d]/g, '');

    // Limit to 4 digits (for XX-XX format)
    if (value.length > 4) {
      value = value.substring(0, 4);
    }

    // Auto-add hyphen after 2 digits
    if (value.length > 2) {
      value = value.substring(0, 2) + '-' + value.substring(2);
    }

    // Update the value
    this.financialYear.accountYear = value;
    event.target.value = value;
  }

  toggleActive(): void {
    this.financialYear.active = this.financialYear.active === 'Y' ? 'N' : 'Y';
  }

  validateForm(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let isValid = true;

    if (!this.financialYear.accountYear?.trim()) {
      this.fieldValidationErrors['accountYear'] = true;
      this.validationErrors['accountYear'] = 'Required';
      isValid = false;
    } else if (!this.validateAccountYear(this.financialYear.accountYear)) {
      this.fieldValidationErrors['accountYear'] = true;
      this.validationErrors['accountYear'] = 'Format must be XX-XX (e.g., 46-56)';
      isValid = false;
    }

    if (!this.financialYear.startDate) {
      this.fieldValidationErrors['startDate'] = true;
      this.validationErrors['startDate'] = 'Required';
      isValid = false;
    }

    if (!this.financialYear.endDate) {
      this.fieldValidationErrors['endDate'] = true;
      this.validationErrors['endDate'] = 'Required';
      isValid = false;
    }

    // Validate date range
    if (this.financialYear.startDate && this.financialYear.endDate) {
      const startDate = new Date(this.financialYear.startDate);
      const endDate = new Date(this.financialYear.endDate);

      if (endDate <= startDate) {
        this.fieldValidationErrors['endDate'] = true;
        this.validationErrors['endDate'] = 'End Date must be after Start Date';
        isValid = false;
      }
    }

    // Auto-clear errors after 5 seconds
    if (!isValid) {
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);
    }

    return isValid;
  }

  saveForm(): void {
    this.formValidated = true;

    if (!this.validateForm()) {
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    // NEW: Prevent multiple active years (optional but recommended)
    if (this.financialYear.active === 'Y') {
      const alreadyActive = this.financialYears.some(
        fy => fy.active === 'Y' && fy.id !== (this.editMode ? this.financialYear.id : null)
      );

      if (alreadyActive) {
        this.showAlert(
          'Another financial year is already active.' +
          'Please deactivate the current active year before activating this one.'
        );
        return;
      }
    }

    this.loading = true;

    // Prepare data for API
    const requestData: FinancialYear = {
      id: this.editMode && this.financialYear.id ? this.financialYear.id : 0,
      accountYear: this.financialYear.accountYear,
      startDate: this.financialYear.startDate,
      endDate: this.financialYear.endDate,
      active: this.financialYear.active,
      createdBy: 1,
      createdDt: new Date().toISOString()
    };

    // console.log('Saving data:', requestData);
    this.financialYearService.addOrUpdateFinancialYear(requestData).subscribe({
      next: (response) => {
        if (response?.success === false) {
          const message = response?.message || response?.result || 'An error occurred while saving.';
          this.ngZone.run(() => {
            this.loading = false;
            this.showAlert(message);
            this.cdr.detectChanges();
          });
          return;
        }
        this.ngZone.run(() => {
          this.successModalService.show({
            title: response?.message || (this.editMode ? 'Financial Year updated successfully!' : 'Financial Year added successfully!'),
            message: response?.message || (this.editMode ? 'Financial Year updated successfully!' : 'Financial Year added successfully!'),
            ctaText: 'Continue',
            onCTA: () => {
              this.clearForm();
            },
            autoHideDuration: 2000,
          });
          this.fetchFinancialYears();
          this.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (error) => {
        const message = error?.error?.message || error?.error?.result || 'Failed to save financial year. Please try again.';
        this.loading = false;
        this.showAlert(message);
        this.cdr.detectChanges();
      }
    });
  }

  handleEdit(row: any): void {
    // console.log('Editing row:', row); // Debug log

    if (!row.id) {
      console.error('No ID found in row:', row);
      this.showAlert('Cannot edit: No ID found');
      return;
    }

    this.loading = true;

    this.financialYearService.getFinancialYearById(row.id).subscribe({
      next: (data) => {
        // console.log('Edit data received:', data); // Debug log

        this.editMode = true;
        this.editItemData = { ...data };
        this.financialYear = {
          id: data.id,
          accountYear: data.accountYear,
          startDate: this.formatDateForInput(data.startDate),
          endDate: this.formatDateForInput(data.endDate),
          active: data.active || 'Y'
        };

        this.loading = false;
        this.cdr.detectChanges();

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      },
      error: (error) => {
        console.error('Error loading financial year:', error);
        this.showAlert(error?.error?.message || 'Failed to load financial year data. Please try again.');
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

    this.financialYearService.getFinancialYearById(row.id).subscribe({
      next: (data: any) => {
        if (!data) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const financialYear = Array.isArray(data) ? data[0] : data;

        this.selectedFinancialYear = financialYear;
        this.prepareViewModalData(financialYear);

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
    this.selectedFinancialYear = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }
  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.onClear();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }
  prepareViewModalData(data: any): void {
    const fieldMapping: { [key: string]: string } = {
      accountYear: 'Account Year',
      startDate: 'Start Date',
      endDate: 'End Date',
      active: 'Active Status'
    };

    const excludeKeys = ['id', 'createdBy', 'createdDt'];

    this.viewModalHeaderFields = Object.entries(data)
      .filter(([key, value]) => !excludeKeys.includes(key) && value !== undefined && value !== '')
      .map(([key, value]) => ({
        label: fieldMapping[key] || key,
        value: this.formatViewValue(key, value),
        isDate: false
      }));
  }

  formatViewValue(key: string, value: any): string {
    if (value === null || value === undefined) return 'N/A';
    if (key === 'active') return value === 'Y' ? 'Active' : 'Inactive';
    if (key === 'startDate' || key === 'endDate') return this.formatDateForDisplay(value);
    return value?.toString().trim() || '';
  }


onDeleteConfirm(item: any): void {
  if (!item?.id) {
    this.showAlert('Cannot delete: No ID found');
    return;
  }

  // Check if active
  if (item.active === 'Y' || item.active?.toUpperCase() === 'Y') {
    // Show alert
    this.showAlert(
      'Active financial year cannot be deleted.' +
      'Please set another financial year as active first.'
    );

    // IMPORTANT: Reset delete modal/state immediately → closes/cancels the confirmation
    this.dataTable.deleteStatus = 'idle';           // or '' or 'idle' — whatever your table uses to hide modal
    this.dataTable.deleteErrorMessage = '';       // clear any message
    this.cdr.detectChanges();                     // force UI update

    return;  // stop here — no API call
  }

  // If not active → proceed with delete
  this.dataTable.deleteStatus = 'deleting';
  this.dataTable.deleteErrorMessage = '';

  this.financialYearService.deleteFinancialYear(item.id).subscribe({
    next: () => {
      this.dataTable.deleteStatus = 'success';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();

      setTimeout(() => {
        this.fetchFinancialYears();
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


  private canDeleteFinancialYear(row: any): boolean {
    const isActive = row.active === 'Y' || row.active?.toUpperCase() === 'Y';

    if (isActive) {
      return false;
    }

    return true;
  }

  cancelEdit(): void {
    this.editMode = false;
    this.editItemData = null;
    this.clearForm();
  }

  clearForm(): void {
    // Reset form and set default dates again
    this.financialYear = {
      accountYear: '',
      startDate: '',
      endDate: '',
      active: 'Y'
    };

    // Re-initialize default dates after clearing
    setTimeout(() => {
      this.initializeDefaultDates();
      this.cdr.detectChanges();
    }, 0);

    this.formValidated = false;
    this.editMode = false;
    this.editItemData = null;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    this.cdr.detectChanges();
  }

  private showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onSave(): void {
    this.saveForm();
  }

  onClear(): void {
    this.clearForm();
  }
}
