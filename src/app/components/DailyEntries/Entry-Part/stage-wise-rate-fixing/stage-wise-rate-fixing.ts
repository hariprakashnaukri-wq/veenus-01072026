import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ActivatedRoute, Router } from '@angular/router';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { faTrash, faPlus, faSave } from '@fortawesome/free-solid-svg-icons';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { StageWiseFixingTermsConditions } from "../../../../shared/form/modal/stage-wise-fixing-terms-conditions/stage-wise-fixing-terms-conditions";
import { PaymentStageMgmtModal } from "../../../../shared/form/modal/payment-stage-mgmt-modal/payment-stage-mgmt-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { TitleCaseDirective } from '../../../../directives/title-case.directive';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface BuildingRow {
  id: number;
  _serverId?: number;
  seqNo: number;
  buildingDescription: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

interface PaymentStageRow {
  id: number;
  _serverId?: number;
  stageId?: number;
  paymentStage: string;
  date: string;       // user-editable date field (not entryDate from API)
  percent: number;
  amt: number;
}

interface PaymentStagePanel {
  id: number;
  name: string;
}

let buildingRowCounter = 1;
let paymentStageRowCounter = 1;

@Component({
  selector: 'app-subcontractor-stage-wise-rate-fixing',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    StageWiseFixingTermsConditions,
    PaymentStageMgmtModal,
    TitleCaseDirective
  ],
  templateUrl: './stage-wise-rate-fixing.html',
})
export class SubcontractorStageWiseRateFixing implements OnInit {
  icons = { trash: faTrash, plus: faPlus, save: faSave };

