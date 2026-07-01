import { Component, OnInit, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { BankCreationListService } from './bank-creation-list.service';
import { BankDetail } from './bank-creation-list.interfaces';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import { SmartContainerComponent, SmartContainerConfig } from "../../../../wrappers/container/container";
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ViewModalComponent, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';

@Component({
  selector: 'app-bank-creation-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, ViewModalComponent],
  templateUrl: './bank-creation-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BankCreationList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  // Container Configuration
  containerConfig: SmartContainerConfig = {
   breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Bank Creation List',
    redirectURL: '/bank-creation',
    rightButtonText: 'Add New',
    isListScreen: true, // This is a list screen, no form actions
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'bankName', label: 'BANK NAME' },
    { key: 'accountHolderName', label: 'ACCOUNT HOLDER NAME' },
    { key: 'accountNo', label: 'ACCOUNT NO' },
    // { key: 'AccountHolderName', label: 'ACCOUNT HOLDER NAME' },
    { key: 'brAddress', label: 'BRANCH ADDRESS' },
    { key: 'companyName', label: 'COMPANY NAME' },
    { key: 'ifsccode', label: 'IFSC CODE' },
    { key: 'bankDate', label: 'START DATE' },
    { key: 'accountType', label: 'ACCOUNT TYPE' },
    { key: 'activeStatus', label: 'ACTIVE' },
  ];

  bankData: any[] = [];
  loading: boolean = false;
  error: string | null = null;

  // View Modal State
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedBank: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  // Alert Modal State
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }


  constructor(
    private bankService: BankCreationListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit(): void {
    this.loadBankDetails();
  }

  loadBankDetails(): void {
    this.loading = true;
    this.error = null;

    this.bankService.getAllBankDetails().subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.bankData = response.result.map((bank: BankDetail, index: number) => ({
            ...bank,
            sno: index + 1,
            bankDate: this.formatDate(bank.bankDate),
            activeStatus: bank.active === 'Y' ? 'Active' : 'Inactive',
            accountType: this.getAccountTypeLabel(bank.accountType),
          }));
        } else {
          this.error = 'Invalid response format';
          this.toastService.error('Failed to load bank details');
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading bank details:', err);
        this.error = 'Failed to load bank details';
        this.toastService.error('Error loading bank details');
        this.loading = false;
        this.cdr.detectChanges();
      },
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

  getAccountTypeLabel(accountType: string): string {
    const accountTypes: { [key: string]: string } = {
      SA: 'Savings Account',
      CA: 'Current Account',
      LA: 'Loan Account',
      OD: 'Overdraft Account',
      CC: 'Cash Credit Account',
      SAVINGS: 'Savings Account',
      CURRENT: 'Current Account',
    };
    return accountTypes[accountType] || accountType;
  }

  handleView(row: any): void {
    if (!row?.id) return;
    this.loadingViewData = true;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();

    this.bankService.getBankById(row.id).subscribe({
      next: (response: any) => {
        const data = response?.success && response?.result ? response.result : response;
        if (!data) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const bank = Array.isArray(data) ? data[0] : data;

        this.selectedBank = bank;
        this.prepareViewModalData(bank);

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
    this.selectedBank = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }

  prepareViewModalData(bank: any): void {
    const fieldMapping: { [key: string]: string } = {
      bankName: 'Bank Name',
      bankPrefix: 'Bank Prefix',
      companyName: 'Company Name',
      branchName: 'Branch Name',
      accountNo: 'Account Number',
      accountHolderName: 'Account Holder Name',
      accountType: 'Account Type',
      ifsccode: 'IFSC Code',
      brAddress: 'Branch Address',
      opBalance: 'Opening Balance',
      bankDate: 'Start Date',
    };

    const excludeKeys = ['id', 'bankID', 'companyID', 'createdBy', 'sno', 'active', 'createdDt', 'createdName', 'attachments', 'activeStatus', 'balanceType'];

    this.viewModalHeaderFields = Object.entries(bank)
      .filter(([key, value]) => !excludeKeys.includes(key) && value !== undefined && value !== '')
      .map(([key, value]) => ({
        label: fieldMapping[key] || key,
        value: this.formatViewValue(key, value),
        isCurrency: key === 'opBalance',
        isDate: key === 'bankDate'
      }));
  }

  formatViewValue(key: string, value: any): string {
    if (value === null) {
      return 'N/A';
    }
    if (key === 'bankDate') {
      return value;
    }
    if (key === 'opBalance') {
      return value;
    }
    if (key === 'balanceType') {
      return value?.toString().trim() || '';
    }
    if (key === 'accountType') {
      return this.getAccountTypeLabel(value?.toString().trim());
    }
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

  handleExport(format: string): void {
    console.log('Export as:', format);
    this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  handleEdit(bank: any): void {
    this.router.navigate(['/bank-creation'], {
      queryParams: { id: bank.id },
    });
  }

  handleDelete(bank: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.bankService.deleteBankDetail(bank.id).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadBankDetails();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force change detection
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      },
    });
  }


}
