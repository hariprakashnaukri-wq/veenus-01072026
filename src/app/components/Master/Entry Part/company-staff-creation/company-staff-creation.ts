import {
  Component,
  OnInit,
  ChangeDetectorRef,
  NgZone,
  ViewChild,
  ElementRef,
  HostListener,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormArray,
  AbstractControl,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { CompanyStaffCreationService } from './company-staff-creation.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  Company,
  Designation,
  Department,
  Project,
  City,
} from './company-staff-creation.interfaces';
import { catchError, distinctUntilChanged, forkJoin, of, switchMap } from 'rxjs';
import { CommonValidators, getValidationMessage } from '../../../../services/validation/common-validators';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { CommonApiServices } from '../../../../services/api/common/common-api.services';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
type TabType = 'personal' | 'employment' | 'salary' | 'bank';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

interface BankDetail {
  id?: number;
  bankId: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  accountType?: string;
  branch: string;
  ifsc: string;
  active: boolean;
  employeeid?: number;
  createdBy?: number;
  createdDt?: string;
  attachments?: string;
  passbookImage?: File | null;
  passbookImageUrl?: string;
  passbookImageName?: string;
}

@Component({
  selector: 'app-company-staff-creation',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, FormInputComponent, SmartContainerComponent, ImageModalComponent, ClearConfirmModalComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './company-staff-creation.html',
})


