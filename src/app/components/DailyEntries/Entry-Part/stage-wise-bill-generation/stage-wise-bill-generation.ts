import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormControl,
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
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { NumericDirective } from '../../../../directives/numeric.directive';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface PaymentStageRow {
  id: number;
  stageRateFixLevel3DetId: number;
  subcontPayStageId: number;
  paymentStage: string;
  stagePercent: number;
  amt: number;
  prevPercent: number;
  balStagePercent: number;
  currentPercent: number;
  releaseAmt: number;
  remarks: string;
  currentPercentError: string;
}

let stageRowCounter = 1;

@Component({
  selector: 'app-subcontractor-stage-bill-generation',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './stage-wise-bill-generation.html',
})
export class StageWiseBillGeneration implements OnInit {

  activeTab = 0;
  tabs = [
    { id: 0, label: 'Bill Details', icon: 'fa-file-invoice' },
    { id: 1, label: 'Bill & Deductions', icon: 'fa-calculator' },
  ];

  billForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  isVerifyMode = false;
  isApproveMode = false;

  isHeaderLocked = false;
  private fromPage = '';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Stage Bill Generation',
    redirectURL: '/subcontractor-stage-bill-generation-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  rateFixingOptions: { value: string; label: string }[] = [];

  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];
  // value stored in form = string id, label = rateFixNo text
  private originalRateFixings: { id: number; rateFixNo: string }[] = [];

  // ─── Add/Less ──────────────────────────────────────────────────────────────
  private masterAddLessList: { id: number; addLessName: string; addLessType: '+' | '-' }[] = [];
  addLessItems: {
    addLessId?: number;
    addLessName: string;
    addLessType: '+' | '-';
    percentValue: number;
    controlName: string;
    displayValue?: string;
  }[] = [];

  // ─── Payment Stage Table ───────────────────────────────────────────────────
  paymentStageRows: PaymentStageRow[] = [];

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

  // ─── Edit audit ────────────────────────────────────────────────────────────
  private updateId: number | null = null;
  private editCreatedBy = 0;
  private editCreatedDt = '';
  private editVerifyStatus = 'N';
  private editApproveStatus = 'N';
  private editVerifyBy = 0;
  private editApprovedBy = 0;
  private editVerifyDt = '';
  private editApproveDt = '';
  private editAddLessIds: { id: number; addLessId: number; billMasId: number }[] = [];

  // ─── Computed getters ──────────────────────────────────────────────────────

  /** True for any mode where the user cannot edit: view, verify, approve */
  get isReadOnly(): boolean {
    return this.isViewMode;
  }

  get billAmt(): number {
    return parseFloat(
      this.paymentStageRows.reduce((sum, r) => sum + Number(r.releaseAmt || 0), 0).toFixed(2)
    );
  }

  get totalAddLessAmount(): number {
    return this.addLessItems.reduce((sum, item) => sum + this.getAddLessAmount(item), 0);
  }

  get balAmt(): number {
    const f = this.billForm.getRawValue();
    const matDebit = parseFloat(f.materialDebitAmt) || 0;
    const credit = parseFloat(f.creditAmt) || 0;
    const debit = parseFloat(f.debitAmt) || 0;
    return parseFloat(
      (this.billAmt - matDebit + credit - debit + this.totalAddLessAmount).toFixed(2)
    );
  }

  get roundOff(): number {
    return parseFloat(this.billForm?.get('roundOff')?.value || '0') || 0;
  }

  get netBillAmt(): number {
    return parseFloat((this.balAmt + this.roundOff).toFixed(2));
  }

  get netPayAmt(): number {
    const advance = parseFloat(this.billForm.get('advanceDeductionAmt')?.value || '0') || 0;
    return parseFloat((this.netBillAmt - advance).toFixed(2));
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private navigationHistory: NavigationHistoryService,
  ) { }

  ngOnInit(): void {
    this.initializeAddLessFromFallback();
    this.initializeForm();
    this.loadProjects();
    this.loadMasterAddLess();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;
      const id = Number(
        snap['id'] || params['id'] || state?.id || state?.data?.id || 0
      );

      const mode = (
        snap['mode'] || params['mode'] || state?.mode || ''
      ).toLowerCase().trim();

      this.fromPage = snap['fromPage'] || params['fromPage'] || state?.fromPage || state?.from || '';

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      const shouldLoad = this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode;
      if (shouldLoad && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateEntryNo();
      }
      this.cdr.detectChanges();
    });
  }

  // ─── Form Init ─────────────────────────────────────────────────────────────

  private initializeAddLessFromFallback(): void {
    this.addLessItems = [
      { addLessId: 1, addLessName: 'RETENTION', addLessType: '-', percentValue: 0, controlName: 'retention', displayValue: '0.00' },
      { addLessId: 2, addLessName: 'TDS', addLessType: '-', percentValue: 0, controlName: 'tds', displayValue: '0.00' },
      { addLessId: 3, addLessName: 'SGST', addLessType: '+', percentValue: 0, controlName: 'sgst', displayValue: '0.00' },
      { addLessId: 4, addLessName: 'CGST', addLessType: '+', percentValue: 0, controlName: 'cgst', displayValue: '0.00' },
      { addLessId: 5, addLessName: 'IGST', addLessType: '+', percentValue: 0, controlName: 'igst', displayValue: '0.00' },
    ];
  }

  private getRedirectUrl(): string {
    const fromPageMap: Record<string, string> = {
      'subcontractor-stage-bill-generation-list': '/subcontractor-stage-bill-generation-list',
      'subcontractor-stage-bill-verification-pending': '/subcontractor-stage-bill-verification-pending',
      'subcontractor-stage-bill-approval-pending': '/subcontractor-stage-bill-approval-pending',
      'subcontractor-stage-bill-approval-list': '/subcontractor-stage-bill-approval-list',
      'subcontractor-stage-wise-approval-list': '/subcontractor-stage-wise-approval-list',
    };
    return fromPageMap[this.fromPage] || '/subcontractor-stage-bill-generation-list';
  }

  initializeForm(): void {
    const addLessGroup = this.addLessItems.reduce((g, item) => {
      g[item.controlName] = this.fb.control('0.00');
      return g;
    }, {} as any);

    this.billForm = this.fb.group({
      entryNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      billNo: [''],
      dateFrom: [this.getCurrentDate(), Validators.required],
      dateTo: [this.getCurrentDate(), Validators.required],
      rateFixingNo: ['', Validators.required],
      // Tab 2
      addLess: this.fb.group(addLessGroup),
      materialDebitAmt: ['0.00'],
      materialDebitRemarks: [''],
      creditAmt: ['0.00'],
      creditRemarks: [''],
      debitAmt: ['0.00'],
      debitRemarks: [''],
      toBeDeductionAdvance: [{ value: '0.00', disabled: true }],
      advanceDeductionAmt: [{ value: '0.00', disabled: true }],
      roundOff: ['0.00'],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });
  }

  // ─── API Loaders ───────────────────────────────────────────────────────────

  generateEntryNo(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=WorkNo&tableName=SubContractorWorkQtyStageWiseBillMas&formName=SubContractorStageWiseBillMas`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.billForm.patchValue({ entryNo: res.entryAutoNo });
        } else {
          // Fallback
          const yr = new Date().getFullYear();
          const num = Math.floor(10000 + Math.random() * 90000);
          this.billForm.patchValue({
            entryNo: `SCB/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/${String(num).padStart(5, '0')}`,
          });
        }
        this.cdr.detectChanges();
      },
      error: () => {
        const yr = new Date().getFullYear();
        const num = Math.floor(10000 + Math.random() * 90000);
        this.billForm.patchValue({
          entryNo: `SCB/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/${String(num).padStart(5, '0')}`,
        });
        this.cdr.detectChanges();
      },
    });
  }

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
          id: s.id, subcontractorName: s.subcontractorName,
        }));
        this.subContractorOptions = this.originalSubContractors.map((s) => ({
          value: s.subcontractorName, label: s.subcontractorName,
        }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load subcontractors:', err); callback?.(); },
    });
  }

  loadRateFixingOptions(projectId: number, siteId: number, subcontractorId: number, callback?: () => void): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetSubcontractorRateFixNoDd?projectId=${projectId}&siteId=${siteId}&subcontractorId=${subcontractorId}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalRateFixings = res.result.map((r: any) => ({ id: r.id, rateFixNo: r.rateFixNo }));
          // Store numeric id as value so resolution is always reliable
          this.rateFixingOptions = this.originalRateFixings.map((r) => ({
            value: String(r.id),
            label: r.rateFixNo,
          }));
        } else {
          this.originalRateFixings = [];
          this.rateFixingOptions = [];
        }
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('Failed to load rate fixing options:', err);
        this.originalRateFixings = [];
        this.rateFixingOptions = [];
        this.cdr.detectChanges();
        callback?.();
      },
    });
  }

  loadMasterAddLess(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAddLess`).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length) {
          this.masterAddLessList = res.result
            .filter((item: any) => (item.addLessName || '').trim().toUpperCase() !== 'GST HOLD')
            .map((item: any) => ({
              id: item.id,
              addLessName: (item.addLessName || '').trim(),
              addLessType: item.addLessType as '+' | '-',
            }));

          this.addLessItems = this.masterAddLessList.map((item) => {
            const controlName = item.addLessName.toLowerCase().replace(/\s+/g, '');
            return {
              addLessId: item.id,
              addLessName: item.addLessName,
              addLessType: item.addLessType,
              percentValue: 0,
              controlName,
              displayValue: '0.00',
            };
          });

          const addLessGroup = this.addLessItems.reduce((g, item) => {
            g[item.controlName] = this.fb.control('0.00');
            return g;
          }, {} as any);
          this.billForm.setControl('addLess', this.fb.group(addLessGroup));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load AddLess:', err),
    });
  }

  // ─── Change Handlers ───────────────────────────────────────────────────────

  onProjectChange(projectName: string): void {
    this.billForm.patchValue({ siteName: '', subContractorName: '', rateFixingNo: '' });
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.rateFixingOptions = [];
    this.originalSites = [];
    this.originalSubContractors = [];
    this.originalRateFixings = [];
    this.paymentStageRows = [];
    this.isHeaderLocked = false;
    this.enableHeaderFields();

    const project = this.originalProjects.find((p) => p.projectName === projectName);
    if (!project) return;
    this.loadSites(project.id);
    this.loadSubContractors(project.id);
  }

  onSiteChange(siteName: string): void {
    this.clearFieldError('siteName');
    this.billForm.patchValue({ rateFixingNo: '' });
    this.rateFixingOptions = [];
    this.originalRateFixings = [];
    this.tryLoadRateFixing();
  }

  onSubcontractorChange(name: string): void {
    this.clearFieldError('subContractorName');
    this.billForm.patchValue({ rateFixingNo: '' });
    this.rateFixingOptions = [];
    this.originalRateFixings = [];

    const project = this.originalProjects.find(
      (p) => p.projectName === this.billForm.getRawValue().projectName
    );
    const sub = this.originalSubContractors.find((s) => s.subcontractorName === name);
    if (!sub || !project) return;

    // Load advance amount
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetSubContractorAdvanceAmount?subcontractorId=${sub.id}&projectId=${project.id}`
    ).subscribe({
      next: (res) => {
        let advAmt = 0;
        if (res?.success && res.result) {
          advAmt = Math.abs(Number(res.result.AdvanceAmount || 0));
        }
        this.billForm.patchValue(
          { toBeDeductionAdvance: advAmt.toFixed(2) },
          { emitEvent: false }
        );
        const advCtrl = this.billForm.get('advanceDeductionAmt');
        if (advAmt === 0) {
          advCtrl?.disable();
          advCtrl?.setValue('0.00', { emitEvent: false });
        } else {
          advCtrl?.enable();
          advCtrl?.setValue('0.00', { emitEvent: false });
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.billForm.patchValue({ toBeDeductionAdvance: '0.00' }, { emitEvent: false });
        const advCtrl = this.billForm.get('advanceDeductionAmt');
        advCtrl?.disable();
        advCtrl?.setValue('0.00', { emitEvent: false });
      },
    });

    // Try loading rate fixing now that subcontractor is selected
    this.tryLoadRateFixing();

    // Load auto bill no once project + subcontractor are both known
    this.loadBillNo(project.id, sub.id);
  }

  private loadBillNo(projectId: number, subContractorId: number): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetBillNo?fieldName=billNo&tableName=View_SubContractorWorkNMRBill&projectId=${projectId}&subContractorId=${subContractorId}`
    ).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result) && res.result.length > 0) {
          const billNo = res.result[0].EntryAutoNo || '';
          this.billForm.patchValue({ billNo }, { emitEvent: false });
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load Bill No:', err),
    });
  }

  /**
   * Load rate fixing dropdown only when project, site, and subcontractor are all selected.
   */
  private tryLoadRateFixing(): void {
    const f = this.billForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === f.projectName);
    const site = this.originalSites.find((s) => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find((s) => s.subcontractorName === f.subContractorName);
    if (project && site && sub) {
      this.loadRateFixingOptions(project.id, site.id, sub.id);
    }
  }

  // ─── Submit (Fetch Payment Stage) ─────────────────────────────────────────

  onSubmitFetchBill(): void {
    if (!this.validateHeaderForm()) return;

    const f = this.billForm.getRawValue();
    if (new Date(f.dateFrom) > new Date(f.dateTo)) {
      this.showAlert('Work Done Date From cannot be greater than Date To.');
      return;
    }

    // rateFixingNo stores the numeric id as a string (the dropdown value)
    const rateFixing = this.originalRateFixings.find((r) => String(r.id) === String(f.rateFixingNo));
    if (!rateFixing) {
      this.showAlert('Please select a valid Rate Fixing No.');
      return;
    }

    const project = this.originalProjects.find((p) => p.projectName === f.projectName);
    const site = this.originalSites.find((s) => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find((s) => s.subcontractorName === f.subContractorName);

    if (!project || !site || !sub) {
      this.showAlert('Please select Project, Site, and Sub-Contractor.');
      return;
    }

    this.isLoading = true;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetOnSubmitLoad?id=${rateFixing.id}&projectId=${project.id}&siteId=${site.id}&subcontractorId=${sub.id}`
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success && Array.isArray(res.result) && res.result.length > 0) {
          this.paymentStageRows = res.result.map((r: any) => ({
            id: stageRowCounter++,
            stageRateFixLevel3DetId: r.StageRateFixLevel3Detid || 0,
            subcontPayStageId: r.SubcontPayStageId || 0,
            paymentStage: r.SubcontPayStageName || '',
            stagePercent: Number(r.StagePercentage) || 0,
            amt: Number(r.StageAmount) || 0,
            prevPercent: Number(r.PreReleasedPercentage) || 0,
            balStagePercent: Number(r.BalStagePercentage) || 0,
            currentPercent: Number(r.CurrentPercentage) || 0,
            releaseAmt: Number(r.CurrentAmount) || 0,
            remarks: r.Remrks || '',
            currentPercentError: '',
          }));
          this.isHeaderLocked = true;
          this.disableHeaderFields();
        } else {
          // Empty result — alert user, keep header unlocked so they can change selection
          this.paymentStageRows = [];
          this.showAlert('No payment stage data found for the selected Rate Fixing No. Please try a different selection.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Failed to load payment stage data:', err);
        this.showAlert('Failed to load payment stage data. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Payment Stage Current % ───────────────────────────────────────────────

  onCurrentPercentKeydown(event: KeyboardEvent): void {
    const allowed = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);
    if (allowed.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    const input = event.target as HTMLInputElement;
    if (event.key === '.' && !input.value.includes('.')) return;
    event.preventDefault();
  }

  onCurrentPercentInput(event: any, row: PaymentStageRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    // Stop user immediately if exceeds balStagePercent during typing
    const entered = parseFloat(val) || 0;
    if (entered > row.balStagePercent) {
      input.value = String(row.balStagePercent); // clamp to max
      row.currentPercentError = `Cannot exceed Bal Stage % (${row.balStagePercent.toFixed(2)}%)`;
      this.showAlert(`Current % cannot exceed Bal Stage % (${row.balStagePercent.toFixed(2)}%)`);
      return;
    }

    row.currentPercentError = '';
    input.value = val; // only update DOM
  }

  onCurrentPercentBlur(event: any, row: PaymentStageRow): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    row.currentPercent = val;
    row.currentPercentError = '';
    row.releaseAmt = parseFloat(((val / 100) * row.amt).toFixed(2));
    this.cdr.detectChanges();
  }

  onCurrentPercentFocus(event: any, row: PaymentStageRow): void {
    const input = event.target as HTMLInputElement;
    if (row.currentPercent === 0) {
      input.value = '';
    } else {
      input.value = String(row.currentPercent); // show raw number without .00 on focus
      setTimeout(() => input.select(), 0);
    }
  }

  // ─── Add/Less ──────────────────────────────────────────────────────────────

  getAddLessControl(controlName: string): FormControl {
    return this.billForm.get(`addLess.${controlName}`) as FormControl;
  }

  getAddLessAmount(item: { addLessType: '+' | '-'; controlName: string }): number {
    const pct = Number(this.getAddLessControl(item.controlName)?.value) || 0;
    return item.addLessType === '+' ? (this.billAmt * pct) / 100 : -((this.billAmt * pct) / 100);
  }

  getTotalAddLessAmount(): number {
    return this.addLessItems.reduce((sum, item) => sum + this.getAddLessAmount(item), 0);
  }

  onPercentageFocus(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const ctrl = this.getAddLessControl(item.controlName);
    const val = parseFloat(ctrl.value) || 0;
    if (val === 0) ctrl.setValue('', { emitEvent: false });
    setTimeout(() => input.select(), 0);
  }

  onPercentageInput(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    let n = parseFloat(val);
    if (isNaN(n)) n = 0;
    if (n > 100) n = 100;
    item.displayValue = n.toString();
    item.percentValue = n;
    input.value = item.displayValue;
    this.getAddLessControl(item.controlName)?.setValue(n, { emitEvent: false });
    this.cdr.detectChanges();
  }

  onPercentageBlur(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value);
    item.percentValue = isNaN(val) ? 0 : val;
    item.displayValue = item.percentValue.toFixed(2);
    input.value = item.displayValue;
    // Store as formatted string so the input always shows 0.00 not 0
    this.getAddLessControl(item.controlName)?.setValue(item.displayValue, { emitEvent: false });
    this.cdr.detectChanges();
  }

  // ─── Numeric Helpers ───────────────────────────────────────────────────────

  blockNonNumeric(event: KeyboardEvent, allowDecimal = false): void {
    const input = event.target as HTMLInputElement;
    if (event.key === '-') { event.preventDefault(); return; }
    const ok = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);
    if (ok.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (allowDecimal && event.key === '.' && !input.value.includes('.')) return;
    event.preventDefault();
  }

  onRoundOffKeydown(event: KeyboardEvent): void {
    const input = event.target as HTMLInputElement;
    const allowed = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);
    if (allowed.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (event.key === '.' && !input.value.includes('.')) return;
    if (event.key === '-' && input.selectionStart === 0 && !input.value.includes('-')) return;
    event.preventDefault();
  }

  onRoundOffInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.\-]/g, '');
    // Keep minus only at start
    if (val.indexOf('-') > 0) val = val.replace(/-/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    this.billForm.get('roundOff')?.setValue(val, { emitEvent: false });
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    input.value = val.toFixed(2);
    this.billForm.get('roundOff')?.setValue(val.toFixed(2), { emitEvent: false });
    this.cdr.detectChanges();
  }

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    input.value = val === 0 ? '' : String(val);
    setTimeout(() => input.select(), 0);
  }

  onNumericFocus(event: any, ctrl: string): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billForm.get(ctrl)?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onNumericInput(event: any, ctrl: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    input.value = val;
    this.billForm.get(ctrl)?.setValue(val, { emitEvent: false });
    this.cdr.detectChanges();
  }

  onNumericBlur(event: any, ctrl: string): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billForm.get(ctrl)?.value || '0') || 0;
    input.value = val.toFixed(2);
    this.billForm.get(ctrl)?.setValue(val.toFixed(2), { emitEvent: false });
    this.cdr.detectChanges();
  }

  onAdvanceDeductionInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    input.value = val;
    const entered = parseFloat(val) || 0;
    const ceiling = parseFloat(this.billForm.get('toBeDeductionAdvance')?.value || '0') || 0;
    if (entered > ceiling) {
      this.showAlert(`Advance Deduction cannot exceed ₹${this.formatIndian(ceiling)}`);
    }
    this.billForm.get('advanceDeductionAmt')?.setValue(val, { emitEvent: false });
    this.cdr.detectChanges();
  }

  onAdvanceDeductionBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let entered = parseFloat(input.value) || 0;
    const ceiling = parseFloat(this.billForm.get('toBeDeductionAdvance')?.value || '0') || 0;
    if (entered > ceiling) entered = 0;
    input.value = entered.toFixed(2);
    this.billForm.get('advanceDeductionAmt')?.setValue(entered.toFixed(2), { emitEvent: false });
    this.cdr.detectChanges();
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

  // ─── Disable Helpers ───────────────────────────────────────────────────────

  private disableHeaderFields(): void {
    ['projectName', 'siteName', 'subContractorName', 'dateFrom', 'dateTo', 'rateFixingNo']
      .forEach((f) => this.billForm.get(f)?.disable());
    this.cdr.detectChanges();
  }

  private enableHeaderFields(): void {
    ['projectName', 'siteName', 'subContractorName', 'dateFrom', 'dateTo', 'rateFixingNo']
      .forEach((f) => this.billForm.get(f)?.enable());
    this.cdr.detectChanges();
  }

  private disableAllFields(): void {
    Object.keys(this.billForm.controls).forEach((k) => this.billForm.get(k)?.disable());
    const addLessGroup = this.billForm.get('addLess');
    if (addLessGroup) {
      Object.keys((addLessGroup as any).controls || {}).forEach((k) => addLessGroup.get(k)?.disable());
    }
    this.cdr.detectChanges();
  }

  // ─── Tab Navigation ────────────────────────────────────────────────────────

  selectTab(i: number): void { this.activeTab = i; }

  goToNextTab(): void {
    if (!this.validateHeaderForm()) { this.showAlert('Please fill all required fields!'); return; }
    if (this.paymentStageRows.length === 0) {
      this.showAlert('Please click Submit to load payment stage data before proceeding.');
      return;
    }
    if (this.activeTab < this.tabs.length - 1) this.activeTab++;
  }

  goToPreviousTab(): void { if (this.activeTab > 0) this.activeTab--; }

  // ─── Edit/View ─────────────────────────────────────────────────────────────

  loadEditData(id: number): void {

    const checkEdit = (
      this.isApproveMode ||
      this.isViewMode ||
      this.fromPage === "subcontractor-stage-bill-approval-list"
    ) ? 'false' : 'true';

    this.isLoading = true;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetSubcontractorWorkQtyStageWiseBillById?id=${id}&CheckEdit=${checkEdit}`
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success && res.result) {
          this.populateForm(res.result);
        } else {
          this.showAlert('Failed to load record data.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Failed to load edit data:', err);
        this.showAlert('Failed to load record. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  private populateForm(data: any): void {
    this.editCreatedBy = data.createdBy || 0;
    this.editCreatedDt = data.createdDt || new Date().toISOString();
    this.editVerifyStatus = data.verifyStatus || 'N';
    this.editApproveStatus = data.approveStatus || 'N';
    this.editVerifyBy = data.verifyBy || 0;
    this.editApprovedBy = data.approvedBy || 0;
    this.editVerifyDt = data.verifyDt || new Date().toISOString();
    this.editApproveDt = data.approveDt || new Date().toISOString();

    // Store add/less IDs for update payload
    if (Array.isArray(data.subContractorWorkQtyStageWiseBillAddLessS)) {
      this.editAddLessIds = data.subContractorWorkQtyStageWiseBillAddLessS.map((a: any) => ({
        id: a.id || 0,
        addLessId: a.addLessId || 0,
        billMasId: a.subContractorWorkQtyStageBillMasId || 0,
      }));
    }

    const projectId = data.projectId || 0;

    this.loadSites(projectId, () => {
      this.billForm.patchValue({ siteName: data.siteName || '' });
      this.cdr.detectChanges();
    });

    this.loadSubContractors(projectId, () => {
      this.billForm.patchValue({ subContractorName: data.subContractorName || '' });

      const siteId = this.originalSites.find((s) => s.siteName === data.siteName)?.id || data.siteId || 0;
      const subId = this.originalSubContractors.find((s) => s.subcontractorName === data.subContractorName)?.id || data.subContractorId || 0;

      this.loadRateFixingOptions(projectId, siteId, subId, () => {
        // rateFixingNo control stores the id as a string
        const rateFixId = data.subContractStageWiseRateFixingMasId || data.rateFixId || 0;
        this.billForm.patchValue({ rateFixingNo: rateFixId ? String(rateFixId) : '' });
        this.cdr.detectChanges();
      });
    });

    this.billForm.patchValue({
      entryNo: (data.workNo || '').trim(),
      entryDate: this.fmtDate(data.workDate),
      projectName: data.projectName || '',
      billNo: data.billNo || '',
      dateFrom: this.fmtDate(data.fromWorkDate),
      dateTo: this.fmtDate(data.toWorkDate),
      materialDebitAmt: Number(data.materialDebitAmount || 0).toFixed(2),
      materialDebitRemarks: data.materialDebitRemarks || '',
      creditAmt: Number(data.creditAmount || 0).toFixed(2),
      creditRemarks: data.creditRemarks || '',
      debitAmt: Number(data.debitAmount || 0).toFixed(2),
      debitRemarks: data.debitRemarks || '',
      toBeDeductionAdvance: Number(data.advanceAmount || 0).toFixed(2),
      advanceDeductionAmt: Number(data.actualAdvanceAmount || 0).toFixed(2),
      roundOff: Number(data.roundOff || 0).toFixed(2),
      remarks: data.remarks || '',
      // preparedBy stays as authService value
    });

    // Payment stage rows
    if (Array.isArray(data.subContractorWorkQtyStageWiseBillDets)) {
      this.paymentStageRows = data.subContractorWorkQtyStageWiseBillDets.map((r: any) => ({
        id: stageRowCounter++,
        stageRateFixLevel3DetId: r.subcontractorRatefixingLevel3ItemDetid || 0,
        subcontPayStageId: r.subContractorPaymentStageId || 0,
        paymentStage: r.subContractorPaymentStageName || '',
        stagePercent: Number(r.stagePercent) || 0,
        amt: Number(r.stageAmount) || 0,
        prevPercent: Number(r.prevPercent) || 0,
        balStagePercent: Number(r.balStagePercent) || 0,
        currentPercent: Number(r.currentPercentage) || 0,
        releaseAmt: Number(r.currentAmount) || 0,
        remarks: r.remarks || '',
        currentPercentError: '',
      }));
    }

    // Populate add/less percentages
    const applyAddLess = () => {
      if (Array.isArray(data.subContractorWorkQtyStageWiseBillAddLessS) && this.masterAddLessList.length > 0) {
        const savedMap = new Map<number, any>();
        data.subContractorWorkQtyStageWiseBillAddLessS.forEach((a: any) => savedMap.set(a.addLessId, a));
        this.addLessItems.forEach((item) => {
          const saved = savedMap.get(item.addLessId ?? 0);
          if (saved) {
            item.percentValue = Number(saved.percentValue || 0);
            item.displayValue = item.percentValue.toFixed(2);
            this.getAddLessControl(item.controlName)?.setValue(item.percentValue, { emitEvent: false });
          }
        });
        this.cdr.detectChanges();
      }
    };

    if (this.masterAddLessList.length > 0) {
      applyAddLess();
    } else {
      const check = setInterval(() => {
        if (this.masterAddLessList.length > 0) {
          clearInterval(check);
          applyAddLess();
        }
      }, 100);
    }

    const advAmt = Number(data.advanceAmount || 0);
    const advCtrl = this.billForm.get('advanceDeductionAmt');
    if (advAmt === 0) {
      advCtrl?.disable();
    } else {
      advCtrl?.enable();
    }

    this.isHeaderLocked = true;

    if (this.isEditMode || this.isVerifyMode || this.isApproveMode) {
      this.disableHeaderFields();
    }

    if (this.isViewMode) {
      this.disableAllFields();
    }

    this.cdr.detectChanges();
  }

  private fmtDate(dateStr: string): string {
    if (!dateStr) return this.getCurrentDate();
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return this.getCurrentDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Payload ───────────────────────────────────────────────────────────────

  private buildPayload(isEdit: boolean): any | null {
    const f = this.billForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === f.projectName);
    const site = this.originalSites.find((s) => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find((s) => s.subcontractorName === f.subContractorName);
    const ratefix = this.originalRateFixings.find((r) => String(r.id) === String(f.rateFixingNo));

    if (!project || !site || !sub) {
      this.showAlert('Please select Project, Site, and Sub-Contractor.');
      return null;
    }

    const masId = isEdit ? (this.updateId ?? 0) : 0;

    return {
      id: masId,
      workNo: f.entryNo || '',
      workDate: f.entryDate || this.getCurrentDate(),
      projectId: project.id,
      siteId: site.id,
      subContractorId: sub.id,
      subContractStageWiseRateFixingMasId: ratefix?.id ?? 0,
      billNo: f.billNo || '',
      fromWorkDate: f.dateFrom,
      toWorkDate: f.dateTo,
      roundOff: this.roundOff,
      creditAmount: parseFloat(f.creditAmt) || 0,
      creditRemarks: f.creditRemarks || '',
      materialDebitAmount: parseFloat(f.materialDebitAmt) || 0,
      materialDebitRemarks: f.materialDebitRemarks || '',
      debitAmount: parseFloat(f.debitAmt) || 0,
      debitRemarks: f.debitRemarks || '',
      advanceAmount: parseFloat(f.toBeDeductionAdvance) || 0,
      actualAdvanceAmount: parseFloat(f.advanceDeductionAmt) || 0,
      balanceAmount: this.balAmt,
      billAmount: this.billAmt,
      netPayAmount: this.netPayAmt,
      totalAmount: this.netBillAmt,
      part5Amount: 0,
      partRateStatus: true,
      remarks: f.remarks || '',
      createdBy: isEdit ? this.editCreatedBy : (this.authService.getEmployeeId?.() || 0),
      createdDt: isEdit ? this.editCreatedDt : new Date().toISOString(),
      verifyBy: isEdit ? this.editVerifyBy : 0,
      verifyStatus: isEdit ? this.editVerifyStatus : 'N',
      verifyDt: isEdit ? this.editVerifyDt : new Date().toISOString(),
      approvedBy: isEdit ? this.editApprovedBy : 0,
      approveStatus: isEdit ? this.editApproveStatus : 'N',
      approveDt: isEdit ? this.editApproveDt : new Date().toISOString(),
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdName: f.preparedBy || '',
      verifiedName: '',
      approvedName: '',
      status: '',
      subContractorWorkQtyStageWiseBillDets: this.paymentStageRows
        .filter((r) => r.currentPercent > 0)
        .map((r) => ({
          id: 0,
          subContractorWorkQtyStageBillMasId: masId,
          siteId: site.id,
          subContractorPaymentStageId: r.subcontPayStageId,
          currentPercentage: r.currentPercent,
          currentAmount: r.releaseAmt,
          subcontractorRatefixingLevel3ItemDetid: r.stageRateFixLevel3DetId,
          siteName: site.siteName ?? f.siteName,
          subContractorPaymentStageName: r.paymentStage,
        })),
      subContractorWorkQtyStageWiseBillAddLessS: this.addLessItems
        .filter((item) => (Number(this.getAddLessControl(item.controlName)?.value) || 0) !== 0)
        .map((item) => {
          const editEntry = this.editAddLessIds.find((e) => e.addLessId === (item.addLessId ?? 0));
          return {
            id: editEntry?.id ?? 0,
            subContractorWorkQtyStageBillMasId: editEntry?.billMasId ?? masId,
            addLessId: item.addLessId ?? 0,
            percentValue: Number(this.getAddLessControl(item.controlName)?.value) || 0,
            amount: this.getAddLessAmount(item),
          };
        }),
    };
  }

  // ─── Save / Update ─────────────────────────────────────────────────────────

  onSave(): void {
    if (!this.validateHeaderForm()) { this.showAlert('Please fill all required fields!'); return; }
    if (this.paymentStageRows.length === 0) { this.showAlert('No payment stage data. Please click Submit first.'); return; }

    const hasCurrentPct = this.paymentStageRows.some((r) => r.currentPercent > 0);
    if (!hasCurrentPct) { this.showAlert('Please enter Current % for at least one payment stage.'); return; }

    const hasError = this.paymentStageRows.some((r) => r.currentPercent > r.balStagePercent);
    if (hasError) { this.showAlert('One or more rows have Current % exceeding Bal Stage %. Please correct before saving.'); return; }

    const adv = parseFloat(this.billForm.get('advanceDeductionAmt')?.value || '0') || 0;
    const ceiling = parseFloat(this.billForm.get('toBeDeductionAdvance')?.value || '0') || 0;
    if (adv > ceiling) { this.showAlert(`Advance Deduction cannot exceed ₹${this.formatIndian(ceiling)}`); return; }

    const payload = this.buildPayload(false);
    if (!payload) return;

    this.isLoading = true;
    this.http.post<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/AddSubContractorWorkQtyStageWiseBill`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message,
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/subcontractor-stage-bill-generation-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/subcontractor-stage-bill-generation-list',
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to save stage bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Save error:', err);
        this.showAlert('Failed to save stage bill. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.validateHeaderForm()) { this.showAlert('Please fill all required fields!'); return; }
    if (!this.updateId) { this.showAlert('Update ID is missing.'); return; }
    if (this.paymentStageRows.length === 0) { this.showAlert('No payment stage rows.'); return; }

    const payload = this.buildPayload(true);
    if (!payload) return;

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/UpdateSubContractorWorkQtyStageWiseBill?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message,
              ctaText: 'Go to List Page',
              onCTA: () => this.getRedirectUrl(),
              autoHideDuration: 2000,
              autoRedirectUrl: this.getRedirectUrl(),
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to update stage bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Update error:', err);
        this.showAlert('Failed to update stage bill. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onVerify(): void {
    if (!this.updateId) { this.showAlert('Record ID is missing.'); return; }
    if (this.paymentStageRows.length === 0) { this.showAlert('No payment stage rows.'); return; }

    const payload = this.buildPayload(true);
    if (!payload) return;

    payload.verifyBy = this.authService.getEmployeeId?.() || 0;
    payload.verifyStatus = 'Y';
    payload.verifyDt = new Date().toISOString();

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/UpdateSubContractorWorkQtyStageWiseBill?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message,
              ctaText: 'Go to List Page',
              onCTA: () => this.navigationHistory.goBack(),
              autoHideDuration: 2000,
              autoRedirectUrl: this.getRedirectUrl(),
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to verify stage bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert('Failed to verify stage bill. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onApprove(): void {
    if (!this.updateId) { this.showAlert('Record ID is missing.'); return; }
    if (this.paymentStageRows.length === 0) { this.showAlert('No payment stage rows.'); return; }

    const payload = this.buildPayload(true);
    if (!payload) return;

    payload.approvedBy = this.authService.getEmployeeId?.() || 0;
    payload.approveStatus = 'Y';
    payload.approveDt = new Date().toISOString();

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/UpdateSubContractorWorkQtyStageWiseBill?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message,
              ctaText: 'Go to List Page',
              onCTA: () => this.navigationHistory.goBack(),
              autoHideDuration: 2000,
              autoRedirectUrl: this.getRedirectUrl(),
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to approve stage bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert('Failed to approve stage bill. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }
  // ─── Validation ────────────────────────────────────────────────────────────

  private validateHeaderForm(): boolean {
    this.billForm.markAllAsTouched();
    this.cdr.detectChanges();
    if (this.billForm.invalid) { this.showFieldValidationErrors(); return false; }
    return true;
  }

  private showFieldValidationErrors(): void {
    const controls = this.billForm.controls;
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

  showAlert(msg: string): void {
    this.ngZone.run(() => { this.alertModalMessage = msg; this.showAlertModal = true; this.cdr.detectChanges(); });
  }
  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; this.cdr.detectChanges(); }

  // ─── Clear / Exit ──────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const entryNo = this.billForm.get('entryNo')?.value;
    this.billForm.reset({
      entryNo,
      entryDate: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      subContractorName: '',
      billNo: '',
      dateFrom: this.getCurrentDate(),
      dateTo: this.getCurrentDate(),
      rateFixingNo: '',
      materialDebitAmt: '0.00',
      materialDebitRemarks: '',
      creditAmt: '0.00',
      creditRemarks: '',
      debitAmt: '0.00',
      toBeDeductionAdvance: '0.00',
      advanceDeductionAmt: '0.00',
      roundOff: '0.00',
      remarks: '',
      preparedBy: this.authService.getEmployeeName(),
    });

    this.paymentStageRows = [];
    this.isHeaderLocked = false;
    this.activeTab = 0;
    this.showClearConfirm = false;
    this.updateId = null;
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.rateFixingOptions = [];
    this.originalSites = [];
    this.originalSubContractors = [];
    this.originalRateFixings = [];
    this.enableHeaderFields();
    this.billForm.get('advanceDeductionAmt')?.disable();

    this.addLessItems.forEach((item) => { item.percentValue = 0; item.displayValue = '0.00'; });
    const addLessGroup = this.addLessItems.reduce((g, item) => {
      g[item.controlName] = this.fb.control('0.00');
      return g;
    }, {} as any);
    this.billForm.setControl('addLess', this.fb.group(addLessGroup));

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.billForm.markAsPristine();
    this.billForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }
  onExit(): void { this.navigationHistory.goBack(); }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