  entryForm!: FormGroup;
  manualRoundOff: number = 0;
  isViewMode = false;
  isEditMode = false;
  isVerifyMode = false;
  isApproveMode = false;
  private termsLoaded = false;
  activeTab = 0;
  tabs = [
    { id: 0, label: 'Entry Details', icon: 'fa-file-alt' },
    { id: 1, label: 'Payment Stages', icon: 'fa-list-check' },
  ];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Stage Wise Rate Fixing',
    redirectURL: '/subcontractor-stage-wise-rate-fixing-list',
    rightButtonText: 'List',
    hideCTA: true,
    showRightButton: true,
  };

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  mainCategoryOptions: { value: string; label: string }[] = [];

  private originalMainCategories: { id: number; mainCategoryName: string }[] = [];
  scaleOptions: { value: number; label: string }[] = [];
  buildingDescriptionErrors: Set<number> = new Set();
  unitOptions: { value: string; label: string }[] = [
    { value: 'Nos', label: 'Nos' },
    { value: 'Sqft', label: 'Sqft' },
    { value: 'Cum', label: 'Cum' },
    { value: 'Rmt', label: 'Rmt' },
    { value: 'MT', label: 'MT' },
    { value: 'Kg', label: 'Kg' },
    { value: 'LS', label: 'LS' },
    { value: 'Hrs', label: 'Hrs' },
  ];

  preparedByOptions: { value: string; label: string }[] = [
    { value: 'Admin One', label: 'Admin One' },
    { value: 'Admin Two', label: 'Admin Two' },
  ];

  // ─── Source arrays ─────────────────────────────────────────────────────────
  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];

  // ─── Tables ────────────────────────────────────────────────────────────────
  buildingRows: BuildingRow[] = [];
  paymentStageRows: PaymentStageRow[] = [];
  tableInputsDisabled = false;

  // Tracks row IDs whose % field is invalid (empty/zero) after save attempt
  percentValidationErrors: Set<number> = new Set();

  // ─── Payment Stage Panel ───────────────────────────────────────────────────
  panelStages: PaymentStagePanel[] = [];
  newStageName: string = '';

  showTermsModal: boolean = false;
  termsLoading: boolean = false;
  termsError: string = '';
  allTerms: any[] = [];
  filteredTerms: any[] = [];
  termsSearchText: string = '';
  selectAllTermsChecked: boolean = false;

  // Selection modal
  showPaymentStageModal: boolean = false;
  paymentStageLoading: boolean = false;
  paymentStageError: string = '';
  allPaymentStages: any[] = [];
  filteredPaymentStages: any[] = [];
  paymentStageSearchText: string = '';
  selectAllPaymentStagesChecked: boolean = false;

  selectedTerms: any[] = [];

  showPaymentStageMgmtModal: boolean = false;
  showTermsManagementModal: boolean = false;

  // ─── FIX 4: Verify / Approve display names ────────────────────────────────
  verifiedByName: string = '';
  approvedByName: string = '';

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

  // ─── Edit ──────────────────────────────────────────────────────────────────
  private updateId: number | null = null;
  private editCreatedBy = 1;
  private editCreatedDt = '';
  private fromPage: string = '';

  // ─── Computed ──────────────────────────────────────────────────────────────
  get workAmt(): number {
    return parseFloat(
      this.buildingRows.reduce((sum, r) => sum + Number(r.amount || 0), 0).toFixed(2)
    );
  }

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    if (this.manualRoundOff === 0) {
      input.value = '';
    } else {
      input.value = String(this.manualRoundOff);
    }
    input.select();
  }

  // FIX 3: Block round-off that would push netAmt to zero or below
  onRoundOffInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value;
    val = val.replace(/[^0-9.\-+]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');

    if (val.indexOf('-') > 0) val = val.replace(/-/g, '');
    if (val.indexOf('+') > 0) val = val.replace(/\+/g, '');

    const candidate = parseFloat(val) || 0;

    // Check if workAmt + candidate would be <= 0
    if (this.workAmt + candidate <= 0 && candidate !== 0) {
      // Don't apply the value — revert to last safe value
      const maxNegative = -(this.workAmt - 0.01);
      input.value = maxNegative.toFixed(2);
      this.manualRoundOff = parseFloat(maxNegative.toFixed(2));
      this.showAlert(
        `Round Off value cannot make Net Amount zero or negative. Maximum allowed negative round off is ${maxNegative.toFixed(2)}.`
      );
      this.recalcPaymentStageAmts();
      this.cdr.detectChanges();
      return;
    }

    input.value = val;
    this.manualRoundOff = candidate;
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    const candidate = parseFloat(input.value) || 0;

    // FIX 3: Final guard on blur
    if (this.workAmt + candidate <= 0 && candidate !== 0) {
      const maxNegative = -(this.workAmt - 0.01);
      this.manualRoundOff = parseFloat(maxNegative.toFixed(2));
      input.value = this.manualRoundOff.toFixed(2);
      this.showAlert(
        `Round Off value cannot make Net Amount zero or negative. Maximum allowed negative round off is ${maxNegative.toFixed(2)}.`
      );
    } else {
      this.manualRoundOff = candidate;
      input.value = this.manualRoundOff === 0 ? '0.00' : this.manualRoundOff.toFixed(2);
    }

    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  get netAmt(): number {
    return parseFloat((this.workAmt + this.manualRoundOff).toFixed(2));
  }

  get totalPaymentPercent(): number {
    return parseFloat(
      this.paymentStageRows.reduce((sum, r) => sum + Number(r.percent || 0), 0).toFixed(2)
    );
  }

  get totalPaymentAmt(): number {
    return parseFloat(
      this.paymentStageRows.reduce((sum, r) => sum + Number(r.amt || 0), 0).toFixed(2)
    );
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private successModalService: SuccessModalService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadProjects();
    this.loadMainCategories();
    this.getScaleName();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snapshotParams = this.route.snapshot.queryParams;
      const id = Number(state?.id || state?.data?.id || snapshotParams['id'] || params['id'] || 0);
      const mode = (state?.mode || snapshotParams['mode'] || params['mode'] || '').toLowerCase().trim();

      // 'from' tells us which list screen to return to
      this.fromPage = (state?.from || snapshotParams['from'] || params['from'] || '').trim();

      this.isEditMode = mode === 'edit';
      this.isApproveMode = mode === 'approve';
      this.isVerifyMode = mode === 'verify';
      this.isViewMode = mode === 'view' || mode === 'verify' || mode === 'approve';

      this.containerConfig = {
        ...this.containerConfig,
        showRightButton: mode !== 'verify' && mode !== 'approve' && mode !== 'view',
      };

      if ((this.isEditMode || this.isViewMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateEntryNo();
      }

      this.cdr.detectChanges();
    });
  }

  // ─── Form Init ─────────────────────────────────────────────────────────────

  initializeForm(): void {
    this.entryForm = this.fb.group({
      entryNo: [{ value: '', disabled: true }],
      date: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      mainCategory: ['', Validators.required],
      subContractorName: ['', Validators.required],
      remarks: [''],
      termsCondition: [''],
      preparedBy: [this.authService.getEmployeeName()],
    });
  }

  // ─── API Loaders ───────────────────────────────────────────────────────────

  loadProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
          this.projectOptions = this.originalProjects.map((p) => ({ value: p.projectName, label: p.projectName }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load projects:', err),
    });
  }

  loadSites(projectId: number, callback?: () => void): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?projectId=${projectId}`).subscribe({
      next: (res) => {
        this.originalSites = res?.result || [];
        this.siteOptions = this.originalSites.map((s) => ({ value: s.siteName, label: s.siteName }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load sites:', err); callback?.(); },
    });
  }

  loadSubContractors(projectId: number, callback?: () => void): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`).subscribe({
      next: (res) => {
        this.originalSubContractors = (res?.result || []).map((s: any) => ({
          id: s.id,
          subcontractorName: s.subcontractorName,
        }));
        this.subContractorOptions = this.originalSubContractors.map((s) => ({ value: s.subcontractorName, label: s.subcontractorName }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load subcontractors:', err); callback?.(); },
    });
  }

  generateEntryNo(): void {
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=EntryNo&tableName=SubContractStageWiseRateFixingMas&formName=SubContractStageWiseRateFixingMas`
      )
      .subscribe({
        next: (res) => {
          const entryNo = res?.entryAutoNo;
          this.entryForm.patchValue({ entryNo: String(entryNo).trim() });
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Failed to generate entry no:', err);
          const yr = new Date().getFullYear();
          const num = Math.floor(100 + Math.random() * 900);
          this.entryForm.patchValue({
            entryNo: `SRF/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/${String(num).padStart(5, '0')}`,
          });
          this.cdr.detectChanges();
        },
      });
  }

  loadMainCategories(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetStageRateFixMainCategoryDd`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.originalMainCategories = res.result.map((c: any) => ({
              id: c.id,
              mainCategoryName: c.mainCategoryName,
            }));
            this.mainCategoryOptions = this.originalMainCategories.map((c) => ({
              value: String(c.id),
              label: c.mainCategoryName,
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Failed to load main categories:', err),
      });
  }

  // ─── Change Handlers ───────────────────────────────────────────────────────

  onProjectChange(projectName: string): void {
    this.entryForm.patchValue({ siteName: '', subContractorName: '' });
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.originalSites = [];
    this.originalSubContractors = [];

    const project = this.originalProjects.find((p) => p.projectName === projectName);
    if (!project) return;

    this.loadSites(project.id);
    this.loadSubContractors(project.id);
  }

  onMainCategoryChange(categoryValue: string): void {
    this.clearFieldError('mainCategory');
    this.panelStages = [];
    this.paymentStageRows = [];
    this.allPaymentStages = [];
    this.filteredPaymentStages = [];
    this.cdr.detectChanges();
  }

  // ─── Building Description Table ────────────────────────────────────────────

  addBuildingRow(): void {
    const lastSeq = this.buildingRows.length > 0
      ? Math.max(...this.buildingRows.map((r) => r.seqNo))
      : 0;
    this.buildingRows.push({
      id: buildingRowCounter++,
      seqNo: lastSeq + 1,
      buildingDescription: '',
      qty: 0,
      unit: '',
      rate: 0,
      amount: 0,
    });
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  removeBuildingRow(rowId: number): void {
    this.buildingRows = this.buildingRows.filter((r) => r.id !== rowId);
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  onBuildingRateInput(event: any, row: BuildingRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    row.rate = parseFloat(val) || 0;
    row.amount = parseFloat((row.rate * row.qty).toFixed(2));
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  onBuildingRateBlur(event: any, row: BuildingRow): void {
    row.rate = parseFloat((event.target as HTMLInputElement).value) || 0;
    (event.target as HTMLInputElement).value = row.rate.toFixed(2);
    row.amount = parseFloat((row.rate * row.qty).toFixed(2));
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  onBuildingQtyInput(event: any, row: BuildingRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    row.qty = parseFloat(val) || 0;
    row.amount = parseFloat((row.rate * row.qty).toFixed(2));
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  onBuildingQtyBlur(event: any, row: BuildingRow): void {
    row.qty = parseFloat((event.target as HTMLInputElement).value) || 0;
    (event.target as HTMLInputElement).value = row.qty.toFixed(2);
    row.amount = parseFloat((row.rate * row.qty).toFixed(2));
    this.recalcPaymentStageAmts();
    this.cdr.detectChanges();
  }

  // ─── Payment Stage Panel ───────────────────────────────────────────────────

  // FIX 1: Redirect to tab 0 with validation highlight before opening modal
  openPaymentStageModal(): void {
    const missing = this.validateTab0RequiredFields();
    if (missing) {
      this.activeTab = 0;                // ← switch to tab 0
      this.cdr.detectChanges();
      this.showAlert('Please fill all required fields before adding Payment Stages.');
      return;
    }
    this.showPaymentStageModal = true;
    this.paymentStageSearchText = '';
    this.loadAllPaymentStages();
  }

  onPaymentPercentFocus(event: any, row: PaymentStageRow): void {
    const input = event.target as HTMLInputElement;
    if (row.percent === 0) {
      input.value = '';
    } else {
      input.value = String(row.percent);
    }
    input.select();
  }

  closePaymentStageModal(): void {
    this.showPaymentStageModal = false;
  }

  loadAllPaymentStages(): void {
    const mainCategoryId = this.selectedMainCategoryId;

    if (!mainCategoryId) {
      this.paymentStageError = 'Please select a Main Category first.';
      this.allPaymentStages = [];
      this.filteredPaymentStages = [];
      this.cdr.detectChanges();
      return;
    }

    this.paymentStageLoading = true;
    this.paymentStageError = '';

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetPaymentStageByMainCategory?mainCategoryId=${mainCategoryId}`
      )
      .subscribe({
        next: (res) => {
          this.paymentStageLoading = false;
          const items: any[] = res?.success && Array.isArray(res.result) ? res.result : [];

          this.allPaymentStages = items.map((s: any) => ({
            ...s,
            subContractPaymentStageName: (s.subContractPaymentStageName || '').trim(),
            selected: false,
            alreadyAdded: this.paymentStageRows.some(
              (r) => r.stageId === s.id
            ),
          }));
          this.filteredPaymentStages = [...this.allPaymentStages];
          this.selectAllPaymentStagesChecked = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.paymentStageLoading = false;
          this.paymentStageError = 'Failed to load payment stages.';
          this.cdr.detectChanges();
        },
      });
  }

  onPaymentStageSearch(): void {
    const q = this.paymentStageSearchText.toLowerCase();
    this.filteredPaymentStages = q
      ? this.allPaymentStages.filter((s) =>
        s.subContractPaymentStageName?.toLowerCase().includes(q)
      )
      : [...this.allPaymentStages];
    this.selectAllPaymentStagesChecked = false;
  }

  toggleSelectAllPaymentStages(): void {
    this.filteredPaymentStages.forEach((s) => {
      if (!s.alreadyAdded) s.selected = this.selectAllPaymentStagesChecked;
    });
  }

  onPaymentStageCheckChange(): void {
    const selectable = this.filteredPaymentStages.filter((s) => !s.alreadyAdded);
    this.selectAllPaymentStagesChecked =
      selectable.length > 0 && selectable.every((s) => s.selected);
  }

  // FIX 2: Use getCurrentDate() for the row date — not the API's entryDate
  addSelectedPaymentStages(): void {
    const toAdd = this.filteredPaymentStages.filter((s) => s.selected && !s.alreadyAdded);
    if (toAdd.length === 0) return;

    toAdd.forEach((s) => {
      this.paymentStageRows = [
        ...this.paymentStageRows,
        {
          id: Date.now() + Math.random(),
          stageId: s.id,
          paymentStage: s.subContractPaymentStageName,
          date: this.getCurrentDate(),   // ← user's own date, not API entryDate
          percent: 0,
          amt: 0,
        },
      ];
    });

    this.closePaymentStageModal();
  }

  openPaymentStageMgmtModal(): void {
    this.showPaymentStageModal = false;
    this.showPaymentStageMgmtModal = true;
  }

  onPaymentStageMgmtClosed(): void {
    this.showPaymentStageMgmtModal = false;
    this.showPaymentStageModal = true;
    this.loadAllPaymentStages();
  }

  addPanelStage(): void {
    if (!this.newStageName.trim()) {
      this.showAlert('Please enter a payment stage name.');
      return;
    }
    const newId = this.panelStages.length > 0 ? Math.max(...this.panelStages.map((s) => s.id)) + 1 : 1;
    this.panelStages.push({ id: newId, name: this.newStageName.trim() });
    this.newStageName = '';
    this.cdr.detectChanges();
  }

  deletePanelStage(stageId: number): void {
    this.panelStages = this.panelStages.filter((s) => s.id !== stageId);
    this.cdr.detectChanges();
  }

  loadStageToTable(stage: PaymentStagePanel): void {
    if (this.paymentStageRows.some((r) => r.paymentStage === stage.name)) {
      this.showAlert(`"${stage.name}" is already in the Payment Stage table.`);
      return;
    }
    this.paymentStageRows.push({
      id: paymentStageRowCounter++,
      paymentStage: stage.name,
      date: this.getCurrentDate(),
      percent: 0,
      amt: 0,
    });
    this.cdr.detectChanges();
  }

  // ─── Payment Stage Table ───────────────────────────────────────────────────

  removePaymentStageRow(rowId: number): void {
    this.paymentStageRows = this.paymentStageRows.filter((r) => r.id !== rowId);
    this.percentValidationErrors.delete(rowId);
    this.cdr.detectChanges();
  }

  onPaymentPercentInput(event: any, row: PaymentStageRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    const newPercent = parseFloat(val) || 0;

    // Clear red border as soon as user starts typing
    if (newPercent > 0) {
      this.percentValidationErrors.delete(row.id);
    }

    const otherTotal = this.paymentStageRows
      .filter((r) => r.id !== row.id)
      .reduce((sum, r) => sum + Number(r.percent || 0), 0);

    const total = parseFloat((otherTotal + newPercent).toFixed(2));

    if (total > 100) {
      row.percent = 0;
      row.amt = 0;
      input.value = '';
      this.showAlert(
        `Total percentage cannot exceed 100%. Other rows already sum to ${otherTotal.toFixed(2)}%. Please enter a value ≤ ${(100 - otherTotal).toFixed(2)}%.`
      );
    } else {
      input.value = val;
      row.percent = newPercent;
      row.amt = parseFloat(((row.percent / 100) * this.netAmt).toFixed(2));
    }

    this.cdr.detectChanges();
  }

  onPaymentPercentBlur(event: any, row: PaymentStageRow): void {
    const input = event.target as HTMLInputElement;
    row.percent = parseFloat(input.value) || 0;
    input.value = row.percent === 0 ? '' : row.percent.toFixed(2);
    row.amt = parseFloat(((row.percent / 100) * this.netAmt).toFixed(2));
    this.cdr.detectChanges();
  }

  recalcPaymentStageAmts(): void {
    this.paymentStageRows.forEach((r) => {
      r.amt = parseFloat(((r.percent / 100) * this.netAmt).toFixed(2));
    });
  }

  // ─── Tab Navigation ────────────────────────────────────────────────────────

  selectTab(index: number): void { this.activeTab = index; }

  goToNextTab(): void {
    if (this.buildingRows.length === 0) {
      this.showAlert('Please add at least one Building Description row before proceeding.');
      return;
    }

    // Validate descriptions
    const emptyDescRows = this.buildingRows.filter((r) => !(r.buildingDescription || '').trim());
    if (emptyDescRows.length > 0) {
      this.buildingDescriptionErrors = new Set(emptyDescRows.map((r) => r.id));
      this.cdr.detectChanges();
      this.showAlert('Please fill Building Description for all rows.');
      return;
    }

    // Validate qty, unit, rate
    if (this.buildingRows.some((r) => !(r.qty > 0) || !r.unit || !(r.rate > 0))) {
      this.showAlert('Please fill Qty, Unit, and Rate for all rows.');
      return;
    }

    if (this.activeTab < this.tabs.length - 1) this.activeTab++;
  }

  goToPreviousTab(): void {
    if (this.activeTab > 0) this.activeTab--;
  }

  // ─── Numeric helpers ───────────────────────────────────────────────────────
  blockNonNumeric(event: KeyboardEvent, allowDecimal = false): void {
    const input = event.target as HTMLInputElement;
    if (event.key === '-') { event.preventDefault(); return; }
    const allowedKeys = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);
    if (allowedKeys.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (allowDecimal && event.key === '.' && !input.value.includes('.')) return;
    event.preventDefault();
  }

  formatIndian(value: number): string {
    if (value === null || value === undefined || isNaN(value)) return '0.00';
    const isNeg = value < 0;
    const abs = Math.abs(value);
    const [intPart, decPart] = abs.toFixed(2).split('.');
    const lastThree = intPart.slice(-3);
    const otherNums = intPart.slice(0, -3);
    const formatted = otherNums.length > 0
      ? otherNums.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
      : lastThree;
    return (isNeg ? '-' : '') + formatted + '.' + decPart;
  }

  private populateForm(data: any): void {
    this.editCreatedBy = data.createdBy || 1;
    this.editCreatedDt = data.createdDt || new Date().toISOString();
    this.manualRoundOff = data.roundOff || 0;

    const projectId = data.projectId;
    const mainCategoryId = data.subContracRateFixingMainCategoryID;

    // FIX 4: Store verified/approved names from API response
    this.verifiedByName = data.verifiedName || '';
    this.approvedByName = data.approvedName || '';

    this.entryForm.patchValue({
      entryNo: (data.entryNo || '').trim(),
      date: this.formatDateForInput(data.entryDate || data.date),
      projectName: data.projectName || '',
      mainCategory: String(mainCategoryId || ''),
      remarks: data.remarks || '',
      preparedBy: data.createdName || this.authService.getEmployeeName(),
    });

    if (Array.isArray(data.subContractStageWiseRateFixingSubItemDets)) {
      this.buildingRows = data.subContractStageWiseRateFixingSubItemDets.map((r: any) => ({
        id: buildingRowCounter++,
        _serverId: r.id || 0,
        seqNo: r.seqNo || 1,
        buildingDescription: r.itemDescription || '',
        qty: r.qty || 0,
        unit: r.scaleName || '',
        rate: r.rate || 0,
        amount: r.amount || 0,
      }));
    }

    let pending = 3;
    const done = () => {
      pending--;
      if (pending === 0) {
        this.recalcPaymentStageAmts();

        if (this.isViewMode && !this.isVerifyMode && !this.isApproveMode) {
          this.disableAllFields();
        } else if (this.isVerifyMode) {
          this.disableForVerify();
        } else if (this.isApproveMode) {
          this.disableForVerify();
        }

        this.isLoading = false;
        this.cdr.detectChanges();
      }
    };

    // 1. Load Sites
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?projectId=${projectId}`)
      .subscribe({
        next: (res) => {
          this.originalSites = res?.result || [];
          this.siteOptions = this.originalSites.map((s) => ({
            value: s.siteName,
            label: s.siteName,
          }));
          this.entryForm.patchValue({ siteName: data.siteName || '' });
          done();
        },
        error: () => done(),
      });

    // 2. Load SubContractors
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`)
      .subscribe({
        next: (res) => {
          this.originalSubContractors = (res?.result || []).map((s: any) => ({
            id: s.id,
            subcontractorName: s.subcontractorName,
          }));
          this.subContractorOptions = this.originalSubContractors.map((s) => ({
            value: s.subcontractorName,
            label: s.subcontractorName,
          }));
          this.entryForm.patchValue({ subContractorName: data.subContractorName || '' });
          done();
        },
        error: () => done(),
      });

    // 3. Load Payment Stages + Terms
    let innerPending = 2;
    const innerDone = () => {
      innerPending--;
      if (innerPending === 0) done();
    };

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetPaymentStageByMainCategory?mainCategoryId=${mainCategoryId}`
      )
      .subscribe({
        next: (res) => {
          const masterStages: any[] = res?.result || [];
          if (Array.isArray(data.subContractStageWiseRateFixingLevel3ItemDets)) {
            // FIX 2: Use the saved createdDt as the user-editable date when loading edit data
            this.paymentStageRows = data.subContractStageWiseRateFixingLevel3ItemDets.map((r: any) => {
              const master = masterStages.find((s: any) => s.id === r.subContractPaymentStageID);
              return {
                id: paymentStageRowCounter++,
                _serverId: r.id || 0,
                stageId: r.subContractPaymentStageID || 0,
                paymentStage: master?.subContractPaymentStageName?.trim() || `Stage ${r.subContractPaymentStageID}`,
                date: this.formatDateForInput(r.createdDt),  // user-editable date
                percent: r.percentageValue || 0,
                amt: r.amount || 0,
              };
            });
          }
          innerDone();
        },
        error: () => {
          if (Array.isArray(data.subContractStageWiseRateFixingLevel3ItemDets)) {
            this.paymentStageRows = data.subContractStageWiseRateFixingLevel3ItemDets.map((r: any) => ({
              id: paymentStageRowCounter++,
              _serverId: r.id || 0,
              stageId: r.subContractPaymentStageID || 0,
              paymentStage: `Stage ${r.subContractPaymentStageID}`,
              date: this.formatDateForInput(r.createdDt),
              percent: r.percentageValue || 0,
              amt: r.amount || 0,
            }));
          }
          innerDone();
        },
      });

    // Terms
    if (data.termandCondition && data.termandCondition !== 'string') {
      const savedIds = data.termandCondition
        .split(',')
        .map((s: string) => parseInt(s.trim(), 10))
        .filter((n: number) => !isNaN(n));

      if (savedIds.length > 0) {
        this.http
          .get<any>(`${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionStageWiseFix`)
          .subscribe({
            next: (res) => {
              const masterTerms: any[] = res?.result || [];
              this.selectedTerms = savedIds
                .map((id: number) => {
                  const match = masterTerms.find((t: any) => t.id === id);
                  return match ? { id: match.id, termsAndCondition: match.termsAndCondition } : null;
                })
                .filter(Boolean);
              innerDone();
            },
            error: () => innerDone(),
          });
      } else {
        innerDone();
      }
    } else {
      innerDone();
    }
  }

  private disableAllFields(): void {
    Object.keys(this.entryForm.controls).forEach((key) => {
      this.entryForm.get(key)?.disable();
    });
    this.tableInputsDisabled = true;
    this.cdr.detectChanges();
  }

  onApprove(): void {
    if (!this.updateId) { this.showAlert('Record ID is missing.'); return; }

    const payload = this.buildPayload(true);
    if (!payload) return;

    payload.approvedBy = this.authService.getUserId?.() || 1;
    payload.approveStatus = 'Y';
    payload.approveDt = new Date().toISOString();

    this.isLoading = true;
    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/UpdateSubcontractorStageWiseRateFixing?id=${this.updateId}`,
        payload
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || 'Record approved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.navigateBack(),
              autoHideDuration: 2000,
              autoRedirectUrl: this.resolveRedirectUrl(),
            });
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          this.showAlert(err?.error?.message || 'Failed to approve. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  private disableForVerify(): void {
    ['date', 'projectName', 'siteName', 'mainCategory', 'subContractorName'].forEach((key) => {
      this.entryForm.get(key)?.disable();
    });
    this.tableInputsDisabled = false;
    this.cdr.detectChanges();
  }

  private formatDateForInput(dateStr: string): string {
    if (!dateStr) return this.getCurrentDate();
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return this.getCurrentDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // FIX 1: Validate tab 0 fields AND highlight errors — used for both modal opens
  private validateTab0RequiredFields(): boolean {
    const requiredFields = ['projectName', 'siteName', 'mainCategory', 'subContractorName'];
    let hasMissing = false;

    requiredFields.forEach((field) => {
      const control = this.entryForm.get(field);
      const value = control?.value;
      if (!value || value === '') {
        control?.markAsTouched();
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        hasMissing = true;
      }
    });

    this.cdr.detectChanges();
    return hasMissing;
  }

  // FIX 1: Redirect to tab 0 with validation highlight before opening terms modal
  openTermsModal(): void {
    const missing = this.validateTab0RequiredFields();
    if (missing) {
      this.activeTab = 0;              // ← switch to tab 0
      this.cdr.detectChanges();
      this.showAlert('Please fill all required fields before adding Terms & Conditions.');
      return;
    }
    this.showTermsModal = true;
    this.termsSearchText = '';

    if (!this.termsLoaded) {
      this.loadAllTerms();
    } else {
      const selectedIds = new Set(this.selectedTerms.map((s) => s.id));
      this.allTerms = this.allTerms.map((t) => ({
        ...t,
        selected: false,
        alreadyAdded: selectedIds.has(t.id),
      }));
      this.filteredTerms = [...this.allTerms];
      this.selectAllTermsChecked = false;
      this.cdr.detectChanges();
    }
  }

  closeTermsModal(): void {
    this.showTermsModal = false;
  }

  loadAllTerms(): void {
    this.termsLoading = true;
    this.termsError = '';

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionStageWiseFix`)
      .subscribe({
        next: (res) => {
          this.termsLoading = false;
          this.termsLoaded = true;

          const items: any[] = res?.result && Array.isArray(res.result) ? res.result : [];

          this.allTerms = items.map((t: any) => ({
            ...t,
            selected: false,
            alreadyAdded: this.selectedTerms.some((s) => s.id === t.id),
          }));
          this.filteredTerms = [...this.allTerms];
          this.selectAllTermsChecked = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.termsLoading = false;
          this.termsError = 'Failed to load terms and conditions.';
          console.error('Error loading terms:', err);
          this.cdr.detectChanges();
        },
      });
  }

  onTermsSearch(): void {
    const q = this.termsSearchText.toLowerCase();
    this.filteredTerms = q
      ? this.allTerms.filter((t) => t.termsAndCondition?.toLowerCase().includes(q))
      : [...this.allTerms];
    this.selectAllTermsChecked = false;
  }

  toggleSelectAllTerms(): void {
    this.filteredTerms.forEach((t) => {
      if (!t.alreadyAdded) t.selected = this.selectAllTermsChecked;
    });
  }

  onTermCheckChange(): void {
    const selectable = this.filteredTerms.filter((t) => !t.alreadyAdded);
    this.selectAllTermsChecked =
      selectable.length > 0 && selectable.every((t) => t.selected);
  }

  addSelectedTerms(): void {
    const toAdd = this.filteredTerms.filter((t) => t.selected && !t.alreadyAdded);
    if (toAdd.length === 0) return;

    this.selectedTerms = [
      ...this.selectedTerms,
      ...toAdd.map((t) => ({
        id: t.id,
        termsAndCondition: t.termsAndCondition,
        selected: false,
      })),
    ];

    const selectedIds = new Set(this.selectedTerms.map((s) => s.id));
    this.allTerms = this.allTerms.map((t) => ({
      ...t,
      selected: false,
      alreadyAdded: selectedIds.has(t.id),
    }));
    this.filteredTerms = this.allTerms.filter((t) =>
      this.termsSearchText
        ? t.termsAndCondition?.toLowerCase().includes(this.termsSearchText.toLowerCase())
        : true
    );

    this.closeTermsModal();
  }

  removeSelectedTerm(index: number): void {
    this.selectedTerms = this.selectedTerms.filter((_, i) => i !== index);

    const selectedIds = new Set(this.selectedTerms.map((s) => s.id));
    this.allTerms = this.allTerms.map((t) => ({
      ...t,
      alreadyAdded: selectedIds.has(t.id),
    }));

    this.cdr.detectChanges();
  }

  openTermsManagementModal(): void {
    this.showTermsModal = false;
    this.showTermsManagementModal = true;
  }

  onTermsManagementClosed(): void {
    this.showTermsManagementModal = false;
    this.termsLoaded = false;
    this.showTermsModal = true;
    this.loadAllTerms();
  }

  get selectedMainCategoryId(): number {
    const val = this.entryForm.get('mainCategory')?.value;
    return parseInt(val, 10) || 0;
  }

  public getScaleName(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScale`;
    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.scaleOptions = res.result.map((s: any) => ({
            value: s.id,
            label: s.scaleName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load scale options:', err),
    });
  }

  // ─── Payload ───────────────────────────────────────────────────────────────
  private buildPayload(isEdit: boolean): any | null {
    const f = this.entryForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === f.projectName);
    const site = this.originalSites.find((s) => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find(
      (s) => s.subcontractorName === f.subContractorName
    );

    if (!project || !site || !sub) {
      this.showAlert('Please select Project, Site, and Sub-Contractor.');
      return null;
    }

    const masId = isEdit ? (this.updateId ?? 0) : 0;
    const mainCategoryId = parseInt(f.mainCategory, 10) || 0;
    const mainCategoryName =
      this.originalMainCategories.find((c) => c.id === mainCategoryId)?.mainCategoryName || '';

    const termandCondition =
      this.selectedTerms.length > 0
        ? this.selectedTerms.map((t) => t.id).join(',')
        : '';

    return {
      id: masId,
      entryNo: f.entryNo || '',
      entryDate: f.date,
      projectId: project.id,
      siteId: site.id,
      subcontractorId: sub.id,
      subContracRateFixingMainCategoryID: mainCategoryId,
      roundOff: this.manualRoundOff,
      workAmount: this.workAmt,
      netAmount: this.netAmt,
      rateFixtype: 1,
      referRateFixId: 0,
      referRateFixCompAmount: 0,
      remarks: f.remarks || '',
      termandCondition: termandCondition,
      createdBy: isEdit ? this.editCreatedBy : this.authService.getUserId?.() || 1,
      createdDt: isEdit ? this.editCreatedDt : new Date().toISOString(),
      verifyBy: 0,
      verifyStatus: 'N',
      verifyDt: null,
      approvedBy: 0,
      approveStatus: 'N',
      approveDt: null,
      active: 'Y',
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      mainCategoryName: mainCategoryName,
      createdName: '',
      verifiedName: '',
      approvedName: '',
      status: '',
      activeStatus: 'Y',
      subContractStageWiseRateFixingSubItemDets: this.buildingRows.map((r: any) => ({
        id: isEdit ? (r._serverId || 0) : 0,
        subContractStageWiseRateFixingID: masId,
        seqNo: r.seqNo,
        itemDescription: r.buildingDescription,
        scaleID: this.scaleOptions.find((opt) => opt.label === r.unit)?.value ?? 0,
        qty: r.qty,
        rate: r.rate,
        amount: r.amount,
        scaleName: r.unit,
      })),
      // FIX 2: Send the user-selected date (r.date) as createdDt for each stage row
      subContractStageWiseRateFixingLevel3ItemDets: this.paymentStageRows.map((r: any) => ({
        id: isEdit ? (r._serverId || 0) : 0,
        subContractStageWiseRateFixingID: masId,
        subContractPaymentStageID: r.stageId ?? 0,
        percentageValue: r.percent,
        amount: r.amt,
        preBilled: 0,
        referDetId: 0,
        createdDt: r.date || this.getCurrentDate(),   // ← user-selected date
      })),
    };
  }

  // ─── Save ─────────────────────────────────────────────────────────────────

  onSave(): void {
    this.entryForm.markAllAsTouched();
    if (this.entryForm.invalid) {
      this.showFieldValidationErrors();
      this.activeTab = 0;
      this.showAlert('Please fill all required header fields.');
      return;
    }

    if (this.buildingRows.length === 0) {
      this.activeTab = 0;
      this.showAlert('Please add at least one Building Description row before proceeding.');
      return;
    }

    // ✅ Always clear first, then re-evaluate
    this.buildingDescriptionErrors = new Set();
    const emptyDescRows = this.buildingRows.filter((r) => !(r.buildingDescription || '').trim());
    if (emptyDescRows.length > 0) {
      this.activeTab = 0;
      this.buildingDescriptionErrors = new Set(emptyDescRows.map((r) => r.id));
      this.cdr.detectChanges();
      this.showAlert('Please fill Building Description for all rows.');
      return;
    }

    if (this.buildingRows.some((r) => !(r.qty > 0) || !r.unit || !(r.rate > 0))) {
      this.activeTab = 0;
      this.showAlert('Please fill Qty, Unit, and Rate for all rows.');
      return;
    }

    if (this.paymentStageRows.length === 0) {
      this.activeTab = 1;
      this.showAlert('Please add at least one Payment Stage row.');
      return;
    }

    // ✅ Same fix for percent errors — clear before re-check
    this.percentValidationErrors = new Set();
    if (this.paymentStageRows.some((r) => r.percent === 0)) {
      this.activeTab = 1;
      this.percentValidationErrors = new Set(
        this.paymentStageRows.filter((r) => r.percent === 0).map((r) => r.id)
      );
      this.cdr.detectChanges();
      this.showAlert('Please fill % for all Payment Stage rows.');
      return;
    }

    if (Math.abs(this.totalPaymentPercent - 100) > 0.01) {
      this.activeTab = 1;
      this.showAlert(`Payment Stage % total must equal 100%. Current total: ${this.totalPaymentPercent.toFixed(2)}%`);
      return;
    }

    const payload = this.buildPayload(false);
    if (!payload) return;

    this.isLoading = true;
    this.http
      .post<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/AddSubcontractorStageWiseRateFixing`,
        payload
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || 'Stage wise rate fixing saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/subcontractor-stage-wise-rate-fixing-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/subcontractor-stage-wise-rate-fixing-list',
            });
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          this.showAlert(err?.error?.message || 'Failed to save. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Update ────────────────────────────────────────────────────────────────
  onUpdate(): void {
    if (!this.updateId) { this.showAlert('Update ID is missing.'); return; }

    this.entryForm.markAllAsTouched();
    if (this.entryForm.invalid) {
      this.showFieldValidationErrors();
      this.activeTab = 0;
      this.showAlert('Please fill all required fields.');
      return;
    }

    if (this.buildingRows.length === 0) {
      this.activeTab = 0;
      this.showAlert('Building Description table is empty.');
      return;
    }

    // ✅ Clear stale errors, then re-validate descriptions
    this.buildingDescriptionErrors = new Set();
    const emptyDescRows = this.buildingRows.filter((r) => !(r.buildingDescription || '').trim());
    if (emptyDescRows.length > 0) {
      this.activeTab = 0;
      this.buildingDescriptionErrors = new Set(emptyDescRows.map((r) => r.id));
      this.cdr.detectChanges();
      this.showAlert('Please fill Building Description for all rows.');
      return;
    }

    // ✅ Validate qty, unit, rate
    if (this.buildingRows.some((r) => !(r.qty > 0) || !r.unit || !(r.rate > 0))) {
      this.activeTab = 0;
      this.showAlert('Please fill Qty, Unit, and Rate for all rows.');
      return;
    }

    if (this.paymentStageRows.length === 0) {
      this.activeTab = 1;
      this.showAlert('Payment Stage table is empty.');
      return;
    }

    // ✅ Clear stale percent errors, then re-validate
    this.percentValidationErrors = new Set();
    if (this.paymentStageRows.some((r) => r.percent === 0)) {
      this.activeTab = 1;
      this.percentValidationErrors = new Set(
        this.paymentStageRows.filter((r) => r.percent === 0).map((r) => r.id)
      );
      this.cdr.detectChanges();
      this.showAlert('Please fill % for all Payment Stage rows.');
      return;
    }

    if (Math.abs(this.totalPaymentPercent - 100) > 0.01) {
      this.activeTab = 1;
      this.showAlert(`Payment Stage % total must equal 100%. Current: ${this.totalPaymentPercent.toFixed(2)}%`);
      return;
    }

    const payload = this.buildPayload(true);
    if (!payload) return;

    this.isLoading = true;
    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/UpdateSubcontractorStageWiseRateFixing?id=${this.updateId}`,
        payload
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || 'Stage wise rate fixing updated successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.navigateBack(),
              autoHideDuration: 2000,
              autoRedirectUrl: this.resolveRedirectUrl(),
            });
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          this.showAlert(err?.error?.message || 'Failed to update. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Edit/View ─────────────────────────────────────────────────────────────

  loadEditData(id: number): void {
    this.isLoading = true;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetSubcontractorStageWiseRateFixingById?id=${id}`
      )
      .subscribe({
        next: (res) => {
          const data = res?.result || res;
          if (!data) {
            this.isLoading = false;
            this.showAlert('Failed to load record. Please try again.');
            return;
          }
          this.populateForm(data);
        },
        error: (err) => {
          this.isLoading = false;
          this.showAlert('Failed to load record. Please try again.');
          console.error(err);
          this.cdr.detectChanges();
        },
      });
  }

  onVerify(): void {
    if (!this.updateId) { this.showAlert('Record ID is missing.'); return; }

    const payload = this.buildPayload(true);
    if (!payload) return;

    payload.verifyBy = this.authService.getUserId?.() || 1;
    payload.verifyStatus = 'Y';
    payload.verifyDt = new Date().toISOString();

    this.isLoading = true;
    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/UpdateSubcontractorStageWiseRateFixing?id=${this.updateId}`,
        payload
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || 'Record verified successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.navigateBack(),
              autoHideDuration: 2000,
              autoRedirectUrl: this.resolveRedirectUrl(),
            });
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          this.showAlert(err?.error?.message || 'Failed to verify. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Validation ────────────────────────────────────────────────────────────

  private showFieldValidationErrors(): void {
    const controls = this.entryForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    Object.keys(controls).forEach((key) => {
      const ctrl = controls[key];
      if (ctrl.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = 'Required';
      }
    });
    this.cdr.detectChanges();
  }

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────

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

  // ─── Clear / Exit ──────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const entryNo = this.entryForm.get('entryNo')?.value;
    this.entryForm.reset({
      entryNo,
      date: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      mainCategory: '',
      subContractorName: '',
      remarks: '',
      termsCondition: '',
      preparedBy: 'Admin One',
    });

    this.buildingRows = [];
    this.paymentStageRows = [];
    this.panelStages = [];
    this.newStageName = '';
    this.activeTab = 0;
    this.showClearConfirm = false;
    this.updateId = null;
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.manualRoundOff = 0;
    this.verifiedByName = '';
    this.approvedByName = '';
    this.percentValidationErrors = new Set();
    this.entryForm.markAsPristine();
    this.entryForm.markAsUntouched();
    this.tableInputsDisabled = false;
    this.buildingDescriptionErrors = new Set();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  private navigateBack(): void {
    this.router.navigate([this.resolveRedirectUrl()]);
  }

  private resolveRedirectUrl(): string {
    const pageRouteMap: Record<string, string> = {
      'subcontractor-stage-wise-rate-fixing-list': '/subcontractor-stage-wise-rate-fixing-list',
      'subcontractor-stage-wise-verification-pending': '/subcontractor-stage-wise-verification-pending',
      'subcontractor-stage-wise-approval-list': '/subcontractor-stage-wise-approval-list',
    };
    return pageRouteMap[this.fromPage] ?? '/subcontractor-stage-wise-rate-fixing-list';
  }

  onExit(): void { this.navigateBack(); }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }
}
