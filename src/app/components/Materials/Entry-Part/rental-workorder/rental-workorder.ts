import {
  ChangeDetectorRef,
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { TermsAndConditionWoModalComponent } from '../../../../shared/form/modal/terms-and-condition-wo-modal/terms-and-condition-wo-modal';

// ============================================================================
// INTERFACES
// ============================================================================

interface ProjectData {
  id: number;
  projectName: string;
}

interface SiteData {
  id: number;
  siteName: string;
}

interface SupplierData {
  id: number;
  supplierName: string;
}

interface RequestData {
  reqMasId: number;
  reqOrdNo: string;
  reqOrdDate: string;
}

interface POItem {
  id?: number
  sno: number;
  materialId: number;
  materialName: string;
  description: string;
  balQty: number;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
  netAmount: number;
  remarks: string;
  scaleID: number;
  reqMasDetId: number;
  approxDays?: number;
  rateDisplay?: string;
  isRateInvalid?: boolean;
  isQtyInvalid?: boolean;
  isApproxDaysInvalid?: boolean;
  detailId?: number;

}

interface ContactPerson {
  id: number;
  name: string;
  contactNo: string;
}

interface PaymentMode {
  id: number;
  name: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

@Component({
  selector: 'app-rental-workorder',
  templateUrl: './rental-workorder.html',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    PaginationComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
    TermsAndConditionWoModalComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class RentalWorkorder implements OnInit {
  // ============================================================================
  // PROPERTIES - UI State
  // ============================================================================

  private isInitialEditLoad: boolean = false;
  icons = { trash: faTrashAlt };
  activeTab: number = 0;
  tabs = [
    { id: 0, label: 'Order Details', icon: 'fa-file-invoice' },
    { id: 1, label: 'Additional Details', icon: 'fa-calculator' },
    { id: 2, label: 'Terms & Conditions', icon: 'fa-file-contract' },
  ];
  tabErrorCounts: { [key: string]: number } = {
    orderDetails: 0,
    additionalDetails: 0,
    termsConditions: 0,
  };

  // ============================================================================
  // PROPERTIES - Session & Config
  // ============================================================================

  sessionEmpId: number = 1;
  sessionEmpName: string = 'Current User';
  maxDate: string = this.getCurrentDate();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Rental Work Order',
    redirectURL: this.getSuccessRedirectUrl(),
    rightButtonText: 'List',
    hideCTA: true,
    width: 'lg',
  };

  // ============================================================================
  // PROPERTIES - Form
  // ============================================================================

  poForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // ============================================================================
  // PROPERTIES - Dropdown Options
  // ============================================================================

  poTypeOptions: SelectOption[] = [{ value: 'R', label: 'Against Approval' }];
  poModeOptions: SelectOption[] = [
    { value: 'CR', label: 'Credit' },
    { value: 'CA', label: 'Cash' },
  ];
  billingTypeOptions: SelectOption[] = [
    { value: 'C', label: 'Company' },
    { value: 'I', label: 'Client' },
  ];


  projectsLoading: boolean = false;
  originalProjects: ProjectData[] = [];
  projectOptions: SelectOption[] = [];

  sitesLoading: boolean = false;
  originalSites: SiteData[] = [];
  siteOptions: SelectOption[] = [];

  suppliersLoading: boolean = false;
  originalSuppliers: SupplierData[] = [];
  supplierOptions: SelectOption[] = [];

  requestNumbersLoading: boolean = false;
  requestNumberOptions: SelectOption[] = [];

  contactPersonsLoading: boolean = false;
  originalContactPersons: ContactPerson[] = [];
  contactPersonOptions: SelectOption[] = [];

  paymentModesLoading: boolean = false;
  originalPaymentModes: PaymentMode[] = [];
  paymentModeOptions: SelectOption[] = [];
  expandedItems: Set<number> = new Set<number>();

  // ============================================================================
  // PROPERTIES - State Flags
  // ============================================================================

  isEditMode: boolean = false;
  isViewMode: boolean = false;
  isVerifyMode: boolean = false;
  isApproveMode: boolean = false;
  updateId: number | null = null;
  isLoadingEditData: boolean = false;
  isLoaded: boolean = false;
  isSave: boolean = false;
  isEmpty: boolean = false;
  isSaving: boolean = false;
  supId: number = 0;

  // ============================================================================
  // PROPERTIES - Route Parameters
  // ============================================================================

  reqMasId: number = 0;
  typeValue: string = '';
  ProjectIdValue: number = 0;
  siteIdValue: number = 0;
  typeOriginal: string = '';
  materialId: string = '';
  fromPage: string = '';
  private originalFromPage: string = '';

  // ============================================================================
  // PROPERTIES - Alert & Validation
  // ============================================================================

  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  showValidationErrors: boolean = false;
  invalidMaterialNames: Set<string> = new Set();

  // ============================================================================
  // PROPERTIES - Data Collections
  // ============================================================================

  poItems: POItem[] = [];
  paginatedPOItems: POItem[] = [];
  requestList: RequestData[] = [];
  paginatedRequestList: RequestData[] = [];

  // ============================================================================
  // PROPERTIES - Financial Fields
  // ============================================================================

  freightCharges: number = 0;
  labourCharges: number = 0;
  otherCharges: number = 0;
  freightChargesDisplay: string = '0.00';
  labourChargesDisplay: string = '0.00';
  otherChargesDisplay: string = '0.00';
  sGstPercentDisplay: string = '0.00';
  cGstPercentDisplay: string = '0.00';
  iGstPercentDisplay: string = '0.00';
  tdsPercentDisplay: string = '0.00';
  roundOffDisplay: string = '0.00';
  sGstPercent: number = 0;
  sGstAmount: number = 0;
  cGstPercent: number = 0;
  cGstAmount: number = 0;
  iGstPercent: number = 0;
  iGstAmount: number = 0;
  tdsPercent: number = 0;
  tdsAmount: number = 0;
  roundOff: number = 0;
  netAmount: number = 0;
  netSGstAmount: number = 0;
  netCGstAmount: number = 0;
  netIGstAmount: number = 0;
  gstExclusive: boolean = false;
  contactNo: string = '';
  termsOfPayment: string = '';
  remarks: string = '-';
  termsCondition: string = '-';

  // ============================================================================
  // PROPERTIES - Terms & Conditions Modal
  // ============================================================================

  showTermsModal: boolean = false;
  termsLoading: boolean = false;
  termsError: string | null = null;
  allTerms: any[] = [];
  filteredTerms: any[] = [];
  termsSearchText: string = '';
  selectAllTermsChecked: boolean = false;
  selectedTerms: any[] = [];
  showTermsManagementModal: boolean = false;
  preparedByName?: string;

  // ============================================================================
  // PROPERTIES - Supplier Rate Modal
  // ============================================================================

  showSupplierRateModal: boolean = false;
  supplierRateData: any[] = [];
  selectedMaterialName: string = '';
  supplierRateLoading: boolean = false;

  // ============================================================================
  // CONSTRUCTOR
  // ============================================================================

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private http: HttpClient,
    public authService: AuthService,
    private paginationService: PaginationService,
  ) { }

  // ============================================================================
  // LIFECYCLE HOOKS
  // ============================================================================

  ngOnInit(): void {
    this.initializeForm();
    this.showLoader();
    this.fetchSuppliers();
    this.fetchContactPersons();
    this.fetchPaymentModes();

    this.poForm.valueChanges.subscribe(() => {
      this.ngZone.run(() => {
        this.updateTabErrorCounts();
        this.cdr.detectChanges();
      });
    });

    this.route.queryParams.subscribe(params => {
      const snapshotParams = this.route.snapshot.queryParams;
      const state = history.state || {};

      const id = Number(state?.id || state?.data?.id || snapshotParams['id'] || params['id'] || 0);
      const mode = (state?.mode || snapshotParams['mode'] || params['mode'] || '')
        .toLowerCase()
        .trim();

      this.reqMasId = Number(snapshotParams['ReqMasId'] || params['ReqMasId'] || 0);
      this.typeValue = snapshotParams['TypeValue'] || params['TypeValue'] || '';
      this.ProjectIdValue = Number(snapshotParams['ProjectIdValue'] || params['ProjectIdValue'] || 0);
      this.siteIdValue = Number(snapshotParams['SiteIdValue'] || params['SiteIdValue'] || 0);
      this.typeOriginal = snapshotParams['TypeOriginal'] || params['TypeOriginal'] || '';
      this.materialId = snapshotParams['MaterialId'] || params['MaterialId'] || '';

      const fromRaw = params['From'] || params['from'] || state?.from;
      const normalized = (fromRaw || '').trim().toUpperCase();
      if (!this.originalFromPage) {
        this.originalFromPage = normalized;
        this.fromPage = normalized;
        console.log("fromPage :", this.fromPage)
      }

      if (normalized === 'RWO') {
        this.containerConfig = { ...this.containerConfig, showRightButton: false };
      }

      this.isEditMode = (mode === 'edit' || mode === 'verify' || mode === 'approve');
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';


      // With this corrected version:
      if (this.isEditMode || this.isViewMode) {
        this.updateId = id || this.reqMasId;
        if (this.updateId && this.updateId > 0) {
          this.loadEditData(this.updateId);
        } else {
          this.isEditMode = false;
          this.determineCreateMode();
          this.setFieldStates();
        }
      } else {
        this.updateId = null;
        this.isEditMode = false;
        this.determineCreateMode();
        this.setFieldStates();
      }

      this.cdr.detectChanges();

      // console.log("isEditMode :", this.isEditMode);
    });
  }

  ngAfterViewChecked() {
    if ((this.isEditMode || this.isViewMode) && this.poItems.length > 0 && this.paginatedPOItems.length === 0) {
      this.paginationService.updateTotalItems(this.poItems.length);
      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
      this.cdr.detectChanges();
    }
    this.updateTabErrorCounts();
  }

  private resetAndRefreshPagination(): void {
    if (this.poItems.length === 0) return;

    // Use your service's initialize to reset state properly
    this.paginationService.initialize(this.poItems.length, 10);  // resets currentPage=1, recalculates totalPages

    // Force fresh paginated slice
    this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
    this.cdr.detectChanges();
  }


  // ============================================================================
  // FORM INITIALIZATION
  // ============================================================================

  initializeForm(): void {
    this.poForm = this.fb.group({
      orderNo: [{ value: '', disabled: true }],
      orderDate: [this.getCurrentDate(), Validators.required],
      poType: ['R', Validators.required],
      deliveryDate: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      poMode: ['CR', Validators.required],
      billingType: ['C', Validators.required],

      supplierName: ['', Validators.required],
      requestNo: [''],
      contactPerson: ['', Validators.required],
      paymentMode: ['', Validators.required],
      contactNo: ['', [Validators.pattern('^[0-9+ -]{8,15}$')]],
      termsOfPayment: [''],
      tdsPercent: [0, [Validators.min(0), Validators.max(100)]],
      remarks: ['-'],
      termsCondition: ['-'],
    });

    this.poForm.get('projectName')?.valueChanges.subscribe(value => this.onProjectChange(value));
    this.poForm.get('siteName')?.valueChanges.subscribe(value => this.onSiteChange(value));
    this.poForm.get('supplierName')?.valueChanges.subscribe(value => this.onSupplierChange(value));
    this.poForm.get('contactPerson')?.valueChanges.subscribe(value => this.onContactPersonChange(value));

    this.poForm.get('poMode')?.valueChanges.subscribe(value => {
      this.typeValue = value;  // ADD THIS LINE (sync typeValue)
    });
  }

  // ============================================================================
  // TAB NAVIGATION
  // ============================================================================

  selectTab(tabId: number): void {
    this.activeTab = tabId;

    // Preserve pagination when switching tabs
    if (tabId === 0 && this.poItems.length > 0) {
      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
    }

    this.cdr.detectChanges();
  }

  goToNextTab(): void {
    if (this.activeTab === 0) {
      if (!this.validateOrderDetailsTab()) return;
    }

    if (this.activeTab === 1) {
      if (!this.validateAdditionalDetailsTab()) return;
    }

    if (this.activeTab < 2) {
      this.selectTab(this.activeTab + 1);
    }
  }

  goToPreviousTab(): void {
    if (this.activeTab > 0) {
      this.selectTab(this.activeTab - 1);
    }
  }

  canGoNext(): boolean {
    switch (this.activeTab) {
      case 0: return this.isOrderDetailsTabValid();
      case 1: return this.isAdditionalDetailsTabValid();
      case 2: return true;
      default: return false;
    }
  }

  // ============================================================================
  // TAB VALIDATION
  // ============================================================================

  isOrderDetailsTabValid(): boolean {
    const requiredFields = [
      'orderDate', 'poType', 'deliveryDate', 'projectName', 'siteName',
      'poMode', 'billingType', 'supplierName',
    ];

    const formValid = requiredFields.every(field => {
      const control = this.poForm.get(field);
      return control && !control.errors;
    });

    if (!formValid || this.requestList.length === 0) {
      this.cdr.detectChanges();
      return false;
    }

    const itemsValid = this.poItems.every(item =>
      item.qty > 0 && item.rate > 0 && !item.isQtyInvalid
    );

    this.cdr.detectChanges();
    return itemsValid;
  }



  validateOrderDetailsTab(): boolean {
    let isValid = true;
    let errorMessages: string[] = [];

    // Reset errors
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const orderDetailsFields = [
      'orderDate', 'poType', 'deliveryDate', 'projectName', 'siteName',
      'poMode', 'billingType', 'supplierName',
    ];

    orderDetailsFields.forEach(field => {
      const ctrl = this.poForm.get(field);
      if (ctrl?.invalid) {
        ctrl.markAsTouched();
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        errorMessages.push(`${this.getFieldDisplayName(field)} is required`);
        isValid = false;
      }
    });

    if (this.requestList.length === 0) {
      errorMessages.push("Add at least one Request No");
      isValid = false;
    }

    if (this.poItems.length > 0) {
      const invalidQty = this.poItems.filter(item => item.qty <= 0);
      const invalidRate = this.poItems.filter(item => item.rate <= 0);
      const invalidApproxDays = this.poItems.filter(item => !item.approxDays || item.approxDays <= 0);

      invalidQty.forEach(item => item.isQtyInvalid = true);
      invalidRate.forEach(item => item.isRateInvalid = true);
      invalidApproxDays.forEach(item => item.isApproxDaysInvalid = true);

      if (invalidQty.length > 0) {
        errorMessages.push(`Enter valid quantity for all items`);
        isValid = false;
      }
      if (invalidRate.length > 0) {
        errorMessages.push(`Enter valid rate for all items`);
        isValid = false;
      }
      if (invalidApproxDays.length > 0) {
        errorMessages.push(`Enter valid approx days for all items`);
        isValid = false;
      }
    }

    if (errorMessages.length > 0) {
      const alertMessage = errorMessages.join(' • ');
      this.showAlert(alertMessage);
      this.showValidationErrors = true;

      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
      setTimeout(() => this.cdr.detectChanges(), 0);
    }


    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  isAdditionalDetailsTabValid(): boolean {
    const requiredFields = ['contactPerson', 'paymentMode'];
    const fieldsOk = requiredFields.every(f => !this.poForm.get(f)?.invalid);
    const netPositive = this.netAmount > 0;

    this.cdr.detectChanges();
    return fieldsOk && netPositive;
  }

  validateAdditionalDetailsTab(): boolean {
    const additionalDetailsFields = ['contactPerson', 'paymentMode'];
    let isValid = true;
    let errorMessages: string[] = [];

    additionalDetailsFields.forEach(field => {
      const control = this.poForm.get(field);
      if (control && control.invalid) {
        control.markAsTouched();
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        errorMessages.push(`${this.getFieldDisplayName(field)} is required`);
        isValid = false;
      }
    });

    if (this.netAmount <= 0) {
      errorMessages.push("Net Amount must be greater than zero");
      isValid = false;
    }

    if (errorMessages.length > 0) {
      this.showAlert(errorMessages.join('\n'));
    }

    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  isTermsConditionsTabValid(): boolean {
    return true;
  }

  updateTabErrorCounts(): void {
    this.tabErrorCounts['orderDetails'] = 0;

    if (this.requestList.length === 0) {
      this.tabErrorCounts['orderDetails']++;
    }

    if (this.poItems.some(item => item.qty <= 0 || item.rate <= 0)) {
      this.tabErrorCounts['orderDetails']++;
    }

    const orderFields = [
      'orderDate', 'poType', 'deliveryDate', 'projectName', 'siteName',
      'poMode', 'billingType', 'supplierName'
    ];

    orderFields.forEach(field => {
      const ctrl = this.poForm.get(field);
      if (ctrl?.invalid) this.tabErrorCounts['orderDetails']++;
    });

    this.tabErrorCounts['additionalDetails'] = 0;

    ['contactPerson', 'paymentMode'].forEach(field => {
      if (this.poForm.get(field)?.invalid) {
        this.tabErrorCounts['additionalDetails']++;
      }
    });

    if (this.netAmount <= 0) {
      this.tabErrorCounts['additionalDetails']++;
    }

    this.tabErrorCounts['termsConditions'] = 0;
  }

  isTabValid(tabName: string): boolean {
    return this.tabErrorCounts[tabName] === 0;
  }

  private getFieldDisplayName(field: string): string {
    const names: Record<string, string> = {
      orderDate: 'Order Date',
      poType: 'PO Type',
      deliveryDate: 'Delivery Date',
      projectName: 'Project',
      siteName: 'Site',
      poMode: 'PO Mode',
      billingType: 'Billing Type',
      supplierName: 'Supplier',
      contactPerson: 'Contact Person',
      paymentMode: 'Payment Mode',
    };
    return names[field] || field.replace(/([A-Z])/g, ' $1').trim();
  }

  // ============================================================================
  // DATA LOADING - Projects, Sites, Suppliers
  // ============================================================================

  fetchProjects(selectedProjectId: number = 0): Promise<void> {
    return new Promise((resolve, reject) => {
      this.projectsLoading = true;
      const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result)) {
            this.originalProjects = response.result;
            this.projectOptions = response.result.map((project: any) => ({
              value: project.id.toString(),
              label: project.projectName.trim(),
            }));

            if (selectedProjectId !== 0) {
              this.poForm.patchValue({ projectName: selectedProjectId.toString() });
            }
          } else {
            this.projectOptions = [];
          }
          resolve();
        },
        error: (error) => {
          this.projectOptions = [];
          reject(error);
        },
        complete: () => {
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
      });
    });
  }

  fetchSites(projectId: number, selectedSiteId: number = 0): Promise<void> {
    return new Promise((resolve, reject) => {
      this.sitesLoading = true;
      const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;

      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result)) {
            this.originalSites = response.result;
            this.siteOptions = response.result.map((site: any) => ({
              value: site.id.toString(),
              label: site.siteName.trim(),
            }));

            if (selectedSiteId !== 0) {
              this.poForm.patchValue({ siteName: selectedSiteId.toString() });
            }
          } else {
            this.siteOptions = [];
          }
          resolve();
        },
        error: (error) => {
          this.siteOptions = [];
          reject(error);
        },
        complete: () => {
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
      });
    });
  }

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.originalSuppliers = response.result;
          this.supplierOptions = response.result.map((supplier: any) => ({
            value: supplier.id.toString(),
            label: supplier.supplierName.trim(),
          }));
        } else {
          this.supplierOptions = [];
        }
      },
      error: () => {
        this.supplierOptions = [];
      },
      complete: () => {
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchContactPersons(): void {
    this.contactPersonsLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetEmployee`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.originalContactPersons = response.result.map((emp: any) => ({
            id: emp.id,
            name: emp.employeeName?.trim() || 'Unknown',
            contactNo: emp.contactNo || 'N/A'
          }));

          this.contactPersonOptions = response.result.map((emp: any) => ({
            value: emp.id.toString(),
            label: emp.employeeName?.trim() || 'Unknown Employee'
          }));

          const currentUserOption = this.contactPersonOptions.find(
            opt => opt.value === this.sessionEmpId.toString()
          );

          if (currentUserOption) {
            this.poForm.patchValue({ contactPerson: currentUserOption.value });
            const selectedEmp = this.originalContactPersons.find(e => e.id === this.sessionEmpId);
            if (selectedEmp?.contactNo && selectedEmp.contactNo !== 'string') {
              this.contactNo = selectedEmp.contactNo;
            }
          } else {
            if (this.contactPersonOptions.length > 0) {
              this.poForm.patchValue({ contactPerson: this.contactPersonOptions[0].value });
            }
          }

          this.cdr.detectChanges();
        } else {
          this.contactPersonOptions = [];
          this.originalContactPersons = [];
        }
      },
      error: () => {
        this.showAlert('Failed to load contact persons');
        this.contactPersonOptions = [];
        this.originalContactPersons = [];
      },
      complete: () => {
        this.contactPersonsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  fetchPaymentModes(): void {
    this.paymentModesLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetPaymentMode`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.originalPaymentModes = response.result.map((mode: any) => ({
            id: mode.id,
            name: mode.payMode?.trim() || 'Unknown Mode'
          }));

          this.paymentModeOptions = response.result.map((mode: any) => ({
            value: mode.id.toString(),
            label: mode.payMode?.trim() || 'Unknown'
          }));

          if (this.paymentModeOptions.length > 0 && !this.poForm.get('paymentMode')?.value) {
            this.poForm.patchValue({ paymentMode: this.paymentModeOptions[0].value });
          }

          this.cdr.detectChanges();
        } else {
          this.paymentModeOptions = [];
          this.originalPaymentModes = [];
        }
      },
      error: () => {
        this.showAlert('Failed to load payment modes');
        this.paymentModeOptions = [];
        this.originalPaymentModes = [];
      },
      complete: () => {
        this.paymentModesLoading = false;
        this.cdr.detectChanges();
      }
    });
  }


  fetchRequestList(type: string, projectId: number, siteId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      // if (this.isEditMode) {
      //   resolve();
      //   return;
      // }

      this.requestNumbersLoading = true;
      const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetReqNoDropDown?projectId=${projectId}&siteId=${siteId}`;

      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          let requests = [];
          if (response?.success && Array.isArray(response.result)) {
            requests = response.result;
          } else if (Array.isArray(response)) {
            requests = response;
          }

          this.requestNumberOptions = requests.map((req: any) => ({
            value: req.id.toString(),
            label: (req.reqordNo || '').trim(),
            data: req,
          }));

          this.requestNumberOptions.sort((a, b) => a.label.localeCompare(b.label));

          this.cdr.detectChanges();
          resolve();
        },
        error: (error) => {
          this.requestNumberOptions = [];
          this.cdr.detectChanges();
          reject(error);
        },
        complete: () => {
          this.requestNumbersLoading = false;
          this.cdr.detectChanges();
        },
      });
    });
  }


  loadEditData(id: number): void {
    this.isLoadingEditData = true;
    this.showLoader();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetRentalWorkById?id=${id}`;
    const reqUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetReqMasByWoId?WordOrdId=${id}`;

    Promise.all([
      this.http.get<any>(apiUrl).toPromise(),
      this.http.get<any>(reqUrl).toPromise(),
    ]).then(([poResponse, reqResponse]) => {

      if (!poResponse?.success || !poResponse?.result) {
        this.showAlert('Failed to load rental work order data');
        this.hideLoader();
        this.isLoadingEditData = false;
        return;
      }

      const data = poResponse.result;

      // ✅ Set these BEFORE any patchValue calls to prevent subscriber side effects
      this.ProjectIdValue = data.projectID;
      this.siteIdValue = data.siteID;
      this.supId = data.supplierID; // ← Set supId early so onSupplierChange guard works

      // ✅ Populate requestList FIRST before any form patching
      if (reqResponse?.success && Array.isArray(reqResponse.result)) {
        this.requestList = reqResponse.result.map((req: any) => ({
          reqMasId: req.MaterialReqOrdMasid || req.MaterialReqOrdMasId || 0,
          reqOrdNo: (req.ReqOrdNo || '').trim(),
          reqOrdDate: req.req_ord_date || '-',
        }));
        this.updateRequestPagination();
      }

      // ✅ Fetch projects and sites only (NOT fetchRequestList — that triggers onSiteChange)
      Promise.all([
        this.fetchProjects(data.projectID),
        this.fetchSites(data.projectID, data.siteID),
      ]).then(() => {

        // ✅ CRITICAL: Set project, site, supplier with emitEvent:false
        // to prevent onProjectChange / onSiteChange / onSupplierChange from firing
        this.poForm.get('projectName')?.setValue(
          data.projectID?.toString() || '', { emitEvent: false }
        );
        this.poForm.get('siteName')?.setValue(
          data.siteID?.toString() || '', { emitEvent: false }
        );
        this.poForm.get('supplierName')?.setValue(
          data.supplierID?.toString() || '', { emitEvent: false }
        );

        // ✅ Patch remaining fields (none of these have destructive subscribers)
        this.poForm.patchValue({
          orderNo: data.workOrdNo?.trim() || '',
          orderDate: data.workOrdDate,
          poType: 'R',
          deliveryDate: data.deliveryDate,
          poMode: data.purchaseType || 'CR',
          billingType: data.billType || 'C',
          contactPerson: data.contactPerson?.toString() || '',
          paymentMode: data.paymentModId?.toString() || '',
          contactNo: data.contactNo || '',
          remarks: data.remarks || '-',
        });

        // ✅ Financial fields
        this.freightCharges = data.frieghtCharge || 0;
        this.labourCharges = data.labCharge || 0;
        this.otherCharges = data.otherCharges || 0;
        this.sGstPercent = data.sgstPercentage || 0;
        this.sGstAmount = data.sgstAmount || 0;
        this.cGstPercent = data.cgstPercentage || 0;
        this.cGstAmount = data.cgstAmount || 0;
        this.iGstPercent = data.igstPercentage || 0;
        this.iGstAmount = data.igstAmount || 0;
        this.tdsPercent = data.tdsPercentage || 0;
        this.tdsAmount = data.tdsAmount || 0;
        this.roundOff = data.roundOff || 0;
        this.netAmount = data.netAmount || 0;
        this.netSGstAmount = data.netSGSTAmt || 0;
        this.netCGstAmount = data.netCGSTAmt || 0;
        this.netIGstAmount = data.netIGSTAmt || 0;
        this.termsOfPayment = data.payterms || '';
        this.gstExclusive = data.vatType === 'Y';
        this.contactNo = data.contactNo || '';
        this.preparedByName = data.createdName || '';

        // ✅ Display strings
        this.freightChargesDisplay = this.freightCharges.toFixed(2);
        this.labourChargesDisplay = this.labourCharges.toFixed(2);
        this.otherChargesDisplay = this.otherCharges.toFixed(2);
        this.sGstPercentDisplay = this.sGstPercent.toFixed(2);
        this.cGstPercentDisplay = this.cGstPercent.toFixed(2);
        this.iGstPercentDisplay = this.iGstPercent.toFixed(2);
        this.tdsPercentDisplay = this.tdsPercent.toFixed(2);
        this.roundOffDisplay = this.roundOff > 0
          ? '+' + this.roundOff.toFixed(2)
          : this.roundOff < 0
            ? this.roundOff.toFixed(2)
            : '0.00';

        // ✅ Load terms if present
        if (data.termandCondition && data.termandCondition !== '-') {
          const termIds = data.termandCondition
            .split(',')
            .map((id: string) => parseInt(id.trim()))
            .filter((id: number) => !isNaN(id) && id > 0);
          if (termIds.length > 0) {
            this.loadTermsForEdit(termIds);
          }
        }

        // ✅ Load items from saved data — NOT from API reload
        if (data.mMatRenWork && data.mMatRenWork.length > 0) {
          this.loadPOItemsFromEdit(data.mMatRenWork);
        }

        // ✅ Fetch request dropdown options SILENTLY after items loaded
        // Uses plain HTTP — does NOT trigger onSiteChange
        this.fetchRequestList(
          data.purchaseType || 'CR',
          data.projectID,
          data.siteID
        );

        // ✅ Apply field disable states AFTER all values are patched
        this.setFieldStates();

        this.hideLoader();
        this.isLoadingEditData = false; // ← Release guard LAST
        this.triggerUIUpdate();
        this.cdr.detectChanges();

      }).catch((err) => {
        console.error('Failed to load project/site dropdowns:', err);
        this.hideLoader();
        this.isLoadingEditData = false;
        this.showAlert('Failed to load project/site data');
      });

    }).catch((err) => {
      console.error('Failed to load rental work order:', err);
      this.hideLoader();
      this.isLoadingEditData = false;
      this.showAlert('Failed to load rental work order: ' + (err.message || 'Unknown error'));
    });
  }

  fetchScaleNamePromise(materialId: number): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!materialId || materialId === 0) {
        resolve('-');
        return;
      }

      const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;

      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          if (response.success && response.unitName) {
            resolve(response.unitName);
          } else {
            resolve('-');
          }
        },
        error: () => {
          resolve('-');
        }
      });
    });
  }

  getScaleNameForEdit(item: POItem): void {
    if (!item.materialId || item.materialId === 0) {
      item.unit = '-';
      return;
    }

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${item.materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && response.unitName) {
          item.unit = response.unitName;
        } else {
          item.unit = '-';
        }
        this.cdr.detectChanges();
      },
      error: () => {
        item.unit = '-';
        this.cdr.detectChanges();
      }
    });
  }


  loadPOItemsFromEdit(items: any[]): void {
    this.isInitialEditLoad = true;

    // Filter out items with no valid materialID first
    const validItems = items.filter(item =>
      item.materialID && Number(item.materialID) > 0
    );

    const materialMap = new Map<number, POItem>();

    validItems.forEach((item: any) => {
      const materialId = Number(item.materialID);

      if (materialMap.has(materialId)) {
        // Aggregate duplicate materials
        const existing = materialMap.get(materialId)!;
        existing.qty += parseFloat(item.qty || 0);
        existing.balQty += parseFloat(item.qty || 0);
        existing.amount += parseFloat(item.amount || 0);
        existing.netAmount += parseFloat(item.netAmount || 0);
      } else {
        materialMap.set(materialId, {
          sno: materialMap.size + 1,
          id: item.id || 0,
          detailId: item.id || 0,
          materialId,
          materialName: (item.materialName || '').trim() || `Material ${materialId}`,
          description: item.woDescription || '-',
          balQty: parseFloat(item.qty || 0),
          qty: parseFloat(item.qty || 0),
          unit: (item.unitName || item.scaleName || '').trim() || 'Loading...',
          rate: parseFloat(item.rate || 0),
          rateDisplay: parseFloat(item.rate || 0).toFixed(2),
          amount: parseFloat(item.amount || 0),
          netAmount: parseFloat(item.netAmount || 0),
          remarks: item.remarks || '-',
          scaleID: Number(item.scaleID || item.scaleId || 0),
          reqMasDetId: Number(item.materialReqOrdDetid || item.reqdetid || 0),
          approxDays: parseFloat(item.approxDays || 0),
          isQtyInvalid: false,
          isRateInvalid: false,
          isApproxDaysInvalid: false,
        });
      }
    });

    this.poItems = Array.from(materialMap.values());
    this.poItems.forEach((item, idx) => { item.sno = idx + 1; });

    this.calculateTotalsForEditMode();
    this.paginationService.initialize(this.poItems.length, 10);
    this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);

    // Only fetch unit names for items that need it
    this.poItems.forEach(item => {
      if (!item.unit || item.unit === 'Loading...') {
        this.getScaleNameForEdit(item);
      }
    });

    this.isInitialEditLoad = false;
    this.cdr.detectChanges();
  }


  /**
   * Special calculation for edit mode initial load
   * Uses SAVED item values without recalculating them
   */
  calculateTotalsForEditMode(): void {
    // STEP 1: Sum SAVED table row amounts (don't recalculate)
    let itemsTotalNet = 0;
    let itemsSGstTotal = 0;
    let itemsCGstTotal = 0;
    let itemsIGstTotal = 0;

    this.poItems.forEach(item => {
      itemsTotalNet += item.netAmount || 0;

    });

    // STEP 2: Additional charges
    const totalCharges =
      (this.freightCharges || 0) +
      (this.labourCharges || 0) +
      (this.otherCharges || 0);

    // STEP 3: Calculate GST on charges using header percentages
    let headerSGst = 0;
    let headerCGst = 0;
    let headerIGst = 0;

    if (!this.gstExclusive) {
      headerSGst = (totalCharges * (this.sGstPercent || 0)) / 100;
      headerCGst = (totalCharges * (this.cGstPercent || 0)) / 100;
      headerIGst = (totalCharges * (this.iGstPercent || 0)) / 100;
    } else {
      if ((this.sGstPercent || 0) + (this.cGstPercent || 0) === 0 && (this.iGstPercent || 0) > 0) {
        const factor = 1 + (this.iGstPercent || 0) / 100;
        const base = totalCharges / factor;
        headerIGst = totalCharges - base;
      } else {
        const factor = 1 + ((this.sGstPercent || 0) + (this.cGstPercent || 0)) / 100;
        const base = totalCharges / factor;
        const totalGst = totalCharges - base;
        headerSGst = totalGst / 2;
        headerCGst = totalGst / 2;
      }
    }

    // STEP 4: Calculate Net GST
    this.netSGstAmount = itemsSGstTotal + headerSGst;
    this.netCGstAmount = itemsCGstTotal + headerCGst;
    this.netIGstAmount = itemsIGstTotal + headerIGst;

    this.sGstAmount = headerSGst;
    this.cGstAmount = headerCGst;
    this.iGstAmount = headerIGst;

    // STEP 5: Apply discount
    this.tdsAmount = (itemsTotalNet * (this.tdsPercent || 0)) / 100;

    // STEP 6: Calculate Final Net Amount
    const gstOnCharges = headerSGst + headerCGst + headerIGst;
    let subtotal = itemsTotalNet + totalCharges;

    if (!this.gstExclusive) {
      subtotal += gstOnCharges;
    }

    this.netAmount = subtotal - this.tdsAmount + this.roundOff;
  }

  fetchMaterialName(materialId: number, item: POItem): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialById?id=${materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && response?.result) {
          item.materialName = response.result.materialName || `Material ${materialId}`;
          this.cdr.detectChanges();
        } else {
          item.materialName = `Material ${materialId}`;
        }
      },
      error: () => {
        item.materialName = `Material ${materialId}`;
      }
    });
  }

  loadTermsForEdit(termIds: number[]): void {
    const apiUrl = `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionsWo`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.selectedTerms = response.result
            .filter((term: any) => termIds.includes(term.id))
            .map((term: any) => ({
              ...term,
              termsCond: term.termsAndCondition || term.termsCond,
            }));
          this.cdr.detectChanges();
        }
      },
      error: () => { }
    });
  }


  loadDetailsList(supplierId: number = 0): Promise<void> {
    return new Promise((resolve, reject) => {

      let reqIdList = this.requestList
        .map((req) => req.reqMasId)
        .filter(id => id > 0)
        .join(',');

      if (!reqIdList && this.reqMasId) {
        reqIdList = this.reqMasId.toString();
      }

      if (!reqIdList) {
        if (!this.isEditMode || this.isViewMode) {
          this.poItems = [];
        }
        this.updatePagination();
        resolve();
        return;
      }

      const requestCount = reqIdList.split(',').filter(v => v.trim() !== '').length;

      const params = {
        id: this.isEditMode ? (this.updateId || 0) : 0,
        reqMasId: reqIdList,
        siteId: this.siteIdValue || 0,
        supplierId: supplierId || this.supId || 0,
        mid: this.materialId || '0',
        checkload: requestCount > 1 ? 1 : 0
      };

      console.log("RentalWOLoad params:", params);
      console.log("Request IDs:", reqIdList);

      const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/RentalWOLoad`;
      this.http.get<any>(apiUrl, { params }).subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result) && response.result.length > 0) {

            // ✅ FIX: In edit mode, preserve existing detailIds
            const materialMap = new Map<number, POItem>();

            // ✅ CRITICAL: In edit mode, first populate map with existing items to preserve detailId
            if (this.isEditMode && this.poItems.length > 0) {
              this.poItems.forEach(existingItem => {
                materialMap.set(existingItem.materialId, { ...existingItem });
              });
            }

            response.result.forEach((item: any) => {
              const materialId = item.materialid;

              if (materialMap.has(materialId)) {
                const existing = materialMap.get(materialId)!;

                // Update quantities and other fields from API
                existing.balQty = parseFloat(item.balQty || 0);
                existing.qty = parseFloat(item.qty || 0);

                if (item.reqDescription && item.reqDescription !== '-' && item.reqDescription.length > existing.description.length) {
                  existing.description = item.reqDescription;
                }
                if (item.appremarks && item.appremarks !== '-' && !existing.remarks.includes(item.appremarks)) {
                  existing.remarks = existing.remarks === '-' ? item.appremarks : `${existing.remarks}; ${item.appremarks}`;
                }

                // ✅ CRITICAL: Preserve detailId if it exists
                // Don't overwrite it with API data

              } else {
                // New item from API
                materialMap.set(materialId, {
                  sno: materialMap.size + 1,
                  materialId: materialId,
                  materialName: item.materialName,
                  description: item.reqDescription || '-',
                  balQty: parseFloat(item.balQty || 0),
                  qty: parseFloat(item.qty || 0),
                  unit: item.scaleName || 'Loading...',
                  rate: parseFloat(item.rate || 0),
                  rateDisplay: parseFloat(item.rate || 0).toFixed(2),
                  amount: parseFloat(item.amount || 0),
                  netAmount: parseFloat(item.netAmount || 0),
                  remarks: item.appremarks || '-',
                  scaleID: item.scaleId,
                  reqMasDetId: item.reqdetid || 0,
                  approxDays: parseInt(item.approxDays || 0),
                  isQtyInvalid: false,
                  isRateInvalid: false,
                  detailId: 0  // ← New items don't have detailId yet
                });
              }
            });

            // ✅ Replace poItems completely
            this.poItems = Array.from(materialMap.values());
            this.poItems.forEach((item, idx) => { item.sno = idx + 1; });

            this.poItems.forEach(item => {
              if (item.unit === 'Loading...') {
                this.getScaleName(item.materialId);
              }
              if (!this.isEditMode || this.isViewMode) {
                this.calculateAmount(item);
              }
            });

            this.calculateTotals();
            this.updatePagination();
            this.ngZone.run(() => {
              this.cdr.detectChanges();
            });
            resolve();
          } else {
            if (!this.isEditMode || this.isViewMode) {
              this.poItems = [];
            }
            this.updatePagination();
            resolve();
          }
        },
        error: (err) => {
          this.showAlert('Failed to load materials');
          if (!this.isEditMode || this.isViewMode) {
            this.poItems = [];
          }
          this.updatePagination();
          this.cdr.detectChanges();
          reject(err);
        },
      });

      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
      this.resetAndRefreshPagination();
    });
  }

  getScaleName(materialId: number): void {
    if (!materialId || materialId === 0) return;

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && response.unitName) {
          const item = this.poItems.find(i => i.materialId === materialId);
          if (item) {
            item.unit = response.unitName;
            this.ngZone.run(() => {
              this.cdr.detectChanges();
            });
          }
        }
      },
      error: () => {
        const item = this.poItems.find(i => i.materialId === materialId);
        if (item && item.unit === 'Loading...') {
          item.unit = '-';
          this.ngZone.run(() => {
            this.cdr.detectChanges();
          });
        }
      }
    });
  }

  // ============================================================================
  // MODE DETERMINATION
  // ============================================================================
  private setFieldStates(): void {
    if (this.isViewMode) {
      // ✅ CRITICAL: Disable ALL controls in view mode
      Object.keys(this.poForm.controls).forEach((key) => {
        this.poForm.get(key)?.disable({ emitEvent: false });
      });

      // ✅ CRITICAL: Set supId to 0 to disable table inputs
      this.supId = 0;

      this.cdr.detectChanges();
      return;
    }

    // Normal edit/create logic (unchanged)
    if (this.isEditMode || this.reqMasId > 0) {
      this.poForm.get('projectName')?.disable({ emitEvent: false });
      this.poForm.get('siteName')?.disable({ emitEvent: false });
      this.poForm.get('poType')?.disable({ emitEvent: false });
      this.poForm.get('orderDate')?.enable({ emitEvent: false });
    } else {
      // Create mode → enable all editable fields
      this.poForm.get('projectName')?.enable({ emitEvent: false });
      this.poForm.get('siteName')?.enable({ emitEvent: false });
      this.poForm.get('poType')?.enable({ emitEvent: false });
      this.poForm.get('orderDate')?.enable({ emitEvent: false });
    }

    // orderNo is always disabled (auto-generated)
    this.poForm.get('orderNo')?.disable({ emitEvent: false });

    this.cdr.detectChanges();
  }


  isFieldDisabled(fieldName: string): boolean {
    if (this.isViewMode) {
      return true;
    }

    switch (fieldName) {
      case 'orderNo':
        return true;

      case 'orderDate':
        return false;

      case 'projectName':
      case 'siteName':
      case 'poType':
        return this.isEditMode || this.reqMasId > 0;

      default:
        return false;
    }
  }

  onExit(): void {
    this.router.navigate([this.getSuccessRedirectUrl()]);
  }

  determineCreateMode(): void {
    this.showLoader();
    this.generateNextPONo();
    this.poForm.patchValue({
      billingType: 'C',
      poType: 'R',
      poMode: this.typeValue || 'CR',
      orderDate: this.getCurrentDate(),
      deliveryDate: this.getCurrentDate(),
    });

    if (this.reqMasId && this.reqMasId > 0) {
      console.log("Loading create mode with reqMasId:", this.reqMasId);

      this.poForm.get('projectName')?.disable();
      this.poForm.get('siteName')?.disable();
      this.poForm.get('poType')?.disable();

      const reqUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetRequestMas?reqMasID=${this.reqMasId}`;

      Promise.all([
        this.fetchProjects(this.ProjectIdValue),
        this.fetchSites(this.ProjectIdValue, this.siteIdValue),
        this.fetchRequestList(this.typeValue, this.ProjectIdValue, this.siteIdValue),
        this.http.get<any>(reqUrl).toPromise()
      ])
        .then(([_, __, ___, reqResponse]) => {
          console.log("GetRequestMas raw response:", reqResponse);

          if (!reqResponse?.success) {
            console.warn("GetRequestMas returned success=false", reqResponse);
            // Continue anyway - don't block the whole flow
          }

          let requests: any[] = [];

          // Handle both possible response shapes
          if (Array.isArray(reqResponse?.result)) {
            // Classic array response (multiple requests)
            requests = reqResponse.result;
          } else if (reqResponse?.result && typeof reqResponse.result === 'object' && reqResponse.result !== null) {
            // Single object response → wrap it in array
            requests = [reqResponse.result];
          } else {
            console.warn("GetRequestMas - unexpected result format", reqResponse?.result);
          }

          if (requests.length > 0) {
            this.requestList = requests.map((req: any) => ({
              reqMasId: req.id || req.MaterialReqOrdMasid || 0,
              reqOrdNo: (req.reqOrdNo || req.ReqOrdNo || '').trim(),
              reqOrdDate: req.reqOrdDate || req.req_ord_date || '-',
            }));

            console.log("Populated requestList:", this.requestList);
            this.updateRequestPagination();
          } else {
            console.warn("No valid request data found in GetRequestMas response");
            // You might want to show a warning to the user here
            // this.showAlert("No request details found for this reference.");
          }

          // Continue with loading materials even if request list failed
          return this.loadDetailsList(this.supId || 0);
        })
        .then(() => {
          this.hideLoader();
          this.cdr.detectChanges();
        })
        .catch(err => {
          console.error('Failed to load create mode data', err);
          this.hideLoader();
          this.showAlert('Failed to load request details: ' + (err.message || 'Unknown error'));
        });
    } else {
      // No reqMasId → brand new PO
      this.fetchProjects();
      this.clearForm();
      this.hideLoader();
    }
  }


  // Method to toggle item expansion
  toggleItemExpand(item: any): void {
    const itemId = item.materialId ?? item.id;
    if (itemId !== undefined && itemId !== null) {
      if (this.expandedItems.has(itemId)) {
        this.expandedItems.delete(itemId);
      } else {
        this.expandedItems.add(itemId);
      }
    }
  }

  // Method to check if item is expanded
  isItemExpanded(item: any): boolean {
    const itemId = item.materialId ?? item.id;
    if (itemId !== undefined && itemId !== null) {
      return this.expandedItems.has(itemId);
    }
    return false;
  }

  // Optional: Method to expand all items
  expandAllItems(): void {
    this.paginatedPOItems.forEach(item => {
      const itemId = item.materialId ?? item.id;
      if (itemId !== undefined && itemId !== null) {
        this.expandedItems.add(itemId);
      }
    });
  }

  // Optional: Method to collapse all items
  collapseAllItems(): void {
    this.expandedItems.clear();
  }

  bindMaterialReqData(): void {
    this.generateNextPONo();
    this.fetchContactPersons();
    this.fetchPaymentModes();

    this.poForm.get('projectName')?.disable();
    this.poForm.get('siteName')?.disable();
    this.poForm.get('poType')?.disable();

    this.poForm.patchValue({
      billingType: 'C',
      poMode: this.typeValue,
      poType: 'R',
    });

    Promise.all([
      this.fetchProjects(this.ProjectIdValue),
      this.fetchSites(this.ProjectIdValue, this.siteIdValue),
      this.fetchRequestList(this.typeValue, this.ProjectIdValue, this.siteIdValue),
    ])
      .then(() => {
        return this.loadDetailsList(this.supId);
      })
      .then(() => {
        this.hideLoader();
        this.cdr.detectChanges();
      })
      .catch((error) => {
        this.hideLoader();
      });
  }



  generateNextPONo(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=${this.ProjectIdValue || 0}&fieldName=WorkOrdNo&tableName=MaterialRentalWorkOrdMas&formName=MaterialRentalWorkOrder`;

    this.http.get<any>(apiUrl).subscribe({
      next: (poNo) => {
        this.ngZone.run(() => {
          this.poForm.patchValue({ orderNo: poNo.entryAutoNo });
          this.cdr.detectChanges();
        });
      },
      error: () => { }
    });
  }

  // ============================================================================
  // REQUEST MANAGEMENT
  // ============================================================================


  onAddRequest(): void {
    const selectedValue = this.poForm.get('requestNo')?.value;

    if (!selectedValue) {
      this.showAlert('Select Request No..');
      return;
    }

    const selectedId = parseInt(selectedValue, 10);

    if (this.requestList.some((req) => req.reqMasId === selectedId)) {
      this.showAlert('Request No Already Exist...!');
      this.poForm.patchValue({ requestNo: '' });
      return;
    }

    const selectedOption = this.requestNumberOptions.find((opt) => opt.value === selectedValue);
    if (!selectedOption || !selectedOption.data) {
      this.showAlert('Request data not found');
      return;
    }

    const req = selectedOption.data as any;

    this.requestList.push({
      reqMasId: req.id,
      reqOrdNo: (req.reqordNo || '').trim(),
      reqOrdDate: this.formatDate(req.reqOrdDate),
    });

    this.updateRequestPagination();
    this.poForm.patchValue({ requestNo: '' });

    // FIX: Always reload materials with ALL request IDs
    this.loadDetailsList(this.supId).then(() => {
      this.triggerUIUpdate();
    });

    this.cdr.detectChanges();
  }

  // removeRequest(index: number): void {
  //   // console.log("removeRequest called - poItems length BEFORE:", this.poItems.length);

  //   if (this.requestList.length <= 1) {
  //     this.showAlert('At least one Request No is required.');
  //     return;
  //   }

  //   const removedReqId = this.requestList[index].reqMasId;

  //   if (this.isEditMode) {
  //     // In edit mode: only remove from requestList, do NOT touch poItems
  //     this.showAlert(
  //       'Request removed from list. Associated PO items remain unchanged in edit mode.'
  //     );
  //   } else {
  //     // In create mode: safe to filter poItems (as before)
  //     this.poItems = this.poItems.filter(item => item.reqMasDetId !== removedReqId);
  //     this.poItems.forEach((item, idx) => item.sno = idx + 1);
  //   }

  //   // Common cleanup
  //   this.requestList.splice(index, 1);
  //   this.updateRequestPagination();
  //   this.calculateTotals();
  //   this.updatePagination();
  //   this.triggerUIUpdate();

  //   // console.log("removeRequest finished - poItems length AFTER:", this.poItems.length);
  // }

  removeRequest(index: number): void {
    if (this.requestList.length <= 1) {
      this.showAlert('At least one Request No is required.');
      return;
    }

    const removedReq = this.requestList[index];
    const removedReqOrdNo = removedReq.reqOrdNo;

    // Remove the request from the list
    this.requestList.splice(index, 1);
    this.updateRequestPagination();

    // Show immediate feedback
    this.showAlert(`Removing request ${removedReqOrdNo} and refreshing items...`);

    // Always reload fresh data from API using remaining requests
    const beforeLength = this.poItems.length;

    this.loadDetailsList(this.supId || 0)
      .then(() => {
        const afterLength = this.poItems.length;
        const removedCount = beforeLength - afterLength;

        let message = `Request ${removedReqOrdNo} removed.`;
        if (removedCount > 0) {
          message += ` ${removedCount} item(s) also removed/updated.`;
        } else {
          message += ` No items were affected (may already be zero pending).`;
        }

        this.showAlert(message);

        // Refresh UI completely
        this.resetAndRefreshPagination();
        this.calculateTotals();
        this.updateTabErrorCounts();
        this.triggerUIUpdate();
      })
      .catch(err => {
        console.error("Refresh after remove failed", err);
        this.showAlert("Failed to refresh items after removing request. Please try again.");
      });
  }


  // ============================================================================
  // CALCULATIONS
  // ============================================================================

  onTableNumericInput(event: Event, item: POItem, field: 'qty' | 'rate' | 'approxDays'): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;

    if (field === 'approxDays') {
      item.approxDays = val;
      item.isApproxDaysInvalid = val <= 0;
    } else if (field === 'qty') {
      item.qty = val;
      item.isQtyInvalid = val <= 0 || val > item.balQty;
    } else if (field === 'rate') {
      item.rate = val;
      item.isRateInvalid = val <= 0;
    }

    this.calculateAmount(item);       // ← this will now include approxDays
    this.calculateTotals();
    this.cdr.detectChanges();
  }


  calculateAmount(item: POItem): void {
    if (this.isInitialEditLoad) {
      return; // Preserve saved values during initial edit load
    }

    // Base amount = qty × rate
    const baseAmount = (item.qty || 0) * (item.rate || 0);

    // Multiply by approxDays (days as duration multiplier)
    // If approxDays is 0 or missing → treat as 1 (no multiplication)
    const daysMultiplier = (item.approxDays && item.approxDays > 0) ? item.approxDays : 1;

    item.amount = baseAmount * daysMultiplier;

    // For simplicity — netAmount = amount (no per-item discount/GST yet)
    item.netAmount = item.amount;

    // Trigger total recalculation
    this.calculateTotals();
  }


  calculateTotals(): void {
    if (this.isInitialEditLoad) {
      this.calculateTotalsForEditMode();
      return;
    }

    // STEP 1: Sum table row amounts (now includes approxDays multiplier)
    let itemsTotalNet = 0;
    let itemsSGstTotal = 0;
    let itemsCGstTotal = 0;
    let itemsIGstTotal = 0;

    this.poItems.forEach(item => {
      itemsTotalNet += item.netAmount || 0;
    });

    // STEP 2: Additional charges (unchanged)
    const totalCharges =
      (this.freightCharges || 0) +
      (this.labourCharges || 0) +
      (this.otherCharges || 0);

    // STEP 3: GST on charges (unchanged)
    let headerSGst = 0;
    let headerCGst = 0;
    let headerIGst = 0;

    if (!this.gstExclusive) {
      headerSGst = (totalCharges * (this.sGstPercent || 0)) / 100;
      headerCGst = (totalCharges * (this.cGstPercent || 0)) / 100;
      headerIGst = (totalCharges * (this.iGstPercent || 0)) / 100;
    } else {
      if ((this.sGstPercent || 0) + (this.cGstPercent || 0) === 0 && (this.iGstPercent || 0) > 0) {
        const factor = 1 + (this.iGstPercent || 0) / 100;
        const base = totalCharges / factor;
        headerIGst = totalCharges - base;
      } else {
        const factor = 1 + ((this.sGstPercent || 0) + (this.cGstPercent || 0)) / 100;
        const base = totalCharges / factor;
        const totalGst = totalCharges - base;
        headerSGst = totalGst / 2;
        headerCGst = totalGst / 2;
      }
    }

    // STEP 4: Net GST
    this.netSGstAmount = itemsSGstTotal + headerSGst;
    this.netCGstAmount = itemsCGstTotal + headerCGst;
    this.netIGstAmount = itemsIGstTotal + headerIGst;

    this.sGstAmount = headerSGst;
    this.cGstAmount = headerCGst;
    this.iGstAmount = headerIGst;

    // STEP 5: Calculate subtotal BEFORE TDS
    const gstOnCharges = headerSGst + headerCGst + headerIGst;
    let subtotal = itemsTotalNet + totalCharges;

    if (!this.gstExclusive) {
      subtotal += gstOnCharges;
    }

    // STEP 6: Calculate TDS on the subtotal (not just items)
    this.tdsAmount = (subtotal * (this.tdsPercent || 0)) / 100;  // ← FIXED

    // STEP 7: Final Net Amount
    this.netAmount = subtotal - this.tdsAmount + this.roundOff;

    // Force UI refresh
    this.cdr.detectChanges();
  }



  onGstExclusiveChange(): void {
    // Recalculate all items when mode changes
    this.poItems.forEach(item => this.calculateAmount(item));

    // Recalculate totals
    this.calculateTotals();

    // Update pagination display
    this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // CONTINUATION - Add these final methods to complete the component
  // ============================================================================

  getTotalBalQty(): number {
    return this.poItems.reduce((sum, item) => sum + item.balQty, 0);
  }

  getTotalQty(): number {
    return this.poItems.reduce((sum, item) => sum + item.qty, 0);
  }

  getTotalAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.amount, 0);
  }


  getTotalNetAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.netAmount, 0);
  }

  // ============================================================================
  // INPUT EVENT HANDLERS
  // ============================================================================

  trackByMaterialId(index: number, item: POItem): number | string {
    return item.materialId;  // or item.sno if multiple same materialId
  }

  onTableQtyInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value) || 0;

    item.qty = val;
    item.isQtyInvalid = val <= 0 || val > item.balQty;

    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();

  }


  onTableRateInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value) || 0;

    item.rate = val;
    item.isRateInvalid = val <= 0;

    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }


  onTableQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  // Add this new method
  onTableFieldInput(event: Event, item: POItem, field: 'qty' | 'rate' | 'tdsPercent' | 'sGstPercent' | 'cGstPercent' | 'iGstPercent'): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.trim();

    value = value.replace(/[^0-9.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 3) {
      value = parts[0] + '.' + parts[1].substring(0, 3);
    }

    input.value = value;

    const num = value === '' || value === '.' ? 0 : parseFloat(value);

    if (!isNaN(num)) {
      switch (field) {
        case 'qty':
          item.qty = num;
          item.isQtyInvalid = num <= 0 || num > item.balQty;
          break;
        case 'rate':
          item.rate = num;
          item.isRateInvalid = num <= 0;
          break;
      }

      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
    }
  }
  // Blur
  onTableQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.poItems.find((m) => m.materialName === materialName);
    if (!item) return;

    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      item.qty = 0;
      item.isQtyInvalid = true;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (num > item.balQty) {
          this.showAlert('Qty must be ≤ Bal Qty');
          input.value = item.balQty.toFixed(2);
          item.qty = item.balQty;
          item.isQtyInvalid = false;
        } else if (num === 0) {
          input.value = num.toFixed(2);
          item.qty = 0;
          item.isQtyInvalid = true;
        } else {
          input.value = num.toFixed(2);
          item.qty = parseFloat(num.toFixed(2));
          item.isQtyInvalid = false;
        }
      } else {
        input.value = '0.00';
        item.qty = 0;
        item.isQtyInvalid = true;
      }
    }

    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  onTableRateBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.poItems.find((m) => m.materialName === materialName);
    if (!item) return;

    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      item.rate = 0;
      item.rateDisplay = '0.00';
      item.isRateInvalid = true;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (num <= 0) {
          item.isRateInvalid = true;
        } else {
          item.isRateInvalid = false;
        }
        input.value = num.toFixed(2);
        item.rate = parseFloat(num.toFixed(2));
        item.rateDisplay = num.toFixed(2);
      } else {
        input.value = '0.00';
        item.rate = 0;
        item.rateDisplay = '0.00';
        item.isRateInvalid = true;
      }
    }

    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }



  onNumericFieldFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }


  onNumericFieldBlur(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '' || val === '.' || val === '-' || val === '+') val = '0';

    const allowNegative = fieldName === 'roundOff';
    let num: number;

    if (allowNegative) {
      num = parseFloat(val.replace(/[^0-9.\-\+]/g, ''));
    } else {
      num = parseFloat(val.replace(/[^0-9.]/g, ''));
    }

    if (isNaN(num)) num = 0;
    const formattedValue = parseFloat(num.toFixed(2));

    if (fieldName === 'roundOff') {
      if (formattedValue > 0) input.value = '+' + formattedValue.toFixed(2);
      else if (formattedValue < 0) input.value = formattedValue.toFixed(2);
      else input.value = '0.00';
    } else {
      input.value = formattedValue.toFixed(2);
    }

    switch (fieldName) {
      case 'freightCharges': this.freightCharges = formattedValue; this.freightChargesDisplay = formattedValue.toFixed(2); break;
      case 'labourCharges': this.labourCharges = formattedValue; this.labourChargesDisplay = formattedValue.toFixed(2); break;
      case 'otherCharges': this.otherCharges = formattedValue; this.otherChargesDisplay = formattedValue.toFixed(2); break;
      case 'sGstPercent':
        this.sGstPercent = formattedValue;
        this.cGstPercent = formattedValue;
        this.sGstPercentDisplay = formattedValue.toFixed(2);
        this.cGstPercentDisplay = formattedValue.toFixed(2);
        break;
      case 'cGstPercent': this.cGstPercent = formattedValue; this.cGstPercentDisplay = formattedValue.toFixed(2); break;
      case 'iGstPercent': this.iGstPercent = formattedValue; this.iGstPercentDisplay = formattedValue.toFixed(2); break;
      case 'tdsPercent': this.tdsPercent = formattedValue; this.tdsPercentDisplay = formattedValue.toFixed(2); break;
      case 'roundOff':
        this.roundOff = formattedValue;
        if (formattedValue > 0) this.roundOffDisplay = '+' + formattedValue.toFixed(2);
        else if (formattedValue < 0) this.roundOffDisplay = formattedValue.toFixed(2);
        else this.roundOffDisplay = '0.00';
        break;
      case 'termsOfPayment': this.termsOfPayment = formattedValue.toString(); break;
    }

    this.calculateTotals();
    this.cdr.markForCheck();
  }


  onNumericFieldInput(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value;

    if (!val || val === '.' || val === '-' || val === '+') return;

    const allowNegative = fieldName === 'roundOff';
    let sanitized: string;

    if (allowNegative) {
      const signMatch = val.match(/^([+-])/);
      const sign = signMatch ? signMatch[1] : '';
      let digits = val.replace(/^[+-]/, '').replace(/[^0-9.]/g, '');
      const parts = digits.split('.');
      if (parts.length > 2) digits = parts[0] + '.' + parts.slice(1).join('');
      sanitized = sign + digits;
    } else {
      sanitized = val.replace(/[^0-9.]/g, '');
      const parts = sanitized.split('.');
      if (parts.length > 2) sanitized = parts[0] + '.' + parts.slice(1).join('');
    }

    if (input.value !== sanitized) input.value = sanitized;

    const num = parseFloat(sanitized);
    if (isNaN(num)) return;

    switch (fieldName) {
      case 'freightCharges': this.freightCharges = num; break;
      case 'labourCharges': this.labourCharges = num; break;
      case 'otherCharges': this.otherCharges = num; break;
      case 'sGstPercent':
        this.sGstPercent = num;
        this.cGstPercent = num;
        this.cGstPercentDisplay = num.toFixed(2);
        break;
      case 'cGstPercent': this.cGstPercent = num; break;
      case 'iGstPercent': this.iGstPercent = num; break;
      case 'tdsPercent': this.tdsPercent = num; break;
      case 'roundOff': this.roundOff = num; break;
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  blockNonNumericAllowMinus(event: KeyboardEvent): void {
    const controlKeys = new Set([
      'Backspace', 'Tab', 'Enter', 'Escape',
      'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete',
    ]);
    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (event.key === '.') {
      const input = event.target as HTMLInputElement;
      if (input && input.value.replace(/[+-]/, '').indexOf('.') === -1) return;
    }
    if (event.key === '+') {
      const input = event.target as HTMLInputElement;
      if (input.selectionStart === 0 && !input.value.includes('+') && !input.value.includes('-')) return;
    }
    if (event.key === '-') {
      const input = event.target as HTMLInputElement;
      if (input.selectionStart === 0 && !input.value.includes('-') && !input.value.includes('+')) return;
    }
    event.preventDefault();
  }

  sanitizeDecimalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;
  }

  autoExpandTextarea(event: any): void {
    const textarea = event.target;
    textarea.style.height = 'auto';
    const newHeight = Math.min(textarea.scrollHeight, 100);
    textarea.style.height = newHeight + 'px';

    if (textarea.scrollHeight > 100) {
      textarea.style.overflowY = 'scroll';
    } else {
      textarea.style.overflowY = 'auto';
    }
  }

  // ============================================================================
  // CHANGE HANDLERS
  // ============================================================================

  clearFieldError(fieldName: string): void {
    delete this.validationErrors[fieldName];
    this.fieldValidationErrors[fieldName] = false;
    this.updateTabErrorCounts();
  }


  onSiteChange(selectedSiteId: string): void {
    // ✅ Skip during edit/view data loading
    if (this.isLoadingEditData) return;

    if (!selectedSiteId) return;

    const siteId = parseInt(selectedSiteId);
    this.siteIdValue = siteId;

    const projectId = parseInt(this.poForm.get('projectName')?.value || '0');
    const poMode = this.poForm.get('poMode')?.value;

    if (siteId !== 0 && projectId !== 0 && poMode) {
      this.fetchRequestList(poMode, projectId, siteId);
    }

    this.clearFieldError('siteName');
  }

  onSupplierChange(selectedSupplierId: string): void {
    // ✅ Skip during edit/view data loading
    if (this.isLoadingEditData) return;

    if (!selectedSupplierId) return;

    this.supId = parseInt(selectedSupplierId);
    this.loadDetailsList(this.supId);
    this.clearFieldError('supplierName');
  }

  onProjectChange(selectedProjectId: string): void {
    // ✅ Skip during edit/view data loading
    if (this.isLoadingEditData) return;

    if (!selectedProjectId) return;

    const projectId = parseInt(selectedProjectId);
    this.ProjectIdValue = projectId;
    this.fetchSites(projectId);
    this.clearFieldError('projectName');
  }

  onContactPersonChange(selectedContactPersonId: string): void {
    if (!selectedContactPersonId) {
      this.contactNo = '';
      this.poForm.patchValue({ contactNo: '' });
      return;
    }
    const contactPersonId = parseInt(selectedContactPersonId, 10);
    const selectedEmp = this.originalContactPersons.find(
      emp => emp.id === contactPersonId
    );
    if (selectedEmp) {
      this.contactNo = selectedEmp.contactNo && selectedEmp.contactNo !== 'string'
        ? selectedEmp.contactNo
        : '';
      this.poForm.patchValue({ contactNo: this.contactNo });
    } else {
      this.contactNo = '-';
      this.poForm.patchValue({ contactNo: '' });
    }
    this.clearFieldError('contactPerson');
    this.cdr.detectChanges();
  }

  // ============================================================================
  // TERMS & CONDITIONS MODAL
  // ============================================================================

  openTermsModal() {
    this.showTermsModal = true;
    this.termsSearchText = '';
    this.selectAllTermsChecked = false;
    this.loadTermsAndConditions();
    this.cdr.detectChanges();
  }

  openTermsManagementModal(): void {
    this.showTermsModal = false;
    this.showTermsManagementModal = true;
  }

  onTermsManagementModalClose(): void {
    this.showTermsManagementModal = false;
    this.openTermsModal();
  }

  closeTermsModal() {
    this.showTermsModal = false;
    this.termsSearchText = '';
    this.selectAllTermsChecked = false;
  }

  loadTermsAndConditions() {
    this.termsLoading = true;
    this.termsError = null;

    // const apiUrl = `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`;
    const apiUrl = `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionsWo`;


    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.allTerms = response.result.map((item: any) => ({
            ...item,
            termsCond: item.termsAndCondition || item.termsCond,
            selected: false,
            alreadyAdded: this.selectedTerms.some((s) => s.id === item.id),
          }));
          this.filteredTerms = [...this.allTerms];
        } else {
          this.termsError = 'Failed to load terms and conditions';
        }
        this.termsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.termsError = 'Error loading terms. Please try again.';
        this.termsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onTermsSearch() {
    const term = (this.termsSearchText || '').toLowerCase().trim();
    if (!term) {
      this.filteredTerms = [...this.allTerms];
    } else {
      this.filteredTerms = this.allTerms.filter(t =>
        t.termsCond?.toLowerCase().includes(term)
      );
    }
    this.updateSelectAllState();
  }

  toggleSelectAllTerms() {
    const checked = this.selectAllTermsChecked;
    this.filteredTerms.forEach(t => t.selected = checked);
    this.cdr.detectChanges();
  }

  onTermCheckChange() {
    this.updateSelectAllState();
  }

  updateSelectAllState() {
    if (this.filteredTerms.length === 0) {
      this.selectAllTermsChecked = false;
      return;
    }
    this.selectAllTermsChecked = this.filteredTerms.every(t => t.selected);
  }

  addSelectedTerms() {
    const newlySelected = this.allTerms.filter(t => t.selected &&
      !this.selectedTerms.some(existing => existing.id === t.id));

    if (newlySelected.length === 0) {
      this.showAlert('No new terms selected or all already added.');
      return;
    }

    this.selectedTerms = [...this.selectedTerms, ...newlySelected];

    this.allTerms.forEach(t => t.selected = false);
    this.filteredTerms.forEach(t => t.selected = false);
    this.selectAllTermsChecked = false;

    this.closeTermsModal();
  }

  removeSelectedTerm(index: number) {
    this.selectedTerms.splice(index, 1);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // SUPPLIER RATE MODAL
  // ============================================================================

  loadSupplierRate(materialId: number): void {
    const material = this.poItems.find((item) => item.materialId === materialId);
    if (!material) return;

    this.selectedMaterialName = material.materialName;
    this.supplierRateLoading = true;
    this.showSupplierRateModal = true;
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetSupplierListByMatId?materialID=${materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result) && response.result.length > 0) {
          this.supplierRateData = response.result;
        } else if (Array.isArray(response) && response.length > 0) {
          this.supplierRateData = response;
        } else {
          this.supplierRateData = [];
        }
        this.supplierRateLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.supplierRateData = [];
        this.supplierRateLoading = false;
        this.cdr.detectChanges();
      },
    });
  }



  closeSupplierRateModal(): void {
    this.showSupplierRateModal = false;
    this.supplierRateData = [];
    this.selectedMaterialName = '';
    this.cdr.detectChanges();
  }

  // ============================================================================
  // SAVE & UPDATE
  // ============================================================================

  validate(): boolean {
    this.poForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.poForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return false;
    }

    if (this.requestList.length === 0) {
      this.showAlert('Please add at least one Request No');
      return false;
    }

    if (this.requestList.length > 0 && !this.isLoaded) {
      this.showAlert('Please Load Request number');
      return false;
    }

    if (this.poItems.length === 0) {
      this.showAlert('Save process Not Done with out Material Purchase Order List');
      return false;
    }

    let hasEmptyItems = false;
    this.poItems.forEach((item) => {
      if (item.qty <= 0 || item.rate <= 0) {
        hasEmptyItems = true;
      }
    });

    if (hasEmptyItems) {
      this.showAlert('Save Process Not Done with out Material Purchase Order List (Qty or Rate is Empty)');
      this.showValidationErrors = true;
      return false;
    }

    if (this.netAmount <= 0) {
      this.showAlert('Net Amount Should Not Be Negative OR Zero Amount');
      return false;
    }

    return true;
  }

  handleSubmit(): void {
    if (this.isSaving) {
      return;
    }

    if (this.isEditMode) {
      this.onUpdate();
    } else {
      this.onSave();
    }
  }

  goBack(): void {
    const normalizedFrom = (this.fromPage || '').trim().toUpperCase();

    // ✅ fromPage checks FIRST (more specific)
    if (normalizedFrom === 'PO-WO-VERIFY' || this.isVerifyMode) {
      this.router.navigate(['/powo-verification-pending']);
      return;
    }

    if (normalizedFrom === 'WO-APPROVAL' || normalizedFrom === 'RENTAL-WORKORDER-APPROVAL') {
      this.router.navigate(['/rental-workorder-approval']);
      return;
    }

    if (normalizedFrom === 'PO-WO-APPROVE') {
      this.router.navigate(['/powo-approval-pending']);
      return;
    }

    // ✅ Mode checks LAST (less specific — only fallback when no fromPage)
    if (this.isApproveMode) {
      this.router.navigate(['/powo-approval-pending']);
      return;
    }

    if (normalizedFrom === 'RWO') {
      this.router.navigate(['/pending-rwo']);
      return;
    }

    this.router.navigate(['/rental-workorder-list']);
  }

  onSave(): void {
    // if (!this.validate()) {
    //   return;
    // }

    this.isSaving = true;

    const termsAndConditions = this.selectedTerms.length > 0
      ? this.selectedTerms.map(t => t.id).join(',')
      : '-';


    const payload = {
      id: 0,
      workOrdNo: this.poForm.get('orderNo')?.value || '',
      workOrdDate: this.poForm.get('orderDate')?.value,
      projectID: Number(this.poForm.get('projectName')?.value || 0),
      siteID: Number(this.poForm.get('siteName')?.value || 0),
      supplierID: Number(this.poForm.get('supplierName')?.value || 0),
      remarks: this.poForm.get('remarks')?.value || 'string',
      verifyStatus: 'N',                    // adjust logic if needed (N / V / etc.)
      approveStatus: 'N',                   // adjust logic if needed
      approvedBy: 0,
      deliveryDate: this.poForm.get('deliveryDate')?.value,
      amedmentStatus: 'N',
      purchaseType: this.poForm.get('poMode')?.value || 'CR',
      isRent: 0,
      discntPercentage: 0,
      discntAmount: 0,
      sgstPercentage: this.sGstPercent,
      sgstAmount: this.sGstAmount,
      cgstPercentage: this.cGstPercent,
      cgstAmount: this.cGstAmount,
      igstPercentage: this.iGstPercent,
      igstAmount: this.iGstAmount,
      tdsPercentage: this.tdsPercent,
      tdsAmount: this.tdsAmount,
      frieghtCharge: this.freightCharges,
      labCharge: this.labourCharges,
      roundOff: this.roundOff,
      netAmount: this.netAmount,
      billType: this.poForm.get('billingType')?.value || 'C',
      paymentModId: Number(this.poForm.get('paymentMode')?.value || 0),
      contactPerson: this.poForm.get('contactPerson')?.value?.toString() || '',
      contactNo: this.contactNo || 'string',
      payterms: this.termsOfPayment || 'string',
      mailStatus: 'N',
      oldPoNo: '',
      approvedDate: "2026-01-27T11:22:54.232Z",
      verifyBy: 0,
      verifyDate: "2026-01-27T11:22:54.232Z",
      mailDate: "2026-01-27",                       // or new Date().toISOString() if needed
      varType: 'R',                         // or whatever value makes sense (rental?)
      termandCondition: this.selectedTerms.length > 0
        ? this.selectedTerms.map(t => t.id).join(',')
        : 'string',                         // backend seems to expect string, not '-'
      createdBy: this.sessionEmpId,
      createdDt: new Date().toISOString(),
      projectName: '',                      // usually filled by backend
      siteName: '',
      supplierName: '',
      paymentName: '',                      // optional / backend-filled
      createdName: this.authService.getEmployeeName(),
      verifyName: '',
      approvedName: '',
      materialReqOrdMasId: this.requestList.map(r => r.reqMasId).join(',') || "",
      mMatRenWork: this.poItems.map((item) => ({
        id: 0,
        materialWorkOrderMasid: 0,
        materialID: item.materialId,
        qty: item.qty,
        scaleID: item.scaleID || 0,
        rate: item.rate,
        amount: item.amount,
        discntPercentage: 0,                // per-item discount – currently not used
        discntAmount: 0,
        netAmount: item.netAmount,
        remarks: item.remarks || 'string',
        woDescription: item.description || 'string',
        materialReqOrdDetid: item.reqMasDetId || 0,
        reqQty: item.qty,                   // or original requested qty if different
        reqRate: item.rate,                 // or original requested rate
        addQty: 0,
        lessQty: 0,
        amedmentRate: 0,
        approxDays: item.approxDays || 0,
        materialName: item.materialName || 'string',
        unitID: item.scaleID || 0,          // assuming scaleID == unitID
        unitName: item.unit || 'string',
        createdBy: this.sessionEmpId,
        createdDt: new Date().toISOString()
      })),
      materialRentalWorkOrdReqMasLink: [],
      materialRentalWorkOrdReqDetLink: []
      // materialRentalWorkOrdReqMasLink: this.requestList.map((req) => ({
      //   id: 0,
      //   materialRentalWorkOrdMasId: 0,
      //   materialReqOrdMasId: req.reqMasId
      // })),
      // materialRentalWorkOrdReqDetLink: this.poItems.flatMap(item =>
      //   this.requestList.map(req => ({
      //     id: 0,
      //     materialId: item.materialId || 0,
      //     materialRentalWorkOrdMasId: 0,
      //     materialRentalWorkOrdDetId: 0,
      //     materialReqOrdMasId: req.reqMasId || 0,
      //     materialReqOrdDetId: item.reqMasDetId || 0,
      //     qty: item.qty || 0
      //   }))
      // )
    };

    // Replace this line:
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/AddRentalWorkOrder`;

    this.http.post<any>(apiUrl, payload).subscribe({
      next: (response) => {
        this.isSaving = false;

        if (response === '1' || response?.success) {
          this.isSave = true;

          this.ngZone.run(() => {
            this.successModalService.show({
              message: response.result,
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate([this.getSuccessRedirectUrl()]),
              autoRedirectUrl: this.getSuccessRedirectUrl(),
              autoHideDuration: 2000
            });
          });

        } else {
          this.showAlert('Sorry, save process failed. Response: ' + JSON.stringify(response.message));
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.showAlert('Error while creating purchase order: ' + (err.message || 'Unknown error'));
      }
    });
  }

  // ============================================================================
  // FINAL PART - Utility Methods and Remaining Functions
  // ============================================================================

  onUpdate(): void {
    this.isSaving = true;

    let appStatus = 'N';
    let successTitle = 'Rental Work Order Updated Successfully!';
    let successMessage = 'Your changes have been saved.';

    if (this.typeOriginal === '1') {
      appStatus = 'V';
      successTitle = 'Rental Work Order Verified Successfully!';
      successMessage = 'The rental work order has been verified.';
    } else if (this.typeOriginal === '2' || this.typeOriginal === '3') {
      appStatus = 'Y';
      successTitle = 'Rental Work Order Approved Successfully!';
      successMessage = 'The rental work order has been approved.';
    } else if (this.typeOriginal === '10') {
      this.showAlert('View-only mode. Cannot update.');
      this.isSaving = false;
      return;
    }

    const termsAndConditions = this.selectedTerms.length > 0
      ? this.selectedTerms.map(t => t.id).join(',')
      : 'string';

    const payload = {
      id: this.updateId,
      workOrdNo: this.poForm.get('orderNo')?.value || '',
      workOrdDate: this.poForm.get('orderDate')?.value,
      projectID: Number(this.poForm.get('projectName')?.value || 0),
      siteID: Number(this.poForm.get('siteName')?.value || 0),
      supplierID: Number(this.poForm.get('supplierName')?.value || 0),
      remarks: this.poForm.get('remarks')?.value || 'string',
      approveStatus: this.isApproveMode ? 'Y' : 'N',
      approvedBy: appStatus === 'Y' ? this.sessionEmpId : 0,
      deliveryDate: this.poForm.get('deliveryDate')?.value,
      amedmentStatus: 'N',
      purchaseType: this.poForm.get('poMode')?.value || 'CR',
      isRent: 0,
      discntPercentage: 0,
      discntAmount: 0,
      sgstPercentage: this.sGstPercent,
      sgstAmount: this.sGstAmount,
      cgstPercentage: this.cGstPercent,
      cgstAmount: this.cGstAmount,
      igstPercentage: this.iGstPercent,
      igstAmount: this.iGstAmount,
      tdsPercentage: this.tdsPercent,
      tdsAmount: this.tdsAmount,
      frieghtCharge: this.freightCharges,
      labCharge: this.labourCharges,
      roundOff: this.roundOff,
      netAmount: this.netAmount,
      billType: this.poForm.get('billingType')?.value || 'C',
      paymentModId: Number(this.poForm.get('paymentMode')?.value || 0),
      contactPerson: this.poForm.get('contactPerson')?.value?.toString() || '',
      contactNo: this.contactNo || 'string',
      payterms: this.termsOfPayment || 'string',
      mailStatus: 'N',
      oldPoNo: '',
      approvedDate: this.isApproveMode ? new Date().toISOString() : null,
      verifyBy:
        (this.isVerifyMode || this.isApproveMode)
          ? 1
          : (appStatus === 'V' ? this.sessionEmpId : 0),

      verifyStatus:
        (this.isVerifyMode || this.isApproveMode)
          ? 'Y'
          : (appStatus === 'V' ? 'V' : 'N'),
      verifyDate: this.isVerifyMode ? new Date().toISOString() : null,
      mailDate: new Date().toISOString().split('T')[0],
      varType: 'R',
      termandCondition: termsAndConditions,
      createdBy: this.sessionEmpId,
      createdDt: new Date().toISOString(),
      projectName: '',
      siteName: '',
      supplierName: '',
      paymentName: '',
      createdName: this.authService.getEmployeeName(),
      verifyName: appStatus === 'V' ? this.authService.getEmployeeName() : '',
      approvedName: appStatus === 'Y' ? this.authService.getEmployeeName() : '',
      materialReqOrdMasId: this.requestList.map(r => r.reqMasId).join(',') || "",
      mMatRenWork: this.poItems.map((item) => ({
        id: item.detailId || 0,  // ← CHANGED FROM item.id to item.detailId
        materialWorkOrderMasid: this.updateId || 0,
        materialID: item.materialId,
        qty: item.qty,
        scaleID: item.scaleID || 0,
        rate: item.rate,
        amount: item.amount,
        discntPercentage: 0,
        discntAmount: 0,
        netAmount: item.netAmount,
        remarks: item.remarks || 'string',
        woDescription: item.description || 'string',
        materialReqOrdDetid: item.reqMasDetId || 0,
        reqQty: item.qty,
        reqRate: item.rate,
        addQty: 0,
        lessQty: 0,
        amedmentRate: 0,
        approxDays: item.approxDays || 0,
        materialName: item.materialName || 'string',
        unitID: item.scaleID || 0,
        unitName: item.unit || 'string',
        createdBy: this.sessionEmpId,
        createdDt: new Date().toISOString()
      })),
      materialRentalWorkOrdReqMasLink: [],
      materialRentalWorkOrdReqDetLink: []
    };

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/UpdateRentalWorkOrdMas?id=${this.updateId}`;

    this.http.put<any>(apiUrl, payload).subscribe({
      next: (response) => {
        this.isSaving = false;

        if (response === '1' || response?.success) {
          this.successModalService.show({
            message: response.result || 'Rental Work Order Updated Successfully!',
            ctaText: 'Go to List',
            onCTA: () => this.router.navigate([this.getSuccessRedirectUrl()]),
            autoRedirectUrl: this.getSuccessRedirectUrl(),
            autoHideDuration: 2000
          });
        } else {
          this.showAlert('Update failed. Response: ' + JSON.stringify(response.message));
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.showAlert('Error while updating rental work order: ' + (err.message || 'Unknown error'));
      }
    });
  }

  onCancel(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    if (this.fromPage === 'RWO') {
      this.router.navigate(['/pending-rwo']);
    } else {
      this.router.navigate(['/rental-workorder-list']);
    }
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

  clearForm(): void {
    // console.log("clearForm called - poItems length BEFORE:", this.poItems.length);
    this.generateNextPONo();
    this.fetchContactPersons();
    this.fetchPaymentModes();
    this.fetchSuppliers();
    this.fetchProjects();

    this.poForm.patchValue({
      orderDate: this.getCurrentDate(),
      poType: 'R',
      deliveryDate: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      poMode: 'CR',
      billingType: 'C',
      supplierName: '',
      requestNo: '',
      contactPerson: this.sessionEmpId.toString(),
      contactNo: '',
      paymentMode: '',
      termsOfPayment: '',
      remarks: '-',
      termsCondition: '-',
    });

    this.poForm.get('projectName')?.enable();
    this.poForm.get('siteName')?.enable();
    this.poForm.get('poType')?.enable();

    this.poForm.markAsPristine();
    this.poForm.markAsUntouched();
    this.poForm.updateValueAndValidity();

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.poItems = [];
    // console.log("clearForm → poItems cleared");
    this.requestList = [];
    this.invalidMaterialNames.clear();
    this.siteOptions = [];

    this.freightCharges = 0;
    this.labourCharges = 0;
    this.otherCharges = 0;
    this.sGstPercent = 0;
    this.sGstAmount = 0;
    this.cGstPercent = 0;
    this.cGstAmount = 0;
    this.iGstPercent = 0;
    this.iGstAmount = 0;
    this.tdsPercent = 0;
    this.tdsAmount = 0;
    this.roundOff = 0;
    this.netAmount = 0;
    this.gstExclusive = false;
    this.freightChargesDisplay = '0.00';
    this.labourChargesDisplay = '0.00';
    this.otherChargesDisplay = '0.00';
    this.sGstPercentDisplay = '0.00';
    this.cGstPercentDisplay = '0.00';
    this.iGstPercentDisplay = '0.00';
    this.tdsPercentDisplay = '0.00';
    this.roundOffDisplay = '0.00';

    this.paginationService.initialize(0, 10);
    this.paginatedPOItems = [];
    this.paginatedRequestList = [];

    this.scrollToTop();
    this.cdr.detectChanges();
  }

  // ============================================================================
  // PAGINATION
  // ============================================================================

  onPaginationChange(state: PaginationState): void {
    this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
    this.cdr.detectChanges();
  }


  private updatePagination(): void {
    // CRITICAL: Never clear pagination in edit mode
    if (this.isEditMode && this.paginatedPOItems.length > 0 && this.poItems.length === 0 || this.isViewMode) {
      console.warn("SAFETY: Prevented pagination clear in edit mode");
      return;
    }

    if (this.poItems.length === 0) {
      // Only clear if we're sure there should be no items
      if (!this.isLoadingEditData && !this.isEditMode) {
        this.paginatedPOItems = [];
      }
    } else {
      this.paginationService.updateTotalItems(this.poItems.length);
      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
    }

    this.cdr.detectChanges();
  }

  private updateRequestPagination(): void {
    this.paginatedRequestList = this.requestList;
    this.cdr.detectChanges();
  }

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  // ============================================================================
  // VALIDATION HELPERS
  // ============================================================================

  getValidationErrorMessage(fieldName: string): string {
    const control = this.poForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return 'Required';
    }

    return '';
  }

  private showFieldValidationErrors(): void {
    const controls = this.poForm.controls;

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    let hasErrors = false;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
        hasErrors = true;
      }
    });

    if (hasErrors) {
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);
    }

    this.cdr.detectChanges();
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  private triggerUIUpdate(): void {
    this.calculateTotals();
    this.updateTabErrorCounts();

    // Ensure pagination is updated
    if (this.poItems.length > 0) {
      this.updatePagination();
    }

    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private formatDate(dateValue: any): string {
    if (!dateValue) return '-';

    const str = String(dateValue).trim();

    if (/^\d{2}-\d{2}-\d{4}$/.test(str)) {
      return str;
    }

    let date: Date;

    date = new Date(str);

    if (isNaN(date.getTime())) {
      if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        const parts = str.split(/[-T ]/);
        if (parts.length >= 3) {
          date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2])
          );
        }
      }
    }

    if (isNaN(date.getTime())) {
      return '-';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Redirection URL logic based on mode and fromPage
  private getSuccessRedirectUrl(): string {
    const normalizedFrom = (this.fromPage || '').trim().toUpperCase();

    console.log("Determining redirect URL with fromPage:", this.fromPage, "isVerifyMode:", this.isVerifyMode, "isApproveMode:", this.isApproveMode);

    // Check mode first (priority over fromPage)
    if (this.isVerifyMode) {
      return '/powo-verification-pending';
    }

    // Approve Redirection

    if (normalizedFrom === 'WO-APPROVAL' || normalizedFrom === 'RENTAL-WORKORDER-APPROVAL') {
      return '/rental-workorder-approval';
    }

    if (normalizedFrom !== 'RENTAL-WORKORDER-APPROVAL' && this.isApproveMode) {
      return '/powo-approval-pending';
    }


    // Then check fromPage
    if (normalizedFrom === 'RWO') {
      return '/pending-rwo';
    }

    return '/rental-workorder-list';
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.showValidationErrors = false;
    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  showLoader(): void {
    // Implement loader logic if needed
  }

  hideLoader(): void {
    // Implement loader logic if needed
  }
}
