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
import { HttpClient } from '@angular/common/http';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { TermsAndConditionModalComponent } from '../../../../shared/form/modal/terms-and-condition-modal/terms-and-condition-modal';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { NumericDirective } from '../../../../directives/numeric.directive';
import { PercentageDirective } from '../../../../directives/percentage.directive';
import { environment } from '../../../../../environment/environment';
import { SupplierQuotationTermsAndConditionModal } from '../../../../shared/form/modal/supplier-quotation-terms-conditions/supplier-quotation-terms-conditions';

// ============================================================================
// INTERFACES
// ============================================================================
interface ProjectData { id: number; projectName: string; }
interface SiteData { id: number; siteName: string; }
interface RequestData { reqMasId: number; reqOrdNo: string; reqOrdDate: string; }

interface QuotItem {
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
}

interface ContactPerson {
  id: number;
  employeeName: string;     // changed from 'name'
  contactNo: string;
}

// ============================================================================
// COMPONENT
// ============================================================================
@Component({
  selector: 'app-supplier-quotation',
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
    NumericDirective,
    PercentageDirective,
    SupplierQuotationTermsAndConditionModal,
  ],
  templateUrl: './supplier-quotation.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SupplierQuotation implements OnInit {
  // ============================================================================
  // PROPERTIES - UI State
  // ============================================================================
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
  // PROPERTIES - State Flags
  // ============================================================================
  isEditMode: boolean = false;
  isViewMode: boolean = false;
  isVerifyMode: boolean = false;
  isApproveMode: boolean = false;
  updateId: number | null = null;
  isLoadingEditData: boolean = false;
  isSaving: boolean = false;
  supId: number = 0;

  preparedByName: string = '';
  verifiedByName: string = '';
  approvedByName: string = '';

  // ============================================================================
  // PROPERTIES - Session & Config
  // ============================================================================
  sessionEmpId: number = 1;
  maxDate: string = this.getCurrentDate();

  // Query param resolved IDs
  private queryProjectId: number = 0;
  private querySiteId: number = 0;
  private queryReqMasId: number = 0;
  private fromPage: string = '';

  // Resolved project/site IDs for API calls (since dropdowns use names as values)
  private currentProjectId: number = 0;
  private currentSiteId: number = 0;

  get containerConfig(): SmartContainerConfig {
    return {
      breadcrumbPrefix: 'Purchase',
      breadcrumbSuffix: 'Supplier Quotation',
      redirectURL: this.getRedirectUrl(),
      rightButtonText: this.isVerifyMode || this.isApproveMode ? '' : 'List',
      hideCTA: true,
      width: 'lg',
      showRightButton: !(this.isVerifyMode || this.isApproveMode),
    };
  }

  // ============================================================================
  // PROPERTIES - Form
  // ============================================================================
  quotForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showValidationErrors: boolean = false;

  // ============================================================================
  // PROPERTIES - Dropdown Options
  // ============================================================================
  quotTypeOptions: SelectOption[] = [{ value: 'R', label: 'Against Approval' }];
  quotModeOptions: SelectOption[] = [
    { value: 'CR', label: 'Credit' },
    { value: 'CA', label: 'Cash' },
  ];
  billingTypeOptions: SelectOption[] = [
    { value: 'C', label: 'Company' },
    { value: 'I', label: 'Client' },
  ];

  projectsLoading: boolean = false;
  projectOptions: SelectOption[] = [];
  originalProjects: ProjectData[] = [];

  sitesLoading: boolean = false;
  siteOptions: SelectOption[] = [];
  originalSites: SiteData[] = [];

  suppliersLoading: boolean = false;
  supplierOptions: SelectOption[] = [];

  requestNumbersLoading: boolean = false;
  requestNumberOptions: SelectOption[] = [];

  contactPersonsLoading: boolean = false;
  originalContactPersons: ContactPerson[] = [];
  contactPersonOptions: SelectOption[] = [];

  paymentModesLoading: boolean = false;
  paymentModeOptions: SelectOption[] = [];

  // ============================================================================
  // PROPERTIES - Data Collections
  // ============================================================================
  quotItems: QuotItem[] = [];
  paginatedQuotItems: QuotItem[] = [];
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
  deliveryPeriod: string = '';
  creditDays: string = '0';

  // ============================================================================
  // PROPERTIES - Terms Modal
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

  // ============================================================================
  // PROPERTIES - Supplier Rate Modal
  // ============================================================================
  showSupplierRateModal: boolean = false;
  supplierRateData: any[] = [];
  selectedMaterialName: string = '';
  supplierRateLoading: boolean = false;

  // ============================================================================
  // PROPERTIES - Alert & Modals
  // ============================================================================
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  showClearConfirm: boolean = false;

  // ============================================================================
  // PROPERTIES - Verify / Approve (preserved from existing record)
  // ============================================================================
  private verifyStatus: string = 'N';
  private approveStatus: string = 'N';
  private verifiedDate: string | null = null;
  private approvedDate: string | null = null;
  private verifyBy: number = 0;
  private approvedBy: number = 0;
  private viewCheckedFixed: boolean = false;
  private isInitialEditLoad: boolean = false;

  // ============================================================================
  // CONSTRUCTOR
  // ============================================================================
  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private successModalService: SuccessModalService,
    private paginationService: PaginationService,
    private navigationHistory: NavigationHistoryService,
    public authService: AuthService,
  ) {}

  // ============================================================================
  // LIFECYCLE
  // ============================================================================
  ngOnInit(): void {
    this.initializeForm();

    this.route.queryParams.subscribe((params) => {
      this.queryProjectId = parseInt(params['projectid'] || '0');
      this.querySiteId = parseInt(params['siteid'] || '0');

      const idParam = parseInt(params['id'] || params['req_mas_id'] || '0');
      this.queryReqMasId = idParam;

      const mode = params['mode'];
      const type = params['Type'];

      this.fromPage = params['frompage'] || '';

      if (mode === 'edit' || type === '2') this.isEditMode = true;
      else if (mode === 'view' || type === '3') this.isViewMode = true;
      else if (mode === 'verify' || type === '4') this.isVerifyMode = true;
      else if (mode === 'approve' || type === '5') this.isApproveMode = true;

      this.loadAllDropdowns();
    });

    this.quotForm.valueChanges.subscribe(() => {
      this.ngZone.run(() => {
        this.updateTabErrorCounts();
        this.cdr.detectChanges();
      });
    });
  }

  ngAfterViewChecked(): void {
    if (
      !this.viewCheckedFixed &&
      (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) &&
      this.quotItems.length > 0 &&
      this.paginatedQuotItems.length === 0
    ) {
      this.viewCheckedFixed = true;
      this.paginationService.updateTotalItems(this.quotItems.length);
      this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
      this.cdr.detectChanges();
    }
  }

  // ============================================================================
  // LOAD ALL DROPDOWNS THEN INIT ROUTE
  // ============================================================================
  loadAllDropdowns(): void {
    let done = 0;
    const total = 4;
    const check = () => {
      if (++done === total) this.onDropdownsReady();
    };

    this.loadProjects(check);
    this.loadSuppliers(check);
    this.loadContactPersons(check);
    this.loadPaymentModes(check);
  }

  onDropdownsReady(): void {
    if (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) {
      if (this.queryReqMasId > 0) {
        this.loadExistingRecord(this.queryReqMasId);
      }
    } else {
      this.setupNewMode();
    }
  }

  private getRedirectUrl(): string {
    return this.fromPage ? `/${this.fromPage}` : '/supplier-quotation-list';
  }

  // ============================================================================
  // NEW MODE: pre-fill project/site from query params
  // ============================================================================
  setupNewMode(): void {
    // Set defaults for contact/payment
    if (this.contactPersonOptions.length > 0) {
      this.quotForm.patchValue(
        { contactPerson: this.contactPersonOptions[0].value },
        { emitEvent: false },
      );
      this.onContactPersonChange(this.contactPersonOptions[0].value);
    }
    if (this.paymentModeOptions.length > 0) {
      this.quotForm.patchValue(
        { paymentMode: this.paymentModeOptions[0].value },
        { emitEvent: false },
      );
    }

    if (this.queryProjectId > 0) {
      const proj = this.originalProjects.find((p) => p.id === this.queryProjectId);
      if (proj) {
        this.currentProjectId = proj.id;
        // Use projectName as value (since dropdown uses name as value)
        this.quotForm.patchValue({ projectName: proj.projectName }, { emitEvent: false });

        this.loadSites(this.queryProjectId, () => {
          if (this.querySiteId > 0) {
            const site = this.originalSites.find((s) => s.id === this.querySiteId);
            if (site) {
              this.currentSiteId = site.id;
              this.quotForm.patchValue({ siteName: site.siteName }, { emitEvent: false });

              this.loadRequestNumbers(this.queryProjectId, this.querySiteId, () => {
                if (this.queryReqMasId > 0) {
                  this.autoAddRequest(this.queryReqMasId);
                }
                this.generateQuotationNo();
              });
            }
          } else {
            this.generateQuotationNo();
          }
          this.cdr.detectChanges();
        });
      }
    } else {
      // No project pre-selected; quotation no will generate when project is chosen
    }
  }

  autoAddRequest(reqMasId: number): void {
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/GetReqOrdGridLoad?reqMasId=${reqMasId}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            const r = res.result;
            if (!this.requestList.some((x) => x.reqMasId === r.id)) {
              this.requestList.push({
                reqMasId: r.id,
                reqOrdNo: (r.reqOrdNo || '').trim(),
                reqOrdDate: r.reqOrdDate ? r.reqOrdDate.split('T')[0] : '',
              });
              this.paginatedRequestList = [...this.requestList];
            }
          }
          // If supplier is already selected, load items immediately
          if (this.supId > 0 && this.currentSiteId > 0 && this.requestList.length > 0) {
            const reqMasIds = this.requestList.map((r) => r.reqMasId).join(',');
            this.loadQuotationItems(this.currentSiteId, reqMasIds, this.supId);
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('autoAddRequest failed:', err),
      });
  }

  // ============================================================================
  // LOAD EXISTING RECORD
  // ============================================================================
  loadExistingRecord(id: number): void {
    this.isLoadingEditData = true;
    this.isInitialEditLoad = true;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/GetMaterialQuoteById?id=${id}&checkEdit=false`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.patchFormFromRecord(res.result);
          }
          this.isLoadingEditData = false;
          this.isInitialEditLoad = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('loadExistingRecord failed:', err);
          this.isLoadingEditData = false;
          this.isInitialEditLoad = false;
        },
      });
  }

  patchFormFromRecord(data: any): void {
    this.updateId = data.id;

    this.verifyStatus = data.verifyStatus || 'N';
    this.approveStatus = data.approveStatus || 'N';
    this.verifiedDate = data.verifyDt || null;
    this.approvedDate = data.approveDt || null;
    this.verifyBy = data.verifyBy || 0;
    this.approvedBy = data.approvedBy || 0;
    this.preparedByName = data.createdByName || '';
    this.verifiedByName = data.verifiedByName || '';
    this.approvedByName = data.approvedByName || '';

    this.currentProjectId = data.projectId;
    this.currentSiteId = data.siteId;
    this.supId = data.supplierId;

    const parseDate = (val: string | null): string => {
      if (!val) return this.getCurrentDate();
      return val.includes('T') ? val.split('T')[0] : val;
    };

    this.quotForm.patchValue(
      {
        quotationNo: (data.quoteNo || '').trim(),
        quotationDate: parseDate(data.quoteDate),
        quotType: data.vatType || 'R',
        deliveryDate: parseDate(data.deliveryDate),
        quotMode: data.purchaseType || 'CR',
        billingType: data.billType || 'C',
        supplierName: data.supplierId?.toString() || '',
        contactPerson: data.contactPersonId > 0 ? data.contactPersonId.toString() : '',
        paymentMode: data.payModeId > 0 ? data.payModeId.toString() : '',
        contactNo: data.contactNo && data.contactNo !== 'string' ? data.contactNo : '',
        remarks: data.remarks && data.remarks !== 'string' ? data.remarks : '-',
        termsCondition:
          data.termsAndConditions && data.termsAndConditions !== 'string'
            ? data.termsAndConditions
            : '-',
      },
      { emitEvent: false },
    );

    // Non-form fields
    this.contactNo = data.contactNo && data.contactNo !== 'string' ? data.contactNo : '';
    this.termsOfPayment = data.payterms && data.payterms !== 'string' ? data.payterms : '';
    this.deliveryPeriod =
      data.deliveryPeriod && data.deliveryPeriod !== 'string' ? data.deliveryPeriod : '';
    this.creditDays = (data.creditDays || 0).toString();
    this.gstExclusive = data.vatType === 'Y';

    // Financial
    this.freightCharges = data.frieghtCharges || 0;
    this.labourCharges = data.labCharges || 0;
    this.otherCharges = data.otherCharges || 0;
    this.roundOff = data.roundOff || 0;
    this.discountPercent = data.discntPercentage || 0;
    this.discountAmount = data.discntAmount || 0;
    this.sGstPercent = data.sgstPercentage || 0;
    this.sGstAmount = data.sgstAmount || 0;
    this.cGstPercent = data.cgstPercentage || 0;
    this.cGstAmount = data.cgstAmount || 0;
    this.iGstPercent = data.igstPercentage || 0;
    this.iGstAmount = data.igstAmount || 0;
    this.netSGstAmount = data.netSGSTAmount || 0;
    this.netCGstAmount = data.netCGSTAmount || 0;
    this.netIGstAmount = data.netIGSTAmount || 0;
    this.netAmount = data.netAmount || 0;

    // Display strings
    this.freightChargesDisplay = this.freightCharges.toFixed(2);
    this.labourChargesDisplay = this.labourCharges.toFixed(2);
    this.otherChargesDisplay = this.otherCharges.toFixed(2);
    this.sGstPercentDisplay = this.sGstPercent.toFixed(2);
    this.iGstPercentDisplay = this.iGstPercent.toFixed(2);
    this.discountPercentDisplay = this.discountPercent.toFixed(2);
    this.roundOffDisplay =
      this.roundOff > 0
        ? '+' + this.roundOff.toFixed(2)
        : this.roundOff < 0
          ? this.roundOff.toFixed(2)
          : '0.00';

    // Load terms and conditions for edit/view/verify/approve mode
    if (
      data.termsAndConditions &&
      data.termsAndConditions !== 'string' &&
      data.termsAndConditions !== '-'
    ) {
      const termIds = data.termsAndConditions
        .toString()
        .split(',')
        .map((x: string) => parseInt(x.trim()))
        .filter((x: number) => !isNaN(x) && x > 0);

      if (termIds.length > 0) {
        this.http
          .get<any>(`${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`)
          .subscribe({
            next: (res) => {
              const allTerms = res?.result || [];
              this.selectedTerms = termIds
                .map((id: number) => {
                  const match = allTerms.find((t: any) => t.id === id);
                  return match
                    ? {
                        id: match.id,
                        termsCond: match.termsCond,
                        active: match.active,
                        selected: false,
                        alreadyAdded: true,
                      }
                    : null;
                })
                .filter((t: any) => t !== null);
              this.cdr.detectChanges();
            },
            error: (err) => console.error('Failed to load terms for edit:', err),
          });
      }
    }

    const proj = this.originalProjects.find((p) => p.id === data.projectId);
    this.quotForm.patchValue(
      { projectName: proj?.projectName || data.projectName || '' },
      { emitEvent: false },
    );

    this.loadSites(data.projectId, () => {
      const site = this.originalSites.find((s) => s.id === data.siteId);
      this.quotForm.patchValue(
        { siteName: site?.siteName || data.siteName || '' },
        { emitEvent: false },
      );
      this.loadRequestNumbers(data.projectId, data.siteId);
      this.cdr.detectChanges();
    });

    if (data.materialRequestSupplierQuoteDets?.length > 0) {
      this.quotItems = data.materialRequestSupplierQuoteDets.map((d: any, idx: number) => {
        const sGst = d.sgstPercentage || 0;
        const iGst = d.igstPercentage || 0;
        return {
          sno: idx + 1,
          materialId: d.materialId,
          materialName: d.materialName || '',
          description:
            d.quoteDescription && d.quoteDescription !== 'string' ? d.quoteDescription : '',
          balQty: d.reqQty || 0,
          qty: d.qty || 0,
          unit: (d.scaleName || '').trim(),
          rate: d.rate || 0,
          amount: d.amount || 0,
          discountPercent: d.discntPercentage || 0,
          discountAmount: d.discntAmount || 0,
          sGstPercent: sGst,
          sGstAmount: d.sgstAmount || 0,
          cGstPercent: d.cgstPercentage || 0,
          cGstAmount: d.cgstAmount || 0,
          iGstPercent: iGst,
          iGstAmount: d.igstAmount || 0,
          netAmount: d.netAmount || 0,
          remarks: d.remarks && d.remarks !== 'string' ? d.remarks : '-',
          scaleID: d.scaleId || 0,
          reqMasDetId: d.materialReqOrdDetId || 0,
          detailId: d.id || 0,
          sGstDisabled: sGst === 0 && iGst !== 0,
          iGstDisabled: sGst !== 0 && iGst === 0,
          isQtyInvalid: false,
          isRateInvalid: false,
        };
      });

      this.paginationService.initialize(this.quotItems.length, 10);
      this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
    }

    if (data.materialReqOrdMasId && data.materialReqOrdMasId !== 'null') {
      const ids = data.materialReqOrdMasId
        .toString()
        .split(',')
        .map((x: string) => parseInt(x.trim()))
        .filter((x: number) => !isNaN(x) && x > 0);

      ids.forEach((id: number) => {
        this.http
          .get<any>(`${environment.apiBaseUrl}/api/MaterialQuote/GetReqOrdGridLoad?reqMasId=${id}`)
          .subscribe({
            next: (res) => {
              if (res?.success && res.result) {
                const r = res.result;
                if (!this.requestList.some((x) => x.reqMasId === id)) {
                  this.requestList.push({
                    reqMasId: r.id,
                    reqOrdNo: (r.reqOrdNo || '').trim(),
                    reqOrdDate: r.reqOrdDate ? r.reqOrdDate.split('T')[0] : '',
                  });
                }
                this.paginatedRequestList = [...this.requestList];
                this.cdr.detectChanges();
              }
            },
            error: () => {},
          });
      });
    }

    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  // ============================================================================
  // API DATA LOADERS
  // ============================================================================
  loadProjects(callback?: () => void): void {
    this.projectsLoading = true;
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.originalProjects = res.result.map((p: any) => ({
              id: p.id,
              projectName: p.projectName,
            }));
            this.projectOptions = this.originalProjects.map((p) => ({
              value: p.projectName,
              label: p.projectName,
            }));
          }
          this.projectsLoading = false;
          this.cdr.detectChanges();
          callback?.();
        },
        error: (err) => {
          console.error('loadProjects failed:', err);
          this.projectsLoading = false;
          callback?.();
        },
      });
  }

  loadSites(projectId: number, callback?: () => void): void {
    this.sitesLoading = true;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?projectId=${projectId}`,
      )
      .subscribe({
        next: (res) => {
          this.originalSites = res?.result || [];
          this.siteOptions = this.originalSites.map((s) => ({
            value: s.siteName,
            label: s.siteName,
          }));
          this.sitesLoading = false;
          this.cdr.detectChanges();
          callback?.();
        },
        error: (err) => {
          console.error('loadSites failed:', err);
          this.sitesLoading = false;
          callback?.();
        },
      });
  }

  loadSuppliers(callback?: () => void): void {
    this.suppliersLoading = true;
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.supplierOptions = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.supplierName,
          }));
        }
        this.suppliersLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('loadSuppliers failed:', err);
        this.suppliersLoading = false;
        callback?.();
      },
    });
  }

  loadRequestNumbers(projectId: number, siteId: number, callback?: () => void): void {
    this.requestNumbersLoading = true;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/GetReqOrdNoDd?projectId=${projectId}&siteId=${siteId}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.requestNumberOptions = res.result.map((r: any) => ({
              value: r.reqOrdMasId.toString(),
              label: r.reqOrdNo,
              data: { reqMasId: r.reqOrdMasId, reqOrdNo: r.reqOrdNo, reqOrdDate: '' },
            }));
          }
          this.requestNumbersLoading = false;
          this.cdr.detectChanges();
          callback?.();
        },
        error: (err) => {
          console.error('loadRequestNumbers failed:', err);
          this.requestNumbersLoading = false;
          callback?.();
        },
      });
  }

  loadContactPersons(callback?: () => void): void {
    this.contactPersonsLoading = true;
    // this.http.get<any>('http://192.168.0.250:8080/cms_dev_api/api/GenericMaster/GetEmployee').subscribe({
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetEmployee`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalContactPersons = res.result.map((c: any) => ({
            id: c.id,
            employeeName: c.employeeName || '',
            contactNo: c.contactNo || '-',
          }));

          this.contactPersonOptions = this.originalContactPersons.map((c) => ({
            value: c.id.toString(),
            label: c.employeeName,
          }));
        }
        this.contactPersonsLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('loadContactPersons failed:', err);
        this.contactPersonsLoading = false;
        callback?.();
      },
    });
  }

  loadPaymentModes(callback?: () => void): void {
    this.paymentModesLoading = true;
    // this.http.get<any>('http://192.168.0.250:8080/cms_dev_api/api/GenericMaster/GetPaymentMode').subscribe({
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetPaymentMode`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.paymentModeOptions = res.result.map((m: any) => ({
            value: m.id.toString(),
            label: m.payMode, // using 'payMode' from your response
          }));
        }
        this.paymentModesLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('loadPaymentModes failed:', err);
        this.paymentModesLoading = false;
        callback?.();
      },
    });
  }

  loadQuotationItems(siteId: number, reqMasIds: string, supplierId: number): void {
    if (!supplierId || !siteId) return;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/GetClickToQuoteDetLoad?siteId=${siteId}&reqMasIds=${reqMasIds}&supplierId=${supplierId}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.quotItems = res.result.map((d: any, idx: number) => ({
              sno: idx + 1,
              materialId: d.materialId,
              materialName: d.materialName || '',
              description: d.description1 || '',
              balQty: d.balQty || 0,
              qty: d.qty || 0,
              unit: (d.scaleName || '').trim(),
              rate: d.rate || d.oRate || 0,
              amount: d.amount || 0,
              discountPercent: d.discPercentage || 0,
              discountAmount: d.discAmount || 0,
              sGstPercent: d.sgstPercentage || 0,
              sGstAmount: d.sgstAmount || 0,
              cGstPercent: d.cgstPercentage || 0,
              cGstAmount: d.cgstAmount || 0,
              iGstPercent: d.igstPercentage || 0,
              iGstAmount: d.igstAmount || 0,
              netAmount: d.netAmount || 0,
              remarks: d.remarks || '-',
              scaleID: d.scaleId || 0,
              reqMasDetId: d.id || 0,
              detailId: 0,
              sGstDisabled: d.sgstPercentage === 0 && d.igstPercentage !== 0,
              iGstDisabled: d.sgstPercentage !== 0 && d.igstPercentage === 0,
              isQtyInvalid: false,
              isRateInvalid: false,
            }));

            this.quotItems.forEach((item) => this.calculateAmount(item));
            this.calculateTotals();
            this.updateGstFieldStates();
            this.paginationService.initialize(this.quotItems.length, 10);
            this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
          } else if (!res?.success && res?.message) {
            this.showAlert(res.message);
            this.quotForm.patchValue({ supplierName: '' }, { emitEvent: false });
            this.supId = 0;
          } else {
            this.showAlert(res.message);
            this.quotForm.patchValue({ supplierName: '' }, { emitEvent: false });
            this.supId = 0;
          }

          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('loadQuotationItems failed:', err);
          this.showAlert(err.error?.message);
          this.quotForm.patchValue({ supplierName: '' }, { emitEvent: false });
          this.supId = 0;
          this.cdr.detectChanges();
        },
      });
  }

  // ============================================================================
  // FORM INITIALIZATION
  // ============================================================================
  initializeForm(): void {
    this.quotForm = this.fb.group({
      quotationNo: [{ value: '', disabled: true }],
      quotationDate: [this.getCurrentDate(), Validators.required],
      quotType: ['R', Validators.required],
      deliveryDate: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      quotMode: ['CR', Validators.required],
      billingType: ['C', Validators.required],
      supplierName: ['', Validators.required],
      requestNo: [''],
      contactPerson: ['', Validators.required],
      paymentMode: ['', Validators.required],
      contactNo: [''],
      termsOfPayment: [''],
      deliveryPeriod: [''],
      creditDays: ['0'],
      remarks: ['-'],
      termsCondition: ['-'],
    });

    this.quotForm.get('projectName')?.valueChanges.subscribe((v) => this.onProjectChange(v));
    this.quotForm.get('siteName')?.valueChanges.subscribe((v) => this.onSiteChange(v));
    this.quotForm.get('supplierName')?.valueChanges.subscribe((v) => this.onSupplierChange(v));
    this.quotForm
      .get('contactPerson')
      ?.valueChanges.subscribe((v) => this.onContactPersonChange(v));
  }

  // ============================================================================
  // QUOTATION NO (API-generated)
  // ============================================================================
  generateQuotationNo(): void {
    if (!this.currentProjectId) return;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=${this.currentProjectId}&fieldName=QuoteNo&tableName=MaterialRequestSupplierQuoteMas&formName=MaterialRequestSupplierQuoteMas`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.entryAutoNo) {
            this.quotForm.patchValue({ quotationNo: res.entryAutoNo }, { emitEvent: false });
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('generateQuotationNo failed:', err),
      });
  }

  // ============================================================================
  // TAB NAVIGATION
  // ============================================================================
  selectTab(tabId: number): void {
    this.activeTab = tabId;
    if (tabId === 0 && this.quotItems.length > 0) {
      this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
    }
    this.cdr.detectChanges();
  }

  goToNextTab(): void {
    if (!this.isViewMode) {
      if (this.activeTab === 0 && !this.validateOrderDetailsTab()) return;
      if (this.activeTab === 1 && !this.validateAdditionalDetailsTab()) return;
    }
    if (this.activeTab < 2) this.selectTab(this.activeTab + 1);
  }

  goToPreviousTab(): void {
    if (this.activeTab > 0) this.selectTab(this.activeTab - 1);
  }

  // ============================================================================
  // TAB VALIDATION
  // ============================================================================
  validateOrderDetailsTab(): boolean {
    let isValid = true;
    const errors: string[] = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const fields = [
      'quotationDate',
      'quotType',
      'deliveryDate',
      'projectName',
      'siteName',
      'quotMode',
      'billingType',
      'supplierName',
    ];
    fields.forEach((f) => {
      const ctrl = this.quotForm.get(f);
      if (ctrl?.invalid) {
        ctrl.markAsTouched();
        this.fieldValidationErrors[f] = true;
        this.validationErrors[f] = 'Required';
        errors.push(`${this.getFieldDisplayName(f)} is required`);
        isValid = false;
      }
    });

    if (this.requestList.length === 0) {
      errors.push('Add at least one Request No');
      isValid = false;
    }

    if (this.quotItems.length > 0) {
      const invQty = this.quotItems.filter((i) => i.qty <= 0);
      const invRate = this.quotItems.filter((i) => i.rate <= 0);
      invQty.forEach((i) => (i.isQtyInvalid = true));
      invRate.forEach((i) => (i.isRateInvalid = true));
      if (invQty.length > 0) {
        errors.push('Enter valid quantity for all items');
        isValid = false;
      }
      if (invRate.length > 0) {
        errors.push('Enter valid rate for all items');
        isValid = false;
      }
    }

    if (!isValid) {
      this.showAlert(errors.join(' • '));
      this.showValidationErrors = true;
      this.quotItems = [...this.quotItems];
      this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
      setTimeout(() => this.cdr.detectChanges(), 0);
    }
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  validateAdditionalDetailsTab(): boolean {
    let isValid = true;
    const errors: string[] = [];
    ['contactPerson', 'paymentMode'].forEach((f) => {
      const ctrl = this.quotForm.get(f);
      if (ctrl?.invalid) {
        ctrl.markAsTouched();
        this.fieldValidationErrors[f] = true;
        this.validationErrors[f] = 'Required';
        errors.push(`${this.getFieldDisplayName(f)} is required`);
        isValid = false;
      }
    });
    if (this.netAmount <= 0) {
      errors.push('Net Amount must be greater than zero');
      isValid = false;
    }
    if (!isValid) this.showAlert(errors.join('\n'));
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
    return isValid;
  }

  validateAllTabsAndRedirect(): { isValid: boolean; firstErrorTab: number; errorMessage: string } {
    let firstErrorTab = -1;
    const errors: string[] = [];

    [
      'quotationDate',
      'quotType',
      'deliveryDate',
      'projectName',
      'siteName',
      'quotMode',
      'billingType',
      'supplierName',
    ].forEach((f) => {
      if (this.quotForm.get(f)?.invalid) {
        if (firstErrorTab === -1) firstErrorTab = 0;
        this.fieldValidationErrors[f] = true;
        this.validationErrors[f] = 'Required';
        errors.push(`${this.getFieldDisplayName(f)} is required`);
      }
    });
    if (this.requestList.length === 0) {
      if (firstErrorTab === -1) firstErrorTab = 0;
      errors.push('Add at least one Request No');
    }
    if (this.quotItems.some((i) => i.qty <= 0)) {
      if (firstErrorTab === -1) firstErrorTab = 0;
      errors.push('Enter valid quantity for all items');
    }
    if (this.quotItems.some((i) => i.rate <= 0)) {
      if (firstErrorTab === -1) firstErrorTab = 0;
      errors.push('Enter valid rate for all items');
    }

    ['contactPerson', 'paymentMode'].forEach((f) => {
      if (this.quotForm.get(f)?.invalid) {
        if (firstErrorTab === -1) firstErrorTab = 1;
        errors.push(`${this.getFieldDisplayName(f)} is required`);
      }
    });
    if (this.netAmount <= 0) {
      if (firstErrorTab === -1) firstErrorTab = 1;
      errors.push('Net Amount must be greater than zero');
    }

    return {
      isValid: errors.length === 0,
      firstErrorTab: firstErrorTab === -1 ? 0 : firstErrorTab,
      errorMessage: errors.join('\n• '),
    };
  }

  updateTabErrorCounts(): void {
    this.tabErrorCounts['orderDetails'] = 0;
    if (this.requestList.length === 0) this.tabErrorCounts['orderDetails']++;
    if (this.quotItems.some((i) => i.qty <= 0 || i.rate <= 0))
      this.tabErrorCounts['orderDetails']++;
    [
      'quotationDate',
      'quotType',
      'deliveryDate',
      'projectName',
      'siteName',
      'quotMode',
      'billingType',
      'supplierName',
    ].forEach((f) => {
      if (this.quotForm.get(f)?.invalid) this.tabErrorCounts['orderDetails']++;
    });
    this.tabErrorCounts['additionalDetails'] = 0;
    ['contactPerson', 'paymentMode'].forEach((f) => {
      if (this.quotForm.get(f)?.invalid) this.tabErrorCounts['additionalDetails']++;
    });
    if (this.netAmount <= 0) this.tabErrorCounts['additionalDetails']++;
    this.tabErrorCounts['termsConditions'] = 0;
  }

  isTabValid(tabName: string): boolean {
    return this.tabErrorCounts[tabName] === 0;
  }

  private getFieldDisplayName(field: string): string {
    const names: Record<string, string> = {
      quotationDate: 'Quotation Date',
      quotType: 'Quotation Type',
      deliveryDate: 'Delivery Date',
      projectName: 'Project',
      siteName: 'Site',
      quotMode: 'Mode',
      billingType: 'Billing Type',
      supplierName: 'Supplier',
      contactPerson: 'Contact Person',
      paymentMode: 'Payment Mode',
    };
    return names[field] || field.replace(/([A-Z])/g, ' $1').trim();
  }

  // ============================================================================
  // CHANGE HANDLERS
  // ============================================================================
  onProjectChange(projectName: string): void {
    if (!projectName || this.isInitialEditLoad) return;

    const proj = this.originalProjects.find((p) => p.projectName === projectName);
    if (!proj) return;
    if (proj.id === this.currentProjectId) return;

    this.currentProjectId = proj.id;

    this.loadSites(proj.id, () => {
      this.quotForm.patchValue({ siteName: '' }, { emitEvent: false });
    });

    // Clear downstream state
    this.quotForm.patchValue(
      { siteName: '', supplierName: '', requestNo: '' },
      { emitEvent: false },
    );
    this.currentSiteId = 0;
    this.supId = 0;
    this.requestList = [];
    this.paginatedRequestList = [];
    this.quotItems = [];
    this.paginatedQuotItems = [];
    this.requestNumberOptions = [];
    this.paginationService.initialize(0, 10);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.clearFieldError('projectName');
    this.generateQuotationNo();
    this.cdr.detectChanges();
  }

  onSiteChange(siteName: string): void {
    if (!siteName || this.isInitialEditLoad) return;

    const site = this.originalSites.find((s) => s.siteName === siteName);
    if (!site || site.id === this.currentSiteId) return;

    this.currentSiteId = site.id;

    if (this.currentProjectId > 0) {
      this.loadRequestNumbers(this.currentProjectId, site.id);
    }

    this.quotForm.patchValue({ supplierName: '', requestNo: '' }, { emitEvent: false });
    this.supId = 0;
    this.requestList = [];
    this.paginatedRequestList = [];
    this.quotItems = [];
    this.paginatedQuotItems = [];
    this.paginationService.initialize(0, 10);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.clearFieldError('siteName');
    this.cdr.detectChanges();
  }

  onSupplierChange(supplierId: string): void {
    if (!supplierId || this.isInitialEditLoad) return;

    const newId = parseInt(supplierId);
    if (newId === this.supId) return;

    this.supId = newId;
    this.clearFieldError('supplierName');

    this.quotItems = [];
    this.paginatedQuotItems = [];
    this.paginationService.initialize(0, 10);
    this.calculateTotals();
    this.updateTabErrorCounts();

    if (this.currentSiteId > 0 && this.requestList.length > 0) {
      const reqMasIds = this.requestList.map((r) => r.reqMasId).join(',');
      this.loadQuotationItems(this.currentSiteId, reqMasIds, this.supId);
    }

    this.cdr.detectChanges();
  }

  onContactPersonChange(id: string): void {
    if (!id) {
      this.quotForm.patchValue({ contactNo: '' }, { emitEvent: false });
      return;
    }

    const person = this.originalContactPersons.find((c) => c.id === parseInt(id));
    if (person) {
      const contactNo = person.contactNo && person.contactNo !== '-' ? person.contactNo : '';
      this.quotForm.patchValue({ contactNo: contactNo }, { emitEvent: false });
    } else {
      this.quotForm.patchValue({ contactNo: '' }, { emitEvent: false });
    }

    this.clearFieldError('contactPerson');
    this.cdr.detectChanges();
  }

  clearFieldError(fieldName: string): void {
    delete this.validationErrors[fieldName];
    this.fieldValidationErrors[fieldName] = false;
    this.updateTabErrorCounts();
  }

  // ============================================================================
  // REQUEST MANAGEMENT
  // ============================================================================
  onAddRequest(): void {
    const val = this.quotForm.get('requestNo')?.value;
    if (!val) {
      this.showAlert('Select Request No..');
      return;
    }

    const id = parseInt(val);
    if (this.requestList.some((r) => r.reqMasId === id)) {
      this.showAlert('Request No Already Exists!');
      this.quotForm.patchValue({ requestNo: '' });
      return;
    }

    // Fetch request details for the date
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/MaterialQuote/GetReqOrdGridLoad?reqMasId=${id}`)
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            const r = res.result;
            this.requestList.push({
              reqMasId: r.id,
              reqOrdNo: (r.reqOrdNo || '').trim(),
              reqOrdDate: r.reqOrdDate ? r.reqOrdDate.split('T')[0] : '',
            });
          } else {
            // Fallback to dropdown label
            const opt = this.requestNumberOptions.find((o) => o.value === val);
            if (opt) this.requestList.push({ reqMasId: id, reqOrdNo: opt.label, reqOrdDate: '' });
          }

          this.paginatedRequestList = [...this.requestList];
          this.quotForm.patchValue({ requestNo: '' });

          if (this.supId > 0 && this.currentSiteId > 0) {
            const reqMasIds = this.requestList.map((r) => r.reqMasId).join(',');
            this.loadQuotationItems(this.currentSiteId, reqMasIds, this.supId);
          }

          this.cdr.detectChanges();
        },
        error: () => {
          const opt = this.requestNumberOptions.find((o) => o.value === val);
          if (opt) this.requestList.push({ reqMasId: id, reqOrdNo: opt.label, reqOrdDate: '' });
          this.paginatedRequestList = [...this.requestList];
          this.quotForm.patchValue({ requestNo: '' });
          this.cdr.detectChanges();
        },
      });
  }

  onLoadItems(): void {
    if (this.requestList.length === 0) {
      this.showAlert('Add at least one Request No first');
      return;
    }
    if (!this.supId) {
      this.showAlert('Please select a Supplier first');
      return;
    }
    const reqMasIds = this.requestList.map((r) => r.reqMasId).join(',');
    this.loadQuotationItems(this.currentSiteId, reqMasIds, this.supId);
  }

  removeRequest(index: number): void {
    if (this.requestList.length <= 1) {
      this.showAlert('At least one Request No is required.');
      return;
    }
    this.requestList.splice(index, 1);
    this.paginatedRequestList = [...this.requestList];

    if (this.supId > 0 && this.currentSiteId > 0 && this.requestList.length > 0) {
      const reqMasIds = this.requestList.map((r) => r.reqMasId).join(',');
      this.loadQuotationItems(this.currentSiteId, reqMasIds, this.supId);
    } else {
      this.quotItems = [];
      this.paginatedQuotItems = [];
      this.calculateTotals();
    }
    this.cdr.detectChanges();
  }

  // ============================================================================
  // CALCULATIONS
  // ============================================================================
  calculateAmount(item: QuotItem): void {
    if (this.isInitialEditLoad) return;
    item.amount = item.qty * item.rate;
    item.discountAmount = (item.amount * item.discountPercent) / 100;
    const afterDisc = item.amount - item.discountAmount;

    if (!this.gstExclusive) {
      item.sGstAmount = (afterDisc * item.sGstPercent) / 100;
      item.cGstAmount = (afterDisc * item.cGstPercent) / 100;
      item.iGstAmount = (afterDisc * item.iGstPercent) / 100;
      item.netAmount = afterDisc + item.sGstAmount + item.cGstAmount + item.iGstAmount;
    } else {
      item.netAmount = afterDisc;
      if (item.sGstPercent + item.cGstPercent === 0 && item.iGstPercent > 0) {
        const f = 1 + item.iGstPercent / 100;
        item.iGstAmount = afterDisc - afterDisc / f;
        item.sGstAmount = 0;
        item.cGstAmount = 0;
      } else {
        const f = 1 + (item.sGstPercent + item.cGstPercent) / 100;
        const gst = afterDisc - afterDisc / f;
        item.sGstAmount = gst / 2;
        item.cGstAmount = gst / 2;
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
    let itemsNet = 0,
      iSGst = 0,
      iCGst = 0,
      iIGst = 0;
    this.quotItems.forEach((i) => {
      itemsNet += i.netAmount;
      iSGst += i.sGstAmount;
      iCGst += i.cGstAmount;
      iIGst += i.iGstAmount;
    });
    const totalCharges = this.freightCharges + this.labourCharges + this.otherCharges;
    let hS = 0,
      hC = 0,
      hI = 0;
    if (!this.gstExclusive) {
      hS = (totalCharges * this.sGstPercent) / 100;
      hC = (totalCharges * this.cGstPercent) / 100;
      hI = (totalCharges * this.iGstPercent) / 100;
    } else {
      if (this.sGstPercent + this.cGstPercent === 0 && this.iGstPercent > 0) {
        hI = totalCharges - totalCharges / (1 + this.iGstPercent / 100);
      } else {
        const gst = totalCharges - totalCharges / (1 + (this.sGstPercent + this.cGstPercent) / 100);
        hS = gst / 2;
        hC = gst / 2;
      }
    }
    this.netSGstAmount = iSGst + hS;
    this.netCGstAmount = iCGst + hC;
    this.netIGstAmount = iIGst + hI;
    this.sGstAmount = hS;
    this.cGstAmount = hC;
    this.iGstAmount = hI;
    this.discountAmount = (itemsNet * this.discountPercent) / 100;
    let subtotal = itemsNet + totalCharges;
    if (!this.gstExclusive) subtotal += hS + hC + hI;
    this.netAmount = subtotal - this.discountAmount + this.roundOff;
  }

  updateGstFieldStates(): void {
    this.quotItems.forEach((item) => {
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
    this.quotItems.forEach((item) => this.calculateAmount(item));
    this.calculateTotals();
    this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // TABLE TOTALS
  // ============================================================================
  getTotalBalQty(): number {
    return this.quotItems.reduce((s, i) => s + i.balQty, 0);
  }
  getTotalQty(): number {
    return this.quotItems.reduce((s, i) => s + i.qty, 0);
  }
  getTotalAmount(): number {
    return this.quotItems.reduce((s, i) => s + i.amount, 0);
  }
  getTotalDiscountAmount(): number {
    return this.quotItems.reduce((s, i) => s + i.discountAmount, 0);
  }
  getTotalSGstAmount(): number {
    return this.quotItems.reduce((s, i) => s + i.sGstAmount, 0);
  }
  getTotalCGstAmount(): number {
    return this.quotItems.reduce((s, i) => s + i.cGstAmount, 0);
  }
  getTotalIGstAmount(): number {
    return this.quotItems.reduce((s, i) => s + i.iGstAmount, 0);
  }
  getTotalNetAmount(): number {
    return this.quotItems.reduce((s, i) => s + i.netAmount, 0);
  }

  // ============================================================================
  // INPUT HANDLERS
  // ============================================================================
  trackByMaterialId(index: number, item: QuotItem): number {
    return item.materialId;
  }

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  onTableQtyInput(event: Event, item: QuotItem): void {
    const val = parseFloat((event.target as HTMLInputElement).value);
    item.qty = val;
    item.isQtyInvalid = val <= 0 || val > item.balQty;
    if (val > item.balQty) this.showAlert('Qty must be less than or equal to Bal Qty.');
    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
  }

  onTableQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    const item = this.quotItems.find((m) => m.materialName === materialName);
    if (!item) return;
    const num = parseFloat(input.value);
    if (isNaN(num) || num <= 0) {
      input.value = '0.00';
      item.qty = 0;
      item.isQtyInvalid = true;
    } else if (num > item.balQty) {
      this.showAlert('Qty must be less than or equal to Bal Qty.');
      input.value = item.balQty.toFixed(2);
      item.qty = item.balQty;
      item.isQtyInvalid = false;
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

  onTableRateInput(event: Event, item: QuotItem): void {
    const val = parseFloat((event.target as HTMLInputElement).value);
    item.rate = val;
    item.isRateInvalid = val <= 0;
    if (item.isRateInvalid) this.showValidationErrors = true;
    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  onTableRateBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    const item = this.quotItems.find((m) => m.materialName === materialName);
    if (!item) return;
    const num = parseFloat(input.value);
    if (isNaN(num) || num <= 0) {
      input.value = '0.00';
      item.rate = 0;
      item.isRateInvalid = true;
      this.showValidationErrors = true;
    } else {
      input.value = num.toFixed(2);
      item.rate = parseFloat(num.toFixed(2));
      item.isRateInvalid = false;
    }
    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  onTableDiscountPercentInput(event: Event, item: QuotItem): void {
    item.discountPercent = parseFloat((event.target as HTMLInputElement).value) || 0;
    this.calculateAmount(item);
    this.calculateTotals();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  onTableDiscountPercentChange(item: QuotItem): void {
    this.ngZone.run(() => {
      this.calculateAmount(item);
      this.calculateTotals();
      this.updateTabErrorCounts();
      this.cdr.detectChanges();
    });
  }

  onTableSGstPercentInput(event: Event, item: QuotItem): void {
    let val = (event.target as HTMLInputElement).value.trim().replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('.');
    const num = parseFloat(val) || 0;
    item.sGstPercent = num;
    item.cGstPercent = num;
    if (num > 0) {
      item.iGstPercent = 0;
      item.iGstAmount = 0;
      item.iGstDisabled = true;
      item.sGstDisabled = false;
    } else {
      item.iGstDisabled = false;
    }
    this.calculateAmount(item);
    this.calculateTotals();
    this.updateGstFieldStates();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  onTableSGstPercentBlur(event: Event, item: QuotItem): void {
    const input = event.target as HTMLInputElement;
    const num = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    input.value = num.toFixed(2);
    item.sGstPercent = num;
    item.cGstPercent = num;
    this.calculateAmount(item);
    this.calculateTotals();
    this.cdr.detectChanges();
  }

  onTableIGstPercentInput(event: Event, item: QuotItem): void {
    let val = (event.target as HTMLInputElement).value.trim().replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('.');
    const num = parseFloat(val) || 0;
    item.iGstPercent = num;
    if (num > 0) {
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

  onTableIGstPercentChange(item: QuotItem): void {
    this.calculateAmount(item);
    this.calculateTotals();
    this.updateGstFieldStates();
    this.updateTabErrorCounts();
    this.cdr.detectChanges();
  }

  onHeaderSGstInput(event: Event): void {
    let val = (event.target as HTMLInputElement).value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    const num = parseFloat(val) || 0;
    this.sGstPercent = num;
    this.cGstPercent = num;
    this.sGstPercentDisplay = val;
    if (num > 0) {
      this.iGstPercent = 0;
      this.iGstAmount = 0;
      this.iGstPercentDisplay = '0.00';
    }
    this.calculateTotals();
    this.cdr.detectChanges();
  }

  onHeaderIGstInput(event: Event): void {
    let val = (event.target as HTMLInputElement).value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    const num = parseFloat(val) || 0;
    this.iGstPercent = num;
    this.iGstPercentDisplay = val;
    if (num > 0) {
      this.sGstPercent = 0;
      this.cGstPercent = 0;
      this.sGstAmount = 0;
      this.cGstAmount = 0;
      this.sGstPercentDisplay = '0.00';
    }
    this.calculateTotals();
    this.cdr.detectChanges();
  }

  isSGstFieldDisabled(item: QuotItem): boolean {
    return this.supId === 0 || item.sGstDisabled === true || this.isViewMode;
  }
  isIGstFieldDisabled(item: QuotItem): boolean {
    return this.supId === 0 || item.iGstDisabled === true || this.isViewMode;
  }

  onNumericFieldFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    if ((parseFloat(input.value.replace(/[^0-9.\-\+]/g, '')) || 0) === 0) input.value = '';
  }

  onNumericFieldInput(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value;
    const neg = fieldName === 'roundOff';
    let sanitized: string;
    if (neg) {
      const sign = val.match(/^([+-])/)?.[1] || '';
      let d = val.replace(/^[+-]/, '').replace(/[^0-9.]/g, '');
      const p = d.split('.');
      if (p.length > 2) d = p[0] + '.' + p.slice(1).join('');
      sanitized = sign + d;
    } else {
      sanitized = val.replace(/[^0-9.]/g, '');
      const p = sanitized.split('.');
      if (p.length > 2) sanitized = p[0] + '.' + p.slice(1).join('');
    }
    if (input.value !== sanitized) input.value = sanitized;
    const num = parseFloat(sanitized) || 0;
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

  onNumericFieldBlur(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    if (!val || val === '.' || val === '-' || val === '+') val = '0';
    const neg = fieldName === 'roundOff';
    const num = neg
      ? parseFloat(val.replace(/[^0-9.\-\+]/g, ''))
      : parseFloat(val.replace(/[^0-9.]/g, ''));
    const f = isNaN(num) ? 0 : parseFloat(num.toFixed(2));
    if (fieldName === 'roundOff') {
      input.value = f > 0 ? '+' + f.toFixed(2) : f < 0 ? f.toFixed(2) : '0.00';
    } else {
      input.value = f.toFixed(2);
    }
    switch (fieldName) {
      case 'freightCharges':
        this.freightCharges = f;
        this.freightChargesDisplay = f.toFixed(2);
        break;
      case 'labourCharges':
        this.labourCharges = f;
        this.labourChargesDisplay = f.toFixed(2);
        break;
      case 'otherCharges':
        this.otherCharges = f;
        this.otherChargesDisplay = f.toFixed(2);
        break;
      case 'sGstPercent':
        this.sGstPercent = f;
        this.cGstPercent = f;
        this.sGstPercentDisplay = f.toFixed(2);
        break;
      case 'iGstPercent':
        this.iGstPercent = f;
        this.iGstPercentDisplay = f.toFixed(2);
        break;
      case 'discountPercent':
        this.discountPercent = f;
        this.discountPercentDisplay = f.toFixed(2);
        break;
      case 'roundOff':
        this.roundOff = f;
        this.roundOffDisplay = input.value;
        break;
    }
    this.calculateTotals();
    this.cdr.markForCheck();
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const ctl = new Set([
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
    if (ctl.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (event.key === '.') {
      const i = event.target as HTMLInputElement;
      if (i.value.indexOf('.') === -1) return;
    }
    event.preventDefault();
  }

  blockNonNumericAllowMinus(event: KeyboardEvent): void {
    const ctl = new Set([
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
    if (ctl.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (event.key === '.') {
      const i = event.target as HTMLInputElement;
      if (i.value.replace(/[+-]/, '').indexOf('.') === -1) return;
    }
    if (event.key === '-' || event.key === '+') {
      const i = event.target as HTMLInputElement;
      if (i.selectionStart === 0 && !i.value.includes('-') && !i.value.includes('+')) return;
    }
    event.preventDefault();
  }

  autoExpandTextarea(event: any): void {
    const t = event.target;
    t.style.height = 'auto';
    t.style.height = Math.min(t.scrollHeight, 100) + 'px';
    t.style.overflowY = t.scrollHeight > 100 ? 'scroll' : 'auto';
  }

  onCreditDaysFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '0' || input.value === '0.00') input.value = '';
  }

  onCreditDaysBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val) {
      this.creditDays = '0';
      input.value = '0';
      return;
    }
    const num = parseInt(val.replace(/[^0-9]/g, '')) || 0;
    this.creditDays = num.toString();
    input.value = num.toString();
  }

  // ============================================================================
  // PAGINATION
  // ============================================================================
  onPaginationChange(state: PaginationState): void {
    this.paginatedQuotItems = this.paginationService.getPaginatedData(this.quotItems);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // TERMS MODAL
  // ============================================================================
  openTermsModal(): void {
    this.showTermsModal = true;
    this.termsSearchText = '';
    this.selectAllTermsChecked = false;
    this.termsLoading = true;
    this.termsError = null;
    this.cdr.detectChanges();

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`)
      .subscribe({
        next: (res) => {
          const terms = res?.result || [];
          this.allTerms = terms.map((t: any) => ({
            id: t.id,
            termsCond: t.termsCond,
            active: t.active,
            selected: false,
            alreadyAdded: this.selectedTerms.some((s) => s.id === t.id),
          }));
          this.filteredTerms = [...this.allTerms];
          this.termsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.termsError = 'Failed to load terms.';
          this.termsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  openTermsManagementModal(): void {
    this.showTermsModal = false;
    this.showTermsManagementModal = true;
  }
  onTermsManagementModalClose(): void {
    this.showTermsManagementModal = false;
    this.openTermsModal();
  }
  closeTermsModal(): void {
    this.showTermsModal = false;
    this.termsSearchText = '';
    this.selectAllTermsChecked = false;
  }

  onTermsSearch(): void {
    const q = (this.termsSearchText || '').toLowerCase().trim();
    this.filteredTerms = q
      ? this.allTerms.filter((t) => t.termsCond?.toLowerCase().includes(q))
      : [...this.allTerms];
    this.updateSelectAllState();
  }

  toggleSelectAllTerms(): void {
    this.filteredTerms.forEach((t) => (t.selected = this.selectAllTermsChecked));
    this.cdr.detectChanges();
  }
  onTermCheckChange(): void {
    this.updateSelectAllState();
  }
  updateSelectAllState(): void {
    this.selectAllTermsChecked =
      this.filteredTerms.length > 0 && this.filteredTerms.every((t) => t.selected);
  }

  addSelectedTerms(): void {
    const newT = this.allTerms.filter(
      (t) => t.selected && !this.selectedTerms.some((s) => s.id === t.id),
    );
    if (newT.length === 0) {
      this.showAlert('No new terms selected or all already added.');
      return;
    }
    this.selectedTerms = [...this.selectedTerms, ...newT];
    this.allTerms.forEach((t) => (t.selected = false));
    this.filteredTerms.forEach((t) => (t.selected = false));
    this.selectAllTermsChecked = false;
    this.closeTermsModal();
  }

  removeSelectedTerm(index: number): void {
    this.selectedTerms.splice(index, 1);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // SUPPLIER RATE MODAL
  // ============================================================================
  loadSupplierRate(materialId: number): void {
    const material = this.quotItems.find((i) => i.materialId === materialId);
    if (!material) return;
    this.selectedMaterialName = material.materialName;
    this.supplierRateLoading = true;
    this.showSupplierRateModal = true;
    this.cdr.detectChanges();

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/GetSupplierRateHistory?materialId=${materialId}`,
      )
      .subscribe({
        next: (res) => {
          this.supplierRateData = res?.result || res?.data || [];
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
  // SAVE / UPDATE / VERIFY / APPROVE
  // ============================================================================
  handleSubmit(): void {
    if (this.isSaving) return;
    if (this.isVerifyMode) {
      this.onVerify();
      return;
    }
    if (this.isApproveMode) {
      this.onApprove();
      return;
    }

    const v = this.validateAllTabsAndRedirect();
    if (!v.isValid) {
      this.selectTab(v.firstErrorTab);
      this.showAlert(`Please fix the following issues:\n\n• ${v.errorMessage}`);
      this.showValidationErrors = true;
      this.cdr.detectChanges();
      return;
    }
    if (this.isEditMode) this.onUpdate();
    else this.onSave();
  }

  onSave(): void {
    this.isSaving = true;
    this.http
      .post<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/AddMaterialQuote`,
        this.buildPayload(),
      )
      .subscribe({
        next: (res) => {
          this.isSaving = false;
          if (res?.success !== false) {
            this.successModalService.show({
              message: 'Supplier Quotation saved successfully!',
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate([this.getRedirectUrl()]),
              autoRedirectUrl: this.getRedirectUrl(),
              autoHideDuration: 2000,
            });
          } else {
            this.showAlert(res?.message || 'Failed to save.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showAlert('Failed to save. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  onUpdate(): void {
    this.isSaving = true;
    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/UpdateMaterialQuote?id=${this.updateId}`,
        this.buildPayload(),
      )
      .subscribe({
        next: (res) => {
          this.isSaving = false;
          if (res?.success !== false) {
            this.successModalService.show({
              message: 'Supplier Quotation updated successfully!',
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate([this.getRedirectUrl()]),
              autoRedirectUrl: this.getRedirectUrl(),
              autoHideDuration: 2000,
            });
          } else {
            this.showAlert(res?.message || 'Failed to update.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showAlert('Failed to update. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  // Verify: only change verifyBy, verifyStatus, verifyDt — everything else preserved
  onVerify(): void {
    this.isSaving = true;
    const payload = {
      ...this.buildPayload(),
      verifyBy: this.getEmpId(),
      verifyStatus: 'Y',
      verifyDt: new Date().toISOString(),
      // Preserve approve state unchanged
      approvedBy: this.approvedBy,
      approveStatus: this.approveStatus,
      approveDt: this.approvedDate || new Date().toISOString(),
    };
    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/UpdateMaterialQuote?id=${this.updateId}`,
        payload,
      )
      .subscribe({
        next: (res) => {
          this.isSaving = false;
          if (res?.success !== false) {
            this.successModalService.show({
              message: 'Verified successfully!',
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate(['/powo-verification-pending']),
              autoRedirectUrl: '/powo-verification-pending',
              autoHideDuration: 2000,
            });
          } else {
            this.showAlert(res?.message || 'Verification failed.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showAlert('Verification failed.');
          this.cdr.detectChanges();
        },
      });
  }

  // Approve: only change approvedBy, approveStatus, approveDt — verify state preserved
  onApprove(): void {
    this.isSaving = true;
    const payload = {
      ...this.buildPayload(),
      // Preserve verify state unchanged
      verifyBy: this.verifyBy,
      verifyStatus: this.verifyStatus,
      verifyDt: this.verifiedDate || new Date().toISOString(),
      // Update approve fields
      approvedBy: this.getEmpId(),
      approveStatus: 'Y',
      approveDt: new Date().toISOString(),
    };
    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/MaterialQuote/UpdateMaterialQuote?id=${this.updateId}`,
        payload,
      )
      .subscribe({
        next: (res) => {
          this.isSaving = false;
          if (res?.success !== false) {
            this.successModalService.show({
              message: 'Approved successfully!',
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate(['/powo-approval-pending']),
              autoRedirectUrl: '/powo-approval-pending',
              autoHideDuration: 2000,
            });
          } else {
            this.showAlert(res?.message || 'Approval failed.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showAlert('Approval failed.');
          this.cdr.detectChanges();
        },
      });
  }

  private getEmpId(): number {
    return (this.authService as any).getEmployeeId?.() ?? this.sessionEmpId;
  }

  buildPayload(): any {
    const terms =
      this.selectedTerms.length > 0 ? this.selectedTerms.map((t) => t.id).join(',') : '';

    return {
      id: this.updateId || 0,
      quoteNo: this.quotForm.get('quotationNo')?.value || '',
      quoteDate: this.quotForm.get('quotationDate')?.value || '',
      deliveryDate: this.quotForm.get('deliveryDate')?.value || '',
      purchaseType: this.quotForm.get('quotMode')?.value || '',
      projectId: this.currentProjectId,
      siteId: this.currentSiteId,
      supplierId: this.supId,
      payModeId: Number(this.quotForm.get('paymentMode')?.value) || 0,
      billType: this.quotForm.get('billingType')?.value || '',
      frieghtCharges: this.freightCharges,
      labCharges: this.labourCharges,
      otherCharges: this.otherCharges,
      roundOff: this.roundOff,
      discntPercentage: this.discountPercent,
      discntAmount: this.discountAmount,
      sgstPercentage: this.sGstPercent,
      sgstAmount: this.sGstAmount,
      netSGSTAmount: this.netSGstAmount,
      cgstPercentage: this.cGstPercent,
      cgstAmount: this.cGstAmount,
      netCGSTAmount: this.netCGstAmount,
      igstPercentage: this.iGstPercent,
      igstAmount: this.iGstAmount,
      netIGSTAmount: this.netIGstAmount,
      netAmount: this.netAmount,
      isRent: 0,
      vatType: this.gstExclusive ? 'Y' : this.quotForm.get('quotType')?.value || 'R',
      amdStatus: 'N',
      contactNo: this.quotForm.get('contactNo')?.value || '', 
      contactPersonId: parseInt(this.quotForm.get('contactPerson')?.value) || 0,
      payterms: this.termsOfPayment || '', // was: || 'string'
      creditDays: parseInt(this.creditDays) || 0,
      deliveryPeriod: this.deliveryPeriod || '', // was: || 'string'
      remarks: this.quotForm.get('remarks')?.value || '', // was: || '-'
      termsAndConditions: terms,
      mailStatus: 'N',
      mailDate: new Date().toISOString(),
      createdBy: this.getEmpId(),
      createdDt: new Date().toISOString(),
      verifyBy: this.verifyBy,
      verifyStatus: this.verifyStatus,
      verifyDt: this.verifiedDate || new Date().toISOString(),
      approvedBy: this.approvedBy,
      approveStatus: this.approveStatus,
      approveDt: this.approvedDate || new Date().toISOString(),
      materialReqOrdMasId: this.requestList.map((r) => r.reqMasId).join(',') || '', // was: || 'string'

      // Read-only name fields — send empty, let the API resolve them
      createdByName: '', // was: 'string'
      verifiedByName: '', // was: 'string'
      approvedByName: '', // was: 'string'
      projectName: '', // was: 'string'
      siteName: '', // was: 'string'
      supplierName: '', // was: 'string'
      payModeName: '', // was: 'string'
      billTypeDesc: '', // was: 'string'
      purchaseTypeDesc: '', // was: 'string'
      status: '', // was: 'string'

      materialRequestSupplierQuoteDets: this.quotItems.map((item) => ({
        id: item.detailId || 0,
        supplierQuoteMasId: this.updateId || 0,
        materialReqOrdDetId: item.reqMasDetId || 0,
        materialId: item.materialId,
        scaleId: item.scaleID,
        qty: item.qty,
        rate: item.rate,
        amount: item.amount,
        discntPercentage: item.discountPercent,
        discntAmount: item.discountAmount,
        vatPercentage: 0,
        vatAmount: 0,
        sgstPercentage: item.sGstPercent,
        sgstAmount: item.sGstAmount,
        cgstPercentage: item.cGstPercent,
        cgstAmount: item.cGstAmount,
        igstPercentage: item.iGstPercent,
        igstAmount: item.iGstAmount,
        reqQty: item.balQty,
        reqRate: 0,
        netAmount: item.netAmount,
        remarks: item.remarks || '', // was: || '-'
        quoteDescription: item.description || '', // was: || 'string'
        addQty: 0,
        lessQty: 0,
        amdRate: 0,
        amdDiscPercentage: 0,
        amdSgstPercentage: 0,
        amdCgstPercentage: 0,
        amdIgstPercentage: 0,
        gstRevised: 0,
        materialName: item.materialName || '', // was: || 'string'
        scaleName: item.unit || '', // was: || 'string'
      })),
    };
  }

  // ============================================================================
  // CLEAR
  // ============================================================================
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
    this.showValidationErrors = false;
    this.currentProjectId = 0;
    this.currentSiteId = 0;
    this.supId = 0;

    this.quotForm.patchValue({
      quotationDate: this.getCurrentDate(),
      quotType: 'R',
      deliveryDate: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      quotMode: 'CR',
      billingType: 'C',
      supplierName: '',
      requestNo: '',
      contactPerson: this.contactPersonOptions[0]?.value || '',
      paymentMode: this.paymentModeOptions[0]?.value || '',
      contactNo: '',
      termsOfPayment: '',
      deliveryPeriod: '',
      creditDays: '0',
      remarks: '-',
      termsCondition: '-',
    });
    if (this.contactPersonOptions.length > 0)
      this.onContactPersonChange(this.contactPersonOptions[0].value);

    this.quotForm.markAsPristine();
    this.quotForm.markAsUntouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.siteOptions = [];
    this.requestNumberOptions = [];
    this.quotItems = [];
    this.requestList = [];
    this.paginatedQuotItems = [];
    this.paginatedRequestList = [];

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
    this.termsOfPayment = '';
    this.deliveryPeriod = '';
    this.creditDays = '0';
    this.selectedTerms = [];
    this.paginationService.initialize(0, 10);
    this.cdr.detectChanges();
  }

  // ============================================================================
  // NAVIGATION
  // ============================================================================

  goBack(): void {
    this.navigationHistory.goBack(this.getRedirectUrl());
  }

  onCancel(): void {
    if (this.isVerifyMode) {
      this.router.navigate(['/powo-verification-pending']);
      return;
    }
    if (this.isApproveMode) {
      this.router.navigate(['/powo-approval-pending']);
      return;
    }
    this.router.navigate([this.getRedirectUrl()]);
  }

  // ============================================================================
  // ALERT
  // ============================================================================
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
    this.cdr.detectChanges();
  }

  // ============================================================================
  // UTILS
  // ============================================================================
  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  formatNum(val: number): string {
    return isNaN(val) ? '0.00' : Number(val).toFixed(2);
  }
}
