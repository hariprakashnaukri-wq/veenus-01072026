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
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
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
  dcNo: string;
  dcDate: string;
}

interface POItem {
  sno: number;
  materialId: number;
  materialName: string;
  description: string;
  balQty: number;
  poRate: number;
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
  selected?: boolean;

  purOrdDetId?: number;   // ADD
  workOrdDetId?: number;  // ADD
  reqOrdDetId?: number;   // ADD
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
  selector: 'app-pending-bills-form',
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
    ClearConfirmModalComponent
  ],
  templateUrl: './purchase-bill-entry.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PurchaseBillEntry implements OnInit {
  // ============================================================================
  // PROPERTIES - UI State
  // ============================================================================

  private isInitialEditLoad: boolean = false;
  roundOffDisplay: string = '0.00';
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
  orderNumbersLoading: boolean = false;
  inwardNumbersLoading: boolean = false;
  inwardNumberOptions: SelectOption[] = [];
  sessionEmpId: number = 1;
  sessionEmpName: string = 'Current User';
  maxDate: string = this.getCurrentDate();
  isCompanyDisabled: boolean = false

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Purchase Bill Entry',
    redirectURL: "/purchase-bill-entry-list",
    rightButtonText: 'List',
    hideCTA: true,
    width: 'lg',
  };

  // ============================================================================
  // PROPERTIES - Form
  // ============================================================================
  billForm!: FormGroup;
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
  companyOptions: SelectOption[] = [];

  projectsLoading: boolean = false;
  originalProjects: ProjectData[] = [];
  projectOptions: SelectOption[] = [];
  inwardIdFromUrl: number = 0;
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

  // ============================================================================
  // PROPERTIES - State Flags
  // ============================================================================
  tdsAmount: number = 0;
  tcsAmount: number = 0;
  isEditMode: boolean = false;
  isViewMode: boolean = false;
  isVerifyMode: boolean = false;
  isApproveMode: boolean = false;
  isPendingMode: boolean = false;
  updateId: number | null = null;
  isLoadingEditData: boolean = false;
  isLoaded: boolean = false;
  isSave: boolean = false;
  isEmpty: boolean = false;
  isSaving: boolean = false;
  supId: number = 0;
  isNewReqSelected: boolean = false;
  private lastGeneratedProjectId: number | null = null;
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
  isFromBillFreeze: boolean = false;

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

  billItems: POItem[] = [];
  paginatedbillItems: POItem[] = [];
  requestList: RequestData[] = [];
  paginatedRequestList: RequestData[] = [];

  // ============================================================================
  // PROPERTIES - Financial Fields
  // ============================================================================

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

  showInwardImageModal: boolean = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading: boolean = false;
  inwardImagesError: string | null = null;
  currentInwardId: number = 0;

  selectedRowIds: number[] = [];
  selectAllRows: boolean = false;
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
  public verifyName: string = '';
  public approvedName: string = '';
  private resetFinancialTotals(): void {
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
    this.netSGstAmount = 0;
    this.netCGstAmount = 0;
    this.netIGstAmount = 0;
    this.tdsAmount = 0;
    this.tcsAmount = 0;
    this.advanceAmount = 0;
    this.deductionAmount = 0;
    this.netPayAmount = 0;
  }


  againstOptions: SelectOption[] = [
    { value: '', label: '--Select--' },
    { value: 'P', label: 'Against PO' },
    { value: 'O', label: 'Against Rentel WO' },
    { value: 'R', label: 'Against Cash Inward' },
  ];

  orderNoOptions: SelectOption[] = [];
  expandedItems: Set<number> = new Set();
  advanceAmount: number = 0;
  deductionAmount: number = 0;
  tcsPercent: number = 0;
  tdsPercent: number = 0;
  netPayAmount: number = 0;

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
    private navHistory: NavigationHistoryService,
    public authService: AuthService,
    private appConfigService: AppConfigService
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
    this.loadCompanies();

    this.isCompanyDisabled = false;
    // this.isCompanyDisabled = !this.appConfigService.showCompanyDropdownInPOFlow;

    this.billForm.valueChanges.subscribe(() => {
      this.ngZone.run(() => {
        this.updateTabErrorCounts();
        this.cdr.detectChanges();
      });
    });

    this.route.queryParams.subscribe((params) => {
      const snapshotParams = this.route.snapshot.queryParams;
      const state = history.state || {};

      const id = Number(state?.id || state?.data?.id || snapshotParams['id'] || params['id'] || 0);
      const mode = (state?.mode || snapshotParams['mode'] || params['mode'] || '')
        .toLowerCase()
        .trim();

      const from = state?.from || params['from'] || '';

      console.log("from :", from)

      if (from.includes('supplier-bill-pending')) {
        this.fromPage = 'supplier-bill-pending';
        this.isPendingMode = true;
        this.isFromBillFreeze = true;
      } else if (from.includes('supplier-bill-approval')) {
        this.fromPage = 'supplier-bill-approval';
        this.isFromBillFreeze = true;
      } else if (from.includes('purchase-order-approval')) {
        this.fromPage = 'purchase-order-approval';
      } else {
        this.fromPage = 'purchase-bill-entry-list';
      }


      console.log("isFromBillFreeze :", this.isFromBillFreeze)

      this.typeValue = snapshotParams['TypeValue'] || params['TypeValue'] || '';

      this.ProjectIdValue = Number(
        snapshotParams['ProjectIdValue'] ||
        params['ProjectIdValue'] ||
        snapshotParams['Projectid'] ||
        params['Projectid'] ||
        snapshotParams['projectid'] ||
        params['projectid'] ||
        0
      );

      if (this.ProjectIdValue > 0) {
        this.fetchCompanyByProject(this.ProjectIdValue);
      }

      this.siteIdValue = Number(snapshotParams['SiteIdValue'] || params['SiteIdValue'] || 0);
      this.typeOriginal = snapshotParams['TypeOriginal'] || params['TypeOriginal'] || '';
      this.materialId = snapshotParams['MaterialId'] || params['MaterialId'] || '';

      const fromRaw = params['From'] || params['from'] || state?.from || '';
      const normalized = (fromRaw || '').trim().toUpperCase();

      const inwardIdRaw = Number(snapshotParams['inward_id'] || params['inward_id'] || 0);
      this.inwardIdFromUrl = inwardIdRaw;

      if (!this.originalFromPage) {
        this.originalFromPage = normalized;
        if (!this.isFromBillFreeze) {
          this.fromPage = normalized;
        }
      }

      if (!this.originalFromPage) {
        this.originalFromPage = normalized;
        this.fromPage = normalized;
      }

      this.isEditMode = mode === 'edit' || mode === 'verify' || mode === 'approve';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      console.log("this.isEditMode :", this.isEditMode, "this.isViewMode :", this.isViewMode)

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

        if (this.inwardIdFromUrl > 0) {
          console.log("loadFromInwardId started.... ", this.inwardIdFromUrl)
          this.loadFromInwardId(this.inwardIdFromUrl);
        } else {
          console.log("determineCreateMode started.... ")
          this.determineCreateMode();
        }
      }

      this.setFieldStates();
      this.cdr.detectChanges();
    });
  }


  get isCompanyFieldDisabled(): boolean {
    return !this.appConfigService.showCompanyDropdownInPOFlow;
  }


  private updateDeductionFieldState(): void {
    const deductionControl = this.billForm.get('deductionAmount');
    if (this.advanceAmount > 0) {
    } else {
      this.deductionAmount = 0;
    }
    this.cdr.detectChanges();
  }

  private fetchAdvancePaymentDetails(orderMasId: number): void {
    if (!orderMasId || orderMasId <= 0) {
      this.advanceAmount = 0;
      this.deductionAmount = 0;
      this.updateDeductionFieldState();
      this.calculateTotals();
      return;
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetAdvancepaymentDetails?purchaseOrderId=${orderMasId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (
          response?.success &&
          Array.isArray(response.result) &&
          response.result.length > 0
        ) {
          this.advanceAmount = Number(response.result[0].balAdvDed || 0);

          console.log(
            `✅ Advance fetched: ${this.advanceAmount} for order ID ${orderMasId}`
          );
        } else {
          this.advanceAmount = 0;
        }

        this.updateDeductionFieldState();
        this.calculateTotals();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Error fetching advance payment details:', error);
        this.advanceAmount = 0;
        this.updateDeductionFieldState();
        this.calculateTotals();
        this.cdr.detectChanges();
      }
    });
  }


  //   private fetchAdvancePaymentDetails(orderMasId: number): void {
  //   console.log("🚀 fetchAdvancePaymentDetails CALLED with ID =", orderMasId);

  //   if (!orderMasId || orderMasId <= 0) {
  //     this.advanceAmount = 0;
  //     this.deductionAmount = 0;
  //     this.updateDeductionFieldState();
  //     this.calculateTotals();
  //     this.cdr.detectChanges();
  //     return;
  //   }

  //   console.log(`🔧 [DEMO] Advance triggered for Order ID: ${orderMasId}`);

  //   setTimeout(() => {
  //     this.advanceAmount = 24500.75;
  //     this.deductionAmount = 0;

  //     console.log(`✅ Advance Amount Set: ₹${this.advanceAmount.toFixed(2)}`);

  //     this.updateDeductionFieldState();
  //     this.calculateTotals();
  //     this.cdr.detectChanges();
  //   }, 0);
  // }

  loadFromInwardId(inwardId: number): void {
    this.showLoader();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetDet?inwardMasId=${inwardId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: async (response) => {
        if (!response?.success || !Array.isArray(response.result) || response.result.length === 0) {
          this.showAlert('Failed to load inward det details');
          this.hideLoader();
          this.determineCreateMode();
          return;
        }

        const det = response.result[0];

        console.log('=== loadFromInwardId det ===', det);

        this.ProjectIdValue = det.ProjectID || 0;
        this.siteIdValue = det.SiteID || 0;
        this.supId = det.SupplierID || 0;

        const against = (det.InwType || 'P').toUpperCase();

        const ordMasId = against === 'P' ? (det.PurOrdMasId || 0) :
          against === 'O' ? (det.WorkOrdMasId || 0) :
            against === 'R' ? (det.ReqOrdMasId || 0) : 0;

        try {
          await this.fetchProjects(this.ProjectIdValue);
          await this.fetchSites(this.ProjectIdValue, this.siteIdValue);

          this.billForm.patchValue({
            projectName: this.ProjectIdValue.toString(),
            siteName: this.siteIdValue.toString(),
            supplierName: this.supId.toString(),
            against: against,
            billingType: det.BillType || 'C',
            invoiceNo: det.InvoiceNo || '',
            dcNo: det.DcNo || '',
            dcDate: det.DcDate || null,
            invoiceDate: det.InVoiceDate,
            entryDate: this.getCurrentDate(),
            poType: 'R',
            poMode: 'CR',
            company: det.CompanyId ? det.CompanyId.toString() : '',
          }, { emitEvent: false });

          // ==================== COMPANY + BILL NO LOGIC ====================
          const companyId = det.CompanyId ? det.CompanyId.toString() : '';

          if (this.appConfigService.showCompanyDropdownInPOFlow) {
            this.billForm.get('company')?.enable({ emitEvent: false });
          } else {
            this.billForm.get('company')?.disable({ emitEvent: false });
          }

          if (companyId && Number(companyId) > 0) {
            // Company is available → generate company-wise Bill No
            if (this.appConfigService.POBillEntryComapnyAPICall) {
              this.generateBillNoForCompany(companyId);
            } else {
              this.generateNextBillNo(this.ProjectIdValue);
            }
          } else if (!this.appConfigService.showCompanyDropdownInPOFlow && this.ProjectIdValue > 0) {
            console.log('⚠️ CompanyId missing, fetching from project...');
            this.fetchCompanyByProject(this.ProjectIdValue);
          } else {
            // Fallback
            this.generateNextBillNo(this.ProjectIdValue);
          }

          // if (companyId && Number(companyId) > 0) {
          //   // Company is available → generate company-wise Bill No
          //   this.generateBillNoForCompany(companyId);
          // } else if (!this.appConfigService.showCompanyDropdownInPOFlow && this.ProjectIdValue > 0) {
          //   console.log('⚠️ CompanyId missing, fetching from project...');
          //   this.fetchCompanyByProject(this.ProjectIdValue);
          // } else {
          //   // Fallback
          //   this.generateNextBillNo(this.ProjectIdValue);
          // }
          // ============================================================

          // Apply charges and GST
          this.freightCharges = parseFloat(det.FrieghtCharges || 0);
          this.labourCharges = parseFloat(det.LabCharges || 0);
          this.otherCharges = parseFloat(det.OtherCharges || 0);

          this.sGstPercent = parseFloat(det.SGSTPer || 0);
          this.sGstAmount = parseFloat(det.SGSTAmt || 0);
          this.cGstPercent = parseFloat(det.CGSTPer || 0);
          this.cGstAmount = parseFloat(det.CGSTAmt || 0);
          this.iGstPercent = parseFloat(det.IGSTPer || 0);
          this.iGstAmount = parseFloat(det.IGSTAmt || 0);

          this.billForm.get('projectName')?.disable({ emitEvent: false });
          this.billForm.get('siteName')?.disable({ emitEvent: false });
          this.billForm.get('poType')?.disable({ emitEvent: false });

          await this.fetchOrderNumbersPromise(this.ProjectIdValue, this.siteIdValue, this.supId, against);

          if (ordMasId > 0) {
            this.billForm.patchValue({ orderNoRef: ordMasId.toString() }, { emitEvent: false });
            this.fetchAdvancePaymentDetails(ordMasId);
          }

          await this.fetchInwardNumbersPromise(ordMasId, against);

          // Auto-add inward to requestList...
          const inwardOption = this.inwardNumberOptions.find(opt => Number(opt.value) === inwardId);
          if (inwardOption && inwardOption.data) {
            const inwardData = inwardOption.data as any;
            this.requestList = [{
              reqMasId: inwardData.inwardMasId,
              reqOrdNo: (inwardData.grnNo || '').trim(),
              reqOrdDate: '-',
              dcNo: (inwardData.dcNo || det.DcNo || '-').trim(),
              dcDate: inwardData.dcDate || det.DcDate || '',
            }];
          } else {
            this.requestList = [{
              reqMasId: inwardId,
              reqOrdNo: `Inward ${inwardId}`,
              reqOrdDate: '-',
              dcNo: det.DcNo || '-',
              dcDate: det.DcDate || '',
            }];
          }
          this.updateRequestPagination();

          this.loadBillItemsByInwardFromUrl(inwardId, ordMasId, this.siteIdValue);

          this.setFieldStates();
          this.hideLoader();
          this.cdr.detectChanges();

        } catch (err) {
          console.error('loadFromInwardId failed:', err);
          this.showAlert('Failed to populate form from inward details');
          this.hideLoader();
          this.determineCreateMode();
        }
      },
      error: (err) => {
        console.error('GetDet API failed:', err);
        this.showAlert('Failed to fetch inward details');
        this.hideLoader();
        this.determineCreateMode();
      }
    });
  }

  // ============================================================================
  // METHODS - Inward Image Modal
  // ============================================================================

  openInwardImageModal(inwardId: number): void {
    this.currentInwardId = inwardId;
    this.showInwardImageModal = true;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardImageList?id=${inwardId}`;

    this.http.get<any[]>(apiUrl).subscribe({
      next: (response) => {
        this.inwardImages = Array.isArray(response) ? response : [];
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.inwardImagesError = 'Failed to load images. Please try again.';
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }


  closeInwardImageModal(): void {
    this.showInwardImageModal = false;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.currentInwardId = 0;
    this.cdr.detectChanges();
  }

  openImageInNewTab(url: string): void {
    window.open(url, '_blank');
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    // Replace broken image with a placeholder
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  onDeductionAmountBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '' || val === '.') {
      this.deductionAmount = 0;
      input.value = '0.00';
      this.calculateTotals();
      return;
    }

    const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;

    // Cap at advanceAmount if advance > 0
    if (this.advanceAmount > 0 && num > this.advanceAmount) {
      this.showAlert(`Deduction amount cannot exceed Advance Amount of ${this.advanceAmount.toFixed(2)}`);
      this.deductionAmount = this.advanceAmount;
      input.value = this.advanceAmount.toFixed(2);
    } else {
      this.deductionAmount = parseFloat(num.toFixed(2));
      input.value = this.deductionAmount.toFixed(2);
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  private fetchOrderNumbersPromise(
    projectId: number,
    siteId: number,
    supplierId: number,
    against: string
  ): Promise<void> {
    return new Promise((resolve) => {
      const typeMap: Record<string, string> = { P: 'p', O: 'o', R: 'r' };
      const type = typeMap[against] || against.toLowerCase();

      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetOrdNo?projectId=${projectId}&siteId=${siteId}&supplierId=${supplierId}&type=${type}`;

      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result)) {
            this.orderNoOptions = response.result.map((item: any) => ({
              value: item.Purordmasid?.toString() || '',
              label: (item.PurordNo || '').trim(),
            }));
          } else {
            this.orderNoOptions = [];
          }
          resolve();
        },
        error: () => {
          this.orderNoOptions = [];
          resolve();
        }
      });
    });
  }

  private fetchInwardNumbersPromise(ordMasId: number, against: string): Promise<void> {
    return new Promise((resolve) => {
      if (!ordMasId) { resolve(); return; }

      const type = against.toLowerCase();
      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetGRNDd?ordMasId=${ordMasId}&type=${type}`;

      this.http.get<any>(apiUrl).subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result)) {
            this.inwardNumberOptions = response.result.map((item: any) => ({
              value: item.inwardMasId?.toString() || '',
              label: (item.grnNo || '').trim(),
              data: item,
            }));
          } else {
            this.inwardNumberOptions = [];
          }
          resolve();
        },
        error: () => {
          this.inwardNumberOptions = [];
          resolve();
        }
      });
    });
  }

  private loadBillItemsByInwardFromUrl(
    inwardMasId: number,
    purMasId: number,
    siteId: number
  ): void {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetPurchaseDetList?id=0&InwardMasId=${inwardMasId}&PurMasId=${purMasId}&Siteid=${siteId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result) && response.result.length > 0) {
          const materialMap = new Map<number, POItem>();

          response.result.forEach((item: any) => {
            const materialId = item.MaterialId;
            const sgstPer = parseFloat(item.sgstper || 0);
            const igstPer = parseFloat(item.igstper || 0);

            if (materialMap.has(materialId)) {
              const existing = materialMap.get(materialId)!;
              existing.qty += parseFloat(item.BillQty || 0);
              existing.balQty += parseFloat(item.BalQty || 0);
            } else {
              materialMap.set(materialId, {
                sno: materialMap.size + 1,
                materialId: materialId,
                materialName: (item.MaterialName || '').trim(),
                description: item.Description || '-',
                balQty: parseFloat(item.BalQty || 0),
                poRate: parseFloat(item.porate || 0),
                qty: parseFloat(item.BillQty || 0),
                unit: (item.ScaleName || '').trim() || '-',
                rate: parseFloat(item.Rate || 0),
                amount: 0,
                discountPercent: parseFloat(item.disc_per || 0),
                discountAmount: 0,
                sGstPercent: sgstPer,
                sGstAmount: parseFloat(item.sgstamt || 0),
                cGstPercent: parseFloat(item.cgstper || 0),
                cGstAmount: parseFloat(item.cgstamt || 0),
                iGstPercent: igstPer,
                iGstAmount: parseFloat(item.igstamt || 0),
                netAmount: 0,
                remarks: '-',
                reqMasDetId: item.Inwarddetid || 0,
                scaleID: parseFloat(item.scaleId || 0),
                detailId: item.PurOrdDetId || 0,
                sGstDisabled: sgstPer > 0,
                iGstDisabled: igstPer > 0,
                isQtyInvalid: false,
                isRateInvalid: false,
              });
            }
          });

          this.billItems = Array.from(materialMap.values());
          this.billItems.forEach((item, idx) => {
            item.sno = idx + 1;
            this.calculateAmount(item);
          });

          this.calculateTotals();
          this.updateGstFieldStates();
          this.resetAndRefreshPagination();
          this.triggerUIUpdate();
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.showAlert('Failed to load bill items from inward');
        this.cdr.detectChanges();
      }
    });
  }


  navigateToPoRateAmendment(): void {
    if (this.selectedRowIds.length === 0) {
      this.showAlert('Please select at least one row for Rate Amendment.');
      return;
    }

    const poNo = this.billForm.get('orderNoRef')?.value;
    if (!poNo) {
      this.showAlert('Please select a Purchase Order first.');
      return;
    }

    const podeid = this.selectedRowIds.join(',');
    const againstType = this.billForm.get('against')?.value;

    // Build URL with correct params
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/AmdRateCheck?type=${againstType}&PurOrdDetId=${podeid}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        console.log('AmdRateCheck response:', response);

        if (response?.success === true && response.result === "OK") {
          // Success → proceed to amendment page
          this.router.navigate(['/purchase-order-amd-rate'], {
            queryParams: {
              PONO: poNo,
              podeid: podeid,
              type: againstType,
            },
            state: {
              from: 'bill-entry'
            }
          });
        } else {
          // Failure → show the exact message from backend
          const errorMessage = response?.message;
          this.showAlert(errorMessage);
        }
      },
      error: (err) => {
        console.error('AmdRateCheck API error:', err);
        const errorMsg = err?.error?.message;
        this.showAlert(errorMsg);
      }
    });
  }


  onHeaderSGstInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    val = val.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');

    const num = val === '' || val === '.' ? 0 : parseFloat(val) || 0;

    this.sGstPercent = num;
    this.cGstPercent = num;

    if (num > 0) {
      this.iGstPercent = 0;
      this.iGstAmount = 0;
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  fetchOrderNumbers(): void {
    const projectId = Number(this.billForm.get('projectName')?.value || 0);
    const siteId = Number(this.billForm.get('siteName')?.value || 0);
    const supplierId = this.supId || 0;
    const against = this.billForm.get('against')?.value || '';

    if (!projectId || !siteId || !supplierId || !against) {
      this.orderNoOptions = [];
      return;
    }

    const typeMap: Record<string, string> = {
      P: 'p',
      O: 'o',
      R: 'r',
    };
    const type = typeMap[against] || against.toLowerCase();

    this.orderNumbersLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetOrdNo?projectId=${projectId}&siteId=${siteId}&supplierId=${supplierId}&type=${type}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.orderNoOptions = response.result.map((item: any) => ({
            value: item.Purordmasid?.toString() || '',
            label: (item.PurordNo || '').trim(),
          }));
        } else {
          this.orderNoOptions = [];
        }
        this.orderNumbersLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.orderNoOptions = [];
        this.orderNumbersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }


  isOrderNoEnabled(): boolean {
    const projectId = Number(this.billForm.get('projectName')?.value || 0);
    const siteId = Number(this.billForm.get('siteName')?.value || 0);
    const against = this.billForm.get('against')?.value || '';
    return !!(projectId && siteId && this.supId && against);
  }

  toggleSelectAllRows(): void {
    const allCurrentlySelected = this.paginatedbillItems.length > 0 &&
      this.paginatedbillItems.every(item => item.selected);

    const newSelectedState = !allCurrentlySelected;

    this.paginatedbillItems.forEach(item => {
      item.selected = newSelectedState;
    });

    this.paginatedbillItems.forEach(pageItem => {
      const originalItem = this.billItems.find(b => b.materialId === pageItem.materialId);
      if (originalItem) {
        originalItem.selected = pageItem.selected;
      }
    });

    this.selectAllRows = newSelectedState && this.paginatedbillItems.length > 0;

    this.updateSelectedRowIds();
    this.cdr.detectChanges();
  }

  onRowSelectionChange(): void {
    this.paginatedbillItems.forEach(pageItem => {
      const original = this.billItems.find(b => b.materialId === pageItem.materialId);
      if (original) original.selected = pageItem.selected;
    });
    this.selectAllRows = this.billItems.length > 0 && this.billItems.every(i => i.selected);
    this.updateSelectedRowIds();
    this.cdr.detectChanges();
  }

  updateSelectedRowIds(): void {

    console.log('Updating selectedRowIds :', this.billItems.filter(item => item.selected));
    this.selectedRowIds = this.billItems
      .filter(item => item.selected)
      .map(item => item.detailId!);
    this.cdr.detectChanges();
  }

  onHeaderIGstInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // Sanitize input
    val = val.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');

    const num = val === '' || val === '.' ? 0 : parseFloat(val) || 0;

    this.iGstPercent = num;

    // Handle IGST/SGST mutual exclusivity
    if (num > 0) {
      this.sGstPercent = 0;
      this.cGstPercent = 0;
      this.sGstAmount = 0;
      this.cGstAmount = 0;
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  private async loadSelectedMaterialsFlow(): Promise<void> {
    this.showLoader();

    try {
      await Promise.all([
        this.fetchProjects(this.ProjectIdValue),
        this.fetchSites(this.ProjectIdValue, this.siteIdValue),
      ]);

      this.billForm.patchValue({
        projectName: this.ProjectIdValue.toString(),
        siteName: this.siteIdValue.toString(),
        poType: 'R',
        poMode: this.typeValue || 'CR',
        orderDate: this.getCurrentDate(),
        invoiceDate: this.getCurrentDate(),
        billingType: 'C',
      });

      this.billForm.get('projectName')?.disable({ emitEvent: false });
      this.billForm.get('siteName')?.disable({ emitEvent: false });
      this.billForm.get('poType')?.disable({ emitEvent: false });

      await this.loadDetailsBySelectItemApi(
        this.siteIdValue,
        this.materialId,
        this.reqMasId,
        this.typeValue || 'CR',
      );

      this.generateNextBillNo(this.ProjectIdValue);

      if (this.supId > 0) {
        this.billForm.patchValue({ supplierName: this.supId.toString() });
      }

      this.hideLoader();
      this.triggerUIUpdate();
    } catch (err) {
      this.showAlert('Failed to load selected material');
      this.hideLoader();
    }
  }

  ngAfterViewChecked() {
    // Prevent table disappearance in edit mode
    if (
      (this.isEditMode || this.isViewMode) &&
      this.billItems.length > 0 &&
      this.paginatedbillItems.length === 0
    ) {
      this.paginationService.updateTotalItems(this.billItems.length);
      this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
      this.cdr.detectChanges();
    }

    this.updateTabErrorCounts();
  }

  private resetAndRefreshPagination(): void {
    if (this.billItems.length === 0) return;

    this.paginationService.initialize(this.billItems.length, 10);

    this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
    this.cdr.detectChanges();
  }

  validateAllTabsAndRedirect(): { isValid: boolean; firstErrorTab: number; errorMessage: string } {
    let firstErrorTab = -1;
    let errorMessages: string[] = [];

    const orderDetailsFields = [
      'orderDate',
      'poType',
      'invoiceDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'supplierName',
      'company',
    ];

    orderDetailsFields.forEach((field) => {
      const ctrl = this.billForm.get(field);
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

    if (this.billItems.length > 0) {
      const invalidQty = this.billItems.filter((item) => item.qty <= 0);
      const invalidRate = this.billItems.filter((item) => item.rate <= 0);
      const qtyExceedsBalance = this.billItems.filter((item) => item.qty > item.balQty);

      if (invalidQty.length > 0) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        invalidQty.forEach((item) => (item.isQtyInvalid = true));
        errorMessages.push(`Enter valid quantity for all items in Order Details tab`);
      }
      if (qtyExceedsBalance.length > 0) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        qtyExceedsBalance.forEach((item) => (item.isQtyInvalid = true));
        const names = qtyExceedsBalance.map((i) => i.materialName).join(', ');
        errorMessages.push(`Qty must be ≤ Bal Qty for: ${names} in Order Details tab`);
      }
      if (invalidRate.length > 0) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        invalidRate.forEach((item) => (item.isRateInvalid = true));
        errorMessages.push(`Enter valid rate for all items in Order Details tab`);
      }
    }

    const additionalDetailsFields = ['contactPerson', 'paymentMode'];

    additionalDetailsFields.forEach((field) => {
      const ctrl = this.billForm.get(field);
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

    const isValid = errorMessages.length === 0;
    const errorMessage = errorMessages.join('\n• ');

    return { isValid, firstErrorTab, errorMessage };
  }

  private clearInwardAndRelatedData(): void {
    if (this.isEditMode || this.isViewMode) {
      return;
    }

    // Clear inward dropdown
    this.inwardNumberOptions = [];
    this.inwardNumbersLoading = false;

    this.requestList = [];
    this.paginatedRequestList = [];
    this.billForm.patchValue({ requestNo: '' }, { emitEvent: false });

    this.isNewReqSelected = false;

    this.cdr.detectChanges();
  }

  // ============================================================================
  // FORM INITIALIZATION
  // ============================================================================

  initializeForm(): void {
    this.billForm = this.fb.group({
      orderNo: [{ value: '', disabled: true }],
      orderDate: [this.getCurrentDate(), Validators.required],
      poType: ['R', Validators.required],
      invoiceDate: [this.getCurrentDate(), Validators.required],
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
      remarks: ['-'],
      termsCondition: ['-'],
      billNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      against: ['', Validators.required],
      invoiceNo: ['', Validators.required],
      dcDate: [this.getCurrentDate()],
      dcNo: [''],
      orderNoRef: [''],
      company: ['', Validators.required],
      createdName: [''],
    });


    const clearDownstream = (changedField: string) => {
      if (this.isEditMode || this.isViewMode) return;

      const commonClear = () => {
        this.billItems = [];
        this.paginatedbillItems = [];
        this.paginationService.initialize(0, 10);
        this.resetFinancialTotals();
        this.updatePagination();
        this.updateTabErrorCounts();
      };

      switch (changedField) {
        case 'projectName':
          this.billForm.patchValue({
            siteName: '',
            supplierName: '',
            against: '',
            orderNoRef: '',
            requestNo: '',
            company: ''
          }, { emitEvent: false });
          this.siteOptions = [];
          this.orderNoOptions = [];
          this.inwardNumberOptions = [];
          this.requestList = [];
          this.paginatedRequestList = [];
          commonClear();
          break;

        case 'siteName':
          this.billForm.patchValue({
            supplierName: '',
            against: '',
            orderNoRef: '',
            requestNo: ''
          }, { emitEvent: false });
          this.orderNoOptions = [];
          this.inwardNumberOptions = [];
          this.requestList = [];
          this.paginatedRequestList = [];
          commonClear();
          break;

        case 'supplierName':
          this.billForm.patchValue({
            against: '',
            orderNoRef: '',
            requestNo: ''
          }, { emitEvent: false });
          this.orderNoOptions = [];
          this.inwardNumberOptions = [];
          this.requestList = [];
          this.paginatedRequestList = [];
          commonClear();
          break;

        case 'against':
          this.billForm.patchValue({
            orderNoRef: '',
            requestNo: ''
          }, { emitEvent: false });
          this.orderNoOptions = [];
          this.inwardNumberOptions = [];
          this.requestList = [];
          this.paginatedRequestList = [];
          commonClear();
          break;

        case 'orderNoRef':
          this.billForm.patchValue({ requestNo: '' }, { emitEvent: false });
          this.inwardNumberOptions = [];
          this.requestList = [];
          this.paginatedRequestList = [];
          commonClear();
          break;

        default:
          break;
      }

      this.isNewReqSelected = false;
      this.updateRequestPagination();
      this.cdr.detectChanges();
    };


    // ────────────────────────────────────────────────
    // Subscriptions with cascading clear
    // ────────────────────────────────────────────────

    this.billForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.onProjectChange(value);
      clearDownstream('projectName');
    });

    this.billForm.get('siteName')?.valueChanges.subscribe((value) => {
      this.onSiteChange(value);
      clearDownstream('siteName');
    });

    this.billForm.get('supplierName')?.valueChanges.subscribe((value) => {
      if (!value) return;
      this.onSupplierChange(value);
      if (!this.isEditMode && !this.isViewMode) {
        this.clearInwardAndRelatedData();
      }
    });

    this.billForm.get('against')?.valueChanges.subscribe(() => {
      this.orderNoOptions = [];
      this.billForm.patchValue({ orderNoRef: '' }, { emitEvent: false });

      if (this.isOrderNoEnabled()) {
        this.fetchOrderNumbers();
      }

      clearDownstream('against');

      // Re-disable orderNoRef if in bill freeze mode
      if (this.isFromBillFreeze) {
        this.billForm.get('orderNoRef')?.disable({ emitEvent: false });
      }
    });

    this.billForm.get('orderNoRef')?.valueChanges.subscribe((value) => {
      this.inwardNumberOptions = [];
      this.billForm.patchValue({ requestNo: '' }, { emitEvent: false });

      if (value) {
        this.fetchInwardNumbers();
        this.fetchAdvancePaymentDetails(Number(value));
      } else {
        this.advanceAmount = 0;
        this.deductionAmount = 0;
      }

      clearDownstream('orderNoRef');

      if (this.isFromBillFreeze) {
        this.billForm.get('orderNoRef')?.disable({ emitEvent: false });
      }
    });

    // Other subscriptions (no clear needed here)
    this.billForm.get('contactPerson')?.valueChanges.subscribe((value) => {
      this.onContactPersonChange(value);
    });

    this.billForm.get('poMode')?.valueChanges.subscribe((value) => {
      this.typeValue = value;
    });

    this.billForm.get('projectName')?.valueChanges.subscribe((projId) => {
      if (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) {
        return;
      }

      this.generateNextBillNo(projId);
    });
  }

  // ============================================================================
  // TAB NAVIGATION
  // ============================================================================

  selectTab(tabId: number): void {
    this.activeTab = tabId;

    // Preserve pagination when switching tabs
    if (tabId === 0 && this.billItems.length > 0) {
      this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
    }

    this.cdr.detectChanges();
  }

  onExit(): void {
    // this.router.navigate(['/purchase-bill-entry-list']);
    this.navHistory.goBack()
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

  canGoNext(): boolean {
    switch (this.activeTab) {
      case 0:
        return this.isOrderDetailsTabValid();
      case 1:
        return this.isAdditionalDetailsTabValid();
      case 2:
        return true;
      default:
        return false;
    }
  }

  // ============================================================================
  // TAB VALIDATION
  // ============================================================================

  isOrderDetailsTabValid(): boolean {
    const requiredFields = [
      'orderDate',
      'poType',
      'invoiceDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'supplierName',
    ];

    const formValid = requiredFields.every((field) => {
      const control = this.billForm.get(field);
      return control && !control.errors;
    });

    if (!formValid || this.requestList.length === 0) {
      this.cdr.detectChanges();
      return false;
    }

    const itemsValid = this.billItems.every(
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
      'invoiceDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'supplierName',
    ];

    orderDetailsFields.forEach((field) => {
      const ctrl = this.billForm.get(field);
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

    if (this.billItems.length > 0) {
      const invalidQty = this.billItems.filter((item) => item.qty <= 0);
      const invalidRate = this.billItems.filter((item) => item.rate <= 0);
      const qtyExceedsBalance = this.billItems.filter((item) => item.qty > item.balQty);

      invalidQty.forEach((item) => (item.isQtyInvalid = true));
      invalidRate.forEach((item) => (item.isRateInvalid = true));
      qtyExceedsBalance.forEach((item) => (item.isQtyInvalid = true));

      if (invalidQty.length > 0) {
        errorMessages.push(`Enter valid quantity for all items`);
        isValid = false;
      }
      if (qtyExceedsBalance.length > 0) {
        const names = qtyExceedsBalance.map((i) => i.materialName).join(', ');
        errorMessages.push(`Qty must be ≤ Bal Qty for: ${names}`);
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

      this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
      setTimeout(() => this.cdr.detectChanges(), 0);
    }

    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  isAdditionalDetailsTabValid(): boolean {
    const requiredFields = ['contactPerson', 'paymentMode'];
    const fieldsOk = requiredFields.every((f) => !this.billForm.get(f)?.invalid);
    const netPositive = this.netAmount > 0;

    this.cdr.detectChanges();
    return fieldsOk && netPositive;
  }

  validateAdditionalDetailsTab(): boolean {
    const additionalDetailsFields = ['contactPerson', 'paymentMode'];
    let isValid = true;
    let errorMessages: string[] = [];

    additionalDetailsFields.forEach((field) => {
      const control = this.billForm.get(field);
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

  isTermsConditionsTabValid(): boolean {
    return true;
  }

  updateTabErrorCounts(): void {
    this.tabErrorCounts['orderDetails'] = 0;

    if (!this.billForm.get('company')?.value) {
      this.tabErrorCounts['orderDetails']++;
    }

    if (this.requestList.length === 0) {
      this.tabErrorCounts['orderDetails']++;
    }

    if (this.billItems.some((item) => item.qty <= 0 || item.rate <= 0)) {
      this.tabErrorCounts['orderDetails']++;
    }

    const orderFields = [
      'orderDate',
      'poType',
      'invoiceDate',
      'projectName',
      'siteName',
      'poMode',
      'billingType',
      'supplierName',
    ];

    orderFields.forEach((field) => {
      const ctrl = this.billForm.get(field);
      if (ctrl?.invalid) this.tabErrorCounts['orderDetails']++;
    });

    this.tabErrorCounts['additionalDetails'] = 0;

    ['contactPerson', 'paymentMode'].forEach((field) => {
      if (this.billForm.get(field)?.invalid) {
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
      invoiceDate: 'Delivery Date',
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
              this.billForm.patchValue({ projectName: selectedProjectId.toString() });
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
              this.billForm.patchValue({ siteName: selectedSiteId.toString() });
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
        console.log('Suppliers API response:', response); // ← add this log
        if (response?.success && Array.isArray(response.result)) {
          this.originalSuppliers = response.result;
          this.supplierOptions = response.result.map((supplier: any) => ({
            value: supplier.id.toString(),
            label: supplier.supplierName.trim(),
          }));
          console.log('supplierOptions loaded:', this.supplierOptions.length, 'items');
        } else {
          this.supplierOptions = [];
          console.warn('No suppliers returned from API');
        }
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Suppliers fetch failed:', err);
        this.supplierOptions = [];
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      }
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
            contactNo: emp.contactNo || 'N/A',
          }));

          this.contactPersonOptions = response.result.map((emp: any) => ({
            value: emp.id.toString(),
            label: emp.employeeName?.trim() || 'Unknown Employee',
          }));

          const currentUserOption = this.contactPersonOptions.find(
            (opt) => opt.value === this.sessionEmpId.toString(),
          );

          if (currentUserOption) {
            this.billForm.patchValue({ contactPerson: currentUserOption.value });
            const selectedEmp = this.originalContactPersons.find((e) => e.id === this.sessionEmpId);
            if (selectedEmp?.contactNo && selectedEmp.contactNo !== 'string') {
              this.contactNo = selectedEmp.contactNo;
            }
          } else {
            if (this.contactPersonOptions.length > 0) {
              this.billForm.patchValue({ contactPerson: this.contactPersonOptions[0].value });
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
      },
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

          if (this.paymentModeOptions.length > 0 && !this.billForm.get('paymentMode')?.value) {
            this.billForm.patchValue({ paymentMode: this.paymentModeOptions[0].value });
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
          this.companyOptions = res.result.map((c: any) => ({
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

  //   if (!companyId || Number(companyId) <= 0) {
  //     this.lastGeneratedProjectId = -1;
  //     this.generateNextBillNo(this.ProjectIdValue);
  //     return;
  //   }

  //   this.generateBillNoForCompany(companyId);
  // }

  onCompanyChange(companyId: string): void {
    this.clearFieldError('company');

    if (!companyId || Number(companyId) <= 0) {
      this.lastGeneratedProjectId = -1;
      this.generateNextBillNo(this.ProjectIdValue);
      return;
    }

    if (this.appConfigService.POBillEntryComapnyAPICall) {
      this.generateBillNoForCompany(companyId);
    } else {
      this.generateNextBillNo(this.ProjectIdValue);
    }
  }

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

  private formatDateForForm(dateStr: string | null | undefined): string | null {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return null;
      return d.toISOString().split('T')[0]; // yyyy-mm-dd for input type="date"
    } catch {
      return null;
    }
  }


  loadEditData(id: number): void {
    this.isLoadingEditData = true;
    this.showLoader();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetMaterialPurchaseOrdBillById?Id=${id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.showAlert('Failed to load purchase bill data');
          this.hideLoader();
          this.isLoadingEditData = false;
          return;
        }

        const data = response.result;

        this.ProjectIdValue = data.projectID || 0;
        this.siteIdValue = data.siteID || 0;
        this.supId = data.supplierID || 0;

        const against = data.poBillType || 'P';

        // Extract Order Master ID and Number
        const ordMasId =
          against === 'P' ? (data.purOrdMasId || 0) :
            against === 'O' ? (data.workOrdMasId || 0) :
              against === 'R' ? (data.reqOrdMasId || 0) : 0;

        const ordMasNo =
          against === 'P' ? (data.purOrdMasNo || '') :
            against === 'O' ? (data.workOrdMasNo || '') :
              against === 'R' ? (data.reqOrdMasNo || '') : '';

        // console.log('📋 Order Details:', {
        //   against,
        //   ordMasId,
        //   ordMasNo,
        //   purOrdMasId: data.purOrdMasId,
        //   isEditMode: this.isEditMode
        // });

        Promise.all([
          this.fetchProjects(this.ProjectIdValue),
          this.fetchSites(this.ProjectIdValue, this.siteIdValue),
          this.fetchSuppliers(),
        ])
          .then(async () => {
            // ─── Patch Basic Form Fields ───
            this.billForm.patchValue({
              billNo: (data.billNo || '').trim(),
              entryDate: data.entrydate || this.getCurrentDate(),
              billingType: data.billType || 'C',
              against: against,
              invoiceDate: this.formatDateForForm(data.billDate) || this.getCurrentDate(),
              invoiceNo: (data.invoiceNo || '').trim(),
              dcNo: (data.dcNo || '').trim(),
              dcDate: this.formatDateForForm(data.dcDate) || null,
              remarks: data.remarks || '-',
              company: data.companyId?.toString() || '',
              createdName: data.createdName || '',
            }, { emitEvent: false });


            // const companyId = data.companyId?.toString() || '';
            // if (companyId && Number(companyId) > 0) {
            //   this.generateBillNoForCompany(companyId);
            // } else if (!data.companyId && this.ProjectIdValue > 0) {
            //   setTimeout(() => this.fetchCompanyByProject(this.ProjectIdValue), 200);
            // } else {
            //   this.generateNextBillNo(this.ProjectIdValue);
            // }

            const companyId = data.companyId?.toString() || '';
            if (companyId && Number(companyId) > 0) {
              if (this.appConfigService.POBillEntryComapnyAPICall) {
                this.generateBillNoForCompany(companyId);
              } else {
                this.generateNextBillNo(this.ProjectIdValue);
              }
            } else if (!data.companyId && this.ProjectIdValue > 0) {
              setTimeout(() => this.fetchCompanyByProject(this.ProjectIdValue), 200);
            } else {
              this.generateNextBillNo(this.ProjectIdValue);
            }

            // ─── FINANCIAL FIELDS ───
            this.freightCharges = data.frieghtCharges || 0;
            this.labourCharges = data.labourCharges || 0;
            this.otherCharges = data.otherCharges || 0;
            this.roundOff = data.roundOff || 0;

            if (this.roundOff > 0) this.roundOffDisplay = `+${this.roundOff.toFixed(2)}`;
            else if (this.roundOff < 0) this.roundOffDisplay = this.roundOff.toFixed(2);
            else this.roundOffDisplay = '0.00';

            this.sGstPercent = data.sgstPercentage || 0;
            this.sGstAmount = data.sgstAmount || 0;
            this.netSGstAmount = data.netSGSTAmount || 0;
            this.cGstPercent = data.cgstPercentage || 0;
            this.cGstAmount = data.cgstAmount || 0;
            this.netCGstAmount = data.netCGSTAmount || 0;
            this.iGstPercent = data.igstPercentage || 0;
            this.iGstAmount = data.igstAmount || 0;
            this.netIGstAmount = data.netIGSTAmount || 0;
            this.tdsPercent = data.tdsPercentage || 0;
            this.tdsAmount = data.tdsAmount || 0;
            this.tcsPercent = data.tcsPercentage || 0;
            this.tcsAmount = data.tcsAmount || 0;
            this.discountAmount = data.discntAmount || 0;
            this.advanceAmount = data.advanceAmount || 0;
            this.netAmount = data.netAmount || 0;
            this.netPayAmount = data.netPayAmount || 0;

            // ─── PATCH PROJECT, SITE, SUPPLIER ───
            this.billForm.patchValue({
              projectName: this.ProjectIdValue.toString(),
              siteName: this.siteIdValue.toString(),
              supplierName: this.supId.toString(),
            }, { emitEvent: false });

            this.billForm.get('projectName')?.disable({ emitEvent: false });
            this.billForm.get('siteName')?.disable({ emitEvent: false });
            this.billForm.get('supplierName')?.disable({ emitEvent: false });

            if (this.isEditMode || this.isViewMode) {
              if (ordMasId > 0 && ordMasNo) {
                this.orderNoOptions = [{
                  value: ordMasId.toString(),
                  label: ordMasNo.trim(),
                  data: null
                }];

                this.billForm.patchValue({
                  orderNoRef: ordMasId.toString()
                }, { emitEvent: false });

                this.billForm.get('orderNoRef')?.disable({ emitEvent: false });

                this.fetchAdvancePaymentDetails(ordMasId);   // ← ADD
                this.deductionAmount = data.advanceAmount || 0;
                console.log(`✅ Edit Mode - Order Reference Set: ${ordMasNo} (ID: ${ordMasId})`);
              } else {
                console.warn('⚠️ No Order Master ID found in edit data');
              }
            }

            // if (this.isEditMode || this.isViewMode) {
            //   if (ordMasId > 0 && ordMasNo) {
            //     this.orderNoOptions = [{
            //       value: ordMasId.toString(),
            //       label: ordMasNo.trim(),
            //       data: null
            //     }];

            //     this.billForm.patchValue({
            //       orderNoRef: ordMasId.toString()
            //     }, { emitEvent: false });

            //     this.billForm.get('orderNoRef')?.disable({ emitEvent: false });

            //     if (this.isApproveMode) {
            //       // Use the bill's own saved advance/deduction value instead of refetching
            //       this.advanceAmount = data.advanceAmount || 0;
            //       this.deductionAmount = data.advanceAmount || 0;
            //     } else {
            //       this.fetchAdvancePaymentDetails(ordMasId);
            //     }

            //     console.log(`✅ Edit Mode - Order Reference Set: ${ordMasNo} (ID: ${ordMasId})`);
            //   } else {
            //     console.warn('⚠️ No Order Master ID found in edit data');
            //   }
            // }

            // else if (this.isApproveMode && ordMasId > 0) {
            //   this.orderNoOptions = [{
            //     value: ordMasId.toString(),
            //     label: ordMasNo || `Order ${ordMasId}`,
            //     data: null
            //   }];
            //   this.billForm.patchValue({ orderNoRef: ordMasId.toString() }, { emitEvent: false });
            //   this.billForm.get('orderNoRef')?.disable({ emitEvent: false });
            //   this.fetchAdvancePaymentDetails(ordMasId);   // ← ADD
            // }
            else if (this.isApproveMode && ordMasId > 0) {

              // console.log("approve mode ....")

              // console.log("data.advanceAmount  :", data.advanceAmount)
              // this.orderNoOptions = [{
              //   value: ordMasId.toString(),
              //   label: ordMasNo || `Order ${ordMasId}`,
              //   data: null
              // }];
              this.billForm.patchValue({ orderNoRef: ordMasId.toString() }, { emitEvent: false });
              this.billForm.get('orderNoRef')?.disable({ emitEvent: false });
              this.advanceAmount = data.advanceAmount || 0;
              this.deductionAmount = data.advanceAmount || 0;
            }
            else {
              // Create mode - fetch normally
              await this.fetchOrderNumbersPromise(
                this.ProjectIdValue,
                this.siteIdValue,
                this.supId,
                against
              );
            }

            // ─── Fetch Inward Numbers ───
            await this.fetchInwardNumbersPromise(ordMasId, against);

            // ─── Build Request List from Inward Links ───
            if (data.materialPurOrdBillInwardLink?.length > 0) {
              this.requestList = data.materialPurOrdBillInwardLink
                .map((link: any) => {
                  const inwardMasId = link.materialInwardMasID;
                  const option = this.inwardNumberOptions.find(opt => Number(opt.value) === inwardMasId);

                  if (option && option.data) {
                    const inwardData = option.data;
                    return {
                      reqMasId: inwardMasId,
                      reqOrdNo: (inwardData.grnNo || inwardData.GRNNo || `Inward ${inwardMasId}`).trim(),
                      reqOrdDate: inwardData.inwardDate || inwardData.dcDate || '-',
                      dcNo: (inwardData.dcNo || '-').trim(),
                      dcDate: inwardData.dcDate || '',
                    };
                  }
                  return {
                    reqMasId: inwardMasId,
                    reqOrdNo: `Inward ${inwardMasId}`,
                    reqOrdDate: '-',
                    dcNo: '-',
                    dcDate: '',
                  };
                });

              this.updateRequestPagination();
            }

            // ─── Load Bill Items ───
            if (data.materialPurOrdBilldetLink?.length > 0) {
              this.loadbillItemsFromEdit(data.materialPurOrdBilldetLink);
            } else {
              this.billItems = [];
              this.paginatedbillItems = [];
            }

            // ─── Final Updates ───
            this.updateGstFieldStates();
            this.calculateTotals();
            this.updatePagination();
            this.setFieldStates();

            // Final safety patch
            setTimeout(() => {
              this.billForm.patchValue({
                projectName: this.ProjectIdValue.toString(),
                siteName: this.siteIdValue.toString(),
                supplierName: this.supId.toString(),
                orderNoRef: ordMasId.toString()
              }, { emitEvent: false });

              this.cdr.detectChanges();
            }, 300);

            this.hideLoader();
            this.isLoadingEditData = false;
            this.triggerUIUpdate();
          })
          .catch((err) => {
            console.error('Dropdown loading failed in edit:', err);
            this.hideLoader();
            this.isLoadingEditData = false;
            this.showAlert('Failed to load dropdown data');
          });
      },
      error: (err) => {
        console.error('Bill load failed:', err);
        this.hideLoader();
        this.isLoadingEditData = false;
        this.showAlert('Failed to load purchase bill');
      }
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
        },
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
      },
    });
  }

  loadbillItemsFromEdit(items: any[]): void {
    this.isInitialEditLoad = true;

    const materialMap = new Map<number, POItem>();

    items.forEach((item: any) => {
      const materialId = item.materialID;

      if (materialMap.has(materialId)) {
        const existing = materialMap.get(materialId)!;
        existing.qty += parseFloat(item.qty || 0);
        existing.balQty += parseFloat(item.qty || 0);
        existing.amount += parseFloat(item.amount || 0);
        existing.discountAmount += parseFloat(item.discntAmount || 0);
        existing.sGstAmount += parseFloat(item.sgstAmount || 0);
        existing.cGstAmount += parseFloat(item.cgstAmount || 0);
        existing.iGstAmount += parseFloat(item.igstAmount || 0);
        existing.netAmount += parseFloat(item.netAmount || 0);
        // Note: We keep the first detailId when aggregating
      } else {
        let sGstDisabled = parseFloat(item.sgstPercentage || 0) > 0;
        let iGstDisabled = parseFloat(item.igstPercentage || 0) > 0;

        materialMap.set(materialId, {
          sno: materialMap.size + 1,
          materialId: materialId,
          materialName: item.materialName,
          description: item.poDescription || '-',
          balQty: parseFloat(item.qty || 0),
          poRate: parseFloat(item.porate || 0),
          qty: parseFloat(item.qty || 0),
          unit: 'Loading...',
          rate: parseFloat(item.rate || 0),
          amount: parseFloat(item.amount || 0),
          discountPercent: parseFloat(item.discntPercentage || 0),
          discountAmount: parseFloat(item.discntAmount || 0),
          sGstPercent: parseFloat(item.sgstPercentage || 0),
          sGstAmount: parseFloat(item.sgstAmount || 0),
          cGstPercent: parseFloat(item.cgstPercentage || 0),
          cGstAmount: parseFloat(item.cgstAmount || 0),
          iGstPercent: parseFloat(item.igstPercentage || 0),
          iGstAmount: parseFloat(item.igstAmount || 0),
          netAmount: parseFloat(item.netAmount || 0),
          remarks: item.remarks || '-',
          reqMasDetId: item.materialReqOrdDetLinkid || 0,
          scaleID: item.scaleID || 0,
          detailId: item.id || 0, // ← CAPTURE THE EXISTING DETAIL ID
          sGstDisabled,
          iGstDisabled,
          isQtyInvalid: false,
          isRateInvalid: false,

          purOrdDetId: item.purOrdDetId || 0,
          workOrdDetId: item.workOrdDetId || 0,
          reqOrdDetId: item.reqOrdDetId || 0,
        });
      }
    });

    this.billItems = Array.from(materialMap.values());
    this.billItems.forEach((item, idx) => {
      item.sno = idx + 1;
    });

    // this.calculateTotalsForEditMode();
    this.updateGstFieldStates();
    this.paginationService.updateTotalItems(this.billItems.length);
    this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);

    this.billItems.forEach((item) => this.getScaleNameForEdit(item));

    this.isInitialEditLoad = false;
    this.cdr.detectChanges();
  }


  calculateTotalsForEditMode(): void {
    let itemsTotalNet = 0;
    let itemsSGstTotal = 0;
    let itemsCGstTotal = 0;
    let itemsIGstTotal = 0;
    let itemsAmountTotal = 0;

    this.billItems.forEach((item) => {
      itemsTotalNet += item.netAmount || 0;
      itemsSGstTotal += item.sGstAmount || 0;
      itemsCGstTotal += item.cGstAmount || 0;
      itemsIGstTotal += item.iGstAmount || 0;
      itemsAmountTotal += item.amount || 0;
    });

    const totalCharges =
      (this.freightCharges || 0) +
      (this.labourCharges || 0) +
      (this.otherCharges || 0);

    let headerSGst = 0;
    let headerCGst = 0;
    let headerIGst = 0;

    if (!this.gstExclusive) {
      headerSGst = (totalCharges * (this.sGstPercent || 0)) / 100;
      headerCGst = (totalCharges * (this.cGstPercent || 0)) / 100;
      headerIGst = (totalCharges * (this.iGstPercent || 0)) / 100;
    } else {
      if (
        (this.sGstPercent || 0) + (this.cGstPercent || 0) === 0 &&
        (this.iGstPercent || 0) > 0
      ) {
        const factor = 1 + (this.iGstPercent || 0) / 100;
        const base = totalCharges / factor;
        headerIGst = totalCharges - base;
      } else {
        const factor =
          1 + ((this.sGstPercent || 0) + (this.cGstPercent || 0)) / 100;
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

    // FIXED: Discount same logic as calculateTotals
    if (this.discountPercent > 0) {
      this.discountAmount = (itemsTotalNet * this.discountPercent) / 100;
    }
    // else keep discountAmount as flat amount from API/user

    const gstOnCharges = headerSGst + headerCGst + headerIGst;
    let subtotal = itemsTotalNet + totalCharges;
    if (!this.gstExclusive) {
      subtotal += gstOnCharges;
    }

    // TDS and TCS
    const baseForTaxes = itemsAmountTotal + totalCharges;
    this.tdsAmount = (baseForTaxes * (this.tdsPercent || 0)) / 100;
    this.tcsAmount = (baseForTaxes * (this.tcsPercent || 0)) / 100;

    // FIXED: roundOff + tds + tcs added BEFORE discount subtraction
    const subtotalWithExtras =
      subtotal +
      (this.roundOff || 0) +
      this.tdsAmount +
      this.tcsAmount;

    this.netAmount = subtotalWithExtras - this.discountAmount;

    // Net Pay Amount
    const deductionAmt = this.deductionAmount || 0;
    if (this.netAmount > deductionAmt) {
      this.netPayAmount = this.netAmount - deductionAmt;
    } else {
      this.netPayAmount = deductionAmt - this.netAmount;
    }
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
      },
    });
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

  preloadExistingbillItems(): Promise<void> {
    return new Promise((resolve, reject) => {
      const params = {
        SiteId: this.siteIdValue,
        Type: this.typeValue || 'CR',
        SupplierId: this.supId || 0,
        reqMasId: this.reqMasId.toString(),
      };

      const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetMaterialRequestListPreLoad`;

      this.http.get<any>(apiUrl, { params }).subscribe({
        next: (response) => {
          if (response.success && Array.isArray(response.result) && response.result.length > 0) {
            const materialMap = new Map<number, POItem>();

            response.result.forEach((item: any) => {
              const materialId = item.materialid;
              const sgstPer = parseFloat(item.sgstper || 0);
              const igstPer = parseFloat(item.igstper || 0);

              if (materialMap.has(materialId)) {
                const existing = materialMap.get(materialId)!;
                existing.balQty += 200;
                existing.qty += parseFloat(item.Qty || 0);

                if (
                  item.Desption &&
                  item.Desption !== '-' &&
                  item.Desption.length > existing.description.length
                ) {
                  existing.description = item.Desption;
                }

                if (
                  item.remarks &&
                  item.remarks !== '-' &&
                  !existing.remarks.includes(item.remarks)
                ) {
                  existing.remarks =
                    existing.remarks === '-'
                      ? item.remarks
                      : `${existing.remarks}; ${item.remarks}`;
                }
              } else {
                let sGstDisabled = sgstPer > 0;
                let iGstDisabled = igstPer > 0;

                materialMap.set(materialId, {
                  sno: materialMap.size + 1,
                  materialId: materialId,
                  materialName: item.Material || '-',
                  description: item.Desption || '-',
                  balQty: 200,
                  poRate: parseFloat(item.porate || 0),
                  qty: parseFloat(item.Qty || 0),
                  unit: item.unit || '-',
                  rate: parseFloat(item.Rate || 0),
                  amount: 0,
                  discountPercent: parseFloat(item.disc_per || 0),
                  discountAmount: 0,
                  sGstPercent: sgstPer,
                  sGstAmount: parseFloat(item.sgstamt || 0),
                  cGstPercent: parseFloat(item.cgstper || 0),
                  cGstAmount: parseFloat(item.cgstamt || 0),
                  iGstPercent: igstPer,
                  iGstAmount: parseFloat(item.igstamt || 0),
                  netAmount: 0,
                  remarks: item.remarks || '-',
                  reqMasDetId: item.ReqOrdDetid || item.id || 0,
                  scaleID: Number(item.ScaleID || 0),
                  sGstDisabled,
                  iGstDisabled,
                });
              }
            });

            this.billItems = Array.from(materialMap.values());
            this.billItems.forEach((item, idx) => (item.sno = idx + 1));

            this.billItems.forEach((item) => this.calculateAmount(item));
            this.calculateTotals();
            this.updateGstFieldStates();
            this.updatePagination();

            if (response.result.length > 0 && !this.supId) {
              const first = response.result[0];
              if (first.supplierid) {
                this.supId = Number(first.supplierid);
                this.billForm.patchValue({ supplierName: this.supId.toString() });
              }
            }

            this.ngZone.run(() => this.cdr.detectChanges());
            resolve();
          } else {
            this.billItems = [];
            resolve();
          }
        },
        error: (err) => {
          this.billItems = [];
          reject(err);
        },
      });
    });
  }

  private mergeOrReplacebillItems(newAggregatedItems: POItem[], isEditMode: boolean): void {
    if (!isEditMode || this.billItems.length === 0) {
      this.billItems = newAggregatedItems;
      return;
    }

    const existingMap = new Map<number, POItem>(
      this.billItems.map((item) => [item.materialId, { ...item }]),
    );

    newAggregatedItems.forEach((newItem) => {
      const existing = existingMap.get(newItem.materialId);

      if (existing) {
        existing.qty += newItem.qty || 0;
        existing.balQty = Math.max(existing.balQty || 0, newItem.balQty || 0);
        existing.poRate = Math.max(existing.poRate || 0, newItem.poRate || 0);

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

    this.billItems = Array.from(existingMap.values());
    this.billItems.forEach((item, idx) => {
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

              const sgstPer = Number(item.sgstper || 0);
              const igstPer = Number(item.igstper || 0);

              if (materialMap.has(materialId)) {
                const existing = materialMap.get(materialId)!;

                existing.qty += Number(item.Qty || 0);
                existing.balQty += Number(item.BalQty || 0);
              } else {
                materialMap.set(materialId, {
                  sno: materialMap.size + 1,

                  materialId: materialId,

                  materialName: item.MaterialName?.trim(),

                  description: item.descrption || '-',

                  qty: Number(item.Qty || 0),

                  balQty: Number(item.BalQty || 0),

                  poRate: Number(item.porate || 0),

                  unit: item.ScaleName?.trim(),

                  rate: Number(item.Rate || 0),

                  amount: 0,

                  discountPercent: Number(item.discper || 0),

                  discountAmount: 0,

                  sGstPercent: sgstPer,
                  sGstAmount: Number(item.sgstamt || 0),

                  cGstPercent: Number(item.cgstper || 0),
                  cGstAmount: Number(item.cgstamt || 0),

                  iGstPercent: igstPer,
                  iGstAmount: Number(item.igstamt || 0),

                  netAmount: 0,

                  remarks: item.remarks || '-',

                  reqMasDetId: item.ReqDetid,

                  scaleID: Number(item.ScaleID || 0),

                  sGstDisabled: sgstPer > 0,
                  iGstDisabled: igstPer > 0,

                  isQtyInvalid: false,
                  isRateInvalid: false,
                });
              }
            });

            const newItems = Array.from(materialMap.values());

            newItems.forEach((item, i) => (item.sno = i + 1));

            this.mergeOrReplacebillItems(newItems, this.isEditMode);

            this.billItems.forEach((item) => {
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
          this.billItems = [];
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
              const sgstPer = parseFloat(item.sgstper || 0);
              const igstPer = parseFloat(item.igstper || 0);

              if (materialMap.has(materialId)) {
                const existingItem = materialMap.get(materialId)!;
                existingItem.balQty += parseFloat(item.BalQty || 0);
                existingItem.qty += parseFloat(item.Qty || 0);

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
                  balQty: parseFloat(item.BalQty || 0),
                  poRate: parseFloat(item.porate || 0),
                  qty: parseFloat(item.Qty || 0),
                  unit: 'Loading...',
                  rate: parseFloat(item.Rate || 0),
                  amount: 0,
                  discountPercent: parseFloat(item.disc_per || 0),
                  discountAmount: 0,
                  sGstPercent: sgstPer,
                  sGstAmount: parseFloat(item.sgstamt || 0),
                  cGstPercent: parseFloat(item.cgstper || 0),
                  cGstAmount: parseFloat(item.cgstamt || 0),
                  iGstPercent: igstPer,
                  iGstAmount: parseFloat(item.igstamt || 0),
                  netAmount: 0,
                  remarks: item.remarks || '-',
                  reqMasDetId: item.ReqOrdDetid || item.id || 0,
                  scaleID: Number(item.ScaleID || 0),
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

            this.mergeOrReplacebillItems(aggregatedNewItems, this.isEditMode);

            this.billItems.forEach((item) => {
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
              this.billItems = [];
            }
            this.updatePagination();
            this.cdr.detectChanges();
            resolve();
          }
        },
        error: (err) => {
          this.showAlert('Failed to load materials');
          if (!this.isEditMode) {
            this.billItems = [];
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
          const item = this.billItems.find((i) => i.materialId === materialId);
          if (item) {
            item.unit = response.unitName;
            this.ngZone.run(() => {
              this.cdr.detectChanges();
            });
          }
        }
      },
      error: () => {
        const item = this.billItems.find((i) => i.materialId === materialId);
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

  get isOrderDetailsReadonly(): boolean {
    return false;
  }

  get isChargesReadonly(): boolean {
    return this.isApproveMode === true ||
      (this.isFromBillFreeze && !this.isEditMode && !this.isViewMode);
  }


  private setFieldStates(): void {
    if (this.isViewMode) {
      Object.keys(this.billForm.controls).forEach((key) => {
        this.billForm.get(key)?.disable({ emitEvent: false });
      });
      this.cdr.detectChanges();
      return;
    }

    // ==================== COMPANY FIELD LOGIC ====================
    if (this.appConfigService.showCompanyDropdownInPOFlow) {
      this.billForm.get('company')?.enable({ emitEvent: false });
    } else {
      this.billForm.get('company')?.disable({ emitEvent: false });
    }
    // ============================================================

    if (this.isFromBillFreeze) {
      const fieldsToDisable = [
        'billNo', 'entryDate', 'billingType', 'projectName',
        'against', 'siteName', 'orderNoRef', 'supplierName',
        'poType', 'poMode', 'orderNo'
      ];
      fieldsToDisable.forEach(f => this.billForm.get(f)?.disable({ emitEvent: false }));

      // Re-enable specific fields
      this.billForm.get('invoiceDate')?.enable({ emitEvent: false });
      this.billForm.get('invoiceNo')?.enable({ emitEvent: false });
      this.billForm.get('dcDate')?.enable({ emitEvent: false });
      this.billForm.get('dcNo')?.enable({ emitEvent: false });
      this.billForm.get('requestNo')?.enable({ emitEvent: false });
      this.billForm.get('contactPerson')?.enable({ emitEvent: false });
      this.billForm.get('paymentMode')?.enable({ emitEvent: false });
      this.billForm.get('contactNo')?.enable({ emitEvent: false });
      this.billForm.get('termsOfPayment')?.enable({ emitEvent: false });
      this.billForm.get('remarks')?.enable({ emitEvent: false });

    } else if (this.isEditMode || this.reqMasId > 0) {
      this.billForm.get('projectName')?.disable({ emitEvent: false });
      this.billForm.get('siteName')?.disable({ emitEvent: false });
      this.billForm.get('poType')?.disable({ emitEvent: false });
      this.billForm.get('against')?.disable({ emitEvent: false });
      this.billForm.get('orderNoRef')?.disable({ emitEvent: false });
      this.billForm.get('requestNo')?.disable({ emitEvent: false });
    } else {
      this.billForm.get('projectName')?.enable({ emitEvent: false });
      this.billForm.get('siteName')?.enable({ emitEvent: false });
      this.billForm.get('poType')?.enable({ emitEvent: false });
    }

    this.billForm.get('orderNo')?.disable({ emitEvent: false });
    this.cdr.detectChanges();
  }


  determineCreateMode(): void {
    this.showLoader();

    console.log("determineCreateMode started....")

    this.generateNextBillNo(this.ProjectIdValue);
    this.billForm.patchValue({
      billingType: 'C',
      poType: 'R',
      poMode: this.typeValue || 'CR',
      orderDate: this.getCurrentDate(),
      invoiceDate: this.getCurrentDate(),
    });

    if (this.reqMasId > 0) {
      this.billForm.get('projectName')?.disable();
      this.billForm.get('siteName')?.disable();
      this.billForm.get('poType')?.disable();
    } else {
      this.billForm.get('projectName')?.enable();
      this.billForm.get('siteName')?.enable();
      this.billForm.get('poType')?.enable();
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
            this.loadDetailsList(this.supId || 0);
          }
        })
        .then(() => {
          this.hideLoader();
          this.cdr.detectChanges();
        })
        .catch((err) => {
          this.hideLoader();
          this.showAlert('Failed to load request details');
        });
    } else {
      this.fetchProjects();
      this.clearForm();
      this.hideLoader();
    }
  }

  bindMaterialReqData(): void {
    this.generateNextBillNo(this.ProjectIdValue);
    this.fetchContactPersons();
    this.fetchPaymentModes();

    this.billForm.get('projectName')?.disable();
    this.billForm.get('siteName')?.disable();
    this.billForm.get('poType')?.disable();

    this.billForm.patchValue({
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

  private generateNextBillNo(projectId: number | string): void {
    // Never auto-generate/regenerate Bill No in edit, view, verify, or approve mode
    if (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) {
      return;
    }

    const pid = Number(projectId);

    if (this.lastGeneratedProjectId === pid) {
      return;
    }
    this.lastGeneratedProjectId = pid;

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=${pid}&fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res?.entryAutoNo) {
          const freshBillNo = res.entryAutoNo.trim();
          this.billForm.patchValue({ billNo: freshBillNo });
          console.log(`Bill No generated for project ${pid}: ${freshBillNo}`);
        } else {
          this.billForm.patchValue({ billNo: 'ERR-AUTO' });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(`Bill No API failed for project ${pid}:`, err);
        this.billForm.patchValue({ billNo: 'ERR-AUTO' });
        this.cdr.detectChanges();
      }
    });
  }

  // generateNextBillNo(projectId: number | string): void {
  //   const pid = Number(projectId);

  //   if (this.lastGeneratedProjectId === pid) {
  //     return;
  //   }
  //   this.lastGeneratedProjectId = pid;

  //   const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=${pid}&fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas`;

  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (res) => {
  //       if (res?.entryAutoNo) {
  //         const freshBillNo = res.entryAutoNo.trim();
  //         this.billForm.patchValue({ billNo: freshBillNo });
  //         console.log(`Bill No generated for project ${pid}: ${freshBillNo}`);
  //       } else {
  //         this.billForm.patchValue({ billNo: 'ERR-AUTO' });
  //       }
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => {
  //       console.error(`Bill No API failed for project ${pid}:`, err);
  //       this.billForm.patchValue({ billNo: 'ERR-AUTO' });
  //       this.cdr.detectChanges();
  //     }
  //   });
  // }

  // ============================================================================
  // REQUEST MANAGEMENT
  // ============================================================================

  fetchInwardNumbers(): void {
    const orderNoRef = this.billForm.get('orderNoRef')?.value || '';
    const against = this.billForm.get('against')?.value.toLowerCase() || '';

    if (!orderNoRef || !against) {
      this.inwardNumberOptions = [];
      return;
    }

    this.inwardNumbersLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetGRNDd?ordMasId=${orderNoRef}&type=${against}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.inwardNumberOptions = response.result.map((item: any) => ({
            value: item.inwardMasId?.toString() || '',
            label: (item.grnNo || '').trim(),
            data: item,
          }));
        } else {
          this.inwardNumberOptions = [];
        }
        this.inwardNumbersLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.inwardNumberOptions = [];
        this.inwardNumbersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadBillItemsByInward(newInwardMasId: number): void {
    const purMasId = Number(this.billForm.get('orderNoRef')?.value || 0);
    const siteId = this.siteIdValue;
    const existingBillId = this.updateId || 0;

    if (!purMasId || !siteId) {
      this.showAlert('Project/Site not selected');
      return;
    }

    // Build comma-separated list of ALL inward IDs currently in the list
    const allInwardIds = this.requestList
      .map((req) => req.reqMasId)
      .join(',');

    this.showLoader();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetPurchaseDetList?id=${existingBillId}&InwardMasId=${allInwardIds}&PurMasId=${purMasId}&Siteid=${siteId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result) && response.result.length > 0) {
          const materialMap = new Map<number, POItem>();

          response.result.forEach((item: any) => {
            const materialId = item.MaterialId;
            const sgstPer = parseFloat(item.sgstper || 0);
            const igstPer = parseFloat(item.igstper || 0);

            if (materialMap.has(materialId)) {
              const existing = materialMap.get(materialId)!;
              existing.qty += parseFloat(item.BillQty || 0);
              existing.balQty += parseFloat(item.BalInwQty || 0);
            } else {
              materialMap.set(materialId, {
                sno: materialMap.size + 1,
                materialId: materialId,
                materialName: (item.MaterialName || '').trim(),
                description: item.Description || '-',
                balQty: parseFloat(item.BalInwQty || 0),
                poRate: parseFloat(item.porate || 0),
                qty: parseFloat(item.BillQty || 0),
                unit: (item.ScaleName || '').trim() || '-',
                rate: parseFloat(item.Rate || 0),
                amount: 0,
                discountPercent: parseFloat(item.disc_per || 0),
                discountAmount: 0,
                sGstPercent: sgstPer,
                sGstAmount: parseFloat(item.sgstamt || 0),
                cGstPercent: parseFloat(item.cgstper || 0),
                cGstAmount: parseFloat(item.cgstamt || 0),
                iGstPercent: igstPer,
                iGstAmount: parseFloat(item.igstamt || 0),
                netAmount: 0,
                remarks: '-',
                reqMasDetId: item.Inwarddetid || 0,
                scaleID: parseFloat(item.scaleId || 0),
                detailId: item.PurOrdDetId || 0,
                sGstDisabled: sgstPer > 0,
                iGstDisabled: igstPer > 0,
                isQtyInvalid: false,
                isRateInvalid: false,
              });
            }
          });

          this.billItems = Array.from(materialMap.values());
          this.billItems.forEach((item, idx) => {
            item.sno = idx + 1;
            this.calculateAmount(item);
          });

          this.calculateTotals();
          this.updateGstFieldStates();
          this.resetAndRefreshPagination();
          this.triggerUIUpdate();
        } else {
          this.showAlert('No items found for the selected Inward No.');
        }

        this.hideLoader();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.hideLoader();
        this.showAlert('Failed to load items: ' + (err.message || 'Unknown error'));
      },
    });
  }

  onAddRequest(): void {
    const selectedValue = this.billForm.get('requestNo')?.value;
    if (!selectedValue) {
      this.showAlert('Select Inward No..');
      return;
    }

    const selectedId = parseInt(selectedValue, 10);
    if (this.requestList.some((req) => req.reqMasId === selectedId)) {
      this.showAlert('Inward No Already Exist...!');
      this.billForm.patchValue({ requestNo: '' });
      return;
    }

    const selectedOption = this.inwardNumberOptions.find((opt) => opt.value === selectedValue);
    if (!selectedOption || !selectedOption.data) {
      this.showAlert('Inward data not found');
      return;
    }

    const inward = selectedOption.data as any;

    // Add to request list
    this.requestList.push({
      reqMasId: inward.inwardMasId,
      reqOrdNo: (inward.grnNo || '').trim(),
      reqOrdDate: '-',
      dcNo: (inward.dcNo || '-').trim(),
      dcDate: inward.dcDate || '', // ✅ ADD dcDate
    });


    this.isNewReqSelected = true;
    this.updateRequestPagination();
    this.billForm.patchValue({ requestNo: '' });

    // Load bill items using the new API
    this.loadBillItemsByInward(inward.inwardMasId);
  }

  toggleItemExpand(item: any): void {
    const materialId = item.materialId;
    if (this.expandedItems.has(materialId)) {
      this.expandedItems.delete(materialId);
    } else {
      this.expandedItems.add(materialId);
    }
  }

  isItemExpanded(item: any): boolean {
    return this.expandedItems.has(item.materialId);
  }

  // Auto-expand textarea for mobile


  removeRequest(index: number): void {
    if (this.requestList.length <= 1) {
      this.showAlert('At least one Inward No is required.');
      return;
    }

    const removedReq = this.requestList[index];
    this.requestList.splice(index, 1);
    this.updateRequestPagination();

    if (this.isEditMode || this.isViewMode) {
      this.showAlert(`Inward ${removedReq.reqOrdNo} removed from list.`);
      this.calculateTotals();
      this.updatePagination();
      this.triggerUIUpdate();
      return;
    }

    // If no inwards remain after removal, clear items
    if (this.requestList.length === 0) {
      this.billItems = [];
      this.paginatedbillItems = [];
      this.updatePagination();
      this.calculateTotals();
      this.triggerUIUpdate();
      return;
    }

    // Build comma-separated IDs from remaining inwards
    const purMasId = Number(this.billForm.get('orderNoRef')?.value || 0);
    const siteId = this.siteIdValue;

    if (!purMasId || !siteId) return;

    const allInwardIds = this.requestList
      .map((req) => req.reqMasId)
      .join(',');

    this.showLoader();
    this.billItems = [];

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetPurchaseDetList?id=0&InwardMasId=${allInwardIds}&PurMasId=${purMasId}&Siteid=${siteId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result) && response.result.length > 0) {
          const materialMap = new Map<number, POItem>();

          response.result.forEach((item: any) => {
            const materialId = item.MaterialId;
            const sgstPer = parseFloat(item.sgstper || 0);
            const igstPer = parseFloat(item.igstper || 0);

            if (materialMap.has(materialId)) {
              const existing = materialMap.get(materialId)!;
              existing.qty += parseFloat(item.BillQty || 0);
              existing.balQty += parseFloat(item.BalInwQty || 0);
            } else {
              materialMap.set(materialId, {
                sno: materialMap.size + 1,
                materialId: materialId,
                materialName: (item.MaterialName || '').trim(),
                description: item.Description || '-',
                balQty: parseFloat(item.BalInwQty || 0),
                poRate: parseFloat(item.porate || 0),
                qty: parseFloat(item.BillQty || 0),
                unit: (item.ScaleName || '').trim() || '-',
                rate: parseFloat(item.Rate || 0),
                amount: 0,
                discountPercent: parseFloat(item.disc_per || 0),
                discountAmount: 0,
                sGstPercent: sgstPer,
                sGstAmount: parseFloat(item.sgstamt || 0),
                cGstPercent: parseFloat(item.cgstper || 0),
                cGstAmount: parseFloat(item.cgstamt || 0),
                iGstPercent: igstPer,
                iGstAmount: parseFloat(item.igstamt || 0),
                netAmount: 0,
                remarks: '-',
                reqMasDetId: item.Inwarddetid || 0,
                scaleID: item.scaleId || 0,
                detailId: item.PurOrdDetId || 0,
                sGstDisabled: sgstPer > 0,
                iGstDisabled: igstPer > 0,
                isQtyInvalid: false,
                isRateInvalid: false,
              });
            }
          });

          this.billItems = Array.from(materialMap.values());
          this.billItems.forEach((item, idx) => {
            item.sno = idx + 1;
            this.calculateAmount(item);
          });

          this.calculateTotals();
          this.updateGstFieldStates();
          this.resetAndRefreshPagination();
          this.triggerUIUpdate();
        } else {
          // API returned no items for remaining inwards
          this.billItems = [];
          this.paginatedbillItems = [];
          this.updatePagination();
          this.calculateTotals();
          this.triggerUIUpdate();
        }

        this.hideLoader();
        this.cdr.detectChanges();
      },
      error: () => {
        this.hideLoader();
        this.showAlert('Failed to refresh items after removing inward.');
      },
    });
  }


  // ============================================================================
  // CALCULATIONS
  // ============================================================================

  calculateAmount(item: POItem): void {
    if (this.isInitialEditLoad) {
      return;
    }

    item.amount = (item.qty || 0) * (item.rate || 0);

    item.discountAmount = (item.amount * (item.discountPercent || 0)) / 100;
    const subtotalAfterDiscount = item.amount - item.discountAmount;

    if (!this.gstExclusive) {
      item.sGstAmount = (subtotalAfterDiscount * (item.sGstPercent || 0)) / 100;
      item.cGstAmount = (subtotalAfterDiscount * (item.cGstPercent || 0)) / 100;
      item.iGstAmount = (subtotalAfterDiscount * (item.iGstPercent || 0)) / 100;

      item.netAmount = subtotalAfterDiscount + item.sGstAmount + item.cGstAmount + item.iGstAmount;
    } else {
      item.netAmount = subtotalAfterDiscount;

      if ((item.sGstPercent || 0) + (item.cGstPercent || 0) === 0 && (item.iGstPercent || 0) > 0) {
        const factor = 1 + (item.iGstPercent || 0) / 100;
        const baseAmount = subtotalAfterDiscount / factor;
        item.iGstAmount = subtotalAfterDiscount - baseAmount;
        item.sGstAmount = 0;
        item.cGstAmount = 0;
      } else {
        const factor = 1 + ((item.sGstPercent || 0) + (item.cGstPercent || 0)) / 100;
        const baseAmount = subtotalAfterDiscount / factor;
        const totalGst = subtotalAfterDiscount - baseAmount;
        item.sGstAmount = totalGst / 2;
        item.cGstAmount = totalGst / 2;
        item.iGstAmount = 0;
      }
    }

    if ((item.sGstPercent || 0) > 0) {
      item.iGstPercent = 0;
      item.iGstAmount = 0;
      item.iGstDisabled = true;
      item.sGstDisabled = false;
    } else if ((item.iGstPercent || 0) > 0) {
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
    let itemsAmountTotal = 0;

    this.billItems.forEach((item) => {
      itemsTotalNet += item.netAmount || 0;
      itemsSGstTotal += item.sGstAmount || 0;
      itemsCGstTotal += item.cGstAmount || 0;
      itemsIGstTotal += item.iGstAmount || 0;
      itemsAmountTotal += item.amount || 0;
    });

    // STEP 2: Total charges
    const totalCharges =
      (this.freightCharges || 0) +
      (this.labourCharges || 0) +
      (this.otherCharges || 0);

    // STEP 3: GST on charges (header-level)
    let headerSGst = 0;
    let headerCGst = 0;
    let headerIGst = 0;

    if (!this.gstExclusive) {
      headerSGst = (totalCharges * (this.sGstPercent || 0)) / 100;
      headerCGst = (totalCharges * (this.cGstPercent || 0)) / 100;
      headerIGst = (totalCharges * (this.iGstPercent || 0)) / 100;
    } else {
      if (
        (this.sGstPercent || 0) + (this.cGstPercent || 0) === 0 &&
        (this.iGstPercent || 0) > 0
      ) {
        const factor = 1 + (this.iGstPercent || 0) / 100;
        const base = totalCharges / factor;
        headerIGst = totalCharges - base;
      } else {
        const factor =
          1 + ((this.sGstPercent || 0) + (this.cGstPercent || 0)) / 100;
        const base = totalCharges / factor;
        const totalGst = totalCharges - base;
        headerSGst = totalGst / 2;
        headerCGst = totalGst / 2;
      }
    }

    // STEP 4: Net GST amounts
    this.netSGstAmount = itemsSGstTotal + headerSGst;
    this.netCGstAmount = itemsCGstTotal + headerCGst;
    this.netIGstAmount = itemsIGstTotal + headerIGst;
    this.sGstAmount = headerSGst;
    this.cGstAmount = headerCGst;
    this.iGstAmount = headerIGst;

    // STEP 5: Discount
    if (this.discountPercent > 0) {
      this.discountAmount = (itemsTotalNet * this.discountPercent) / 100;
    }

    // STEP 6: Subtotal
    const gstOnCharges = headerSGst + headerCGst + headerIGst;
    let subtotal = itemsTotalNet + totalCharges;
    if (!this.gstExclusive) {
      subtotal += gstOnCharges;
    }

    // STEP 7: TDS and TCS
    const baseForTaxes = itemsAmountTotal + totalCharges;
    this.tdsAmount = (baseForTaxes * (this.tdsPercent || 0)) / 100;
    this.tcsAmount = (baseForTaxes * (this.tcsPercent || 0)) / 100;

    // STEP 8: Net Amount
    const subtotalWithExtras =
      subtotal +
      (this.roundOff || 0) +
      this.tdsAmount +
      this.tcsAmount;

    this.netAmount = subtotalWithExtras - this.discountAmount;


    // Cap deduction at available advance
    const maxDeduction = Math.min(this.deductionAmount || 0, this.advanceAmount || 0);
    this.deductionAmount = parseFloat(maxDeduction.toFixed(2));

    // Net Pay Amount - NEVER negative
    if (this.netAmount > this.deductionAmount) {
      this.netPayAmount = this.netAmount - this.deductionAmount;
    } else {
      this.netPayAmount = 0;
    }

    this.cdr.detectChanges();
  }

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    // Show raw value with sign on focus
    if (this.roundOff === 0) {
      input.value = '';
    } else {
      input.value = this.roundOff > 0 ? `+${this.roundOff.toFixed(2)}` : `${this.roundOff.toFixed(2)}`;
    }
  }

  onRoundOffKeydown(event: KeyboardEvent): void {
    const controlKeys = new Set([
      'Backspace', 'Tab', 'Enter', 'Escape',
      'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete'
    ]);
    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return;

    const input = event.target as HTMLInputElement;
    const currentVal = input.value;

    // Allow + or - only at position 0 and only once
    if (event.key === '+' || event.key === '-') {
      if (input.selectionStart === 0 && !currentVal.includes('+') && !currentVal.includes('-')) {
        return; // allow
      }
      event.preventDefault();
      return;
    }

    // Allow digits
    if (/^[0-9]$/.test(event.key)) return;

    // Allow single dot
    if (event.key === '.') {
      const stripped = currentVal.replace(/[+-]/, '');
      if (!stripped.includes('.')) return;
    }

    event.preventDefault();
  }

  onRoundOffInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = input.value;

    // Allow only: optional leading +/-, digits, single dot
    val = val.replace(/[^0-9.+-]/g, '');

    // Keep sign only at start
    const sign = val.startsWith('-') ? '-' : val.startsWith('+') ? '+' : '';
    let numeric = val.replace(/[+-]/g, '');

    // Allow only one dot
    const parts = numeric.split('.');
    if (parts.length > 2) numeric = parts[0] + '.' + parts.slice(1).join('');

    input.value = sign + numeric;

    // Update roundOff live
    const parsed = parseFloat(input.value);
    if (!isNaN(parsed)) {
      this.roundOff = parsed;
      this.calculateTotals();
    }
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '' || val === '+' || val === '-' || val === '.') {
      this.roundOff = 0;
      this.roundOffDisplay = '0.00';
      input.value = '0.00';
      this.calculateTotals();
      return;
    }

    const parsed = parseFloat(val);
    if (isNaN(parsed)) {
      this.roundOff = 0;
      this.roundOffDisplay = '0.00';
      input.value = '0.00';
    } else {
      this.roundOff = parsed;
      // Display with explicit sign
      if (parsed > 0) {
        this.roundOffDisplay = `+${parsed.toFixed(2)}`;
      } else if (parsed < 0) {
        this.roundOffDisplay = `${parsed.toFixed(2)}`;
      } else {
        this.roundOffDisplay = '0.00';
      }
      input.value = this.roundOffDisplay;
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  updateGstFieldStates(): void {
    this.billItems.forEach((item) => {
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
    this.billItems.forEach((item) => this.calculateAmount(item));

    // Recalculate totals
    this.calculateTotals();

    // Update pagination display
    this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // CONTINUATION - Add these final methods to complete the component
  // ============================================================================

  getTotalBalQty(): number {
    return this.billItems.reduce((sum, item) => sum + item.balQty, 0);
  }

  getTotalQty(): number {
    return this.billItems.reduce((sum, item) => sum + item.qty, 0);
  }

  getTotalAmount(): number {
    return this.billItems.reduce((sum, item) => sum + item.amount, 0);
  }

  getTotalDiscountAmount(): number {
    return this.billItems.reduce((sum, item) => sum + item.discountAmount, 0);
  }

  getTotalSGstAmount(): number {
    return this.billItems.reduce((sum, item) => sum + item.sGstAmount, 0);
  }

  getTotalCGstAmount(): number {
    return this.billItems.reduce((sum, item) => sum + item.cGstAmount, 0);
  }

  getTotalIGstAmount(): number {
    return this.billItems.reduce((sum, item) => sum + item.iGstAmount, 0);
  }

  getTotalNetAmount(): number {
    return this.billItems.reduce((sum, item) => sum + item.netAmount, 0);
  }

  // ============================================================================
  // INPUT EVENT HANDLERS
  // ============================================================================

  trackByMaterialId(index: number, item: POItem): number {
    return index;
  }

  onTableQtyInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    val = val.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    input.value = val;

    const num = val === '' || val === '.' ? 0 : parseFloat(val) || 0;

    if (num > item.balQty) {
      input.value = item.balQty.toFixed(2);
      item.qty = item.balQty;
      item.isQtyInvalid = false;
      this.showAlert(`Qty must be ≤ Bal Qty (${item.balQty.toFixed(2)}) for ${item.materialName}`);
    } else {
      item.qty = num;
      item.isQtyInvalid = num <= 0;
    }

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

  onTableDiscountPercentInput(event: Event, item: POItem): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value) || 0;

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

    const num = val === '' || val === '.' ? 0 : parseFloat(val) || 0;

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
      const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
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
    let val = parseFloat(input.value) || 0;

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
  onTableFieldInput(
    event: Event,
    item: POItem,
    field: 'qty' | 'rate' | 'discountPercent' | 'sGstPercent' | 'cGstPercent' | 'iGstPercent',
  ): void {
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
        case 'discountPercent':
          item.discountPercent = num;
          break;
        case 'sGstPercent':
          item.sGstPercent = num;
          break;
        case 'cGstPercent':
          item.cGstPercent = num;
          break;
        case 'iGstPercent':
          item.iGstPercent = num;
          break;
      }

      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
    }
  }


  onTableQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.billItems.find((m) => m.materialName === materialName);
    if (!item) return;

    const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;

    if (!val || num === 0) {
      input.value = '0.00';
      item.qty = 0;
      item.isQtyInvalid = true;
    } else {
      input.value = num.toFixed(2);
      item.qty = parseFloat(num.toFixed(2));
      item.isQtyInvalid = false;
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
    const item = this.billItems.find((m) => m.materialName === materialName);
    if (!item) return;

    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      item.rate = 0;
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
      } else {
        input.value = '0.00';
        item.rate = 0;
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
    return this.isViewMode || this.isApproveMode || item.sGstDisabled === true || this.supId === 0;
  }

  isIGstFieldDisabled(item: POItem): boolean {
    return this.isViewMode || this.isApproveMode || item.iGstDisabled === true || this.supId === 0;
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

    if (!val || val === '' || val === '.') {
      val = '0.00';
    }

    const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
    const formattedValue = parseFloat(num.toFixed(2));
    input.value = formattedValue.toFixed(2);

    switch (fieldName) {
      case 'freightCharges':
        this.freightCharges = formattedValue;
        break;
      case 'labourCharges':
        this.labourCharges = formattedValue;
        break;
      case 'otherCharges':
        this.otherCharges = formattedValue;
        break;
      case 'sGstPercent':
        this.sGstPercent = formattedValue;
        this.cGstPercent = formattedValue;
        break;
      case 'cGstPercent':
        this.cGstPercent = formattedValue;
        break;
      case 'iGstPercent':
        this.iGstPercent = formattedValue;
        break;
      case 'discountPercent':
        this.discountPercent = formattedValue;
        break;
      case 'tcsPercent':
        this.tcsPercent = formattedValue;
        break;
      case 'tdsPercent':
        this.tdsPercent = formattedValue;
        break;
      case 'deductionAmount':
        this.deductionAmount = formattedValue;
        break;
      case 'advanceAmount':
        this.advanceAmount = formattedValue;
        break;
      case 'termsOfPayment':
        this.termsOfPayment = formattedValue.toString();
        break;
    }

    this.calculateTotals();
    this.cdr.detectChanges();
  }


  onNumericFieldInput(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '.') return;

    let sanitized = val.replace(/[^0-9.]/g, '');
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      sanitized = parts[0] + '.' + parts.slice(1).join('');
    }

    if (input.value !== sanitized) {
      input.value = sanitized;
    }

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
      case 'tcsPercent':
        this.tcsPercent = num;
        break;
      case 'tdsPercent':
        this.tdsPercent = num;
        break;
      case 'deductionAmount':
        if (this.advanceAmount > 0 && num > this.advanceAmount) {
          this.deductionAmount = this.advanceAmount;
          input.value = this.advanceAmount.toFixed(2);
        } else {
          this.deductionAmount = num;
        }
        break;
      case 'advanceAmount':
        this.advanceAmount = num;
        break;
    }

    this.calculateTotals();
  }


  blockNonNumeric(event: KeyboardEvent): void {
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
    const element = event.target;
    element.style.height = 'auto';
    element.style.height = element.scrollHeight + 'px';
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
      this.billForm.patchValue({ siteName: '', company: '' });
      this.cdr.detectChanges();
      return;
    }

    const projectId = parseInt(selectedProjectId);
    this.ProjectIdValue = projectId;

    // Company logic based on config
    if (this.appConfigService.showCompanyDropdownInPOFlow) {
      this.billForm.get('company')?.enable({ emitEvent: false });
      this.billForm.patchValue({ company: '' }, { emitEvent: false });
    } else {
      this.fetchCompanyByProject(projectId);
    }

    this.fetchSites(projectId);
    this.clearFieldError('projectName');
    this.cdr.detectChanges();
  }

  onSiteChange(selectedSiteId: string): void {
    if (!selectedSiteId) {
      return;
    }
    const siteId = parseInt(selectedSiteId);
    this.siteIdValue = siteId; // ADD THIS LINE
    const projectId = parseInt(this.billForm.get('projectName')?.value || '0');
    const poMode = this.billForm.get('poMode')?.value;
    if (siteId !== 0 && projectId !== 0 && poMode) {
      this.fetchRequestList(poMode, projectId, siteId);
    }
    this.clearFieldError('siteName');
  }

  onSupplierChange(selectedSupplierId: string): void {
    console.log('onSupplierChange triggered with ID:', selectedSupplierId);

    if (!selectedSupplierId) {
      this.supId = 0;
      this.orderNoOptions = [];
      console.log('Supplier cleared → supId = 0');
      return;
    }

    const newSupId = parseInt(selectedSupplierId, 10);
    console.log('New supId:', newSupId, 'Previous supId:', this.supId);

    if (newSupId === this.supId) {
      console.log('Same supplier → no action');
      return;
    }

    this.supId = newSupId;
    this.clearFieldError('supplierName');

    if ((this.isEditMode || this.isViewMode) && !this.isLoadingEditData) {
      this.showAlert('Supplier cannot be changed in edit/view mode.');
      this.billForm.patchValue({ supplierName: this.supId.toString() }, { emitEvent: false });
      return;
    }

    if (this.hasSpecificMaterial === true && this.isNewReqSelected === false) {
      this.loadSelectedMaterialsFlow();
    } else {
      this.loadDetailsList(this.supId);
    }

    // ← ADD: refresh order numbers whenever supplier changes
    this.billForm.patchValue({ orderNoRef: '' }, { emitEvent: false });
    this.orderNoOptions = [];
    if (this.isOrderNoEnabled()) {
      this.fetchOrderNumbers();
    }

    this.cdr.detectChanges();
  }

  onContactPersonChange(selectedContactPersonId: string): void {
    if (!selectedContactPersonId) {
      this.contactNo = '';
      this.billForm.patchValue({ contactNo: '' });
      return;
    }
    const contactPersonId = parseInt(selectedContactPersonId, 10);
    const selectedEmp = this.originalContactPersons.find((emp) => emp.id === contactPersonId);
    if (selectedEmp) {
      this.contactNo =
        selectedEmp.contactNo && selectedEmp.contactNo !== 'string' ? selectedEmp.contactNo : '';
      this.billForm.patchValue({ contactNo: this.contactNo });
    } else {
      this.contactNo = '-';
      this.billForm.patchValue({ contactNo: '' });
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
  }

  closeTermsModal() {
    this.showTermsModal = false;
    this.termsSearchText = '';
    this.selectAllTermsChecked = false;
  }

  loadTermsAndConditions() {
    this.termsLoading = true;
    this.termsError = null;

    const apiUrl = `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.allTerms = response.result.map((item: any) => ({
            ...item,
            selected: false,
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
    const material = this.billItems.find((item) => item.materialId === materialId);
    if (!material) return;

    this.selectedMaterialName = material.materialName;
    this.supplierRateLoading = true;
    this.showSupplierRateModal = true;

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetSupplierListByMatId?materialID=${materialId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.length > 0) {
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
    this.billForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.billForm.invalid) {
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

    if (this.billItems.length === 0) {
      this.showAlert('Save process Not Done with out Material Purchase Order List');
      return false;
    }

    let hasEmptyItems = false;
    this.billItems.forEach((item) => {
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

  handleSubmit(): void {
    if (this.isSaving) {
      return;
    }

    // Validate all tabs
    const validation = this.validateAllTabsAndRedirect();

    if (!validation.isValid) {
      // Redirect to the first tab with errors
      this.selectTab(validation.firstErrorTab);

      // Show alert with detailed error message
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


  /**
   * Inward list Images in Single NewTab
   */
  openAllImagesInSingleTab(): void {
    if (this.inwardImages.length === 0) {
      this.showAlert('No images available for this inward.');
      return;
    }

    const imagesHtml = this.inwardImages
      .map((img, index) => `
      <div class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
        <div class="bg-gray-50 flex items-center justify-center" style="height: 220px;">
          <img
            src="${img.url}"
            alt="${img.name || 'Inward Image'}"
            class="w-full h-full object-contain p-2"
            onerror="this.src='https://placehold.co/600x400?text=Not+Found';"
          >
        </div>
        <div class="px-3 py-2 border-t border-gray-100">
          <p class="text-xs text-gray-500 truncate text-center">
            #${index + 1} &mdash; ${img.name || 'Inward Image'}
          </p>
        </div>
      </div>
    `)
      .join('');

    const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Inward Images — ID: ${this.currentInwardId}</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-gray-100 min-h-screen p-6">

      <!-- Header -->
      <div class="max-w-7xl mx-auto mb-6 flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-semibold text-gray-800">Inward Images</h1>
          <p class="text-sm text-gray-500 mt-1">ID: ${this.currentInwardId} &nbsp;&bull;&nbsp; ${this.inwardImages.length} image${this.inwardImages.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onclick="window.close()"
          class="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all duration-150 shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Close Tab
        </button>
      </div>

      <!-- 3-column Grid -->
      <div class="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        ${imagesHtml}
      </div>

    </body>
    </html>
  `;

    const newTab = window.open('', '_blank');
    if (newTab) {
      newTab.document.write(htmlContent);
      newTab.document.close();
    } else {
      this.showAlert('Please allow pop-ups for this site to view all images.');
    }
  }


  private getCompanyId(): number {
    const formValue = this.billForm.get('company')?.value;
    if (formValue && Number(formValue) > 0) {
      return Number(formValue);
    }
    return 0;
  }



  // fetchCompanyByProject(projectId: number): void {
  //   if (!projectId || projectId <= 0) return;

  //   if (this.appConfigService.showCompanyDropdownInPOFlow) {
  //     this.billForm.get('company')?.enable({ emitEvent: false });
  //     return;
  //   }

  //   const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;

  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (response) => {
  //       if (response?.success && response.result?.companyId) {
  //         const companyId = response.result.companyId.toString();

  //         this.billForm.get('company')?.setValue(companyId, { emitEvent: false });
  //         this.billForm.get('company')?.disable({ emitEvent: false });

  //         this.generateBillNoForCompany(companyId);
  //       } else {
  //         this.billForm.get('company')?.setValue('', { emitEvent: false });
  //         this.billForm.get('company')?.disable({ emitEvent: false });
  //       }
  //       this.cdr.detectChanges();
  //     },
  //     error: () => {
  //       this.billForm.get('company')?.setValue('', { emitEvent: false });
  //       this.billForm.get('company')?.disable({ emitEvent: false });
  //       this.cdr.detectChanges();
  //     }
  //   });
  // }


  fetchCompanyByProject(projectId: number): void {
    if (!projectId || projectId <= 0) return;

    if (this.appConfigService.showCompanyDropdownInPOFlow) {
      this.billForm.get('company')?.enable({ emitEvent: false });
      return;
    }

    const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && response.result?.companyId) {
          const companyId = response.result.companyId.toString();

          this.billForm.get('company')?.setValue(companyId, { emitEvent: false });
          this.billForm.get('company')?.disable({ emitEvent: false });

          if (this.appConfigService.POBillEntryComapnyAPICall) {
            this.generateBillNoForCompany(companyId);
          } else {
            this.generateNextBillNo(this.ProjectIdValue);
          }
        } else {
          this.billForm.get('company')?.setValue('', { emitEvent: false });
          this.billForm.get('company')?.disable({ emitEvent: false });
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.billForm.get('company')?.setValue('', { emitEvent: false });
        this.billForm.get('company')?.disable({ emitEvent: false });
        this.cdr.detectChanges();
      }
    });
  }

  // private generateBillNoForCompany(companyId: string): void {
  //   if (!companyId || Number(companyId) <= 0) return;

  //   const entryDate = this.billForm.get('entryDate')?.value || this.getCurrentDate();

  //   const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoCompanyWiseWithYearPo?CompanyId=${companyId}&fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas&EntryDate=${entryDate}`;

  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (res) => {
  //       const billNo = res?.entryAutoNo?.trim() || '';
  //       this.billForm.patchValue({ billNo: billNo });
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => {
  //       console.error('Company-wise Bill AutoNo failed:', err);
  //       this.billForm.patchValue({ billNo: '' });
  //       this.cdr.detectChanges();
  //     }
  //   });
  // }

  private generateBillNoForCompany(companyId: string): void {
    // Never auto-generate/regenerate Bill No in edit, view, verify, or approve mode
    if (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) {
      return;
    }

    if (!companyId || Number(companyId) <= 0) return;

    const entryDate = this.billForm.get('entryDate')?.value || this.getCurrentDate();

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoCompanyWiseWithYearPo?CompanyId=${companyId}&fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas&EntryDate=${entryDate}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        const billNo = res?.entryAutoNo?.trim() || '';
        this.billForm.patchValue({ billNo: billNo });
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Company-wise Bill AutoNo failed:', err);
        this.billForm.patchValue({ billNo: '' });
        this.cdr.detectChanges();
      }
    });
  }


  onSave(): void {
    this.isSaving = true;

    const against = this.billForm.get('against')?.value || '';

    // Map against value to poBillType
    const poBillTypeMap: Record<string, string> = {
      P: 'P',
      O: 'O',
      R: 'R',
    };
    const poBillType = poBillTypeMap[against] || against;

    // Comma-separated inward IDs from requestList
    const inwardIds = this.requestList.map((r) => r.reqMasId).join(',');

    const payload = {
      id: 0,
      billNo: this.billForm.get('billNo')?.value || '',
      entrydate: this.billForm.get('entryDate')?.value,
      billType: this.billForm.get('billingType')?.value || 'C',
      poBillType: poBillType,
      projectID: Number(this.billForm.get('projectName')?.value || 0),
      siteID: Number(this.billForm.get('siteName')?.value || 0),
      supplierID: Number(this.billForm.get('supplierName')?.value || 0),
      // dcNo: this.requestList.map((r) => r.dcNo || '-').join(','),
      dcNo: this.billForm.get('dcNo')?.value || this.requestList.map((r) => r.dcNo || '-').join(','),
      dcDate: this.requestList.length > 0
        ? (this.requestList[this.requestList.length - 1].dcDate || null)
        : null,
      invoiceNo: this.billForm.get('invoiceNo')?.value || '',
      billDate: this.billForm.get('invoiceDate')?.value,
      purOrdMasId: against === 'P'
        ? Number(this.billForm.get('orderNoRef')?.value || 0)
        : 0,
      workOrdMasId: against === 'O'
        ? Number(this.billForm.get('orderNoRef')?.value || 0)
        : 0,
      reqOrdMasId: against === 'R'
        ? Number(this.billForm.get('orderNoRef')?.value || 0)
        : 0,
      frieghtCharges: this.freightCharges || 0,
      labourCharges: this.labourCharges || 0,
      otherCharges: this.otherCharges || 0,
      roundOff: this.roundOff || 0,
      sgstPercentage: this.sGstPercent || 0,
      sgstAmount: this.sGstAmount || 0,
      netSGSTAmount: this.netSGstAmount || 0,
      cgstPercentage: this.cGstPercent || 0,
      cgstAmount: this.cGstAmount || 0,
      netCGSTAmount: this.netCGstAmount || 0,
      igstPercentage: this.iGstPercent || 0,
      igstAmount: this.iGstAmount || 0,
      netIGSTAmount: this.netIGstAmount || 0,
      tdsPercentage: this.tdsPercent || 0,
      tdsAmount: this.tdsAmount || 0,
      tcsPercentage: this.tcsPercent || 0,
      tcsAmount: this.tcsAmount || 0,
      totalAmount: this.billItems.reduce((sum, item) => sum + (item.amount || 0), 0),
      discntAmount: this.discountAmount || 0,
      advanceAmount: this.deductionAmount || 0,

      // neypayamt and netamt
      netAmount: this.netAmount || 0,
      netPayAmount: this.netPayAmount || 0,


      remarks: this.billForm.get('remarks')?.value || '-',
      createdBy: this.sessionEmpId,
      createdDt: new Date().toISOString(),
      verifyBy: 0,
      verifyStatus: 'N',
      verifydate: new Date().toISOString(),
      approveBy: 0,
      approveStatus: 'N',
      approveDate: new Date().toISOString(),
      projectName: '',
      siteName: '',
      supplierName: '',
      purOrdMasNo: '',
      workOrdMasNo: '',
      reqOrdMasNo: '',
      createdName: this.authService.getEmployeeName(),
      verifyName: '',
      approvedName: '',
      debitNoteAmt: 0,
      debitNoteRemarks: '-',
      debitNoteType: '-',
      eWayBill: false,
      eWayBillNo: 0,
      subContractorId: 0,
      eWayBillImage: '',
      eWayBillDate: this.getCurrentDate(),
      tallyType: this.billForm.get('tallyType')?.value || 'P',
      companyId: Number(this.billForm.get('company')?.value) || 0,

      // Comma-separated inward IDs
      materialInwMasId: inwardIds,

      // Bill items detail
      materialPurOrdBilldetLink: this.billItems.map((item) => ({
        id: 0,
        materialPurOrdBillMasID: 0,
        purOrdDetId: against === 'P' ? (item.detailId || 0) : 0,
        workOrdDetId: against === 'O' ? (item.detailId || 0) : 0,
        reqOrdDetId: against === 'R' ? (item.detailId || 0) : 0,
        materialID: item.materialId,
        scaleID: item.scaleID || 0,
        qty: item.qty,
        rate: item.rate,
        amount: item.amount,
        remarks: item.remarks || '-',
        sgstPercentage: item.sGstPercent || 0,
        sgstAmount: item.sGstAmount || 0,
        cgstPercentage: item.cGstPercent || 0,
        cgstAmount: item.cGstAmount || 0,
        igstPercentage: item.iGstPercent || 0,
        igstAmount: item.iGstAmount || 0,
        discntPercentage: item.discountPercent || 0,
        discntAmount: item.discountAmount || 0,
        netAmount: item.netAmount || 0,
        inwQty: item.qty,
        poRate: item.rate,
        poBillDescription: item.description || '-',
        materialName: item.materialName || '',
        unitID: item.scaleID || 0,
        unitName: item.unit || '',
      })),

      materialPurOrdBillInwardLink: [],
      materialPurOrdBillInwardDetLink: [],
    };

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/AddMaterialPurOrdBill`;

    this.http.post<any>(apiUrl, payload).subscribe({
      next: (response) => {
        this.isSaving = false;

        if (response?.success) {
          this.isSave = true;

          this.ngZone.run(() => {
            this.successModalService.show({
              // title: 'Purchase Bill Saved Successfully!',
              message: response?.result,
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate([this.getSuccessRedirectUrl()]),
              autoRedirectUrl: this.getSuccessRedirectUrl(),
              autoHideDuration: 2000,
            });
          });
        } else {
          this.showAlert(
            'Sorry, save process failed. ' +
            (response?.message || JSON.stringify(response)),
          );
        }
      },
      error: (err) => {
        this.isSaving = false;
        const errorMsg = err.error?.message || err.message || 'Unknown error';
        this.showAlert(
          errorMsg
        );
      },
    });
  }

  // ============================================================================
  // FINAL PART - Utility Methods and Remaining Functions
  // ============================================================================

  onUpdate(): void {
    // ✅ CRITICAL: Validate company field FIRST
    const companyId = this.billForm.get('company')?.value;
    if (!companyId || companyId === '' || Number(companyId) <= 0) {
      this.showAlert('Company is required. Cannot update without company information.');
      this.activeTab = 0; // Navigate to first tab where company field is
      this.cdr.detectChanges();
      return;
    }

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

    const against = this.billForm.get('against')?.value || '';

    // Map against value to poBillType
    const poBillTypeMap: Record<string, string> = {
      P: 'P',
      O: 'O',
      R: 'R',
    };
    const poBillType = poBillTypeMap[against] || against;

    // Comma-separated inward IDs and DC Numbers from requestList
    const inwardIds = this.requestList.map((r) => r.reqMasId).join(',');
    const dcNos = this.requestList.map((r) => r.dcNo || '-').join(',');

    const payload = {
      id: this.updateId,
      billNo: this.billForm.get('billNo')?.value || '',
      entrydate: this.billForm.get('entryDate')?.value,
      billType: this.billForm.get('billingType')?.value || 'C',
      poBillType: poBillType,
      projectID: Number(this.billForm.get('projectName')?.value || 0),
      siteID: Number(this.billForm.get('siteName')?.value || 0),
      supplierID: Number(this.billForm.get('supplierName')?.value || 0),
      dcNo: this.billForm.get('dcNo')?.value || dcNos,
      dcDate: this.requestList.length > 0
        ? (this.requestList[this.requestList.length - 1].dcDate || null)
        : null,
      invoiceNo: this.billForm.get('invoiceNo')?.value || '',
      billDate: this.billForm.get('invoiceDate')?.value,
      purOrdMasId: against === 'P'
        ? Number(this.billForm.get('orderNoRef')?.value || 0)
        : 0,
      workOrdMasId: against === 'O'
        ? Number(this.billForm.get('orderNoRef')?.value || 0)
        : 0,
      reqOrdMasId: against === 'R'
        ? Number(this.billForm.get('orderNoRef')?.value || 0)
        : 0,
      frieghtCharges: this.freightCharges || 0,
      labourCharges: this.labourCharges || 0,
      otherCharges: this.otherCharges || 0,
      roundOff: this.roundOff || 0,
      sgstPercentage: this.sGstPercent || 0,
      sgstAmount: this.sGstAmount || 0,
      netSGSTAmount: this.netSGstAmount || 0,
      cgstPercentage: this.cGstPercent || 0,
      cgstAmount: this.cGstAmount || 0,
      netCGSTAmount: this.netCGstAmount || 0,
      igstPercentage: this.iGstPercent || 0,
      igstAmount: this.iGstAmount || 0,
      netIGSTAmount: this.netIGstAmount || 0,
      tdsPercentage: this.tdsPercent || 0,
      tdsAmount: this.tdsAmount || 0,
      tcsPercentage: this.tcsPercent || 0,
      tcsAmount: this.tcsAmount || 0,
      totalAmount: this.billItems.reduce((sum, item) => sum + (item.amount || 0), 0),
      discntAmount: this.discountAmount || 0,
      advanceAmount: this.deductionAmount || 0,
      netAmount: this.netAmount || 0,
      netPayAmount: this.netPayAmount || 0,
      remarks: this.billForm.get('remarks')?.value || '-',
      createdBy: this.sessionEmpId,
      createdDt: new Date().toISOString(),
      verifyBy: this.verifyBy,
      verifyStatus: this.verifyStatus,
      verifydate: this.verifiedDate || new Date().toISOString(),
      approveBy: this.approvedBy,
      approveStatus: this.approveStatus,
      approveDate: this.approvedDate || new Date().toISOString(),
      projectName: '',
      siteName: '',
      supplierName: '',
      purOrdMasNo: '',
      workOrdMasNo: '',
      reqOrdMasNo: '',
      createdName: this.authService.getEmployeeName(),
      verifyName: this.verifyName,
      approvedName: this.approvedName,
      debitNoteAmt: 0,
      debitNoteRemarks: '-',
      debitNoteType: '-',
      eWayBill: false,
      eWayBillNo: 0,
      subContractorId: 0,
      eWayBillImage: '',
      eWayBillDate: this.getCurrentDate(),
      tallyType: 'P',

      // ✅ FIXED: Properly convert company to number
      companyId: Number(companyId),

      materialInwMasId: inwardIds,

      // Detail links
      materialPurOrdBilldetLink: this.billItems.map((item) => ({
        id: item.detailId || 0,
        materialPurOrdBillMasID: this.updateId!,
        purOrdDetId: against === 'P' ? (item.purOrdDetId || 0) : 0,
        workOrdDetId: against === 'O' ? (item.workOrdDetId || 0) : 0,
        reqOrdDetId: against === 'R' ? (item.reqOrdDetId || 0) : 0,
        materialID: item.materialId,
        scaleID: item.scaleID || 0,
        qty: item.qty,
        rate: item.rate,
        amount: item.amount,
        remarks: item.remarks || '-',
        sgstPercentage: item.sGstPercent || 0,
        sgstAmount: item.sGstAmount || 0,
        cgstPercentage: item.cGstPercent || 0,
        cgstAmount: item.cGstAmount || 0,
        igstPercentage: item.iGstPercent || 0,
        igstAmount: item.iGstAmount || 0,
        discntPercentage: item.discountPercent || 0,
        discntAmount: item.discountAmount || 0,
        netAmount: item.netAmount || 0,
        inwQty: item.qty,
        poRate: item.rate,
        poBillDescription: item.description || '-',
        materialName: item.materialName || '',
        unitID: item.scaleID || 0,
        unitName: item.unit || '',
      })),

      // Inward links - from requestList
      materialPurOrdBillInwardLink: this.requestList.map((req) => ({
        id: 0,
        materialPurOrdBillMasID: this.updateId!,
        materialInwardMasID: req.reqMasId,
      })),

      // Inward detail links - from billItems
      materialPurOrdBillInwardDetLink: this.billItems.map((item) => ({
        id: 0,
        materialPurOrdBillMasID: this.updateId!,
        materialInwardMasID: this.requestList[0]?.reqMasId || 0,
        materialID: item.materialId,
        qty: item.qty,
        materialPurOrdBilldetID: item.detailId || 0,
        materialInwardDetID: item.reqMasDetId || 0,
      })),
    };

    // ✅ DEBUG: Log company value for verification
    console.log('🔄 UPDATE - Company Debug:', {
      formValue: companyId,
      payloadValue: payload.companyId,
      type: typeof payload.companyId
    });

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/UpdatematerialPurOrdBillMas?id=${this.updateId}`;

    this.http.put<any>(apiUrl, payload).subscribe({
      next: (response) => {
        this.isSaving = false;
        if (response?.success) {
          this.successModalService.show({
            message: response?.result,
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
        console.log("err :", err);
        this.showAlert(err.error.message);
      },
    });
  }

  onCancel(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.navHistory.goBack()
    // this.router.navigate(['/purchase-bill-entry-list']);
  }

  clearForm(): void {
    // console.log("clearForm called - billItems length BEFORE:", this.billItems.length);

    this.generateNextBillNo(this.ProjectIdValue);
    this.fetchContactPersons();
    this.fetchPaymentModes();
    this.fetchSuppliers();
    this.fetchProjects();

    this.billForm.patchValue({
      orderDate: this.getCurrentDate(),
      poType: 'R',
      invoiceDate: this.getCurrentDate(),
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

    this.billForm.get('projectName')?.enable();
    this.billForm.get('siteName')?.enable();
    this.billForm.get('poType')?.enable();

    this.billForm.markAsPristine();
    this.billForm.markAsUntouched();
    this.billForm.updateValueAndValidity();

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.billItems = [];
    // console.log("clearForm → billItems cleared");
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

    this.paginationService.initialize(0, 10);
    this.paginatedbillItems = [];
    this.paginatedRequestList = [];

    this.scrollToTop();
    this.cdr.detectChanges();
  }

  // ============================================================================
  // PAGINATION
  // ============================================================================

  onPaginationChange(state: PaginationState): void {
    this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
    this.cdr.detectChanges();
  }

  private updatePagination(): void {
    if (
      (this.isEditMode || this.isViewMode) &&
      this.paginatedbillItems.length > 0 &&
      this.billItems.length === 0
    ) {
      console.warn('SAFETY: Prevented pagination clear in edit mode');
      return;
    }

    if (this.billItems.length === 0) {
      if (!this.isLoadingEditData && !this.isEditMode) {
        this.paginatedbillItems = [];
      }
    } else {
      this.paginationService.updateTotalItems(this.billItems.length);
      this.paginatedbillItems = this.paginationService.getPaginatedData(this.billItems);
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
    const control = this.billForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return 'Required';
    }

    return '';
  }

  private showFieldValidationErrors(): void {
    const controls = this.billForm.controls;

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
    if (this.billItems.length > 0) {
      this.updatePagination();
    }

    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }


  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private getSuccessRedirectUrl(): string {
    switch (this.fromPage) {
      case 'supplier-bill-pending':
        return '/supplier-bill-pending';

      case 'supplier-bill-approval':
        return '/supplier-bill-approval';

      case 'purchase-order-approval':
        return '/purchase-order-approval';

      default:
        return '/purchase-bill-entry-list';
    }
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
