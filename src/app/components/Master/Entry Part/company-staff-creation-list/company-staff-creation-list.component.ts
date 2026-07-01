import { Component, OnInit, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { CompanyStaffCreationListService } from './company-staff-creation-list.service';
import { Employee } from './company-staff-creation-list.interfaces';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ViewModalComponent, FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { SelectOption, FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { StatusToggleComponent } from "../../../../shared/form/status-toggle/status-toggle";
const STATIC_IMAGE = 'assets/Auth/userIcon.avif';

@Component({
  selector: 'app-company-staff-creation-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, FormInputComponent, StatusToggleComponent],
  templateUrl: './company-staff-creation-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CompanyStaffCreationListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Company Staff Creation List',
    redirectURL: '/company-staff-creation',
    listRoute: '/company-staff-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  // Filter state
  filterDesignationId: string = '';
  filterCompanyId: string = '';
  filterDepartmentId: string = '';
  filterActive: boolean = true;

  designationSelectOptions: SelectOption[] = [];
  companySelectOptions: SelectOption[] = [];
  departmentSelectOptions: SelectOption[] = [];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'image', label: 'PHOTO' },
    { key: 'employeeName', label: 'EMPLOYEE NAME' },
    { key: 'employeeNo', label: 'EMPLOYEE NO' },
    { key: 'cityName', label: 'CITY' },
    { key: 'contactNo', label: 'CONTACT NO' },
    { key: 'doj', label: 'DATE OF JOINING' },
    { key: 'bloodGroup', label: 'BLOOD GROUP' },
  ];

  employeeData: any[] = [];
  loading: boolean = false;
  error: string | null = null;

  // Alert Modal State
  showAlertModal = false;
  alertModalMessage = '';

  // Photo Viewer Modal
  showPhotoViewer: boolean = false;
  photoViewerUrl: string = '';
  photoViewerFileName: string = '';

  // View details modal
  showViewModal: boolean = false;
  selectedEmployee: any = null;
  viewModalHeaderFields: FirstRowField[] = [];
  viewModalFirstRowConfig: FirstRowField[] = [];


  // Update the bank details table configuration
  bankDetailsTableConfig: TableConfig = {
    dataKey: 'employeeBankDetailsLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [

      {
        key: 'bankName',
        label: 'Bank Name',
        type: 'text',
        align: 'left',
      },
      {
        key: 'branchName',
        label: 'Branch Name',
        type: 'text',
        align: 'left',
      },
      {
        key: 'accountNo',
        label: 'Account Number',
        type: 'text',
        align: 'left',
      },
      {
        key: 'accountName',
        label: 'Account Holder Name',
        type: 'text',
        align: 'left',
      },
      {
        key: 'accountType',
        label: 'Account Type',
      },
      {
        key: 'ifsccode',
        label: 'IFSC Code',
        type: 'text',
        align: 'left',
      },
      {
        key: 'active',
        label: 'Status',
      },
    ],
  };

  constructor(
    private staffService: CompanyStaffCreationListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private successModalService: SuccessModalService,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.loadFilterOptions();
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;
    this.error = null;

    const params: any = {};
    if (this.filterDesignationId) params['designationId'] = this.filterDesignationId;
    if (this.filterDepartmentId) params['departmentId'] = this.filterDepartmentId;
    if (this.filterCompanyId) params['CompanyId'] = this.filterCompanyId;
    params['status'] = this.filterActive ? 'Y' : 'N';

    this.staffService.getAllEmployees(params).subscribe({
      next: (result) => {
        if (result.success && Array.isArray(result.result)) {
          this.employeeData = result.result.map((employee: Employee, index: number) => ({
            ...employee,
            sno: index + 1,
            doj: this.formatDate(employee.doj),
            image: STATIC_IMAGE,
          }));
        } else {
          this.employeeData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading employees:', err);
        this.employeeData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }


  loadFilterOptions(): void {
    this.staffService.getDesignations().subscribe({
      next: (res: any) => {
        this.designationSelectOptions = (res.result || []).map((d: any) => ({
          value: String(d.id),
          label: d.designationName,
        }));
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error fetching designations', err),
    });

    this.staffService.getCompanies().subscribe({
      next: (res: any) => {
        this.companySelectOptions = (res.result || []).map((c: any) => ({
          value: String(c.id),
          label: c.companyName,
        }));
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error fetching companies', err),
    });

    this.staffService.getDepartments().subscribe({
      next: (res: any) => {
        this.departmentSelectOptions = (res.result || []).map((d: any) => ({
          value: String(d.id),
          label: d.departmentName,
        }));
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error fetching departments', err),
    });
  }

  onDesignationChange(val: any): void { this.filterDesignationId = val; }
  onCompanyChange(val: any): void { this.filterCompanyId = val; }
  onDepartmentChange(val: any): void { this.filterDepartmentId = val; }
  onFilterActiveToggle(): void { this.filterActive = !this.filterActive; }

  applyStaffFilter(): void {
    this.loadEmployees();
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  handleExport(format: string): void {
    console.log('Export as:', format);
    this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  handleRedirect(): void {
    this.router.navigate(['/company-staff-creation']);
  }

  handleView(employee: any): void {
    this.router.navigate(['/company-staff-creation'], {
      queryParams: { id: employee.id, mode: 'view' },
    });
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedEmployee = null;
    this.viewModalHeaderFields = [];
  }


  prepareViewModalData(employee: any): void {
    // Clean summary fields in the top section (like Opening Stock's first row)
    this.viewModalHeaderFields = [
      {
        label: 'Employee No',
        value: employee.employeeNo || 'N/A',
        class: 'font-bold text-lg',
      },
      {
        label: 'Employee Name',
        value: employee.employeeName || 'N/A',
        class: 'font-bold text-lg',
      },
      {
        label: 'Employee Code',
        value: employee.employeeCode || 'N/A',
      },
      {
        label: 'Designation',
        value: employee.designationName || 'N/A',
      },
      {
        label: 'Department',
        value: employee.departmentName || 'N/A',
      },
      {
        label: 'Company',
        value: employee.companyName || 'N/A',
      },
      {
        label: 'Project',
        value: employee.projectName || 'N/A',
      },
      {
        label: 'City',
        value: employee.cityName || 'N/A',
      },
      {
        label: 'Contact No',
        value: employee.contactNo || 'N/A',
      },
      {
        label: 'Official Contact',
        value: employee.officialContactNo || 'N/A',
      },
      {
        label: 'Emergency Contact',
        value: employee.emergencyContactNo || 'N/A',
      },
      {
        label: 'Email',
        value: employee.email || 'N/A',
      },
      {
        label: 'Date of Birth',
        value: this.formatDateForView(employee.dob),
        isDate: true,
      },
      {
        label: 'Date of Joining',
        value: this.formatDateForView(employee.doj),
        isDate: true,
      },
      {
        label: 'Gender',
        value: employee.gender === 'M' ? 'Male' : employee.gender === 'F' ? 'Female' : 'N/A',
      },
      {
        label: 'Marital Status',
        value: employee.martialStatus === 'Y' ? 'Married' : employee.martialStatus === 'N' ? 'Single' : 'N/A',
      },
      {
        label: 'Blood Group',
        value: employee.bloodGroup || 'N/A',
      },
      {
        label: 'PAN No',
        value: employee.panNo || 'N/A',
      },
      {
        label: 'Aadhaar No',
        value: employee.aadharNo || 'N/A',
      },
      {
        label: 'Gross Salary',
        value: employee.grossSalary ?? 0,
        isCurrency: true,
      },
      {
        label: 'Status',
        value: employee.active === 'Y' ? 'Active' : 'Inactive',
        class: employee.active === 'Y' ? 'text-green-600 font-medium' : 'text-red-600 font-medium',
      },
      {
        label: 'Created On',
        value: this.formatDateForView(employee.createdDt),
        isDate: true,
      },

    ];

  }


  isCurrencyField(key: string): boolean {
    const currencyFields = [
      'grossSalary', 'salOpBalAmt', 'susOpBalAmt', 'basicPay',
      'projectAllowance', 'phoneAllowance', 'medicalAllowance',
      'eduAllowance', 'mobileAllowance', 'hra', 'da'
    ];

    return currencyFields.includes(key);
  }

  isDateField(key: string): boolean {
    const dateFields = ['dob', 'dom', 'doj', 'resdate', 'createdDt'];
    return dateFields.includes(key);
  }

  formatViewValue(key: string, value: any): string {
    // Handle null/undefined - show "N/A" instead of filtering out
    if (value === null || value === undefined || value === '') {
      return 'N/A';
    }

    if (this.isDateField(key)) {
      return this.formatDateForView(value);
    }

    if (this.isCurrencyField(key)) {
      return this.formatCurrency(value);
    }

    if (key === 'active') {
      return value === 'Y' ? 'Active' : 'Inactive';
    }

    if (key === 'salOpBalType' || key === 'susOpBalType') {
      if (key === 'salOpBalType') {
        return value === 'C' ? 'Credit' : value === 'D' ? 'Debit' : value;
      }
      return value === 'Y' ? 'Yes' : value === 'N' ? 'No' : value;
    }

    if (key === 'gender') {
      return value === 'M' ? 'Male' : value === 'F' ? 'Female' : value;
    }

    if (key === 'martialStatus') {
      return value === 'Y' ? 'Married' : value === 'N' ? 'Single' : value;
    }

    if (key === 'pfPer' || key === 'esiPer') {
      return `${value}%`;
    }

    // Trim all string values
    return value?.toString().trim() || 'N/A';
  }

  formatDateForView(dateString: string): string {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  }

  formatCurrency(value: number): string {
    if (value === 0 || value === null || value === undefined) return '0.00';
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  handleEdit(employee: any): void {
    this.router.navigate(['/company-staff-creation'], {
      queryParams: { id: employee.id },
    });
  }

  handleDelete(employee: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.staffService.deleteEmployee(employee.id).subscribe({
      next: (response: any) => {
        // Check if response indicates success
        if (response?.success) {
          // Success - set status immediately
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
          this.cdr.detectChanges();

          // Fetch fresh data after modal auto-closes
          setTimeout(() => {
            this.loadEmployees();
          }, 2500);
        } else {
          // Handle API returning success: false
          const errorMsg = response?.message || 'Failed to delete employee.';

          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
          this.cdr.detectChanges();

          console.error('Delete failed:', response);
        }
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete employee. Please try again.';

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

  handleImageClick(event: { imageUrl: string; row: any }): void {
    this.photoViewerUrl = event.imageUrl || STATIC_IMAGE;
    this.photoViewerFileName = event.row.employeeName || 'Staff Photo';
    this.showPhotoViewer = true;
  }

  closePhotoViewer(): void {
    this.showPhotoViewer = false;
    this.photoViewerUrl = '';
    this.photoViewerFileName = '';
  }

  isPhoto(): boolean {
    return !!this.photoViewerUrl;
  }
}