export class CompanyStaffCreation implements OnInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Company Staff Creation',
    redirectURL: '/company-staff-creation-list',
    listRoute: '/company-staff-creation-list',
    rightButtonText: 'List',
    hideCTA: true,
    hideFormContainer: true,
    skipValidation: true
  };

  private readonly TAB_ORDER: ReadonlyArray<TabType> = [
    'personal',
    'employment',
    'salary',
    'bank',
  ];
  maxDate = new Date().toISOString().split('T')[0];

  staffForm!: FormGroup;
  companyStaffForm!: FormGroup;
  updateId: number | null = null;
  // Raw data arrays
  companies: Company[] = [];
  designations: Designation[] = [];
  departments: Department[] = [];
  projects: Project[] = [];
  cities: City[] = [];
  banks: any[] = [];

  // Dropdown Options
  companyOptions: SelectOption[] = [];
  designationOptions: SelectOption[] = [];
  departmentOptions: SelectOption[] = [];
  projectOptions: SelectOption[] = [];
  cityOptions: SelectOption[] = [];
  bankOptions: SelectOption[] = [];
  accountTypeOptions: SelectOption[] = [
    { value: 'CA', label: 'Current Account' },
    { value: 'LA', label: 'Loan Account' },
    { value: 'SA', label: 'Savings Account' },
  ];

  // Add these properties to your component class
  hasUploadedPanDoc: boolean = false;
  uploadedPanDocName: string = '';
  uploadedPanDocSize: number = 0;
  uploadedPanDocFile: File | null = null;
  panDocUrl: string = '';

  hasUploadedAadharDoc: boolean = false;
  uploadedAadharDocName: string = '';
  uploadedAadharDocSize: number = 0;
  uploadedAadharDocFile: File | null = null;
  aadharDocUrl: string = '';


  maritalDropdownOpen = false;
  workingDropdownOpen = false;

  // Document Viewer Properties
  showDocumentViewer: boolean = false;
  documentViewerUrl: string = '';
  documentViewerFileName: string = '';
  documentViewerType: 'pan' | 'aadhar' | 'passbook' | '' = '';
  showPhotoViewer: boolean = false;

  // Passbook Viewer Properties
  showPassbookViewer: boolean = false;
  passbookViewerUrl: string = '';
  passbookViewerFileName: string = '';


  splitupOptions: SelectOption[] = [
    { value: 'A', label: 'AUTOMATIC' },
    { value: 'M', label: 'MANUAL' },
  ];

  maritalStatusOptions: SelectOption[] = [
    { value: 'Y', label: 'MARRIED' },
    { value: 'N', label: 'UNMARRIED' },
  ];

  categoryOptions: SelectOption[] = [
    { value: 'E', label: 'EMPLOYEE' },
    { value: 'L', label: 'LABOUR' },
    { value: 'O', label: 'MANAGEMENT' },
  ];

  workingStatusOptions: SelectOption[] = [
    { value: '', label: '--Select--' },
    { value: 'A', label: 'ACTIVE' },
    { value: 'R', label: 'RESIGNED' },
    { value: 'D', label: 'DISMISSED' },
  ];

  salaryModeOptions: SelectOption[] = [
    { value: 'C', label: 'CREDIT' },
    { value: 'D', label: 'DEBIT' },
  ];

  // State variables
  isEditMode = false;
  isViewMode = false;
  isLoading = false;

  idProofPath = '';
  addressProofPath = '';
  paySlipActive = true;
  formSubmitted = false;

  // Tab state
  activeTab: TabType = 'personal';
  visitedTabs = new Set<TabType>(['personal']);
  validatedTabs = new Set<TabType>();

  tabErrorCounts: Record<TabType, number> = {
    personal: 0,
    employment: 0,
    salary: 0,
    bank: 0,
  };

  // Validation state
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showAlertModal = false;
  alertModalMessage = '';

  // Staff photo upload properties
  uploadedPhotoName: string = '';
  uploadedPhotoSize: number = 0;
  uploadedPhotoFile: File | null = null;
  hasUploadedPhoto = false;
  photoUrl: string = '';

  // ID Proof upload properties
  uploadedIdProofName: string = '';
  uploadedIdProofSize: number = 0;
  uploadedIdProofFile: File | null = null;
  hasUploadedIdProof = false;
  idProofUrl: string = '';

  // Address Proof upload properties
  uploadedAddressProofName: string = '';
  uploadedAddressProofSize: number = 0;
  uploadedAddressProofFile: File | null = null;
  hasUploadedAddressProof = false;
  addressProofUrl: string = '';

  @ViewChild('staffPhotoInput') staffPhotoInput!: ElementRef<HTMLInputElement>;
  @ViewChild('idProofInput') idProofInput!: ElementRef<HTMLInputElement>;
  @ViewChild('addressProofInput') addressProofInput!: ElementRef<HTMLInputElement>;

  get bankRows(): FormArray {
    return this.staffForm.get('bankRows') as FormArray;
  }

  // Helper getters for template
  get bankControls() {
    return this.bankRows.controls;
  }

  get isMarried(): boolean {
    return this.staffForm.get('maritalStatus')?.value === 'Y';
  }

  get isResigned(): boolean {
    const ws = this.staffForm.get('workingStatus')?.value;
    return ws === 'R' || ws === 'D';
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private staffService: CompanyStaffCreationService,
    private successModalService: SuccessModalService,
    private commonAPI: CommonApiServices,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.setupFormSubscriptions();
    this.handleRouteParams();
  }

  private initializeForm(): void {
    this.staffForm = this.companyStaffForm = this.fb.group({
      // Personal Details
      employeeNo: ['', Validators.required],
      employeeCode: ['', Validators.required],
      staffName: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/^[a-zA-Z\s\-\.]*$/)]], // Allow space, hyphen, dot
      dateOfBirth: ['', Validators.required],
      gender: ['', Validators.required],
      maritalStatus: ['', Validators.required],
      dateOfMarriage: [{ value: '', disabled: true }], // Default disabled
      address: [''],
      cityId: ['', Validators.required],
      personalNumber: [''],
      officialNumber: [''],
      emergencyContact: [''],
      email: ['', [Validators.required, CommonValidators.email()]], // Email usually allows hyphen by default in angular validators or CommonValidators, checking below
      bloodGroup: ['', [Validators.pattern(/^[a-zA-Z0-9+\-\s]*$/)]], // Allow +, -
      medicalHistory: [''],
      panNo: ['', [Validators.required, CommonValidators.panNumber()]], // Allow hyphen as requested
      aadharNo: ['', [Validators.required, Validators.pattern(/^[0-9\s\-]*$/)]], // Allow space and hyphen
      // Employment Details
      companyId: ['', Validators.required],
      designationId: ['', Validators.required],
      departmentId: ['', Validators.required],
      projectId: [''],
      dateOfJoining: ['', Validators.required],
      category: ['', Validators.required],
      workingStatus: ['A', Validators.required],
      resignDate: [''],
      referedBy: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9\s\-\.]*$/)]],
      // Salary Details
      grossSalary: ['0.00', [Validators.required, Validators.min(0)]],
      salaryAdvOp: ['0.00', [Validators.required, Validators.min(0)]],
      salaryAdvMode: ['C', Validators.required],
      suspenseAdvOp: ['0.00', [Validators.required, Validators.min(0)]],
      suspenseAdvMode: ['C', Validators.required],
      splitupType: ['', Validators.required],
      basicPay: ['0.00', [Validators.required, Validators.min(0)]],
      hra: ['0.00', [Validators.required, Validators.min(0)]],
      da: ['0.00', [Validators.required, Validators.min(0)]],
      projectAllowance: ['0.00', [Validators.required, Validators.min(0)]],
      phoneAllowance: ['0.00', [Validators.required, Validators.min(0)]],
      mobileAllowances: ['0.00', [Validators.required, Validators.min(0)]],
      medicalAllowance: ['0.00', [Validators.required, Validators.min(0)]],
      eduAllowance: ['0.00', [Validators.required, Validators.min(0)]],
      pfPercentage: [0, [Validators.required, Validators.min(0)]],
      esiPercentage: [0, [Validators.required, Validators.min(0)]],
      casualLeave: [0, [Validators.required, Validators.min(0)]],
      sickLeave: [0, [Validators.required, Validators.min(0)]],
      earnedLeave: [0, [Validators.required, Validators.min(0)]],
      opLeaveBalance: [0, [Validators.required, Validators.min(0)]],
      epfUanNo: ['', Validators.required],
      esiNo: ['', Validators.required],

      // Bank Details
      bankRows: this.fb.array([]),
    });

    // Initialize with one row if empty
    if (this.bankRows.length === 0) {
      this.addRow();
    }

    // Marital Status Change Listener
    const maritalStatusControl = this.staffForm.get('maritalStatus');
    const dateOfMarriageControl = this.staffForm.get('dateOfMarriage');
    if (maritalStatusControl && dateOfMarriageControl) {
      maritalStatusControl.valueChanges.subscribe((status) => {
        // Clear field validation error whenever a value is selected
        if (status) {
          delete this.fieldValidationErrors['maritalStatus'];
          delete this.validationErrors['maritalStatus'];
        }

        if (status === 'Y') { // Married
          dateOfMarriageControl.enable();
          dateOfMarriageControl.setValidators(Validators.required);
        } else { // Unmarried
          dateOfMarriageControl.disable();
          dateOfMarriageControl.setValue('');
          dateOfMarriageControl.clearValidators();
        }
        dateOfMarriageControl.updateValueAndValidity();
      });
    }

    const workingStatusControl = this.staffForm.get('workingStatus');
    const resignDateControl = this.staffForm.get('resignDate');

    if (workingStatusControl && resignDateControl) {
      workingStatusControl.valueChanges.subscribe((status) => {
        if (status !== 'A') {
          resignDateControl.setValidators(Validators.required);
        } else {
          resignDateControl.clearValidators();
          resignDateControl.setValue('');
        }
        resignDateControl.updateValueAndValidity();
      });
    }


  }

  private setupFormSubscriptions(): void {
    this.staffForm.valueChanges.subscribe(() => {
      this.updateTabErrorCounts();
    });

    this.staffForm.statusChanges.subscribe(() => {
      this.updateTabErrorCounts();
    });

    const grossSalaryControl = this.staffForm.get('grossSalary');
    const splitupTypeControl = this.staffForm.get('splitupType');

    // Disable splitupType until gross salary is filled
    splitupTypeControl?.disable({ emitEvent: false });

    if (grossSalaryControl) {
      grossSalaryControl.valueChanges.subscribe((gross) => {
        const grossValue = String(gross || '').replace(/,/g, '');
        const grossAmount = Number(grossValue);
        const hasGross = !isNaN(grossAmount) && grossAmount > 0;

        if (hasGross) {
          splitupTypeControl?.enable({ emitEvent: false });
          // Auto-calculate only if Automatic
          if (this.staffForm.get('splitupType')?.value === 'A') {
            const basicPay = Math.round(grossAmount * 0.50);
            const hra = Math.round(grossAmount * 0.30);
            const da = Math.round(grossAmount * 0.20);
            this.staffForm.patchValue({
              basicPay: this.formatCurrency(basicPay),
              hra: this.formatCurrency(hra),
              da: this.formatCurrency(da)
            }, { emitEvent: false });
          }
        } else {
          splitupTypeControl?.disable({ emitEvent: false });
          this.staffForm.patchValue({
            basicPay: this.formatCurrency(0),
            hra: this.formatCurrency(0),
            da: this.formatCurrency(0)
          }, { emitEvent: false });
        }
      });
    }

    if (splitupTypeControl) {
      splitupTypeControl.valueChanges.subscribe((splitup) => {
        const grossValue = String(this.staffForm.get('grossSalary')?.value || '').replace(/,/g, '');
        const grossAmount = Number(grossValue);
        const hasGross = !isNaN(grossAmount) && grossAmount > 0;

        if (splitup === 'A' && hasGross) {
          const basicPay = Math.round(grossAmount * 0.50);
          const hra = Math.round(grossAmount * 0.30);
          const da = Math.round(grossAmount * 0.20);
          this.staffForm.patchValue({
            basicPay: this.formatCurrency(basicPay),
            hra: this.formatCurrency(hra),
            da: this.formatCurrency(da)
          }, { emitEvent: false });
        } else if (splitup === 'M') {
          this.staffForm.patchValue({
            basicPay: this.formatCurrency(0),
            hra: this.formatCurrency(0),
            da: this.formatCurrency(0)
          }, { emitEvent: false });
        }
      });
    }

    const companyIdControl = this.staffForm.get('companyId');
    if (companyIdControl) {
      companyIdControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          switchMap((companyId) => {
            const id = Number(companyId);
            if (!id) {
              this.staffForm.patchValue({ employeeNo: '' }, { emitEvent: false });
              return of(null);
            }

            // Call API to get auto-generated employee number (works in both create and edit mode)
            return this.staffService
              .getAutoNoBasedOnCompanywise(id, 'EmployeeNo', 'Employee', 'Employee')
              .pipe(catchError(() => of(null)));
          })
        )
        .subscribe((response: any) => {
          if (!response) return;

          const employeeNoControl = this.staffForm.get('employeeNo');
          if (!employeeNoControl) return;

          // Extract employee number from various possible response structures
          const extracted = response?.entryAutoNo ||
            response?.result ||
            response?.response?.value ||
            response?.value ||
            response?.autoNo ||
            response?.data;

          const employeeNo = extracted !== null && extracted !== undefined
            ? String(extracted).trim()
            : '';

          this.ngZone.run(() => {
            employeeNoControl.setValue(employeeNo, { emitEvent: false });
            employeeNoControl.updateValueAndValidity({ emitEvent: false });
            this.clearFieldError('employeeNo');
            this.updateTabErrorCounts();
            this.cdr.detectChanges();
          });
        });
    }
  }

  private handleRouteParams(): void {
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      const mode = params['mode'];
      this.isEditMode = !!id;
      this.isViewMode = mode === 'view';

      if (this.isEditMode && id) {
        this.updateId = Number(id);
        this.visitedTabs = new Set(this.TAB_ORDER);
        // Don't pre-populate validatedTabs - let user interaction trigger validation display
        this.loadDropdownData().then(() => {
          this.fetchEmployeeById(this.updateId!);
        });
      } else {
        this.loadDropdownData();
      }
    });
  }

  private getTabFields(tab: TabType): string[] {
    const fieldMap: Record<TabType, string[]> = {
      personal: [
        'companyId',
        'employeeNo',
        'employeeCode',
        'staffName',
        'dateOfBirth',
        'gender',
        'maritalStatus',
        'address',
        'cityId',
        'personalNumber',
        'officialNumber',
        'emergencyContact',
        'email',
        'bloodGroup',
        'medicalHistory',
        'panNo',
        'aadharNo',
      ],
      employment: [
        'designationId',
        'departmentId',
        'dateOfJoining',
        'category',
        'workingStatus',
        'resignDate',
        'referedBy',
        'epfUanNo',
        'esiNo',
      ],
      salary: [
        'grossSalary',
        'salaryAdvOp',
        'salaryAdvMode',
        'suspenseAdvOp',
        'suspenseAdvMode',
        'splitupType',
        'basicPay',
        'hra',
        'da',
        'projectAllowance',
        'phoneAllowance',
        'mobileAllowances',
        'medicalAllowance',
        'eduAllowance',
        'pfPercentage',
        'esiPercentage',
        'casualLeave',
        'sickLeave',
        'earnedLeave',
        'opLeaveBalance',
      ],
      bank: [],
    };

    return fieldMap[tab];
  }

  private shouldValidateBankTab(): boolean {
    return (
      this.visitedTabs.has('bank') ||
      this.isEditMode ||
      this.staffForm.touched ||
      this.bankRows.controls.some(control => control.dirty || control.touched)
    );
  }

  getTabErrorCount(tab: TabType, forceValidation: boolean = false): number {
    // When forceValidation is true, skip the visitedTabs check
    // This is used when validating the current active tab
    if (!forceValidation && !this.visitedTabs.has(tab) && !this.formSubmitted) {
      return 0;
    }

    let errorCount = 0;

    const tabFields = this.getTabFields(tab);
    tabFields.forEach((fieldName) => {
      const control = this.staffForm.get(fieldName);
      // In edit mode, count all invalid fields for badge display
      // In creation mode, only count touched/dirty fields for progressive disclosure
      if (this.isEditMode) {
        if (control?.invalid) {
          errorCount++;
        }
      } else {
        if (control?.invalid && (control.touched || control.dirty)) {
          errorCount++;
        }
      }
    });

    // Handle conditional validation for dateOfMarriage
    if (tab === 'personal') {
      const maritalStatus = this.staffForm.get('maritalStatus')?.value;
      const dateOfMarriageControl = this.staffForm.get('dateOfMarriage');

      if (this.isEditMode) {
        if (maritalStatus === 'Y' && dateOfMarriageControl?.invalid) {
          errorCount++;
        }
      } else {
        if (maritalStatus === 'Y' && dateOfMarriageControl?.invalid &&
          (forceValidation || dateOfMarriageControl.touched || dateOfMarriageControl.dirty)) {
          errorCount++;
        }
      }
    }

    // Handle conditional validation for resignDate
    // if (tab === 'employment') {
    //   const workingStatus = this.staffForm.get('workingStatus')?.value;
    //   const resignDateControl = this.staffForm.get('resignDate');

    //   if (this.isEditMode) {
    //     if (workingStatus !== 'A' && resignDateControl?.invalid) {
    //       errorCount++;
    //     }
    //   } else {
    //     if (workingStatus !== 'A' && resignDateControl?.invalid &&
    //       (resignDateControl.touched || resignDateControl.dirty)) {
    //       errorCount++;
    //     }
    //   }
    // }

    if (tab === 'bank' && (forceValidation || this.shouldValidateBankTab())) {
      this.bankRows.controls.forEach((control) => {
        if (forceValidation) {
          if (control.invalid) {
            errorCount++;
          }
        } else {
          const group = control as FormGroup;
          const hasVisibleError = Object.keys(group.controls).some((key) => {
            const c = group.get(key);
            return c ? c.invalid && c.touched : false;
          });
          if (hasVisibleError) {
            errorCount++;
          }
        }
      });
    }
    return errorCount;
  }

  hasTabErrors(tab: TabType): boolean {
    return this.getTabErrorCount(tab) > 0;
  }

  isTabValid(tab: TabType): boolean {
    // Get all fields for the tab
    const tabFields = this.getTabFields(tab);

    // Check if all fields in the tab are valid
    for (const fieldName of tabFields) {
      const control = this.staffForm.get(fieldName);

      // If control doesn't exist, skip
      if (!control) continue;

      // If field is invalid (includes required fields that are empty), tab is not valid
      if (control.invalid) {
        return false;
      }
    }

    // For personal tab, conditionally check dateOfMarriage
    if (tab === 'personal') {
      const maritalStatus = this.staffForm.get('maritalStatus')?.value;
      if (maritalStatus === 'Y') {
        const dateOfMarriageControl = this.staffForm.get('dateOfMarriage');
        if (dateOfMarriageControl?.invalid) {
          return false;
        }
      }
    }

    // For bank tab, check bank rows validity
    if (tab === 'bank') {
      return this.bankRows.valid;
    }

    return true;
  }

  canProceedToNext(): boolean {
    // Check if all previous tabs are complete
    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);

    // Check all tabs before the current one
    for (let i = 0; i < currentIndex; i++) {
      const tab = this.TAB_ORDER[i];
      // Get error count for that tab (force validation)
      const errorCount = this.getTabErrorCount(tab, true);
      if (errorCount > 0) {
        return false; // Previous tab has errors
      }
    }

    return true; // All previous tabs are complete
  }

  canTabShowNextButton(tab: TabType): boolean {
    // Check if this tab can show Next button (all its previous tabs are complete)
    const tabIndex = this.TAB_ORDER.indexOf(tab);

    // Check all tabs before this tab
    for (let i = 0; i < tabIndex; i++) {
      const previousTab = this.TAB_ORDER[i];
      // Get error count for that tab (force validation)
      const errorCount = this.getTabErrorCount(previousTab, true);
      if (errorCount > 0) {
        return false; // Previous tab has errors
      }
    }

    return true; // All previous tabs are complete
  }

  updateTabErrorCounts(): void {
    // In edit mode, show error badges for all tabs based on validation state
    // In creation mode, only show error badges on tabs where Next was clicked
    if (this.isEditMode) {
      this.tabErrorCounts = {
        personal: this.getTabErrorCount('personal'),
        employment: this.getTabErrorCount('employment'),
        salary: this.getTabErrorCount('salary'),
        bank: this.getTabErrorCount('bank'),
      };
    } else {
      this.tabErrorCounts = {
        personal: this.validatedTabs.has('personal') && this.canTabShowNextButton('personal') ? this.getTabErrorCount('personal') : 0,
        employment: this.validatedTabs.has('employment') && this.canTabShowNextButton('employment') ? this.getTabErrorCount('employment') : 0,
        salary: this.validatedTabs.has('salary') && this.canTabShowNextButton('salary') ? this.getTabErrorCount('salary') : 0,
        bank: this.validatedTabs.has('bank') && this.canTabShowNextButton('bank') ? this.getTabErrorCount('bank') : 0,
      };
    }
    this.cdr.detectChanges();
  }

  getBankNameById(bankId: string): string {
    const bank = this.banks.find((b) => b.id.toString() === bankId);
    return bank ? bank.bankName : '';
  }


  hasAnyErrors(): boolean {
    return Object.values(this.tabErrorCounts).some((count) => count > 0);
  }

  isFormComplete(): boolean {
    // Check all tabs with force validation to see if form is truly complete
    for (const tab of this.TAB_ORDER) {
      const errorCount = this.getTabErrorCount(tab, true);
      if (errorCount > 0) {
        return false;
      }
    }
    return true;
  }

  getFirstTabWithErrors(): TabType | null {
    for (const tab of this.TAB_ORDER) {
      if (this.hasTabErrors(tab)) {
        return tab;
      }
    }
    return null;
  }

  showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    // Force-mark custom dropdowns as touched (they have no formControlName DOM binding)
    ['maritalStatus', 'workingStatus'].forEach(name => {
      this.staffForm.get(name)?.markAsTouched();
      this.staffForm.get(name)?.markAsDirty();
    });

    // Force-mark resignDate when workingStatus is not Active
    if (this.staffForm.get('workingStatus')?.value !== 'A') {
      this.staffForm.get('resignDate')?.markAsTouched();
      this.staffForm.get('resignDate')?.markAsDirty();
    }

    // Force-mark dateOfMarriage when married
    if (this.staffForm.get('maritalStatus')?.value === 'Y') {
      this.staffForm.get('dateOfMarriage')?.markAsTouched();
      this.staffForm.get('dateOfMarriage')?.markAsDirty();
    }

    Object.keys(this.staffForm.controls).forEach((key) => {
      const control = this.staffForm.get(key);
      if (control?.invalid && (control.touched || control.dirty)) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.staffForm.get(fieldName);
    if (!control?.errors) return '';

    return getValidationMessage(fieldName, control.errors);
  }

  clearFieldError(fieldName: string): void {
    const control = this.staffForm.get(fieldName);

    // Only clear if the field is valid
    if (control && control.valid) {
      delete this.fieldValidationErrors[fieldName];
      delete this.validationErrors[fieldName];
      this.updateTabErrorCounts();
    }
  }

  validateField(fieldName: string): void {
    const control = this.staffForm.get(fieldName);

    if (control) {
      control.markAsTouched();
      control.updateValueAndValidity();

      if (control.invalid) {
        this.fieldValidationErrors[fieldName] = true;
        this.validationErrors[fieldName] = this.getValidationErrorMessage(fieldName);
      } else {
        delete this.fieldValidationErrors[fieldName];
        delete this.validationErrors[fieldName];
      }
      this.updateTabErrorCounts();
    }
  }

  validateCurrentTab(): boolean {
    // Mark current tab as validated (Next button was clicked)
    this.validatedTabs.add(this.activeTab);

    // Mark all fields in current tab as touched
    const tabFields = this.getTabFields(this.activeTab);
    tabFields.forEach((fieldName) => {
      const control = this.staffForm.get(fieldName);
      if (control) {
        control.markAsTouched();
        control.markAsDirty();
      }
    });

    // For personal tab, also mark dateOfMarriage when maritalStatus is Y
    if (this.activeTab === 'personal') {
      const maritalStatus = this.staffForm.get('maritalStatus')?.value;
      if (maritalStatus === 'Y') {
        const dateOfMarriageControl = this.staffForm.get('dateOfMarriage');
        if (dateOfMarriageControl) {
          dateOfMarriageControl.markAsTouched();
          dateOfMarriageControl.markAsDirty();
        }
      }
    }

    if (this.activeTab === 'personal') {
      this.staffForm.get('maritalStatus')?.markAsTouched();
      this.staffForm.get('maritalStatus')?.markAsDirty();
    }

    if (this.activeTab === 'employment') {
      this.staffForm.get('workingStatus')?.markAsTouched();
      this.staffForm.get('workingStatus')?.markAsDirty();
      if (this.isResigned) {
        this.staffForm.get('resignDate')?.markAsTouched();
        this.staffForm.get('resignDate')?.markAsDirty();
      }
    }

    // For bank tab, also validate bank rows
    if (this.activeTab === 'bank') {
      this.markBankRowsTouched();
    }

    // Update error counts for current tab only
    this.updateTabErrorCounts();

    // Check if current tab has errors (force validation to bypass visitedTabs check)
    const errorCount = this.getTabErrorCount(this.activeTab, true);

    if (errorCount > 0) {
      // Show field validation errors
      this.showFieldValidationErrors();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }

    return true;
  }

  nextTab(): void {
    // Validate current tab before proceeding
    if (!this.validateCurrentTab()) {
      return;
    }

    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);
    if (currentIndex < this.TAB_ORDER.length - 1) {
      this.activeTab = this.TAB_ORDER[currentIndex + 1];
      this.visitedTabs.add(this.activeTab);
      this.updateTabErrorCounts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  previousTab(): void {
    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);
    if (currentIndex > 0) {
      this.activeTab = this.TAB_ORDER[currentIndex - 1];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  switchToTab(tab: TabType): void {
    this.activeTab = tab;
    this.visitedTabs.add(tab);

    // In edit mode, mark tab controls as touched to show validation errors immediately
    if (this.isEditMode) {
      const tabFields = this.getTabFields(tab);
      tabFields.forEach((fieldName) => {
        const control = this.staffForm.get(fieldName);
        if (control) {
          control.markAsTouched();
        }
      });

      // Show validation errors in left panel
      this.showFieldValidationErrors();
    }

    this.updateTabErrorCounts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  switchToTabWithValidation(targetTab: TabType): void {
    // If clicking on the same tab, do nothing
    if (targetTab === this.activeTab) {
      return;
    }

    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);
    const targetIndex = this.TAB_ORDER.indexOf(targetTab);

    // If going backwards (to a previous tab), allow it without validation
    if (targetIndex < currentIndex) {
      this.activeTab = targetTab;
      this.updateTabErrorCounts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // If going forward, validate current tab first
    if (targetIndex > currentIndex) {
      if (!this.validateCurrentTab()) {
        // Validation failed, don't switch tabs
        return;
      }
      // Validation passed, switch to target tab
      this.activeTab = targetTab;
      this.visitedTabs.add(targetTab);
      this.updateTabErrorCounts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }


  isFieldInvalid(fieldName: string): boolean {
    const control = this.staffForm.get(fieldName);
    return !!(control?.invalid && control?.touched);
  }


  createBankRow(data?: any): FormGroup {
    return this.fb.group({
      id: [data?.id || 0],
      bankId: [data?.bankId || ''],
      bankName: [data?.bankName || ''],
      accountName: [data?.accountName || ''],
      accountNumber: [data?.accountNumber || ''],
      accountType: [data?.accountType || 'SA'],
      branch: [data?.branch || ''],
      ifsc: [data?.ifsc || ''],
      active: [data?.active || false],
      attachments: [data?.attachments || ''],
      passbookImage: [data?.passbookImage || null], // Keep file data in control
      passbookImageUrl: [data?.passbookImageUrl || ''],
      passbookImageName: [data?.passbookImageName || ''],
    });
  }







  addRow(): void {
    const newRow = this.createBankRow();
    this.bankRows.push(newRow);
  }

  removeRow(index: number): void {
    if (this.bankRows.length <= 1) {
      return;
    }
    this.bankRows.removeAt(index);
    this.updateTabErrorCounts();
  }

  setActive(index: number): void {
    this.bankRows.controls.forEach((control, i) => {
      control.patchValue({ active: i === index });
    });
  }

  onBankSelected(rowGroup: any): void { // rowGroup is AbstractControl
    const bankId = rowGroup.get('bankId')?.value;
    const selectedBank = this.banks.find((b) => b.id.toString() === bankId);
    rowGroup.patchValue({ bankName: selectedBank ? selectedBank.bankName.trim() : '' });
  }

  loadDropdownData(): Promise<void> {
    return new Promise((resolve, reject) => {
      forkJoin({
        companies: this.staffService.getCompanies(),
        designations: this.staffService.getDesignations(),
        departments: this.staffService.getDepartments(),
        projects: this.staffService.getProjects(),
        cities: this.staffService.getCities(),
        banks: this.commonAPI.getBanks(),
      }).subscribe({
        next: ({ companies, designations, departments, projects, cities, banks }) => {
          if (companies.success && Array.isArray(companies.result)) {
            this.companies = companies.result;
            this.companyOptions = this.companies.map((c) => ({
              value: c.id.toString(),
              label: c.companyName,
            }));
          }

          if (designations.success && Array.isArray(designations.result)) {
            this.designations = designations.result;
            this.designationOptions = this.designations.map((d) => ({
              value: d.id.toString(),
              label: d.designationName,
            }));
          }

          if (departments.success && Array.isArray(departments.result)) {
            this.departments = departments.result;
            this.departmentOptions = this.departments.map((d) => ({
              value: d.id.toString(),
              label: d.departmentName,
            }));
          }

          if (projects.success && Array.isArray(projects.result)) {
            this.projects = projects.result;
            this.projectOptions = this.projects.map((p) => ({
              value: p.id.toString(),
              label: p.projectName,
            }));
          }

          if (cities.success && Array.isArray(cities.result)) {
            this.cities = cities.result;
            this.cityOptions = this.cities.map((c) => ({
              value: c.id.toString(),
              label: c.cityName,
            }));
          }

          if (banks.success && Array.isArray(banks.result)) {
            this.banks = banks.result;
            this.bankOptions = this.banks.map((b: any) => ({
              value: b.id.toString(),
              label: (b.bankName || '').trim() || 'Unknown Bank',
            }));
          }

          resolve();
        },
        error: (err) => {
          this.alertModalMessage = 'Failed to load required data';
          this.showAlertModal = true;
          reject(err);
        },
      });
    });
  }

  private extractFileName(url: string): string {
    try {
      return url.split('/').pop()?.split('?')[0] || 'file';
    } catch (e) {
      return 'file';
    }
  }

  formatAadhar(event: any): void {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value;

    // If user is using hyphens as separator, allow digits and hyphens freely
    if (rawValue.includes('-')) {
      let value = rawValue.replace(/[^0-9\-]/g, '');
      const digits = value.replace(/-/g, '');
      if (digits.length > 12) {
        let digitCount = 0;
        let result = '';
        for (const ch of value) {
          if (/\d/.test(ch)) {
            if (digitCount < 12) { result += ch; digitCount++; }
          } else {
            result += ch;
          }
        }
        value = result;
      }
      input.value = value;
      this.staffForm.get('aadharNo')?.setValue(value, { emitEvent: false });
      this.clearFieldError('aadharNo');
      return;
    }

    // Original behavior: auto-format with spaces every 4 digits
    let value = rawValue.replace(/\D/g, '');
    if (value.length > 12) {
      value = value.substring(0, 12);
    }

    let formattedValue = '';
    for (let i = 0; i < value.length; i++) {
      if (i > 0 && i % 4 === 0) {
        formattedValue += ' ';
      }
      formattedValue += value[i];
    }

    input.value = formattedValue;
    this.staffForm.get('aadharNo')?.setValue(formattedValue, { emitEvent: false });
    this.clearFieldError('aadharNo');
  }

  private isImageFile(url: string): boolean {
    if (!url) return false;
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'];
    const lowerUrl = url.toLowerCase();
    return imageExtensions.some(ext => lowerUrl.endsWith(ext));
  }

  fetchEmployeeById(id: number): void {
    this.isLoading = true;

    this.staffService.getEmployeeById(id).subscribe({
      next: (response: any) => {
        let item: any = null;
        if (response.success && response.result) {
          item = response.result;
        } else if (response.success && response.response?.value) {
          item = response.response.value;
        } else if (response.id) {
          item = response;
        }
        if (item) {
          this.updateId = id;

          this.bankRows.clear();

          if (item.employeeBankDetailsLink && Array.isArray(item.employeeBankDetailsLink) && item.employeeBankDetailsLink.length > 0) {
            item.employeeBankDetailsLink.forEach((bank: any, index: number) => {
              this.bankRows.push(this.createBankRow({
                id: bank.id ? Number(bank.id) : 0,
                bankId: bank.bankID ? bank.bankID.toString() : '',
                bankName: this.getBankNameById(bank.bankID ? bank.bankID.toString() : ''),
                accountName: this.safeTrim(bank.accountName),
                accountNumber: this.safeTrim(bank.accountNo),
                accountType: this.safeTrim(bank.accountType),
                branch: this.safeTrim(bank.branchName),
                ifsc: this.safeTrim(bank.ifsccode),
                active: bank.active === 'Y',
                attachments: bank.attachments || '',
                passbookImage: null,
                passbookImageUrl: '',
                passbookImageName: '',
              }));
            });
          } else if (item.bankID) {
            this.bankRows.push(this.createBankRow({
              id: 0,
              bankId: item.bankID.toString(),
              bankName: this.safeTrim(item.bankName),
              accountName: this.safeTrim(item.accountName),
              accountNumber: this.safeTrim(item.accountNo),
              accountType: this.safeTrim(item.accountType) || 'SA',
              branch: this.safeTrim(item.branchName),
              ifsc: this.safeTrim(item.ifsccode),
              active: item.active === 'Y',
              attachments: '',
              passbookImage: null,
              passbookImageUrl: '',
              passbookImageName: '',
            }));
          } else {
            this.addRow();
          }

          requestAnimationFrame(() => {
            // Enable splitupType before patching in edit mode
            this.staffForm.get('splitupType')?.enable({ emitEvent: false });
            this.staffForm.patchValue({
              employeeNo: this.safeTrim(item.employeeNo),
              employeeCode: this.safeTrim(item.employeeCode),
              staffName: this.safeTrim(item.employeeName),
              companyId: item.companyID?.toString() || '',
              designationId: item.designationID?.toString() || '',
              departmentId: item.departmentID?.toString() || '',
              projectId: item.projectID?.toString() || '',
              grossSalary: this.formatCurrency(item.grossSalary || 0),
              dateOfBirth: item.dob ? item.dob.split('T')[0] : '',
              dateOfMarriage:
                item.dom &&
                  !item.dom.startsWith('0001-01-01') &&
                  item.dom !== '-'
                  ? item.dom.split('T')[0]
                  : '',
              gender: this.safeTrim(item.gender) || 'M',
              maritalStatus: this.safeTrim(item.martialStatus) || 'Y',
              dateOfJoining: item.doj ? item.doj.split('T')[0] : '',
              address: this.safeTrim(item.employeeAddress),
              cityId: item.cityID?.toString() || '',
              personalNumber: this.safeTrim(item.contactNo),
              officialNumber: this.safeTrim(item.officialContactNo),
              emergencyContact: this.safeTrim(item.emergencyContactNo),
              email: this.safeTrim(item.email),
              bloodGroup: this.safeTrim(item.bloodGroup),
              medicalHistory: this.safeTrim(item.medicalHistory),
              panNo: this.safeTrim(item.panNo),
              aadharNo: this.formatAadharDisplay(this.safeTrim(item.aadharNo)),
              referedBy: this.safeTrim(item.referedBy),
              salaryAdvOp: this.formatCurrency(item.salOpBalAmt || 0),
              salaryAdvMode: this.safeTrim(item.salOpBalType) || 'C',
              suspenseAdvOp: this.formatCurrency(item.susOpBalAmt || 0),
              suspenseAdvMode: this.safeTrim(item.susOpBalType) || 'C',
              splitupType: this.safeTrim(item.salarySplitupID) || 'A',
              basicPay: this.formatCurrency(item.basicPay || 0),
              hra: this.formatCurrency(item.hra || 0),
              da: this.formatCurrency(item.da || 0),
              projectAllowance: this.formatCurrency(item.projectAllowance || 0),
              phoneAllowance: this.formatCurrency(item.phoneAllowance || 0),
              mobileAllowances: this.formatCurrency(item.mobileAllowance || 0),
              medicalAllowance: this.formatCurrency(item.medicalAllowance || 0),
              eduAllowance: this.formatCurrency(item.eduAllowance || 0),
              pfPercentage: this.formatNumericField(item.pfPer || 0),
              esiPercentage: this.formatNumericField(item.esiPer || 0),
              casualLeave: this.formatNumericField(item.casLeave || 0),
              sickLeave: this.formatNumericField(item.sickLeave || 0),
              earnedLeave: this.formatNumericField(item.earnedLeave || 0),
              opLeaveBalance: this.formatNumericField(item.opLeaveBalance || 0),
              epfUanNo: this.safeTrim(item.epfuanNo),
              esiNo: this.safeTrim(item.esiNo),
              category: item.employeeCategory || 'E',
              workingStatus: this.safeTrim(item.workingStatus) ||
                (item.resdate &&
                  !item.resdate.startsWith('0001-01-01') &&
                  item.resdate !== '-'
                  ? 'R'
                  : 'A'),
              resignDate:
                item.resdate &&
                  !item.resdate.startsWith('0001-01-01') &&
                  item.resdate !== '-'
                  ? item.resdate.split('T')[0]
                  : '',
            });

            // Handle photo upload
            if (item.photoPath && item.photoPath.trim()) {
              this.photoUrl = item.photoPath.trim();
              this.hasUploadedPhoto = true;
              this.uploadedPhotoName = this.extractFileName(item.photoPath) || 'photo.jpg';
            } else {
              this.hasUploadedPhoto = false;
              this.photoUrl = '';
              this.uploadedPhotoName = '';
            }

            // Handle ID proof upload
            if (item.idProofPath && item.idProofPath.trim()) {
              this.idProofPath = item.idProofPath.trim();
              this.hasUploadedIdProof = true;
              this.uploadedIdProofName = this.extractFileName(item.idProofPath) || 'id_proof';
              // Check if it's an image or PDF
              if (this.isImageFile(item.idProofPath)) {
                this.idProofUrl = item.idProofPath.trim();
              } else {
                this.idProofUrl = '';
              }
            } else {
              this.hasUploadedIdProof = false;
              this.idProofUrl = '';
              this.idProofPath = '';
              this.uploadedIdProofName = '';
            }

            // Handle address proof upload
            if (item.addressProofPath && item.addressProofPath.trim()) {
              this.addressProofPath = item.addressProofPath.trim();
              this.hasUploadedAddressProof = true;
              this.uploadedAddressProofName = this.extractFileName(item.addressProofPath) || 'address_proof';
              // Check if it's an image or PDF
              if (this.isImageFile(item.addressProofPath)) {
                this.addressProofUrl = item.addressProofPath.trim();
              } else {
                this.addressProofUrl = '';
              }
            } else {
              this.hasUploadedAddressProof = false;
              this.addressProofUrl = '';
              this.addressProofPath = '';
              this.uploadedAddressProofName = '';
            }

            this.paySlipActive = item.paySlipActive === 1;

            this.cdr.detectChanges();
            // Update tab error counts after data is fully loaded
            this.updateTabErrorCounts();
          });
        }

        this.isLoading = false;
      },
      error: (err) => {
        this.alertModalMessage = 'Failed to load employee data. Please try again.';
        this.showAlertModal = true;
        this.isLoading = false;
      },
    });
  }

  markBankRowsTouched(): void {
    this.visitedTabs.add('bank');
    this.bankRows.markAllAsTouched();
    this.updateTabErrorCounts();
  }

  onPhotoChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    if (!file.type.startsWith('image/')) {
      this.showAlert('Please select a valid image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.showAlert('Image size must be less than 10MB.');
      return;
    }

    this.uploadedPhotoFile = file;
    this.uploadedPhotoName = file.name;
    this.uploadedPhotoSize = Math.round(file.size / 1024);

    const reader = new FileReader();
    reader.onload = () => {
      this.photoUrl = reader.result as string;
      this.hasUploadedPhoto = true;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  removePhoto(): void {
    this.hasUploadedPhoto = false;
    this.photoUrl = '';
    this.uploadedPhotoName = '';
    this.uploadedPhotoSize = 0;
    this.uploadedPhotoFile = null;

    if (this.staffPhotoInput?.nativeElement) {
      this.staffPhotoInput.nativeElement.value = '';
    }
  }

  onIdProofChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      this.showAlert('Please select a valid image or PDF file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.showAlert('File size must be less than 10MB.');
      return;
    }

    this.uploadedIdProofFile = file;
    this.uploadedIdProofName = file.name;
    this.uploadedIdProofSize = Math.round(file.size / 1024);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        this.idProofUrl = reader.result as string;
        this.hasUploadedIdProof = true;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    } else {
      this.idProofUrl = '';
      this.hasUploadedIdProof = true;
      this.cdr.detectChanges();
    }
  }

  removeIdProof(): void {
    this.hasUploadedIdProof = false;
    this.idProofUrl = '';
    this.uploadedIdProofName = '';
    this.uploadedIdProofSize = 0;
    this.uploadedIdProofFile = null;
    this.idProofPath = '';

    if (this.idProofInput?.nativeElement) {
      this.idProofInput.nativeElement.value = '';
    }
  }

  onAddressProofChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      this.showAlert('Please select a valid image or PDF file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.showAlert('File size must be less than 10MB.');
      return;
    }

    this.uploadedAddressProofFile = file;
    this.uploadedAddressProofName = file.name;
    this.uploadedAddressProofSize = Math.round(file.size / 1024);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        this.addressProofUrl = reader.result as string;
        this.hasUploadedAddressProof = true;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    } else {
      this.addressProofUrl = '';
      this.hasUploadedAddressProof = true;
      this.cdr.detectChanges();
    }
  }

  removeAddressProof(): void {
    this.hasUploadedAddressProof = false;
    this.addressProofUrl = '';
    this.uploadedAddressProofName = '';
    this.uploadedAddressProofSize = 0;
    this.uploadedAddressProofFile = null;
    this.addressProofPath = '';

    if (this.addressProofInput?.nativeElement) {
      this.addressProofInput.nativeElement.value = '';
    }
  }

  togglePaySlipActive(): void {
    this.paySlipActive = !this.paySlipActive;
  }

  onWorkingStatusChange(): void {
    const workingStatus = this.staffForm.get('workingStatus')?.value;
    if (workingStatus === 'A') {
      this.staffForm.patchValue({
        resignDate: '',
      });
    }
  }

  // Add these methods to your CompanyStaffCreation class







  blockNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Tab', 'Delete', 'ArrowLeft', 'ArrowRight', '.'];
    const key = event.key;

    if (allowedKeys.includes(key)) {
      return;
    }

    if (key === '.' && (event.target as HTMLInputElement).value.includes('.')) {
      event.preventDefault();
      return;
    }

    if (!/^\d$/.test(key)) {
      event.preventDefault();
    }
  }


  onSave(): void {
    this.formSubmitted = true;
    this.staffForm.markAllAsTouched();
    this.visitedTabs = new Set(this.TAB_ORDER);
    this.validatedTabs = new Set(this.TAB_ORDER);
    this.updateTabErrorCounts();

    const workingStatus = this.staffForm.get('workingStatus')?.value;
    const resignDate = this.staffForm.get('resignDate')?.value;

    if (this.staffForm.invalid || (workingStatus !== 'A' && !resignDate)) {
      this.showFieldValidationErrors();
      const firstErrorTab = this.getFirstTabWithErrors();

      if (firstErrorTab) {
        this.switchToTab(firstErrorTab);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.isLoading = true;
    const formValue = this.staffForm.value;
    const bankRowsValue = this.staffForm.getRawValue().bankRows;

    const bankDetail =
      bankRowsValue.find((bank: any) => bank.active) || bankRowsValue[0] || {};

    let photoPathValue = '';
    if (
      this.photoUrl &&
      !this.photoUrl.includes('./assets/') &&
      !this.photoUrl.includes('default-avatar') &&
      !this.photoUrl.includes('default.jpg')
    ) {
      photoPathValue = this.photoUrl;
    }



    // Determine the employee ID for both main payload and bank details
    const employeeId = (this.isEditMode && this.updateId) ? this.updateId : 0;

    // Prepare employeeBankDetails array
    const employeeBankDetailsLink = bankRowsValue.map((bank: any) => {
      // Check if this is an existing bank row or a new one
      // For existing rows in edit mode, use the existing id
      // For new rows (or when creating new employee), id should be 0
      let bankId = 0;

      if (this.isEditMode && bank.id && bank.id > 0) {
        // Existing bank row in edit mode - use the existing id
        bankId = bank.id;
      } else {
        // New bank row or creating new employee - id should be 0
        bankId = 0;
      }

      return {
        id: bankId, // This will be 0 for new rows, existing id for existing rows in edit mode
        bankID: bank.bankId ? Number(bank.bankId) : 0,
        employeeid: employeeId,
        branchName: this.cleanString(bank.branch) || '-',
        accountNo: this.cleanString(bank.accountNumber) || '-',
        accountName: this.cleanString(bank.accountName) || '-',
        accountType: bank.accountType || 'SA',
        ifsccode: this.cleanString(bank.ifsc) || '-',
        active: bank.active ? 'Y' : 'N',
        createdBy: 1,
        createdDt: new Date().toISOString(),
        attachments: bank.attachments || '',
      };
    });
    const wsLabel = this.workingStatusOptions.find(o => o.value === (formValue.workingStatus || 'A'))?.label || 'ACTIVE';
    const payload = {
      id: employeeId,
      employeeNo: this.cleanString(formValue.employeeNo),
      employeeName: this.cleanString(formValue.staffName),
      employeeCode: this.cleanString(formValue.employeeCode),
      designationID: Number(formValue.designationId) || 0,
      departmentID: Number(formValue.departmentId) || 0,
      companyID: Number(formValue.companyId) || 0,
      projectID: Number(formValue.projectId) || 0,
      dob: formValue.dateOfBirth || '-',
      gender: formValue.gender || 'M',
      martialStatus: formValue.maritalStatus || 'N',
      dom: formValue.dateOfMarriage || '0001-01-01',
      employeeAddress: this.cleanString(formValue.address),
      cityID: Number(formValue.cityId) || 0,
      doj: formValue.dateOfJoining || '-',
      panNo: this.cleanString(formValue.panNo),
      aadharNo: this.cleanString(formValue.aadharNo),
      email: this.cleanString(formValue.email),
      contactNo: this.cleanString(formValue.personalNumber),
      officialContactNo: this.cleanString(formValue.officialNumber),
      emergencyContactNo: this.cleanString(formValue.emergencyContact),
      grossSalary: this.parseNumber(formValue.grossSalary),
      salOpBalAmt: this.parseNumber(formValue.salaryAdvOp),
      salOpBalType: formValue.salaryAdvMode || 'C',
      susOpBalAmt: this.parseNumber(formValue.suspenseAdvOp),
      susOpBalType: formValue.suspenseAdvMode || 'C',
      basicPay: this.parseNumber(formValue.basicPay),
      projectAllowance: this.parseNumber(formValue.projectAllowance),
      phoneAllowance: this.parseNumber(formValue.phoneAllowance),
      medicalAllowance: this.parseNumber(formValue.medicalAllowance),
      eduAllowance: this.parseNumber(formValue.eduAllowance),
      mobileAllowance: this.parseNumber(formValue.mobileAllowances),
      hra: this.parseNumber(formValue.hra),
      da: this.parseNumber(formValue.da),
      pfPer: this.parseNumber(formValue.pfPercentage),
      esiPer: this.parseNumber(formValue.esiPercentage),
      epfuanNo: this.cleanString(formValue.epfUanNo),
      esiNo: this.cleanString(formValue.esiNo),
      casLeave: this.parseNumber(formValue.casualLeave),
      sickLeave: this.parseNumber(formValue.sickLeave),
      earnedLeave: this.parseNumber(formValue.earnedLeave),
      resdate: formValue.resignDate || '0001-01-01',
      medicalHistory: this.cleanString(formValue.medicalHistory),
      bloodGroup: this.cleanString(formValue.bloodGroup),
      paySlipActive: this.paySlipActive ? 1 : 0,
      opLeaveBalance: this.parseNumber(formValue.opLeaveBalance),
      salarySplitupID: formValue.splitupType || 'A',
      referedBy: this.cleanString(formValue.referedBy),
      idProofPath: this.idProofPath || '',
      photoPath: photoPathValue,
      addressProofPath: this.addressProofPath || '',
      bankID: bankDetail.bankId ? Number(bankDetail.bankId) : 0,
      branchName: this.cleanString(bankDetail.branch) || '-',
      accountNo: this.cleanString(bankDetail.accountNumber) || '-',
      accountName: this.cleanString(bankDetail.accountName) || '-',
      ifsccode: this.cleanString(bankDetail.ifsc) || '-',
      bankName: this.cleanString(bankDetail.bankName) || '-',
      employeeCategory: formValue.category || 'E',
      active: formValue.workingStatus === 'A' ? 'Y' : 'N',
      workingStatus: formValue.workingStatus || 'A',
      workingStatusName: wsLabel.charAt(0).toUpperCase() + wsLabel.slice(1).toLowerCase(),
      createdBy: 1,
      createdDt: new Date().toISOString(),
      employeeBankDetailsLink: employeeBankDetailsLink,
    };

    this.staffService.addOrUpdateEmployee(payload).subscribe({
      next: (response: any) => {
        // Check if response.success is false
        if (response.success === false) {
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          this.isLoading = false;
          return;
        }

        // Use backend message directly
        const apiMessage = response?.message || (this.isEditMode
          ? 'Employee Updated Successfully!'
          : 'Employee Created Successfully!');

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Employee List',
            onCTA: () => this.router.navigate(['/company-staff-creation-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/company-staff-creation-list',
          });

          if (!this.isEditMode) this.clearForm();
          this.isLoading = false;
        });
      },
      error: (err: any) => {
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.isLoading = false;
      },
    });
  }


  handleRedirect(): void {
    this.router.navigate(['/company-staff-creation-list']);
  }

  clearForm(): void {
    this.staffForm.reset({
      gender: 'M',
      maritalStatus: 'Y',
      salaryAdvMode: 'C',
      suspenseAdvMode: 'C',
      splitupType: 'A',
      category: 'E',
      workingStatus: 'A',
      grossSalary: '0.00',
      salaryAdvOp: '0.00',
      suspenseAdvOp: '0.00',
      basicPay: '0.00',
      hra: '0.00',
      da: '0.00',
      projectAllowance: '0.00',
      phoneAllowance: '0.00',
      mobileAllowances: '0.00',
      medicalAllowance: '0.00',
      eduAllowance: '0.00',
      pfPercentage: 0,
      esiPercentage: 0,
      casualLeave: 0,
      sickLeave: 0,
      earnedLeave: 0,
      opLeaveBalance: 0,
    });

    // Re-disable splitupType since gross salary is cleared
    this.staffForm.get('splitupType')?.disable({ emitEvent: false });

    this.bankRows.clear();
    this.addRow(); // Add one empty row

    this.paySlipActive = true;

    // Clear photo upload
    this.photoUrl = '';
    this.hasUploadedPhoto = false;
    this.uploadedPhotoName = '';
    this.uploadedPhotoSize = 0;
    this.uploadedPhotoFile = null;

    // Clear ID proof upload
    this.idProofPath = '';
    this.idProofUrl = '';
    this.hasUploadedIdProof = false;
    this.uploadedIdProofName = '';
    this.uploadedIdProofSize = 0;
    this.uploadedIdProofFile = null;

    // Clear address proof upload
    this.addressProofPath = '';
    this.addressProofUrl = '';
    this.hasUploadedAddressProof = false;
    this.uploadedAddressProofName = '';
    this.uploadedAddressProofSize = 0;
    this.uploadedAddressProofFile = null;

    // Clear PAN document upload
    this.uploadedPanDocFile = null;
    this.uploadedPanDocName = '';
    this.uploadedPanDocSize = 0;
    this.hasUploadedPanDoc = false;
    this.panDocUrl = '';

    // Clear Aadhar document upload
    this.uploadedAadharDocFile = null;
    this.uploadedAadharDocName = '';
    this.uploadedAadharDocSize = 0;
    this.hasUploadedAadharDoc = false;
    this.aadharDocUrl = '';

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.tabErrorCounts = { personal: 0, employment: 0, salary: 0, bank: 0 };
    this.activeTab = 'personal';
    this.visitedTabs = new Set(['personal']);
    this.validatedTabs = new Set(); // Reset validated tabs
    this.formSubmitted = false;
  }


  onClear(): void {
    this.clearForm();
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClickMarital(event: Event): void {
    this.maritalDropdownOpen = false;
    this.workingDropdownOpen = false;
  }


  private safeTrim(value: any): string {
    if (value === null || value === undefined) return '';
    return String(value).trim();
  }

  private cleanString(str: string): string {
    return str?.trim().replace(/\s+/g, ' ') || '';
  }

  applyTitleCaseToBank(event: any, control: any): void {
    const input = event.target as HTMLInputElement;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    let value = input.value.replace(/[^a-zA-Z\s]/g, '');
    value = value.split(' ').map((word: string) => word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : word).join(' ');
    input.value = value;
    control?.setValue(value, { emitEvent: false });
    if (start !== null && end !== null) {
      input.setSelectionRange(Math.min(start, value.length), Math.min(end, value.length));
    }
  }


  onPanUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

    if (!validTypes.includes(file.type)) {
      this.showAlert('Please upload only images (JPG, PNG, WebP, AVIF) or PDF files');
      input.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      this.showAlert('File size should be less than 10MB');
      input.value = '';
      return;
    }

    this.uploadedPanDocFile = file;
    this.uploadedPanDocName = file.name;
    this.uploadedPanDocSize = Math.round(file.size / 1024);
    this.hasUploadedPanDoc = true;

    // Generate preview URL for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.ngZone.run(() => {
          this.panDocUrl = e.target.result;
          this.cdr.detectChanges();
        });
      };
      reader.readAsDataURL(file);
    }

    input.value = '';
  }

  removePanDoc(): void {
    this.uploadedPanDocFile = null;
    this.uploadedPanDocName = '';
    this.uploadedPanDocSize = 0;
    this.hasUploadedPanDoc = false;
    this.panDocUrl = '';
  }

  onAadharUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

    if (!validTypes.includes(file.type)) {
      this.showAlert('Please upload only images (JPG, PNG, WebP, AVIF) or PDF files');
      input.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      this.showAlert('File size should be less than 10MB');
      input.value = '';
      return;
    }

    this.uploadedAadharDocFile = file;
    this.uploadedAadharDocName = file.name;
    this.uploadedAadharDocSize = Math.round(file.size / 1024);
    this.hasUploadedAadharDoc = true;

    // Generate preview URL for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.ngZone.run(() => {
          this.aadharDocUrl = e.target.result;
          this.cdr.detectChanges();
        });
      };
      reader.readAsDataURL(file);
    }

    input.value = '';
  }

  removeAadharDoc(): void {
    this.uploadedAadharDocFile = null;
    this.uploadedAadharDocName = '';
    this.uploadedAadharDocSize = 0;
    this.hasUploadedAadharDoc = false;
    this.aadharDocUrl = '';
  }

  // Document Viewer Methods
  viewPanDoc(): void {
    if (this.uploadedPanDocFile) {
      // For newly uploaded file
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.documentViewerUrl = e.target.result;
        this.documentViewerFileName = this.uploadedPanDocName;
        this.documentViewerType = 'pan';
        this.showDocumentViewer = true;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(this.uploadedPanDocFile);
    } else {
      // For existing uploaded document (in edit mode) - would need backend URL
      this.showAlert('No document available to view');
    }
  }

  viewAadharDoc(): void {
    if (this.uploadedAadharDocFile) {
      // For newly uploaded file
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.documentViewerUrl = e.target.result;
        this.documentViewerFileName = this.uploadedAadharDocName;
        this.documentViewerType = 'aadhar';
        this.showDocumentViewer = true;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(this.uploadedAadharDocFile);
    } else {
      // For existing uploaded document (in edit mode) - would need backend URL
      this.showAlert('No document available to view');
    }
  }

  closeDocumentViewer(): void {
    this.showDocumentViewer = false;
    this.documentViewerUrl = '';
    this.documentViewerFileName = '';
    this.documentViewerType = '';
  }

  viewStaffPhoto(): void {
    if (this.hasUploadedPhoto && this.photoUrl) {
      this.showPhotoViewer = true;
      this.cdr.detectChanges();
    } else {
      this.showAlert('No photo available to view');
    }
  }

  closePhotoViewer(): void {
    this.showPhotoViewer = false;
  }

  isDocumentImage(): boolean {
    if (!this.documentViewerUrl) return false;

    // Check if it's a data URL
    if (this.documentViewerUrl.startsWith('data:image/')) {
      return true;
    }

    // Check file extension
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'];
    const lowerUrl = this.documentViewerUrl.toLowerCase();
    return imageExtensions.some(ext => lowerUrl.includes(ext));
  }

  isDocumentPDF(): boolean {
    if (!this.documentViewerUrl) return false;

    // Check if it's a data URL
    if (this.documentViewerUrl.startsWith('data:application/pdf')) {
      return true;
    }

    // Check file extension
    return this.documentViewerUrl.toLowerCase().includes('.pdf');
  }

  getSafeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  // Bank Passbook Image Upload Methods
  onPassbookImageSelect(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

    if (!validTypes.includes(file.type)) {
      this.showAlert('Please upload only images (JPG, PNG, WebP, AVIF) or PDF files');
      input.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      this.showAlert('File size should be less than 10MB');
      input.value = '';
      return;
    }

    const control = this.bankRows.at(index);
    control.patchValue({
      passbookImage: file,
      passbookImageName: file.name
    });

    // Create preview URL for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.ngZone.run(() => {
          control.patchValue({ passbookImageUrl: e.target.result });
          this.cdr.markForCheck();
          this.cdr.detectChanges();
        });
      };
      reader.readAsDataURL(file);
    } else {
      control.patchValue({ passbookImageUrl: '' });
    }

    input.value = '';
  }



  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.clearForm();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }



  removePassbookImage(index: number): void {
    const control = this.bankRows.at(index);
    control.patchValue({
      passbookImage: null,
      passbookImageUrl: '',
      passbookImageName: ''
    });
    this.cdr.detectChanges();
  }

  viewPassbookImage(index: number): void {
    const control = this.bankRows.at(index);
    const value = control.value;
    if (value.passbookImage) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.passbookViewerUrl = e.target.result;
        this.passbookViewerFileName = value.passbookImageName || 'Passbook Image';
        this.showPassbookViewer = true;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(value.passbookImage);
    } else if (value.passbookImageUrl) {
      this.passbookViewerUrl = value.passbookImageUrl;
      this.passbookViewerFileName = value.passbookImageName || 'Passbook Image';
      this.showPassbookViewer = true;
      this.cdr.detectChanges();
    }
  }

  closePassbookViewer(): void {
    this.showPassbookViewer = false;
    this.passbookViewerUrl = '';
    this.passbookViewerFileName = '';
  }

  // Helper for Indian Currency Formatting
  formatCurrency(value: string | number): string {
    if (value === null || value === undefined || value === '') return '0.00';
    // Convert to number, removing invalid chars
    const num = parseFloat(value.toString().replace(/[^0-9.]/g, ''));
    if (isNaN(num)) return '0.00';

    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  }

  onSalaryFieldBlur(fieldName: string): void {
    const control = this.staffForm.get(fieldName);
    if (control) {
      let value = control.value;
      if (!value || value.toString().trim() === '') {
        control.setValue('0', { emitEvent: false });
      } else {
        const num = parseFloat(value.toString().replace(/,/g, ''));
        if (isNaN(num) || num === 0) {
          control.setValue('0.00', { emitEvent: false });
        } else {
          control.setValue(this.formatCurrency(value), { emitEvent: false });
        }
      }
    }
  }

  onDecimalFieldInput(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Remove any non-numeric characters except dot
    value = value.replace(/[^0-9.]/g, '');

    // Prevent multiple dots
    if ((value.match(/\./g) || []).length > 1) {
      value = value.substring(0, value.lastIndexOf('.'));
    }

    // Limit to 2 decimal places
    const parts = value.split('.');
    if (parts.length > 1 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // Update control without emitting event to avoid circular valueChanges (if referenced elsewhere)

    const control = this.staffForm.get(fieldName);
    if (control) {
      control.setValue(value, { emitEvent: true });
    }
  }

  private formatAadharDisplay(value: string): string {
    if (!value) return '';

    const trimmed = value.trim();

    if (trimmed.includes('-')) {
      const digits = trimmed.replace(/-/g, '');
      if (digits.length <= 12) return trimmed;
    }

    if (trimmed.includes(' ')) {
      const digits = trimmed.replace(/\s/g, '');
      if (digits.length === 12) return trimmed;
    }

    const digits = trimmed.replace(/\D/g, '');
    if (digits.length !== 12) return digits;
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
  }


  onSalaryFieldFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    if (!value) return;
    value = value.replace(/,/g, '');
    input.value = value;
  }

  onSalaryZeroClearFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    if (input.readOnly) return;
    let value = input.value;
    if (!value) return;

    value = value.replace(/,/g, '');
    if (value === '0' || value === '0.00') {
      value = '';
    }
    input.value = value;
  }

  private parseNumber(value: any): number {
    if (value === null || value === undefined || value === '') return 0;
    const cleanValue = String(value).replace(/,/g, '');
    const num = Number(cleanValue);
    return isNaN(num) ? 0 : num;
  }


  toggleMaritalDropdown(event: Event): void {
    event.stopPropagation();
    this.maritalDropdownOpen = !this.maritalDropdownOpen;
  }

  selectMaritalOption(value: string): void {
    this.staffForm.get('maritalStatus')?.setValue(value);
    this.staffForm.get('maritalStatus')?.markAsTouched();
    this.maritalDropdownOpen = false;
    this.clearFieldError('maritalStatus');
  }

  getMaritalLabel(): string {
    const value = this.staffForm.get('maritalStatus')?.value;
    if (!value) return '--Select--';
    const found = this.maritalStatusOptions.find(o => o.value === value);
    return found ? found.label.charAt(0).toUpperCase() + found.label.slice(1).toLowerCase() : '--Select--';
  }

  toggleWorkingDropdown(event: Event): void {
    event.stopPropagation();
    this.workingDropdownOpen = !this.workingDropdownOpen;
  }

  selectWorkingOption(value: string): void {
    this.staffForm.get('workingStatus')?.setValue(value);
    this.staffForm.get('workingStatus')?.markAsTouched();
    this.workingDropdownOpen = false;
    this.clearFieldError('workingStatus');
    this.onWorkingStatusChange();
  }

  getWorkingLabel(): string {
    const value = this.staffForm.get('workingStatus')?.value;
    if (!value) return '--Select--';
    const found = this.workingStatusOptions.find(o => o.value === value);
    return found ? found.label.charAt(0).toUpperCase() + found.label.slice(1).toLowerCase() : '--Select--';
  }



  formatNumericField(value: string | number): string {
    if (value === null || value === undefined || value === '') return '0';
    const strValue = String(value).replace(/,/g, '');
    const num = parseFloat(strValue);
    if (isNaN(num)) return '0';
    return num % 1 === 0 ? num.toString() : num.toFixed(2);
  }

  onNumericFieldBlur(controlName: string): void {
    const control = this.staffForm.get(controlName);
    if (control) {
      const raw = String(control.value || '').replace(/,/g, '').trim();
      const num = parseFloat(raw);
      if (!raw || isNaN(num) || num === 0) {
        control.setValue('0', { emitEvent: false });
      } else {
        control.setValue(this.formatNumericField(control.value), { emitEvent: false });
      }
    }
  }

  onPanInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const upper = input.value.toUpperCase();
    input.value = upper;
    this.staffForm.get('panNo')?.setValue(upper, { emitEvent: false });
  }



}


