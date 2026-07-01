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
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { TermsAndConditionModalComponent } from '../../../../shared/form/modal/terms-and-condition-modal/terms-and-condition-modal';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { NumericDirective } from '../../../../directives/numeric.directive';
import { PercentageDirective } from '../../../../directives/percentage.directive';
import { ApprovalConfig, ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { AppConfigService } from '../../../../app-config.service';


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
  sno: number;
  materialId: number;
  materialName: string;
  description: string;
  balQty: number;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
  discountPercent: number;
  discountAmount: number;
  sGstPercent: number;
  sGstAmount: number;
  cGstPercent: number;
  cGstAmount: number;
  iGstPercent: number;
  iGstAmount: number;
  netAmount: number;
  remarks: string;
  scaleID: number;
  reqMasDetId: number;
  isRateInvalid?: boolean;
  isQtyInvalid?: boolean;
  sGstDisabled?: boolean;
  iGstDisabled?: boolean;
  detailId?: number;
  crDays?: number;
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

interface Company {
  id: number;
  companyName: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

@Component({
  selector: 'app-pending-po-form',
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
    TermsAndConditionModalComponent,
    ClearConfirmModalComponent,
    NumericDirective,
    PercentageDirective,
  ],
  templateUrl: './purchase-order.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PurchaseOrder implements OnInit {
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
  private expandedItems = new Set<any>();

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
  isSaving: boolean = false;
  supId: number = 0;
  isNewReqSelected: boolean = false;

  // Add these public properties
  preparedByName: string = '';
  verifiedByName: string = '';
  approvedByName: string = '';

  // ============================================================================
  // PROPERTIES - Session & Config
  // ============================================================================

  sessionEmpId: number = 1;
  sessionEmpName: string = 'Current User';
  maxDate: string = this.getCurrentDate();

  get containerConfig(): SmartContainerConfig {
    return {
      breadcrumbPrefix: 'Approvals',
      breadcrumbSuffix: 'Purchase Order',
      redirectURL: this.getSuccessRedirectUrl(),
      rightButtonText: this.isVerifyMode || this.isApproveMode ? '' : 'List',
      hideCTA: true,
      width: 'lg',
      showRightButton: !(this.isVerifyMode || this.isApproveMode),
    };
  }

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
  tallyTypeOptions: SelectOption[] = [
    { value: 'P', label: 'Purchase' },
    { value: 'J', label: 'Journal' },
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

  companyOptions: SelectOption[] = [];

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
  isFromApproval: boolean = false;

  // Add these properties at the top of your component
  approvalConfig: ApprovalConfig | null = null;
  showVerifiedBy: boolean = false;
  showApprovedBy: boolean = false;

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

  freightChargesDisplay: string = '0.00';
  labourChargesDisplay: string = '0.00';
  otherChargesDisplay: string = '0.00';
  sGstPercentDisplay: string = '0.00';
  iGstPercentDisplay: string = '0.00';
  discountPercentDisplay: string = '0.00';
  roundOffDisplay: string = '0.00';

  freightCharges: number = 0;
  labourCharges: number = 0;
  otherCharges: number = 0;
  sGstPercent: number = 0;
  sGstAmount: number = 0;
  cGstPercent: number = 0;
  cGstAmount: number = 0;
  iGstPercent: number = 0;
  iGstAmount: number = 0;
  discountPercent: number = 0;
  discountAmount: number = 0;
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
  hasSpecificMaterial: string | boolean = false;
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

  // ============================================================================
  // PROPERTIES - Supplier Rate Modal
  // ============================================================================

  showSupplierRateModal: boolean = false;
  supplierRateData: any[] = [];
  selectedMaterialName: string = '';
  supplierRateLoading: boolean = false;

  // ============================================================================
  // PROPERTIES - Verification & Approval
  // ============================================================================

  private verifyStatus: string = 'N';
  private approveStatus: string = 'N';
  private verifiedDate: string | null = null;
  private approvedDate: string | null = null;
  private verifyBy: number = 0;
  private approvedBy: number = 0;
  private verifyName: string = '';
  private approvedName: string = '';
  private viewCheckedFixed = false;
  showTermsManagementModal: boolean = false;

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
    private paginationService: PaginationService,
    private navigationHistory: NavigationHistoryService,
    public authService: AuthService,
    private approvalWorkflowService: ApprovalWorkflowService,
    public appConfigService: AppConfigService,
  ) {
    const state = history.state || {};
    const urlParams = new URLSearchParams(window.location.search);
    const snapshotMode = (state?.mode || urlParams.get('mode') || '').toLowerCase().trim();
    this.isVerifyMode = snapshotMode === 'verify';
    this.isApproveMode = snapshotMode === 'approve';
    this.isEditMode = snapshotMode === 'edit' || this.isVerifyMode || this.isApproveMode;
    this.isViewMode = snapshotMode === 'view';
  }

  // ============================================================================
  // LIFECYCLE HOOKS
  // ============================================================================


  ngOnInit(): void {
    this.initializeForm();

    this.fetchSuppliers();
    this.fetchContactPersons();
    this.fetchPaymentModes();
    this.loadCompanies();

    this.poForm.valueChanges.subscribe(() => {
      this.ngZone.run(() => {
        this.updateTabErrorCounts();
        this.cdr.detectChanges();
      });
    });

    this.route.queryParams.subscribe((params) => {
      const snapshotParams = this.route.snapshot.queryParams;

      const id = Number(snapshotParams['id'] || params['id']);
      const mode = (snapshotParams['mode'] || params['mode'] || '').toLowerCase().trim();
      const fromRaw = snapshotParams['from'] || params['from'] || snapshotParams['From'] || params['From'] || '';
      const normalized = fromRaw.trim().toUpperCase();
      const fromNormalized = fromRaw.trim().toLowerCase();

      if (fromNormalized === 'purchase-order-approval' || fromNormalized === 'po-approval') {
        this.isFromApproval = true;
      }

      if (normalized && !this.originalFromPage) {
        this.originalFromPage = normalized;
      }

      this.fromPage = this.originalFromPage || normalized;

      this.reqMasId = Number(snapshotParams['ReqMasId'] || params['ReqMasId']);
      this.typeValue = snapshotParams['TypeValue'] || params['TypeValue'] || snapshotParams['PoType'] || params['PoType'] || '';
      this.ProjectIdValue = Number(snapshotParams['ProjectIdValue'] || params['ProjectIdValue']);
      this.siteIdValue = Number(snapshotParams['SiteIdValue'] || params['SiteIdValue']);
      this.typeOriginal = snapshotParams['TypeOriginal'] || params['TypeOriginal'] || '';
      this.materialId = snapshotParams['MaterialId'] || params['MaterialId'] || '';

      this.isEditMode = mode === 'edit' || mode === 'verify' || mode === 'approve';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      this.cdr.detectChanges();

      if (this.isVerifyMode || this.isApproveMode) {
        this.poForm.get('supplierName')?.disable({ emitEvent: false });
      }

      if (this.isEditMode || this.isViewMode) {
        if (id > 0) {
          this.updateId = id;
          this.loadEditData(this.updateId);
        } else {
          this.isEditMode = false;
          this.determineCreateMode();
        }
      } else {
        this.updateId = null;
        this.isEditMode = false;

        this.hasSpecificMaterial =
          this.materialId && this.materialId.trim() !== '' && this.materialId !== '0';

        this.determineCreateMode();
      }


      if (this.ProjectIdValue > 0) {
        this.fetchCompanyByProject(this.ProjectIdValue);
      }

      this.setFieldStates();
      this.cdr.detectChanges();
    });

    this.approvalWorkflowService.getPoApprovalConfig().subscribe({
      next: (config: ApprovalConfig) => {
        this.approvalConfig = config;
        this.showVerifiedBy = config?.isVerification || false;
        this.showApprovedBy = config?.isApproval || false;

        console.log('PO Approval Config loaded:', config);
        console.log('Show Verified By:', this.showVerifiedBy);
        console.log('Show Approved By:', this.showApprovedBy);

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load PO approval config:', err);
        // Default to hiding both if API fails
        this.showVerifiedBy = false;
        this.showApprovedBy = false;
        this.cdr.detectChanges();
      },
    });
  }

  onHeaderSGstInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    val = val.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');

    const num = val === '' || val === '.' ? 0 : parseFloat(val);

    this.sGstPercent = num;
    this.cGstPercent = num;
    this.sGstPercentDisplay = val; // ← keep raw string while typing

    if (num > 0) {
      this.iGstPercent = 0;
      this.iGstAmount = 0;
      this.iGstPercentDisplay = '0.00'; // ← clear igst display
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  onHeaderIGstInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    val = val.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');

    const num = val === '' || val === '.' ? 0 : parseFloat(val);

    this.iGstPercent = num;
    this.iGstPercentDisplay = val; // ← keep raw string while typing

    if (num > 0) {
      this.sGstPercent = 0;
      this.cGstPercent = 0;
      this.sGstAmount = 0;
      this.cGstAmount = 0;
      this.sGstPercentDisplay = '0.00'; // ← clear sgst display
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  private async loadSelectedMaterialsFlow(): Promise<void> {
    try {
      const reqUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetReqMasDataByPO?Id=${this.reqMasId}&mode=PendingPo`;

      await Promise.all([
        this.fetchProjects(this.ProjectIdValue),
        this.fetchSites(this.ProjectIdValue, this.siteIdValue),
      ]);

      const reqResponse = await this.http.get<any>(reqUrl).toPromise();
      if (reqResponse?.success && Array.isArray(reqResponse.result)) {
        this.requestList = reqResponse.result.map((req: any) => ({
          reqMasId: req.id,
          reqOrdNo: (req.ReqOrdNo || '').trim(),
          reqOrdDate: req.ReqOrdDate || '-',
        }));
        this.updateRequestPagination();
      }

      // ✅ CRITICAL FIX: Use setValue with emitEvent:false for project/site
      // to prevent onProjectChange/onSiteChange from wiping the request list
      this.poForm
        .get('projectName')
        ?.setValue(this.ProjectIdValue.toString(), { emitEvent: false });
      this.poForm.get('siteName')?.setValue(this.siteIdValue.toString(), { emitEvent: false });

      // Patch the rest of the fields normally (they don't have destructive side effects)
      this.poForm.patchValue({
        poType: 'R',
        poMode: this.typeValue || 'CR',
        orderDate: this.getCurrentDate(),
        deliveryDate: this.getCurrentDate(),
        billingType: 'C',
      });

      this.poForm.get('projectName')?.disable({ emitEvent: false });
      this.poForm.get('siteName')?.disable({ emitEvent: false });
      this.poForm.get('poType')?.disable({ emitEvent: false });

      await this.loadDetailsBySelectItemApi(
        this.siteIdValue,
        this.materialId,
        this.reqMasId,
        this.typeValue || 'CR',
      );

      this.generateNextPONoWithDate();

      if (this.supId > 0) {
        this.poForm.patchValue({ supplierName: this.supId.toString() });
      }

      this.triggerUIUpdate();
    } catch (err) {
      this.showAlert('Failed to load selected material');
    }
  }

  ngAfterViewChecked() {
    if (
      !this.viewCheckedFixed &&
      (this.isEditMode || this.isViewMode) &&
      this.poItems.length > 0 &&
      this.paginatedPOItems.length === 0
    ) {
      this.viewCheckedFixed = true;
      this.paginationService.updateTotalItems(this.poItems.length);
      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
      this.cdr.detectChanges();
    }
    // ← REMOVED updateTabErrorCounts() from here entirely
  }

  private resetAndRefreshPagination(): void {
    if (this.poItems.length === 0) return;

    this.paginationService.initialize(this.poItems.length, 10);

    this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);
    this.cdr.detectChanges();
  }

  validateAllTabsAndRedirect(): { isValid: boolean; firstErrorTab: number; errorMessage: string } {
    let firstErrorTab = -1;
    let errorMessages: string[] = [];

    // Tab 0: Order Details Validation
    const orderDetailsFields = [
      'orderDate',
      'poType',
      'deliveryDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'tallyType',
      'supplierName',
    ];

    orderDetailsFields.forEach((field) => {
      const ctrl = this.poForm.get(field);
      if (ctrl?.invalid) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        errorMessages.push(`${this.getFieldDisplayName(field)} is required in Order Details tab`);
      }
    });

    if (this.requestList.length === 0) {
      if (firstErrorTab === -1) firstErrorTab = 0;
      errorMessages.push('Add at least one Request No in Order Details tab');
    }

    if (this.poItems.length > 0) {
      const invalidQty = this.poItems.filter((item) => item.qty <= 0);
      const invalidRate = this.poItems.filter((item) => item.rate <= 0);

      if (invalidQty.length > 0) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        invalidQty.forEach((item) => (item.isQtyInvalid = true));
        errorMessages.push(`Enter valid quantity for all items in Order Details tab`);
      }
      if (invalidRate.length > 0) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        invalidRate.forEach((item) => (item.isRateInvalid = true));
        errorMessages.push(`Enter valid rate for all items in Order Details tab`);
      }
    }

    // Tab 1: Additional Details Validation
    const additionalDetailsFields = ['contactPerson', 'paymentMode'];

    additionalDetailsFields.forEach((field) => {
      const ctrl = this.poForm.get(field);
      if (ctrl?.invalid) {
        if (firstErrorTab === -1) firstErrorTab = 1;
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        errorMessages.push(
          `${this.getFieldDisplayName(field)} is required in Additional Details tab`,
        );
      }
    });

    if (this.netAmount <= 0) {
      if (firstErrorTab === -1) firstErrorTab = 1;
      errorMessages.push('Net Amount must be greater than zero in Additional Details tab');
    }

    // Tab 2: Terms & Conditions - No validation needed

    const isValid = errorMessages.length === 0;
    const errorMessage = errorMessages.join('\n• ');

    return { isValid, firstErrorTab, errorMessage };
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
      tallyType: ['P', Validators.required],
      supplierName: ['', Validators.required],
      requestNo: [''],
      company: ['', Validators.required],
      contactPerson: ['', Validators.required],
      paymentMode: ['', Validators.required],
      contactNo: ['', [Validators.pattern('^[0-9+ -]{8,15}$')]],
      termsOfPayment: [''],
      remarks: ['-'],
      termsCondition: ['-'],
    });

    this.poForm.get('projectName')?.valueChanges.subscribe((value) => this.onProjectChange(value));
    this.poForm.get('siteName')?.valueChanges.subscribe((value) => this.onSiteChange(value));
    this.poForm
      .get('supplierName')
      ?.valueChanges.subscribe((value) => this.onSupplierChange(value));
    this.poForm
      .get('contactPerson')
      ?.valueChanges.subscribe((value) => this.onContactPersonChange(value));

    this.poForm.get('poMode')?.valueChanges.subscribe((value) => {
      this.typeValue = value; // ADD THIS LINE (sync typeValue)
    });
    if (!this.appConfigService.showCompanyDropdownInPOFlow) {
      this.poForm.get('company')?.disable({ emitEvent: false });
    }
    this.poForm.get('orderDate')?.valueChanges.subscribe((value) => {
      if (value && !this.isEditMode && !this.isViewMode) {
        this.generateNextPONoWithDate();
      }
    });
  }


  get isCompanyDropdownEnabled(): boolean {
    return this.appConfigService.showCompanyDropdownInPOFlow;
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

  onExit(): void {
    // this.router.navigate(['/purchase-order-list']);
    this.navigationHistory.goBack();
  }

  // In purchase-order.component.ts

  goBack(): void {
    const normalizedFrom = (this.fromPage || '').trim().toUpperCase();

    if (normalizedFrom === 'PO-APPROVAL' || this.isFromApproval) {
      this.router.navigate(['/purchase-order-approval']);
      return;
    }

    if (this.isVerifyMode) {
      this.router.navigate(['/powo-verification-pending']);
      return;
    }

    if (this.isApproveMode) {
      this.router.navigate(['/powo-approval-pending']);
      return;
    }

    if (normalizedFrom === 'PO') {
      this.router.navigate(['/pending-po']);
      return;
    }

    this.navigationHistory.goBack('/purchase-order-list');
  }

  goToNextTab(): void {
    if (!this.isViewMode) {
      if (this.activeTab === 0) {
        if (!this.validateOrderDetailsTab()) return;
      }

      if (this.activeTab === 1) {
        if (!this.validateAdditionalDetailsTab()) return;
      }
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

  // ============================================================================
  // TAB VALIDATION
  // ============================================================================

  isOrderDetailsTabValid(): boolean {
    const requiredFields = [
      'orderDate',
      'poType',
      'deliveryDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'tallyType',
      'supplierName',
    ];

    const formValid = requiredFields.every((field) => {
      const control = this.poForm.get(field);
      return control && !control.errors;
    });

    if (!formValid || this.requestList.length === 0) {
      this.cdr.detectChanges();
      return false;
    }

    const itemsValid = this.poItems.every(
      (item) => item.qty > 0 && item.rate > 0 && !item.isQtyInvalid,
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
      'orderDate',
      'poType',
      'deliveryDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'tallyType',
      'supplierName',
    ];

    orderDetailsFields.forEach((field) => {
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
      errorMessages.push('Add at least one Request No');
      isValid = false;
    }

    if (this.poItems.length > 0) {
      const invalidQty = this.poItems.filter((item) => item.qty <= 0);
      const invalidRate = this.poItems.filter((item) => item.rate <= 0);

      invalidQty.forEach((item) => (item.isQtyInvalid = true));
      invalidRate.forEach((item) => (item.isRateInvalid = true));

      if (invalidQty.length > 0) {
        errorMessages.push(`Enter valid quantity for all items`);
        isValid = false;
      }
      if (invalidRate.length > 0) {
        errorMessages.push(`Enter valid rate for all items`);
        isValid = false;
      }
    }

    if (errorMessages.length > 0) {
      const alertMessage = errorMessages.join(' • ');
      this.showAlert(alertMessage);
      this.showValidationErrors = true;

      this.poItems = [...this.poItems];
      this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);

      setTimeout(() => this.cdr.detectChanges(), 0);
    }

    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  isAdditionalDetailsTabValid(): boolean {
    const requiredFields = ['contactPerson', 'paymentMode'];
    const fieldsOk = requiredFields.every((f) => !this.poForm.get(f)?.invalid);
    const netPositive = this.netAmount > 0;

    this.cdr.detectChanges();
    return fieldsOk && netPositive;
  }

  validateAdditionalDetailsTab(): boolean {
    const additionalDetailsFields = ['contactPerson', 'paymentMode'];
    let isValid = true;
    let errorMessages: string[] = [];

    additionalDetailsFields.forEach((field) => {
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
      errorMessages.push('Net Amount must be greater than zero');
      isValid = false;
    }

    if (errorMessages.length > 0) {
      this.showAlert(errorMessages.join('\n'));
    }

    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  updateTabErrorCounts(): void {
    this.tabErrorCounts['orderDetails'] = 0;

    if (this.requestList.length === 0) {
      this.tabErrorCounts['orderDetails']++;
    }

    if (this.poItems.some((item) => item.qty <= 0 || item.rate <= 0)) {
      this.tabErrorCounts['orderDetails']++;
    }

    const orderFields = [
      'orderDate',
      'poType',
      'deliveryDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'tallyType',
      'supplierName',
      'company',
    ];

    orderFields.forEach((field) => {
      const ctrl = this.poForm.get(field);
      if (ctrl?.invalid) this.tabErrorCounts['orderDetails']++;
    });

    this.tabErrorCounts['additionalDetails'] = 0;

    ['contactPerson', 'paymentMode'].forEach((field) => {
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
      tallyType: 'Tally Type',
      supplierName: 'Supplier',
      company: 'Company',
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
            // ← REMOVED patchValue here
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
            // ← REMOVED patchValue here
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

  fetchContactPersons(): Promise<void> {
    this.contactPersonsLoading = true;

    return new Promise<void>((resolve, reject) => {
      const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetEmployee`;
      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result)) {
            this.originalContactPersons = response.result.map((emp: any) => ({
              id: emp.id,
              name: emp.employeeName?.trim() || 'Unknown',
              contactNo: emp.contactNo || 'N/A',
            }));

            this.contactPersonOptions = response.result.map((emp: any) => ({
              value: emp.id.toString(),
              label: emp.employeeName?.trim() || 'Unknown Employee',
            }));

            console.log(
              `[fetchContactPersons] Loaded ${this.contactPersonOptions.length} contact persons`,
            );

            // Auto-select current user if available
            const currentUserOption = this.contactPersonOptions.find(
              (opt) => opt.value === this.sessionEmpId.toString(),
            );
            if (currentUserOption) {
              this.poForm.patchValue({ contactPerson: currentUserOption.value });
              const selectedEmp = this.originalContactPersons.find(
                (e) => e.id === this.sessionEmpId,
              );
              if (selectedEmp?.contactNo && selectedEmp.contactNo !== 'string') {
                this.contactNo = selectedEmp.contactNo;
              }
            } else if (this.contactPersonOptions.length > 0) {
              this.poForm.patchValue({ contactPerson: this.contactPersonOptions[0].value });
            }

            this.cdr.detectChanges();
            resolve();
          } else {
            this.contactPersonOptions = [];
            this.originalContactPersons = [];
            console.warn('[fetchContactPersons] No valid data received');
            resolve(); // still resolve so flow continues
          }
        },
        error: (err) => {
          console.error('[fetchContactPersons] HTTP error:', err);
          this.showAlert('Failed to load contact persons');
          this.contactPersonOptions = [];
          this.originalContactPersons = [];
          this.cdr.detectChanges();
          reject(err);
        },
        complete: () => {
          this.contactPersonsLoading = false;
          this.cdr.detectChanges();
        },
      });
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
            name: mode.payMode?.trim() || 'Unknown Mode',
          }));

          this.paymentModeOptions = response.result.map((mode: any) => ({
            value: mode.id.toString(),
            label: mode.payMode?.trim() || 'Unknown',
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
      },
    });
  }

  loadCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.success) {
          this.companyOptions = res.result.map((c: Company) => ({
            value: c.id.toString(),
            label: c.companyName,
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load companies', err),
    });
  }

  // onCompanyChange(companyId: string): void {
  //   this.clearFieldError('company');
  //   if (!companyId) {
  //     this.generateNextPONoWithDate();
  //     return;
  //   }
  //   const entryDate = this.poForm.get('orderDate')?.value || this.getCurrentDate();
  //   const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoCompanyWiseWithYearPo?CompanyId=${companyId}&fieldName=PurchaseOrdNo&tableName=materialPurchaseordermaster&formName=MaterialPurOrdMas&EntryDate=${entryDate}`;
  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (res) => {
  //       this.poForm.patchValue({ orderNo: res?.entryAutoNo?.trim() || '' });
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => {
  //       console.error('Company-wise PO AutoNo failed:', err);
  //       this.poForm.patchValue({ orderNo: '' });
  //       this.cdr.detectChanges();
  //     },
  //   });
  // }

  fetchRequestList(type: string, projectId: number, siteId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isEditMode || this.isViewMode) {
        resolve();
        return;
      }
      this.requestNumbersLoading = true;
      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetRequestDetailsBySiteId?projectId=${projectId}&siteId=${siteId}`;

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
            label: (req.ReqOrdNo || '').trim(),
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

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetPurchaseOrderDetaisloadById?purOrdMasId=${id}&purType=CR`;
    const reqUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetReqMasDataByPO?Id=${id}&mode=PO`;

    Promise.all([this.http.get<any>(apiUrl).toPromise(), this.http.get<any>(reqUrl).toPromise()])
      .then(([poResponse, reqResponse]) => {
        if (!poResponse?.success || !poResponse?.result) {
          this.showAlert('Failed to load purchase order data');
          this.isLoadingEditData = false;
          return;
        }

        const data = poResponse.result;

        // Store IDs early
        this.ProjectIdValue = data.projectID;
        this.siteIdValue = data.siteID;
        this.supId = data.supplierID;

        // ✅ Resolve company ID once, handling all possible casing from API
        const companyIdFromApi = Number(data.CompanyId || data.companyId || data.company_id || 0);

        if (reqResponse?.success && Array.isArray(reqResponse.result)) {
          this.requestList = reqResponse.result.map((req: any) => ({
            reqMasId: req.MaterialReqOrdMasid,
            reqOrdNo: (req.ReqOrdNo || '').trim(),
            reqOrdDate: req.req_ord_date || '-',
          }));
          this.updateRequestPagination();
        }

        Promise.all([
          this.fetchProjects(data.projectID),
          this.fetchSites(data.projectID, data.siteID),
        ])
          .then(() => {
            const contactId = Number(data.contactPerson);
            const resolvedContactNo = data.contactNo || '0';
            this.contactNo = resolvedContactNo;

            this.poForm.get('projectName')?.setValue(data.projectID?.toString() || '', { emitEvent: false });
            this.poForm.get('siteName')?.setValue(data.siteID?.toString() || '', { emitEvent: false });
            this.poForm.get('supplierName')?.setValue(data.supplierID?.toString() || '', { emitEvent: false });
            this.supId = data.supplierID;

            // ✅ Patch everything EXCEPT company here
            this.poForm.patchValue(
              {
                orderNo: data.purchaseOrdNo?.trim() || '',
                orderDate: data.purchaseOrdDate,
                poType: 'R',
                deliveryDate: data.deliveryDate,
                poMode: data.purchaseType || 'CR',
                billingType: data.billType || 'C',
                tallyType: data.tallyType || 'P',
                contactPerson: contactId ? contactId.toString() : '',
                paymentMode: data.paymentModId?.toString() || '',
                contactNo: resolvedContactNo,
                remarks: data.remarks || '-',
              },
              { emitEvent: false },
            );

            // ✅ Handle company separately — never let patchValue above touch it
            if (companyIdFromApi > 0) {
              // API has the value — set it directly, no async call needed
              this.poForm.get('company')?.setValue(companyIdFromApi.toString(), { emitEvent: false });
            } else if (data.projectID > 0) {
              // Fallback only when API truly returned no company
              this.fetchCompanyByProject(data.projectID);
            }

            // ✅ Apply enabled/disabled state based on config
            if (this.appConfigService.showCompanyDropdownInPOFlow) {
              this.poForm.get('company')?.enable({ emitEvent: false });
            } else {
              this.poForm.get('company')?.disable({ emitEvent: false });
            }

            this.freightCharges = data.frieghtCharge;
            this.labourCharges = data.labCharge;
            this.otherCharges = data.otherCharges;
            this.sGstPercent = data.sgstPercentage;
            this.sGstAmount = data.sgstAmount;
            this.cGstPercent = data.cgstPercentage;
            this.cGstAmount = data.cgstAmount;
            this.iGstPercent = data.igstPercentage;
            this.iGstAmount = data.igstAmount;
            this.discountPercent = data.discntPercentage;
            this.discountAmount = data.discntAmount;
            this.roundOff = data.roundOff;
            this.netAmount = data.netAmount;
            this.netSGstAmount = data.netSGSTAmt;
            this.netCGstAmount = data.netCGSTAmt;
            this.netIGstAmount = data.netIGSTAmt;
            this.termsOfPayment = data.payterms || '0.00';
            this.gstExclusive = data.vatType === 'Y';

            this.freightChargesDisplay = this.freightCharges.toFixed(2);
            this.labourChargesDisplay = this.labourCharges.toFixed(2);
            this.otherChargesDisplay = this.otherCharges.toFixed(2);
            this.sGstPercentDisplay = this.sGstPercent.toFixed(2);
            this.iGstPercentDisplay = this.iGstPercent.toFixed(2);
            this.discountPercentDisplay = this.discountPercent.toFixed(2);
            this.roundOffDisplay = this.roundOff.toFixed(2);

            this.verifyStatus = data.verifyStatus || 'N';
            this.approveStatus = data.approveStatus || 'N';
            this.verifiedDate = data.verifiedDate || null;
            this.approvedDate = data.approvedDate || null;
            this.verifyBy = data.verifyBy;
            this.approvedBy = data.approvedBy;
            this.verifyName = data.verifyName || '';
            this.approvedName = data.approvedName || '';

            this.preparedByName = data.createdName?.trim() || '';
            this.verifiedByName = data.verifyName?.trim() || '';
            this.approvedByName = data.approvedName?.trim() || '';

            if (data.termandCondition && data.termandCondition !== '-') {
              const termIds = data.termandCondition
                .split(',')
                .map((id: string) => parseInt(id.trim()));
              this.loadTermsForEdit(termIds);
            }

            if (data.mMatPurOrdLink && data.mMatPurOrdLink.length > 0) {
              this.loadPOItemsFromEdit(data.mMatPurOrdLink);
            }

            this.poForm.get('projectName')?.disable({ emitEvent: false });
            this.poForm.get('siteName')?.disable({ emitEvent: false });
            this.poForm.get('poType')?.disable({ emitEvent: false });

            if (this.isViewMode) {
              Object.keys(this.poForm.controls).forEach((key) => {
                this.poForm.get(key)?.disable({ emitEvent: false });
              });
            }

            this.viewCheckedFixed = false;
            this.isLoadingEditData = false;
            this.triggerUIUpdate();
            this.cdr.detectChanges();
          })
          .catch((err) => {
            this.isLoadingEditData = false;
            this.showAlert(err.message);
          });
      })
      .catch((err) => {
        this.isLoadingEditData = false;
        this.showAlert('Failed to load purchase order: ' + (err.message || 'Unknown error'));
      });
  }

  toggleItemExpand(item: any): void {
    if (this.expandedItems.has(item)) {
      this.expandedItems.delete(item);
    } else {
      this.expandedItems.add(item);
    }
  }

  isItemExpanded(item: any): boolean {
    return this.expandedItems.has(item);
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
      },
    });
  }


  // private fetchCompanyByProject(projectId: number): void {
  //   if (!projectId || projectId <= 0) {
  //     if (!this.appConfigService.showCompanyDropdownInPOFlow) {
  //       this.poForm.patchValue({ company: '' });
  //     }
  //     return;
  //   }

  //   const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;

  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (response) => {
  //       if (response?.success && response.result?.companyId) {
  //         const companyId = response.result.companyId.toString();
  //         this.poForm.patchValue({ company: companyId }, { emitEvent: false });
  //         console.log(`Company auto-set for Project ${projectId}: ${response.result.companyName} (ID: ${companyId})`);
  //       } else {
  //         console.warn('No company found for project:', projectId);
  //         if (!this.appConfigService.showCompanyDropdownInPOFlow) {
  //           this.poForm.patchValue({ company: '' });
  //         }
  //       }
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => {
  //       console.error('Failed to fetch company by project:', err);
  //       if (!this.appConfigService.showCompanyDropdownInPOFlow) {
  //         this.poForm.patchValue({ company: '' });
  //       }
  //     }
  //   });
  // }


  // Extracted reusable method
  private generateAutoNoForCompany(companyId: string | number): void {
    const entryDate = this.poForm.get('orderDate')?.value || this.getCurrentDate();
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoCompanyWiseWithYearPo?CompanyId=${companyId}&fieldName=PurchaseOrdNo&tableName=materialPurchaseordermaster&formName=MaterialPurOrdMas&EntryDate=${entryDate}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        this.poForm.patchValue({ orderNo: res?.entryAutoNo?.trim() || '' });
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Company-wise PO AutoNo failed:', err);
        this.poForm.patchValue({ orderNo: '' });
        this.cdr.detectChanges();
      },
    });
  }

  // onCompanyChange - gated by config flag
  onCompanyChange(companyId: string): void {
    this.clearFieldError('company');

    if (!companyId || Number(companyId) <= 0) {
      this.generateNextPONoWithDate();
      return;
    }

    if (this.appConfigService.POBillEntryComapnyAPICall) {
      this.generateAutoNoForCompany(companyId);
    } else {
      this.generateNextPONoWithDate();
    }
  }

  // fetchCompanyByProject - trigger autono on first-time auto population
  private fetchCompanyByProject(projectId: number): void {
    if (!projectId || projectId <= 0) {
      if (!this.appConfigService.showCompanyDropdownInPOFlow) {
        this.poForm.patchValue({ company: '' });
      }
      return;
    }

    const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && response.result?.companyId) {
          const companyId = response.result.companyId.toString();
          this.poForm.patchValue({ company: companyId }, { emitEvent: false });
          console.log(`Company auto-set for Project ${projectId}: ${response.result.companyName} (ID: ${companyId})`);

          if (this.appConfigService.POBillEntryComapnyAPICall) {
            this.generateAutoNoForCompany(companyId);
          }
        } else {
          console.warn('No company found for project:', projectId);
          if (!this.appConfigService.showCompanyDropdownInPOFlow) {
            this.poForm.patchValue({ company: '' });
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to fetch company by project:', err);
        if (!this.appConfigService.showCompanyDropdownInPOFlow) {
          this.poForm.patchValue({ company: '' });
        }
      }
    });
  }


  loadPOItemsFromEdit(items: any[]): void {
    this.isInitialEditLoad = true;

    const materialMap = new Map<number, POItem>();

    items.forEach((item: any) => {
      const materialId = item.materialID;

      if (materialMap.has(materialId)) {
        const existing = materialMap.get(materialId)!;
        existing.qty += parseFloat(item.qty);
        existing.balQty += parseFloat(item.qty);
        existing.amount += parseFloat(item.amount);
        existing.discountAmount += parseFloat(item.discntAmount);
        existing.sGstAmount += parseFloat(item.sgstAmount);
        existing.cGstAmount += parseFloat(item.cgstAmount);
        existing.iGstAmount += parseFloat(item.igstAmount);
        existing.netAmount += parseFloat(item.netAmount);
        // Note: We keep the first detailId when aggregating
      } else {
        let sGstDisabled = parseFloat(item.sgstPercentage) > 0;
        let iGstDisabled = parseFloat(item.igstPercentage) > 0;

        materialMap.set(materialId, {
          sno: materialMap.size + 1,
          materialId: materialId,
          materialName: item.materialName?.trim() || `Material ${materialId}`,
          description: item.poDescription || '-',
          balQty: parseFloat(item.BalQty), // ← FIXED: Use BalQty from API
          qty: parseFloat(item.qty), // ← qty = ordered qty in this PO
          unit: item.ScaleName?.trim() || 'Loading...', // ← Use ScaleName directly!
          rate: parseFloat(item.rate),
          amount: parseFloat(item.amount),
          discountPercent: parseFloat(item.discntPercentage),
          discountAmount: parseFloat(item.discntAmount),
          sGstPercent: parseFloat(item.sgstPercentage),
          sGstAmount: parseFloat(item.sgstAmount),
          cGstPercent: parseFloat(item.cgstPercentage),
          cGstAmount: parseFloat(item.cgstAmount),
          iGstPercent: parseFloat(item.igstPercentage),
          iGstAmount: parseFloat(item.igstAmount),
          netAmount: parseFloat(item.netAmount),
          remarks: item.remarks || '-',
          reqMasDetId: item.materialReqOrdDetLinkid,
          scaleID: item.scaleID,
          detailId: item.id,
          sGstDisabled,
          iGstDisabled,
          isQtyInvalid: false,
          isRateInvalid: false,
        });
      }
    });

    this.poItems = Array.from(materialMap.values());
    this.poItems.forEach((item, idx) => {
      item.sno = idx + 1;
    });

    this.calculateTotalsForEditMode();
    this.updateGstFieldStates();
    this.paginationService.updateTotalItems(this.poItems.length);
    this.paginatedPOItems = this.paginationService.getPaginatedData(this.poItems);

    // this.poItems.forEach((item) => this.getScaleNameForEdit(item));

    this.isInitialEditLoad = false;
    this.cdr.detectChanges();
  }

  calculateTotalsForEditMode(): void {
    let itemsTotalNet = 0;
    let itemsSGstTotal = 0;
    let itemsCGstTotal = 0;
    let itemsIGstTotal = 0;

    this.poItems.forEach((item) => {
      itemsTotalNet += item.netAmount;
      itemsSGstTotal += item.sGstAmount;
      itemsCGstTotal += item.cGstAmount;
      itemsIGstTotal += item.iGstAmount;
    });

    const totalCharges = this.freightCharges + this.labourCharges + this.otherCharges;

    let headerSGst = 0;
    let headerCGst = 0;
    let headerIGst = 0;

    if (!this.gstExclusive) {
      headerSGst = (totalCharges * this.sGstPercent) / 100;
      headerCGst = (totalCharges * this.cGstPercent) / 100;
      headerIGst = (totalCharges * this.iGstPercent) / 100;
    } else {
      if (this.sGstPercent + this.cGstPercent === 0 && this.iGstPercent > 0) {
        const factor = 1 + this.iGstPercent / 100;
        const base = totalCharges / factor;
        headerIGst = totalCharges - base;
      } else {
        const factor = 1 + (this.sGstPercent + this.cGstPercent) / 100;
        const base = totalCharges / factor;
        const totalGst = totalCharges - base;
        headerSGst = totalGst / 2;
        headerCGst = totalGst / 2;
      }
    }

    this.netSGstAmount = itemsSGstTotal + headerSGst;
    this.netCGstAmount = itemsCGstTotal + headerCGst;
    this.netIGstAmount = itemsIGstTotal + headerIGst;

    this.sGstAmount = headerSGst;
    this.cGstAmount = headerCGst;
    this.iGstAmount = headerIGst;

    this.discountAmount = (itemsTotalNet * this.discountPercent) / 100;

    const gstOnCharges = headerSGst + headerCGst + headerIGst;
    let subtotal = itemsTotalNet + totalCharges;

    if (!this.gstExclusive) {
      subtotal += gstOnCharges;
    }

    this.netAmount = subtotal - this.discountAmount + this.roundOff;
  }

  loadTermsForEdit(termIds: number[]): void {
    const apiUrl = `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.selectedTerms = response.result.filter((term: any) => termIds.includes(term.id));
          this.cdr.detectChanges();
        }
      },
      error: () => { },
    });
  }

  private mergeOrReplacePOItems(newAggregatedItems: POItem[], isEditMode: boolean): void {
    if (!isEditMode || this.poItems.length === 0) {
      this.poItems = newAggregatedItems;
      return;
    }

    const existingMap = new Map<number, POItem>(
      this.poItems.map((item) => [item.materialId, { ...item }]),
    );

    newAggregatedItems.forEach((newItem) => {
      const existing = existingMap.get(newItem.materialId);

      if (existing) {
        existing.qty += newItem.qty;
        existing.balQty = Math.max(existing.balQty, newItem.balQty);

        if (
          newItem.description &&
          newItem.description !== '-' &&
          (!existing.description || newItem.description.length > existing.description.length)
        ) {
          existing.description = newItem.description;
        }

        if (
          newItem.remarks &&
          newItem.remarks !== '-' &&
          existing.remarks !== newItem.remarks &&
          !existing.remarks.includes(newItem.remarks)
        ) {
          existing.remarks =
            existing.remarks === '-' ? newItem.remarks : `${existing.remarks}; ${newItem.remarks}`;
        }
      } else {
        existingMap.set(newItem.materialId, { ...newItem });
      }
    });

    this.poItems = Array.from(existingMap.values());
    this.poItems.forEach((item, idx) => {
      item.sno = idx + 1;
    });
  }

  loadDetailsBySelectItemApi(
    siteId: number,
    matIds: string,
    reqMasId: number,
    type: string,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const params = {
        SiteId: siteId,
        matId: matIds,
        reqMasId: reqMasId,
        Type: type,
      };

      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SelectItemAndPoGenarate`;

      this.http.put<any>(apiUrl, null, { params }).subscribe({
        next: (response) => {
          if (response.success && Array.isArray(response.result)) {
            const materialMap = new Map<number, POItem>();

            response.result.forEach((item: any) => {
              const materialId = item.materialid;

              const sgstPer = Number(item.sgstper);
              const igstPer = Number(item.igstper);

              if (materialMap.has(materialId)) {
                const existing = materialMap.get(materialId)!;

                existing.qty += Number(item.Qty);
                existing.balQty += Number(item.BalQty);
              } else {
                materialMap.set(materialId, {
                  sno: materialMap.size + 1,

                  materialId: materialId,

                  materialName: item.MaterialName?.trim(),

                  description: item.descrption || '-',

                  qty: Number(item.Qty),

                  balQty: Number(item.BalQty),

                  unit: item.ScaleName?.trim(),

                  rate: Number(item.Rate),

                  amount: 0,

                  discountPercent: Number(item.discper),

                  discountAmount: 0,

                  sGstPercent: sgstPer,
                  sGstAmount: Number(item.sgstamt),

                  cGstPercent: Number(item.cgstper),
                  cGstAmount: Number(item.cgstamt),

                  iGstPercent: igstPer,
                  iGstAmount: Number(item.igstamt),

                  netAmount: 0,

                  remarks: item.remarks || '-',

                  reqMasDetId: item.ReqDetid,

                  scaleID: Number(item.ScaleID),

                  sGstDisabled: sgstPer > 0,
                  iGstDisabled: igstPer > 0,

                  isQtyInvalid: false,
                  isRateInvalid: false,
                });
              }
            });

            const newItems = Array.from(materialMap.values());

            newItems.forEach((item, i) => (item.sno = i + 1));

            this.mergeOrReplacePOItems(newItems, this.isEditMode);

            this.poItems.forEach((item) => {
              this.getScaleName(item.materialId);
              this.calculateAmount(item);
            });

            this.calculateTotals();
            this.updateGstFieldStates();
            this.updatePagination();

            this.cdr.detectChanges();

            resolve();
          } else {
            resolve();
          }
        },

        error: (err) => {
          this.showAlert('Failed to load materials');
          reject(err);
        },
      });
    });
  }

  loadDetailsList(supplierId: number = 0): Promise<void> {
    return new Promise((resolve, reject) => {
      let reqIdList = this.requestList.map((req) => req.reqMasId).join(',');
      if (!reqIdList && this.reqMasId) {
        reqIdList = this.reqMasId.toString();
      }
      if (!reqIdList) {
        if (!this.isEditMode) {
          this.poItems = [];
        }
        this.updatePagination();
        resolve();
        return;
      }

      const params = {
        SiteId: this.siteIdValue,
        Type: this.typeValue,
        SupplierId: supplierId,
        reqMasId: reqIdList,
      };

      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetmaterialByReqordMas`;
      this.http.get<any>(apiUrl, { params }).subscribe({
        next: (response) => {
          if (response.success && Array.isArray(response.result) && response.result.length > 0) {
            const materialMap = new Map<number, POItem>();

            response.result.forEach((item: any) => {
              const materialId = item.materialid;
              const sgstPer = parseFloat(item.sgstper);
              const igstPer = parseFloat(item.igstper);

              if (materialMap.has(materialId)) {
                const existingItem = materialMap.get(materialId)!;
                existingItem.balQty += parseFloat(item.BalQty);
                existingItem.qty += parseFloat(item.Qty);

                if (
                  item.Desption &&
                  item.Desption !== '-' &&
                  item.Desption.length > existingItem.description.length
                ) {
                  existingItem.description = item.Desption;
                }

                if (
                  item.remarks &&
                  item.remarks !== '-' &&
                  !existingItem.remarks.includes(item.remarks)
                ) {
                  existingItem.remarks =
                    existingItem.remarks === '-'
                      ? item.remarks
                      : `${existingItem.remarks}; ${item.remarks}`;
                }
              } else {
                let sGstDisabled = sgstPer > 0;
                let iGstDisabled = igstPer > 0;
                materialMap.set(materialId, {
                  sno: materialMap.size + 1,
                  materialId: materialId,
                  materialName: item.Material || 'Unknown',
                  description: item.Desption || '-',
                  balQty: parseFloat(item.BalQty),
                  qty: parseFloat(item.Qty),
                  unit: 'Loading...',
                  rate: parseFloat(item.Rate),
                  amount: 0,
                  discountPercent: parseFloat(item.disc_per),
                  discountAmount: 0,
                  sGstPercent: sgstPer,
                  crDays: item.CrDays,
                  sGstAmount: parseFloat(item.sgstamt),
                  cGstPercent: parseFloat(item.cgstper),
                  cGstAmount: parseFloat(item.cgstamt),
                  iGstPercent: igstPer,
                  iGstAmount: parseFloat(item.igstamt),
                  netAmount: 0,
                  remarks: item.remarks || '-',
                  reqMasDetId: item.ReqOrdDetid || item.id,
                  scaleID: Number(item.ScaleID),
                  sGstDisabled,
                  iGstDisabled,
                  isQtyInvalid: false,
                  isRateInvalid: false,
                });
              }
            });

            const aggregatedNewItems = Array.from(materialMap.values());
            aggregatedNewItems.forEach((item, index) => {
              item.sno = index + 1;
            });

            this.mergeOrReplacePOItems(aggregatedNewItems, this.isEditMode);

            // Populate termsOfPayment from CrDays (first non-null value wins)
            if (!this.isEditMode) {
              const firstWithCrDays = aggregatedNewItems.find(
                (item) => item.crDays != null && item.crDays !== 0,
              );
              if (firstWithCrDays?.crDays != null) {
                this.termsOfPayment = String(firstWithCrDays.crDays);
              }
            }

            this.poItems.forEach((item) => {
              this.getScaleName(item.materialId);
              this.calculateAmount(item);
            });

            this.calculateTotals();
            this.updateGstFieldStates();
            this.updatePagination();
            this.ngZone.run(() => this.cdr.detectChanges());

            resolve();
          } else {
            if (!this.isEditMode) {
              this.poItems = [];
            }
            this.updatePagination();
            this.cdr.detectChanges();
            resolve();
          }
        },
        error: (err) => {
          this.showAlert('Failed to load materials');
          if (!this.isEditMode) {
            this.poItems = [];
          }
          this.updatePagination();
          this.cdr.detectChanges();
          reject(err);
        },
      });
    });
  }

  getScaleName(materialId: number): void {
    if (!materialId || materialId === 0) return;

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && response.unitName) {
          const item = this.poItems.find((i) => i.materialId === materialId);
          if (item) {
            item.unit = response.unitName;
            this.ngZone.run(() => {
              this.cdr.detectChanges();
            });
          }
        }
      },
      error: () => {
        const item = this.poItems.find((i) => i.materialId === materialId);
        if (item && item.unit === 'Loading...') {
          item.unit = '-';
          this.ngZone.run(() => {
            this.cdr.detectChanges();
          });
        }
      },
    });
  }

  // ============================================================================
  // MODE DETERMINATION
  // ============================================================================

  private setFieldStates(): void {
    if (this.isViewMode) {
      Object.keys(this.poForm.controls).forEach((key) => {
        this.poForm.get(key)?.disable({ emitEvent: false });
      });

      this.supId = 0;

      this.cdr.detectChanges();
      return;
    }

    if (this.isEditMode || this.reqMasId > 0) {
      this.poForm.get('projectName')?.disable({ emitEvent: false });
      this.poForm.get('siteName')?.disable({ emitEvent: false });
      this.poForm.get('poType')?.disable({ emitEvent: false });
      this.poForm.get('orderDate')?.enable({ emitEvent: false });
    } else {
      this.poForm.get('projectName')?.enable({ emitEvent: false });
      this.poForm.get('siteName')?.enable({ emitEvent: false });
      this.poForm.get('poType')?.enable({ emitEvent: false });
      this.poForm.get('orderDate')?.enable({ emitEvent: false });
    }

    this.poForm.get('orderNo')?.disable({ emitEvent: false });

    this.cdr.detectChanges();
  }

  determineCreateMode(): void {
    this.generateNextPONoWithDate();
    this.poForm.patchValue({
      billingType: 'C',
      poType: 'R',
      poMode: this.typeValue || 'CR',
      orderDate: this.getCurrentDate(),
      deliveryDate: this.getCurrentDate(),
    });

    if (this.reqMasId > 0) {
      this.poForm.get('projectName')?.disable();
      this.poForm.get('siteName')?.disable();
      this.poForm.get('poType')?.disable();
    } else {
      this.poForm.get('projectName')?.enable();
      this.poForm.get('siteName')?.enable();
      this.poForm.get('poType')?.enable();
    }

    if (this.reqMasId && this.reqMasId > 0) {
      const reqUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetReqMasDataByPO?Id=${this.reqMasId}&mode=PendingPo`;

      Promise.all([
        this.fetchProjects(this.ProjectIdValue),
        this.fetchSites(this.ProjectIdValue, this.siteIdValue),
        this.fetchRequestList(this.typeValue, this.ProjectIdValue, this.siteIdValue),
        this.http.get<any>(reqUrl).toPromise(),
      ])
        .then(([_, __, ___, reqResponse]) => {
          // Set project/site WITHOUT emitEvent after options are loaded
          this.poForm
            .get('projectName')
            ?.setValue(this.ProjectIdValue.toString(), { emitEvent: false });
          this.poForm.get('siteName')?.setValue(this.siteIdValue.toString(), { emitEvent: false });

          if (reqResponse?.success && Array.isArray(reqResponse.result)) {
            this.requestList = reqResponse.result.map((req: any) => ({
              reqMasId: req.id,
              reqOrdNo: (req.ReqOrdNo || '').trim(),
              reqOrdDate: req.ReqOrdDate || '-',
            }));
            this.updateRequestPagination();
          }

          if (
            this.hasSpecificMaterial &&
            this.reqMasId > 0 &&
            this.ProjectIdValue > 0 &&
            this.siteIdValue > 0
          ) {
            this.loadSelectedMaterialsFlow();
          } else {
            this.loadDetailsList(this.supId);
          }
        })
        .then(() => {
          this.cdr.detectChanges();
        })
        .catch((err) => {
          this.showAlert('Failed to load request details');
        });
    } else {
      this.fetchProjects();
      // ← clearForm() only for pure create (no reqMasId), but DON'T re-fetch already-fetched data
      this.clearForm();
    }
  }

  // generateNextPONo(): void {
  //   const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=${this.ProjectIdValue}&fieldName=PurchaseOrdNo&tableName=MaterialPurchaseOrderMaster&formName=MaterialPurOrdMas`;

  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (poNo) => {
  //       this.ngZone.run(() => {
  //         this.poForm.patchValue({ orderNo: poNo.entryAutoNo });
  //         this.cdr.detectChanges();
  //       });
  //     },
  //     error: () => { },
  //   });
  // }

  private formatDateForApi(dateStr: string): string {
    if (!dateStr) return '';

    // Handle yyyy-mm-dd (from <input type="date">)
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-');
      return `${year}/${month}/${day}`;
    }

    // Already in YYYY/MM/DD? Return as-is
    if (/^\d{4}\/\d{2}\/\d{2}$/.test(dateStr)) {
      return dateStr;
    }

    // Fallback: try parsing as Date
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${year}/${month}/${day}`;
    }

    return ''; // invalid date
  }

  generateNextPONoWithDate(): void {
    const projectId = Number(this.poForm.get('projectName')?.value || this.ProjectIdValue || 0);
    const entryDateRaw = this.poForm.get('orderDate')?.value;

    if (!entryDateRaw) {
      this.poForm.patchValue({ orderNo: '' });
      return;
    }

    const entryDate = this.formatDateForApi(entryDateRaw);

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoBasedOnEntryDate?projectId=${projectId}&fieldName=PurchaseOrdNo&tableName=MaterialPurchaseOrderMaster&formName=MaterialPurOrdMas&EntryDate=${entryDate}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        let poNumber = '';
        if (res?.entryAutoNo) {
          poNumber = res.entryAutoNo.trim();
        } else if (res?.autoNumber) {
          poNumber = res.autoNumber.trim();
        } else if (typeof res === 'string') {
          poNumber = res.trim();
        }

        if (poNumber) {
          this.poForm.patchValue({ orderNo: poNumber });
        } else {
          this.poForm.patchValue({ orderNo: '' });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('PO AutoNo with date failed:', err);
        this.poForm.patchValue({ orderNo: '' });
        this.cdr.detectChanges();
      },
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
      reqOrdNo: (req.ReqOrdNo || '').trim(),
      reqOrdDate: this.formatDate(req.ReqDueDate),
    });

    this.isNewReqSelected = true;

    this.updateRequestPagination();
    this.poForm.patchValue({ requestNo: '' });

    this.loadDetailsList(this.supId).then(() => {
      this.resetAndRefreshPagination();
      this.triggerUIUpdate();
    });
  }

  removeRequest(index: number): void {
    if (this.requestList.length <= 1) {
      this.showAlert('At least one Request No is required.');
      return;
    }

    const removedReq = this.requestList[index];
    const removedReqId = removedReq.reqMasId;

    this.requestList.splice(index, 1);
    this.updateRequestPagination();

    if (this.isEditMode || this.isViewMode) {
      this.showAlert(
        `Request ${removedReq.reqOrdNo} removed from list.\n` +
        `Associated PO items remain visible and editable (edit mode behavior).`,
      );
      this.calculateTotals();
      this.updatePagination();
      this.triggerUIUpdate();
      return;
    }

    const beforeLength = this.poItems.length;

    this.showAlert(`Removing request ${removedReq.reqOrdNo} and refreshing items...`);

    this.loadDetailsList(this.supId)
      .then(() => {
        const removedCount = beforeLength - this.poItems.length;

        let message = `Request ${removedReq.reqOrdNo} removed.`;
        if (removedCount > 0) {
          message += ` ${removedCount} item(s) also removed/updated.`;
        } else {
          message += ` No items were affected (may already be zero pending).`;
        }

        this.showAlert(message);

        // Refresh everything
        this.resetAndRefreshPagination();
        this.calculateTotals();
        this.updateTabErrorCounts();
        this.triggerUIUpdate();
      })
      .catch((err) => {
        console.error('Refresh after remove failed', err);
        this.showAlert('Failed to refresh items after removing request. Please try again.');
      });
  }

  // ============================================================================
  // CALCULATIONS
  // ============================================================================

  calculateAmount(item: POItem): void {
    if (this.isInitialEditLoad) {
      return;
    }

    item.amount = item.qty * item.rate;

    item.discountAmount = (item.amount * item.discountPercent) / 100;
    const subtotalAfterDiscount = item.amount - item.discountAmount;

    if (!this.gstExclusive) {
      item.sGstAmount = (subtotalAfterDiscount * item.sGstPercent) / 100;
      item.cGstAmount = (subtotalAfterDiscount * item.cGstPercent) / 100;
      item.iGstAmount = (subtotalAfterDiscount * item.iGstPercent) / 100;

      item.netAmount = subtotalAfterDiscount + item.sGstAmount + item.cGstAmount + item.iGstAmount;
    } else {
      item.netAmount = subtotalAfterDiscount;

      if (item.sGstPercent + item.cGstPercent === 0 && item.iGstPercent > 0) {
        const factor = 1 + item.iGstPercent / 100;
        const baseAmount = subtotalAfterDiscount / factor;
        item.iGstAmount = subtotalAfterDiscount - baseAmount;
        item.sGstAmount = 0;
        item.cGstAmount = 0;
      } else {
        const factor = 1 + (item.sGstPercent + item.cGstPercent) / 100;
        const baseAmount = subtotalAfterDiscount / factor;
        const totalGst = subtotalAfterDiscount - baseAmount;
        item.sGstAmount = totalGst / 2;
        item.cGstAmount = totalGst / 2;
        item.iGstAmount = 0;
      }
    }

    if (item.sGstPercent > 0) {
      item.iGstPercent = 0;
      item.iGstAmount = 0;
      item.iGstDisabled = true;
      item.sGstDisabled = false;
    } else if (item.iGstPercent > 0) {
      item.sGstPercent = 0;
      item.cGstPercent = 0;
      item.sGstAmount = 0;
      item.cGstAmount = 0;
      item.sGstDisabled = true;
      item.iGstDisabled = false;
    } else {
      item.sGstDisabled = false;
      item.iGstDisabled = false;
    }

    this.cdr.detectChanges();
  }

  calculateTotals(): void {
    if (this.isInitialEditLoad) {
      this.calculateTotalsForEditMode();
      return;
    }

    // STEP 1: Sum all item totals
    let itemsTotalNet = 0;
    let itemsSGstTotal = 0;
    let itemsCGstTotal = 0;
    let itemsIGstTotal = 0;

    this.poItems.forEach((item) => {
      itemsTotalNet += item.netAmount;
      itemsSGstTotal += item.sGstAmount;
      itemsCGstTotal += item.cGstAmount;
      itemsIGstTotal += item.iGstAmount;
    });

    // STEP 2: Calculate total charges
    const totalCharges = this.freightCharges + this.labourCharges + this.otherCharges;

    // STEP 3: Calculate GST on charges (header-level GST)
    let headerSGst = 0;
    let headerCGst = 0;
    let headerIGst = 0;

    if (!this.gstExclusive) {
      headerSGst = (totalCharges * this.sGstPercent) / 100;
      headerCGst = (totalCharges * this.cGstPercent) / 100;
      headerIGst = (totalCharges * this.iGstPercent) / 100;
    } else {
      if (this.sGstPercent + this.cGstPercent === 0 && this.iGstPercent > 0) {
        const factor = 1 + this.iGstPercent / 100;
        const base = totalCharges / factor;
        headerIGst = totalCharges - base;
      } else {
        const factor = 1 + (this.sGstPercent + this.cGstPercent) / 100;
        const base = totalCharges / factor;
        const totalGst = totalCharges - base;
        headerSGst = totalGst / 2;
        headerCGst = totalGst / 2;
      }
    }

    // STEP 4: Update net GST amounts (items + charges)
    this.netSGstAmount = itemsSGstTotal + headerSGst;
    this.netCGstAmount = itemsCGstTotal + headerCGst;
    this.netIGstAmount = itemsIGstTotal + headerIGst;

    // Update individual GST amounts for display
    this.sGstAmount = headerSGst;
    this.cGstAmount = headerCGst;
    this.iGstAmount = headerIGst;

    // STEP 5: Calculate discount (ONLY on item net amounts, NOT on charges/GST)
    this.discountAmount = (itemsTotalNet * this.discountPercent) / 100;

    // STEP 6: Calculate final net amount
    // Formula: Items + Charges + GST(if exclusive) - Discount - RoundOff
    const gstOnCharges = headerSGst + headerCGst + headerIGst;

    let subtotal = itemsTotalNet + totalCharges;

    if (!this.gstExclusive) {
      // In exclusive mode, add GST on charges to subtotal
      subtotal += gstOnCharges;
    }
    // In inclusive mode, GST is already included in totalCharges

    this.netAmount = subtotal - this.discountAmount + this.roundOff;
  }

  updateGstFieldStates(): void {
    this.poItems.forEach((item) => {
      if (item.sGstPercent === 0 && item.iGstPercent !== 0) {
        item.sGstDisabled = true;
        item.iGstDisabled = false;
      } else if (item.sGstPercent !== 0 && item.iGstPercent === 0) {
        item.sGstDisabled = false;
        item.iGstDisabled = true;
      } else {
        item.sGstDisabled = false;
        item.iGstDisabled = false;
      }
    });
    this.cdr.detectChanges();
  }

  onGstExclusiveChange(): void {
    // Recalculate all items when mode changes
    this.poItems.forEach((item) => this.calculateAmount(item));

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

  getTotalDiscountAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.discountAmount, 0);
  }

  getTotalSGstAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.sGstAmount, 0);
  }

  getTotalCGstAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.cGstAmount, 0);
  }

  getTotalIGstAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.iGstAmount, 0);
  }

  getTotalNetAmount(): number {
    return this.poItems.reduce((sum, item) => sum + item.netAmount, 0);
  }

  // ============================================================================
  // INPUT EVENT HANDLERS
  // ============================================================================

  trackByMaterialId(index: number, item: POItem): number | string {
    return item.materialId; // or item.sno if multiple same materialId
  }

  onTableQtyInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value);

    item.qty = val;
    item.isQtyInvalid = val <= 0 || val > item.balQty;

    if (item.isQtyInvalid) {
      this.showValidationErrors = true;
      if (val > item.balQty) {
        this.showAlert('Qty must be less than or equal to Bal Qty.');
      }
    }

    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
  }

  onTableRateInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value);

    item.rate = val;
    item.isRateInvalid = val <= 0;

    if (item.isRateInvalid) {
      this.showValidationErrors = true; // ← ADD THIS
      console.log(' this.showValidationErrors :', this.showValidationErrors);
    }

    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  onTableDiscountPercentInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value);

    item.discountPercent = val;

    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  onTableSGstPercentInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // Sanitize input
    val = val.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    const num = val === '' || val === '.' ? 0 : parseFloat(val);

    // Update item percentages
    item.sGstPercent = num;
    item.cGstPercent = num; // Auto-sync CGST

    // Handle SGST/IGST mutual exclusivity
    if (num > 0) {
      item.iGstPercent = 0;
      item.iGstAmount = 0;
      item.iGstDisabled = true;
      item.sGstDisabled = false;
    } else {
      item.iGstDisabled = false;
    }

    // ⚠️ CRITICAL: Recalculate this item first
    this.calculateAmount(item);

    // ⚠️ CRITICAL: Then recalculate totals
    this.calculateTotals();

    // Update field states
    this.updateGstFieldStates();
    this.updateTabErrorCounts();

    // Force UI update
    this.cdr.detectChanges();
  }

  onTableSGstPercentBlur(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '0') {
      input.value = '0.00';
      item.sGstPercent = 0;
      item.cGstPercent = 0;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      input.value = num.toFixed(2);
      item.sGstPercent = num;
      item.cGstPercent = num;
    }

    // Recalculate on blur
    this.calculateAmount(item);
    this.calculateTotals();
    this.cdr.detectChanges();
  }

  onTableIGstPercentInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value);

    item.iGstPercent = val;

    // Handle IGST/SGST mutual exclusivity
    if (val > 0) {
      item.sGstPercent = 0;
      item.cGstPercent = 0;
      item.sGstAmount = 0;
      item.cGstAmount = 0;
      item.sGstDisabled = true;
      item.iGstDisabled = false;
    } else {
      item.sGstDisabled = false;
    }

    this.calculateAmount(item);
    this.calculateTotals();
    this.updateGstFieldStates();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  // Blur
  onTableQtyBlur(event: any, materialName: string): void {
    console.log('onTableQtyBlur starting....');
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.poItems.find((m) => m.materialName === materialName);
    if (!item) return;

    if (!val || val === '' || val === '0') {
      console.log('no value...');
      input.value = '0.00';
      item.qty = 0;
      item.isQtyInvalid = true;
    } else {
      console.log('going to show.');
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (num > item.balQty) {
          this.showAlert('Qty must be less than or equal to Bal Qty.');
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
      item.isRateInvalid = true;
      this.showValidationErrors = true; // ← ADD THIS
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (num <= 0) {
          item.isRateInvalid = true;
          this.showValidationErrors = true; // ← ADD THIS
        } else {
          item.isRateInvalid = false;
        }
        input.value = num.toFixed(2);
        item.rate = parseFloat(num.toFixed(2));
      } else {
        input.value = '0.00';
        item.rate = 0;
        item.isRateInvalid = true;
        this.showValidationErrors = true; // ← ADD THIS
      }
    }

    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  onTableDiscountPercentChange(item: POItem): void {
    const input = event?.target as HTMLInputElement;
    if (input) {
      let val = input.value.trim();
      if (!val || val === '' || val === '0') {
        input.value = '0.00';
        item.discountPercent = 0;
      } else {
        const num = parseFloat(val.replace(/[^0-9.]/g, ''));
        if (!isNaN(num)) {
          input.value = num.toFixed(2);
          item.discountPercent = parseFloat(num.toFixed(2));
        } else {
          input.value = '0.00';
          item.discountPercent = 0;
        }
      }
    }

    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  onTableSGstPercentChange(item: POItem): void {
    const input = event?.target as HTMLInputElement;
    if (input) {
      let val = input.value.trim();
      if (!val || val === '' || val === '0') {
        input.value = '0.00';
        item.sGstPercent = 0;
        item.cGstPercent = 0;
      } else {
        const num = parseFloat(val.replace(/[^0-9.]/g, ''));
        if (!isNaN(num)) {
          input.value = num.toFixed(2);
          item.sGstPercent = parseFloat(num.toFixed(2));
          item.cGstPercent = parseFloat(num.toFixed(2));

          if (num > 0) {
            item.iGstPercent = 0;
            item.iGstAmount = 0;
            item.iGstDisabled = true;
            item.sGstDisabled = false;
          } else {
            item.iGstDisabled = false;
          }
        } else {
          input.value = '0.00';
          item.sGstPercent = 0;
          item.cGstPercent = 0;
        }
      }
    }

    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateGstFieldStates();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  onTableIGstPercentChange(item: POItem): void {
    const input = event?.target as HTMLInputElement;
    if (input) {
      let val = input.value.trim();
      if (!val || val === '' || val === '0') {
        input.value = '0.00';
        item.iGstPercent = 0;
      } else {
        const num = parseFloat(val.replace(/[^0-9.]/g, ''));
        if (!isNaN(num)) {
          input.value = num.toFixed(2);
          item.iGstPercent = parseFloat(num.toFixed(2));

          if (num > 0) {
            item.sGstPercent = 0;
            item.sGstAmount = 0;
            item.cGstPercent = 0;
            item.cGstAmount = 0;
            item.sGstDisabled = true;
            item.iGstDisabled = false;
          } else {
            item.sGstDisabled = false;
          }
        } else {
          input.value = '0.00';
          item.iGstPercent = 0;
        }
      }
    }

    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateGstFieldStates();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  isSGstFieldDisabled(item: POItem): boolean {
    return this.supId === 0 || item.sGstDisabled === true || this.isViewMode;
  }

  isIGstFieldDisabled(item: POItem): boolean {
    return this.supId === 0 || item.iGstDisabled === true || this.isViewMode;
  }

  onNumericFieldFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value.trim();
    const numericVal = parseFloat(currentValue.replace(/[^0-9.\-]/g, '')) || 0;
    if (numericVal === 0) {
      input.value = '';
    }
  }

  formatNum(val: number): string {
    if (val === null || val === undefined || isNaN(val)) return '0.00';
    return Number(val).toFixed(2);
  }

  blockNonNumericAllowMinus(event: KeyboardEvent): void {
    const controlKeys = new Set([
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'End',
      'Home',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
    ]);
    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (event.key === '.') {
      const input = event.target as HTMLInputElement;
      if (input && input.value.replace(/[+-]/, '').indexOf('.') === -1) return;
    }
    // Allow + at position 0 only
    if (event.key === '+') {
      const input = event.target as HTMLInputElement;
      if (input.selectionStart === 0 && !input.value.includes('+') && !input.value.includes('-'))
        return;
    }
    // Allow - at position 0 only
    if (event.key === '-') {
      const input = event.target as HTMLInputElement;
      if (input.selectionStart === 0 && !input.value.includes('-') && !input.value.includes('+'))
        return;
    }
    event.preventDefault();
  }

  onNumericFieldBlur(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // If empty or just sign/dot, treat as zero
    if (!val || val === '.' || val === '-' || val === '+') {
      val = '0';
    }

    const allowNegative = fieldName === 'roundOff';
    let num: number;

    if (allowNegative) {
      num = parseFloat(val.replace(/[^0-9.\-\+]/g, ''));
    } else {
      num = parseFloat(val.replace(/[^0-9.]/g, ''));
    }

    if (isNaN(num)) num = 0;

    const formattedValue = parseFloat(num.toFixed(2));

    // Always write 0.00 — never leave blank
    if (fieldName === 'roundOff') {
      if (formattedValue > 0) {
        input.value = '+' + formattedValue.toFixed(2);
      } else if (formattedValue < 0) {
        input.value = formattedValue.toFixed(2);
      } else {
        input.value = '0.00';
      }
    } else {
      input.value = formattedValue.toFixed(2); // 0 → "0.00" always
    }

    switch (fieldName) {
      case 'freightCharges':
        this.freightCharges = formattedValue;
        this.freightChargesDisplay = formattedValue.toFixed(2); // always "0.00"
        break;
      case 'labourCharges':
        this.labourCharges = formattedValue;
        this.labourChargesDisplay = formattedValue.toFixed(2);
        break;
      case 'otherCharges':
        this.otherCharges = formattedValue;
        this.otherChargesDisplay = formattedValue.toFixed(2);
        break;
      case 'sGstPercent':
        this.sGstPercent = formattedValue;
        this.cGstPercent = formattedValue;
        this.sGstPercentDisplay = formattedValue.toFixed(2);
        break;
      case 'iGstPercent':
        this.iGstPercent = formattedValue;
        this.iGstPercentDisplay = formattedValue.toFixed(2);
        break;
      case 'discountPercent':
        this.discountPercent = formattedValue;
        this.discountPercentDisplay = formattedValue.toFixed(2);
        break;
      case 'roundOff':
        this.roundOff = formattedValue;
        if (formattedValue > 0) {
          this.roundOffDisplay = '+' + formattedValue.toFixed(2);
        } else if (formattedValue < 0) {
          this.roundOffDisplay = formattedValue.toFixed(2);
        } else {
          this.roundOffDisplay = '0.00';
        }
        break;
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
      // Extract sign prefix (+ or -)
      const signMatch = val.match(/^([+-])/);
      const sign = signMatch ? signMatch[1] : '';
      // Strip all non-numeric except dot from the rest
      let digits = val.replace(/^[+-]/, '').replace(/[^0-9.]/g, '');
      // Only one decimal point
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
      case 'freightCharges':
        this.freightCharges = num;
        break;
      case 'labourCharges':
        this.labourCharges = num;
        break;
      case 'otherCharges':
        this.otherCharges = num;
        break;
      case 'sGstPercent':
        this.sGstPercent = num;
        this.cGstPercent = num;
        break;
      case 'cGstPercent':
        this.cGstPercent = num;
        break;
      case 'iGstPercent':
        this.iGstPercent = num;
        break;
      case 'discountPercent':
        this.discountPercent = num;
        break;
      case 'roundOff':
        this.roundOff = num;
        break;
    }

    this.calculateTotals();
  }

  blockNonNumeric(event: KeyboardEvent): void {
    if (event.key === '-') {
      const input = event.target as HTMLInputElement;
      if (input.selectionStart === 0 && !input.value.includes('-')) return;
      event.preventDefault();
      return;
    }

    const controlKeys = new Set([
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'End',
      'Home',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
    ]);

    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return;

    const isDigit = /^[0-9]$/.test(event.key);
    if (isDigit) return;

    const isDot = event.key === '.';
    if (isDot) {
      const input = event.target as HTMLInputElement;
      if (input && input.value.indexOf('.') === -1) return;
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


  onProjectChange(selectedProjectId: string): void {
    if (!selectedProjectId) {
      this.siteOptions = [];
      this.poForm.patchValue({ siteName: '' });
      if (!this.appConfigService.showCompanyDropdownInPOFlow) {
        this.poForm.patchValue({ company: '' });
      }
      return;
    }

    const projectId = parseInt(selectedProjectId);
    this.ProjectIdValue = projectId;

    // Only auto-fetch company when dropdown is disabled (user can't pick manually)
    if (!this.appConfigService.showCompanyDropdownInPOFlow) {
      this.fetchCompanyByProject(projectId);
    }


    // Rest of your existing logic...
    if (!this.isEditMode && !this.isViewMode) {
      this.generateNextPONoWithDate();
    }

    this.siteOptions = [];
    this.poForm.patchValue({ siteName: '' }, { emitEvent: false });

    this.supId = 0;
    this.poForm.patchValue({ supplierName: '' }, { emitEvent: false });

    this.poForm.patchValue({ requestNo: '' }, { emitEvent: false });
    this.requestNumberOptions = [];

    this.requestList = [];
    this.paginatedRequestList = [];

    this.poItems = [];
    this.paginatedPOItems = [];
    this.paginationService.initialize(0, 10);

    this.calculateTotals();
    this.updateTabErrorCounts();

    this.fetchSites(projectId);
    this.clearFieldError('projectName');
    this.cdr.detectChanges();
  }

  onSiteChange(selectedSiteId: string): void {
    if (!selectedSiteId) {
      return;
    }

    const siteId = parseInt(selectedSiteId);
    this.siteIdValue = siteId;

    // Clear supplier
    this.supId = 0;
    this.poForm.patchValue({ supplierName: '' }, { emitEvent: false });

    // Clear request number dropdown selection
    this.poForm.patchValue({ requestNo: '' }, { emitEvent: false });
    this.requestNumberOptions = [];

    // Clear request list table
    this.requestList = [];
    this.paginatedRequestList = [];

    // Clear PO items table
    this.poItems = [];
    this.paginatedPOItems = [];
    this.paginationService.initialize(0, 10);

    // Recalculate totals (zeroes everything)
    this.calculateTotals();
    this.updateTabErrorCounts();

    // Load request numbers for the new site
    const projectId = parseInt(this.poForm.get('projectName')?.value || '0');
    const poMode = this.poForm.get('poMode')?.value;
    if (siteId !== 0 && projectId !== 0 && poMode) {
      this.fetchRequestList(poMode, projectId, siteId);
    }

    this.clearFieldError('siteName');
    this.cdr.detectChanges();
  }

  onSupplierChange(selectedSupplierId: string): void {
    if (!selectedSupplierId) {
      this.supId = 0;
      return;
    }

    const newSupId = parseInt(selectedSupplierId, 10);
    if (newSupId === this.supId) {
      return;
    }

    this.supId = newSupId;
    this.clearFieldError('supplierName');

    if (this.isViewMode) {
      // this.showAlert('Supplier cannot be changed in edit/view mode.');
      this.poForm.patchValue({ supplierName: this.supId.toString() }, { emitEvent: false });
      return;
    }

    if (this.hasSpecificMaterial === true && this.isNewReqSelected === false) {
      this.loadSelectedMaterialsFlow();
    } else {
      this.loadDetailsList(this.supId);
    }

    this.cdr.detectChanges();
  }

  onContactPersonChange(selectedContactPersonId: string): void {
    if (!selectedContactPersonId) {
      this.contactNo = '';
      this.poForm.patchValue({ contactNo: '' });
      return;
    }

    // ✅ Skip auto-update during edit mode loading
    if (this.isLoadingEditData) {
      return;
    }

    const contactPersonId = parseInt(selectedContactPersonId, 10);
    const selectedEmp = this.originalContactPersons.find((emp) => emp.id === contactPersonId);
    if (selectedEmp) {
      this.contactNo =
        selectedEmp.contactNo && selectedEmp.contactNo !== 'string' ? selectedEmp.contactNo : '';
      this.poForm.patchValue({ contactNo: this.contactNo });
    } else {
      this.contactNo = '';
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
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success && Array.isArray(response.result)) {
            this.allTerms = response.result.map((item: any) => ({
              ...item,
              selected: false,
              alreadyAdded: this.selectedTerms.some((s) => s.id === item.id),
            }));
            this.filteredTerms = [...this.allTerms];
          } else {
            this.termsError = 'Failed to load terms and conditions';
          }
          this.termsLoading = false;
          this.cdr.detectChanges();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.termsError = 'Error loading terms. Please try again.';
          this.termsLoading = false;
          this.cdr.detectChanges();
        });
      },
    });
  }

  onTermsSearch() {
    const term = (this.termsSearchText || '').toLowerCase().trim();
    if (!term) {
      this.filteredTerms = [...this.allTerms];
    } else {
      this.filteredTerms = this.allTerms.filter((t) => t.termsCond?.toLowerCase().includes(term));
    }
    this.updateSelectAllState();
  }

  toggleSelectAllTerms() {
    const checked = this.selectAllTermsChecked;
    this.filteredTerms.forEach((t) => (t.selected = checked));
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
    this.selectAllTermsChecked = this.filteredTerms.every((t) => t.selected);
  }

  addSelectedTerms() {
    const newlySelected = this.allTerms.filter(
      (t) => t.selected && !this.selectedTerms.some((existing) => existing.id === t.id),
    );

    if (newlySelected.length === 0) {
      this.showAlert('No new terms selected or all already added.');
      return;
    }

    this.selectedTerms = [...this.selectedTerms, ...newlySelected];

    this.allTerms.forEach((t) => (t.selected = false));
    this.filteredTerms.forEach((t) => (t.selected = false));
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
    this.cdr.detectChanges(); // ← ADD THIS so modal opens immediately with loader

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetSupplierListByMatId?materialID=${materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result) && response.result.length > 0) {
          this.supplierRateData = response.result;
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
      this.showAlert(
        'Save Process Not Done with out Material Purchase Order List (Qty or Rate is Empty)',
      );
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

    const validation = this.validateAllTabsAndRedirect();

    if (!validation.isValid) {
      this.selectTab(validation.firstErrorTab);

      this.showAlert(`Please fix the following issues:\n\n• ${validation.errorMessage}`);

      // Show validation errors
      this.showValidationErrors = true;

      // Update UI
      this.cdr.detectChanges();

      return;
    }

    // Proceed with save/update
    if (this.isEditMode || this.isViewMode) {
      this.onUpdate();
    } else {
      this.onSave();
    }
  }


  private getCompanyId(): number {
    const formValue = this.poForm.get('company')?.value;
    if (formValue && Number(formValue) > 0) {
      return Number(formValue);
    }

    if (this.ProjectIdValue > 0) {
      console.warn(`Company ID not found in form. Using Project fallback logic.`);
    }

    return 0;
  }

  onSave(): void {
    // if (!this.validate()) {
    //   return;
    // }

    this.isSaving = true;

    const termsAndConditions =
      this.selectedTerms.length > 0 ? this.selectedTerms.map((t) => t.id).join(',') : '-';

    const companyId = Number(this.poForm.get('company')?.value);

    const payload = {
      id: 0,
      purchaseOrdNo: this.poForm.get('orderNo')?.value || '',
      purchaseOrdDate: this.poForm.get('orderDate')?.value,
      projectID: Number(this.poForm.get('projectName')?.value),
      siteID: Number(this.poForm.get('siteName')?.value),
      supplierID: Number(this.poForm.get('supplierName')?.value),
      remarks: this.poForm.get('remarks')?.value || '-',
      preparedBy: this.sessionEmpId,
      approveStatus: 'N',
      approvedBy: 0,
      deliveryDate: this.poForm.get('deliveryDate')?.value,
      amedmentStatus: 'N',
      purchaseType: this.poForm.get('poMode')?.value || 'CR',
      isRent: 0,
      discntPercentage: this.discountPercent,
      discntAmount: this.discountAmount,
      sgstPercentage: this.sGstPercent,
      sgstAmount: this.sGstAmount,
      cgstPercentage: this.cGstPercent,
      cgstAmount: this.cGstAmount,
      igstPercentage: this.iGstPercent,
      igstAmount: this.iGstAmount,
      frieghtCharge: this.freightCharges,
      labCharge: this.labourCharges,
      roundOff: this.roundOff,
      netAmount: this.netAmount,
      vatType: this.gstExclusive ? 'Y' : 'N',
      billType: this.poForm.get('billingType')?.value || 'C',
      tallyType: this.poForm.get('tallyType')?.value || 'P',
      paymentModId: Number(this.poForm.get('paymentMode')?.value),
      contactPerson: parseInt(this.poForm.get('contactPerson')?.value) || '',
      contactNo: this.poForm.get('contactNo')?.value || '0',
      payterms: this.termsOfPayment || '0.00',
      mailStatus: 'N',
      oldPoNo: '',
      approvedDate: null,
      verifyBy: 0,
      verifyStatus: 'N',
      mailDate: null,
      otherCharges: this.otherCharges,
      totalCharges: this.freightCharges + this.labourCharges + this.otherCharges,
      netSGSTAmt: this.netSGstAmount,
      netCGSTAmt: this.netCGstAmount,
      netIGSTAmt: this.netIGstAmount,
      termandCondition: termsAndConditions,
      contactNo1: '',
      contactPerson1: '',
      verifiedDate: null,
      createdBy: this.sessionEmpId,
      createdDt: new Date().toISOString(),
      updatedBy: 0,
      updatedDate: new Date().toISOString(),
      projectName: '',
      siteName: '',
      supplierName: '',
      createdName: this.sessionEmpName,
      approvedName: '',
      against: '',
      supplierQuoteId: 0,
      companyId: this.getCompanyId(),
      materialReqOrdMasId: this.requestList.map((r) => r.reqMasId).join(',') || '',
      mMatPurOrdLink: this.poItems.map((item) => ({
        id: 0,
        materialPurOrdMasid: 0,
        materialID: item.materialId,
        type: 'R',
        qty: item.qty,
        scaleID: item.scaleID,
        rate: item.rate,
        amount: item.amount,
        discntPercentage: item.discountPercent,
        discntAmount: item.discountAmount,
        vatPer: 0,
        vatAmount: 0,
        sgstPercentage: item.sGstPercent,
        sgstAmount: item.sGstAmount,
        cgstPercentage: item.cGstPercent,
        cgstAmount: item.cGstAmount,
        igstPercentage: item.iGstPercent,
        igstAmount: item.iGstAmount,
        netAmount: item.netAmount,
        remarks: item.remarks || '-',
        poDescription: item.description || '-',
        materialReqOrdDetLinkid: item.reqMasDetId,
        reqQty: item.qty,
        reqRate: item.rate,

        // going to remove
        addQty: 0,
        lessQty: 0,
        amedmentRate: 0,
        amedDisPercen: 0,
        amendSGSTPercen: 0,
        amendCGSTPercen: 0,
        amendIGSTPercen: 0,
        gstRevised: 0,

        createdBy: this.sessionEmpId,
        createdDt: new Date().toISOString(),
      })),
    };

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/AddPurchaseOrder`;

    this.http.post<any>(apiUrl, payload).subscribe({
      next: (response) => {
        this.isSaving = false;

        if (response?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: response?.message,
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate([this.getSuccessRedirectUrl()]),
              autoRedirectUrl: this.getSuccessRedirectUrl(),
              autoHideDuration: 2000,
            });
          });
        } else {
          this.showAlert(
            'Sorry, save process failed. Response: ' + JSON.stringify(response.message),
          );
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.showAlert('Error while creating purchase order: ' + (err.message || 'Unknown error'));
      },
    });
  }

  // ============================================================================
  // FINAL PART - Utility Methods and Remaining Functions
  // ============================================================================

  onUpdate(): void {
    this.isSaving = true;

    if (this.isVerifyMode || this.typeOriginal === '1') {
      this.verifyStatus = 'Y';
      this.verifyBy = this.sessionEmpId;
      this.verifiedDate = new Date().toISOString();
      this.verifyName = this.sessionEmpName;
    }

    if (this.isApproveMode || this.typeOriginal === '2' || this.typeOriginal === '3') {
      this.approveStatus = 'Y';
      this.approvedBy = this.sessionEmpId;
      this.approvedDate = new Date().toISOString();
      this.approvedName = this.sessionEmpName;
    }

    if (this.typeOriginal === '10') {
      this.showAlert('View-only mode. Cannot update.');
      this.isSaving = false;
      return;
    }

    const termsAndConditions =
      this.selectedTerms.length > 0 ? this.selectedTerms.map((t) => t.id).join(',') : '-';

    const payload = {
      id: this.updateId,
      purchaseOrdNo: this.poForm.get('orderNo')?.value || '',
      purchaseOrdDate: this.poForm.get('orderDate')?.value,
      projectID: Number(this.poForm.get('projectName')?.value),
      siteID: Number(this.poForm.get('siteName')?.value),
      supplierID: Number(this.poForm.get('supplierName')?.value),
      remarks: this.poForm.get('remarks')?.value || '-',
      preparedBy: this.sessionEmpId,
      approveStatus: this.approveStatus,
      approvedBy: this.approvedBy,
      deliveryDate: this.poForm.get('deliveryDate')?.value,
      amedmentStatus: 'N',
      purchaseType: this.poForm.get('poMode')?.value,
      isRent: 0,
      discntPercentage: this.discountPercent,
      discntAmount: this.discountAmount,
      sgstPercentage: this.sGstPercent,
      sgstAmount: this.sGstAmount,
      cgstPercentage: this.cGstPercent,
      cgstAmount: this.cGstAmount,
      igstPercentage: this.iGstPercent,
      igstAmount: this.iGstAmount,
      frieghtCharge: this.freightCharges,
      labCharge: this.labourCharges,
      roundOff: this.roundOff,
      netAmount: this.netAmount,
      vatType: this.gstExclusive ? 'Y' : 'N',
      billType: this.poForm.get('billingType')?.value || 'C',
      tallyType: this.poForm.get('tallyType')?.value,
      paymentModId: Number(this.poForm.get('paymentMode')?.value),
      contactPerson: parseInt(this.poForm.get('contactPerson')?.value),
      // contactNo: this.contactNo || '0',
      contactNo: this.poForm.get('contactNo')?.value || '0',
      payterms: this.termsOfPayment || '0.00',
      mailStatus: 'N',
      oldPoNo: '',
      approvedDate: this.approvedDate,
      verifyBy: this.verifyBy,
      verifyStatus: this.verifyStatus,
      mailDate: null,
      otherCharges: this.otherCharges,

      totalCharges: this.freightCharges + this.labourCharges + this.otherCharges,

      netSGSTAmt: this.netSGstAmount,
      netCGSTAmt: this.netCGstAmount,
      netIGSTAmt: this.netIGstAmount,
      termandCondition: termsAndConditions,
      contactNo1: '',
      contactPerson1: '',
      verifiedDate: this.verifiedDate,
      createdBy: this.sessionEmpId,
      createdDt: new Date().toISOString(),
      updatedBy: this.sessionEmpId,
      updatedDate: new Date().toISOString(),
      projectName: '',
      siteName: '',
      supplierName: '',
      createdName: this.sessionEmpName,
      approvedName: this.approvedName,
      supplierQuoteId: 0,
      companyId: this.getCompanyId(),
      materialReqOrdMasId: this.requestList.map((r) => r.reqMasId).join(',') || '',
      mMatPurOrdLink: this.poItems.map((item) => ({
        id: item.detailId,
        materialPurOrdMasid: this.updateId!,
        materialID: item.materialId,
        materialName: item.materialName,
        type: 'R',
        qty: item.qty,
        scaleID: item.scaleID,
        rate: item.rate,
        amount: item.amount,
        discntPercentage: item.discountPercent,
        discntAmount: item.discountAmount,
        vatPer: 0,
        vatAmount: 0,
        sgstPercentage: item.sGstPercent,
        sgstAmount: item.sGstAmount,
        cgstPercentage: item.cGstPercent,
        cgstAmount: item.cGstAmount,
        igstPercentage: item.iGstPercent,
        igstAmount: item.iGstAmount,
        netAmount: item.netAmount,
        remarks: item.remarks || '-',
        poDescription: item.description || '-',
        materialReqOrdDetLinkid: item.reqMasDetId,
        reqQty: item.qty,
        reqRate: item.rate,

        // going to remove
        addQty: 0,
        lessQty: 0,
        amedmentRate: 0,
        amedDisPercen: 0,
        amendSGSTPercen: 0,
        amendCGSTPercen: 0,
        amendIGSTPercen: 0,
        gstRevised: 0,

        createdBy: this.sessionEmpId,
        createdDt: new Date().toISOString(),
      })),
    };

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/UpdatePurchaseOrderDetails?id=${this.updateId}`;
    this.http.put<any>(apiUrl, payload).subscribe({
      next: (response) => {
        this.isSaving = false;
        if (response?.success) {
          this.successModalService.show({
            message: response.result,
            ctaText: 'Go to List',
            onCTA: () => this.router.navigate([this.getSuccessRedirectUrl()]),
            autoRedirectUrl: this.getSuccessRedirectUrl(),
            autoHideDuration: 2000,
          });
        } else {
          this.showAlert('Update failed. Response: ' + JSON.stringify(response.message));
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.showAlert('Error while updating purchase order: ' + (err.message || 'Unknown error'));
      },
    });
  }

  onCancel(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    if (this.isVerifyMode) {
      this.router.navigate(['/powo-verification-pending']);
    } else if (this.isApproveMode) {
      this.router.navigate(['/powo-approval-pending']);
    } else {
      this.router.navigate(['/purchase-order-list']);
    }
  }

  clearForm(): void {
    this.showValidationErrors = false;
    this.generateNextPONoWithDate();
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
    this.discountPercent = 0;
    this.discountAmount = 0;
    this.roundOff = 0;
    this.netAmount = 0;
    this.gstExclusive = false;

    this.freightChargesDisplay = '0.00';
    this.labourChargesDisplay = '0.00';
    this.otherChargesDisplay = '0.00';
    this.sGstPercentDisplay = '0.00';
    this.iGstPercentDisplay = '0.00';
    this.discountPercentDisplay = '0.00';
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
    if (
      (this.isEditMode || this.isViewMode) &&
      this.paginatedPOItems.length > 0 &&
      this.poItems.length === 0
    ) {
      console.warn('SAFETY: Prevented pagination clear in edit mode');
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
          date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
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

  private getSuccessRedirectUrl(): string {
    const normalizedFrom = (this.fromPage || '').trim().toUpperCase();

    if (this.isFromApproval) {
      return '/purchase-order-approval';
    }

    // Check mode first (priority over fromPage)
    if (this.isVerifyMode) {
      return '/powo-verification-pending';
    }

    if (this.isApproveMode) {
      return '/powo-approval-pending';
    }

    // Then check fromPage
    if (normalizedFrom === 'PO') {
      return '/pending-po';
    }

    return '/purchase-order-list';
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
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

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
