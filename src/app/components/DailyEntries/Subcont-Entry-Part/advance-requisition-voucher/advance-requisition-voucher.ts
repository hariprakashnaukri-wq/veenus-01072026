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
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';


// ─── Interfaces ───────────────────────────────────────────────────────────────

interface SiteWiseRow {
  id: number;
  purOrdMasId: number;
  billNo: string;
  poNo: string;
  projectName: string;
  siteName: string;
  siteId: number;
  paymentType: string;
  paymentTypeValue: string;
  netAmt: number;
  billAmount: number;
  advanceAmt: number;
  balanceAmount: number;
  amount: number;
}

let rowCounter = 1;

@Component({
  selector: 'app-advance-requisition-voucher',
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
  templateUrl: './advance-requisition-voucher.html',
  styles: [`
    :host ::ng-deep app-form-input input:disabled,
    :host ::ng-deep app-form-input select:disabled,
    :host ::ng-deep app-form-input textarea:disabled,
    :host ::ng-deep app-form-input .form-input-disabled {
      color: #111827 !important;  /* text-gray-900 */
      -webkit-text-fill-color: #111827 !important;
      opacity: 1 !important;
    }
  `],
})
export class AdvanceRequisitionVoucher implements OnInit {

  voucherForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  private fromPage = '';
  isApproveMode = false;
  private updateId: number | null = null;
  private companyId: number = 0;
  invalidAmountRows = new Set<number>();
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Advance Requisition Voucher',
    redirectURL: '/adv-req-voucher-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Dropdown Options ─────────────────────────────────────────────────────

  // VocType: API value 'P' = Site Petty Cash, 'A' = Advance
  vocTypeOptions: { value: string; label: string }[] = [
    { value: 'P', label: 'Site Petty Cash' },
    { value: 'A', label: 'Advance' },
  ];

  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  accountTypeOptions: { value: string; label: string }[] = [];
  accountNameOptions: { value: string; label: string }[] = [];
  payForOptions: { value: string; label: string }[] = [];
  paymentTypeOptions: { value: string; label: string }[] = [];

  // Raw project/site data for id lookups
  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];


  // ─── Tab State ────────────────────────────────────────────────────────────
  // SPC (P) → 'direct' tab   |   Advance (A) → 'sitewise' tab
  activeTab: 'direct' | 'sitewise' | null = null;

  setActiveTab(tab: 'direct' | 'sitewise'): void {
    this.activeTab = tab;
    this.cdr.detectChanges();
  }

  // ─── Site Wise Table ──────────────────────────────────────────────────────
  siteWiseRows: SiteWiseRow[] = [];

  // ─── UI State ─────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

  // ─── Internal ID Maps ─────────────────────────────────────────────────────
  private projectMap = new Map<string, number>();       // projectName → id
  private accountTypeMap = new Map<string, number>(); // typeName → id
  private accountNameMap = new Map<string, number>(); // accountName → id
  private paymentTypeValueMap = new Map<string, string>(); // typeName → typeValue

  selectedAccountTypeId = 0;
  selectedAccountNameId = 0;
  selectedProjectId = 0;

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
    this.initializeForm();
    this.loadProjects();
    this.loadAccountTypes();
    this.loadPaymentTypeOptions();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;
      const id = Number(snap['id'] || params['id'] || state?.id || 0);
      const mode = (snap['mode'] || params['mode'] || state?.mode || '').toLowerCase().trim();

      this.fromPage = snap['fromPage'] || params['fromPage'] || state?.fromPage || '';
      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isApproveMode = mode === 'approve';

      if ((this.isEditMode || this.isViewMode || this.isApproveMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateVocNo();
      }

      this.cdr.detectChanges();
    });

    this.voucherForm.get('vocType')?.valueChanges.subscribe((val) => {
      this.onVocTypeChange(val);
    });
  }

  // ─── Form Init ────────────────────────────────────────────────────────────
  initializeForm(): void {
    this.voucherForm = this.fb.group({
      vocNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      vocType: ['', Validators.required],
      projectName: ['', Validators.required],
      accountType: ['', Validators.required],
      accountName: ['', Validators.required],
      payFor: ['', Validators.required],
      amount: [{ value: '', disabled: false }],
      nameThrough: [''],
      preparedBy: [{ value: this.getLoggedInUser(), disabled: false }],
      narration: [''],
    });
  }

  // ─── API Loaders ──────────────────────────────────────────────────────────

  generateVocNo(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0` +
      `&fieldName=AdvanceReqVoucherno&tableName=AccountAdvanceReqVoucher&formName=AccountAdvanceReqVoucher`
    ).subscribe({
      next: (res) => {
        if (res.success && res.entryAutoNo) {
          this.voucherForm.patchValue({ vocNo: res.entryAutoNo });
          this.cdr.detectChanges();
        }
      },
      error: () => {
        const yr = new Date().getFullYear();
        this.voucherForm.patchValue({ vocNo: `AVO/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/00001` });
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
          this.originalProjects.forEach(p => this.projectMap.set(p.projectName, p.id));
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

  private loadAccountTypes(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvReqVocAccTypeDropDown`).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.accountTypeOptions = res.result.map((item: any) => {
            this.accountTypeMap.set(item.accountTypeName, item.id);
            return { value: item.accountTypeName, label: item.accountTypeName };
          });
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load account types.'),
    });
  }

  private loadPayForOptions(vocType: string = '', preselectValue: string = '', onLoaded?: () => void): void {
    const url = vocType
      ? `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvanceReqVoucherPayFr?VocType=${vocType}`
      : `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvanceReqVoucherPayFr`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.payForOptions = res.result.map((item: any) => ({
            value: item.accountPayForType,
            label: item.accountPayForName,
          }));

          if (vocType === 'P') {
            const suspenseOpt = this.payForOptions.find(
              o => o.value === 'SU' || o.label.toUpperCase().includes('SUSPENSE')
            );
            if (suspenseOpt) {
              this.voucherForm.get('payFor')?.setValue(suspenseOpt.value);
            }
          }

          if (preselectValue) {
            this.voucherForm.get('payFor')?.setValue(preselectValue);
          }

          onLoaded?.(); // ← invoke callback after options are ready
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load pay for options.'),
    });
  }

  private loadPaymentTypeOptions(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/SiteVoucher/GetPaymentTypeDet`).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.paymentTypeOptions = res.result
            .filter((item: any) => item.active === 'Y')
            .map((item: any) => {
              this.paymentTypeValueMap.set(item.paymentTypeName, item.paymentTypeValue);
              this.paymentTypeValueMap.set(item.paymentTypeValue, item.paymentTypeValue); // ← reverse lookup
              return {
                value: item.paymentTypeName,   // dropdown value = name
                label: item.paymentTypeName,
              };
            });
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load payment types.'),
    });
  }

  private loadAccountNames(typeId: number): void {
    if (!typeId) return;
    this.http.get<any>(`${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName?typeId=${typeId}`).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.accountNameOptions = res.result.map((item: any) => {
            this.accountNameMap.set(item.accountName, item.id);
            return { value: item.accountName, label: item.accountName };
          });
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load account names.'),
    });
  }

  private loadAdvanceDetails(payFor?: string): void {
    if (
      !this.isAdvanceType ||
      !this.selectedAccountTypeId ||
      !this.selectedAccountNameId ||
      !this.selectedProjectId
    ) return;

    const resolvedPayFor = payFor || this.voucherForm.getRawValue().payFor;
    if (!resolvedPayFor) return;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetSupplierNdSubcontAdvanceReqVoucher` +
      `?AccountTypeId=${this.selectedAccountTypeId}&payFor=${resolvedPayFor}` +
      `&accNameId=${this.selectedAccountNameId}&projectId=${this.selectedProjectId}`
    ).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.siteWiseRows = res.result.map((item: any) => ({
            id: rowCounter++,
            purOrdMasId: item.purOrdMasId,
            billNo: item.billNo || '',
            poNo: item.poNo || item.PoNo || '',
            projectName: item.projectName || '',
            siteName: item.siteName || '',
            siteId: item.siteId || 0,
            paymentType: item.paymentTypeName || item.payTypeDesc || '',
            paymentTypeValue: item.payType || item.paymentTypeValue || '',
            netAmt: item.netamt || 0,
            billAmount: item.billAmount || 0,
            advanceAmt: item.advanceAmt || 0,
            balanceAmount: item.balanceAmount || 0,
            amount: item.Amount || item.amount || 0,
          }));
          this.syncAdvanceAmount();
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load advance details.'),
    });
  }

  private tryLoadAdvanceDetails(): void {
    if (!this.isAdvanceType) return;

    const payFor = this.voucherForm.getRawValue().payFor;
    const accountType = (this.voucherForm.getRawValue().accountType || '').toUpperCase();
    const isSubcontract = accountType.includes('SUB');
    const isSupplier = accountType.includes('SUPPLIER');

    if (!payFor) return;

    if (isSubcontract && payFor === 'AD') return;

    if ((isSupplier || isSubcontract) &&
      this.selectedAccountTypeId &&
      this.selectedAccountNameId &&
      this.selectedProjectId) {
      this.siteWiseRows = [];
      this.loadAdvanceDetails();
    }
  }

  get isSubcontractor(): boolean {
    const name = (this.voucherForm.getRawValue().accountType || '').toUpperCase();
    return name.includes('SUB');
  }

  get isSupplier(): boolean {
    const name = (this.voucherForm.getRawValue().accountType || '').toUpperCase();
    return name.includes('SUPPLIER');
  }

  get isManualEntryTable(): boolean {
    return this.isAdvanceType &&
      this.isSubcontractor &&
      this.voucherForm.getRawValue().payFor === 'AD';
  }

  get isSubcontractorApiTable(): boolean {
    const payFor = this.voucherForm.getRawValue().payFor;
    return this.isAdvanceType &&
      this.isSubcontractor &&
      (payFor === 'A' || payFor === 'SU') &&
      !this.isManualEntryTable;
  }

  get isSupplierApiTable(): boolean {
    return this.isAdvanceType &&
      this.isSupplier &&
      !this.isSubcontractor;
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  get isAdvanceType(): boolean {
    return this.voucherForm.get('vocType')?.value === 'A';
  }

  get isSitePettyCash(): boolean {
    return this.voucherForm.get('vocType')?.value === 'P';
  }

  get siteWiseTotalAmount(): number {
    return this.siteWiseRows.reduce((s, r) => s + (r.amount || 0), 0);
  }

  get siteWiseTotalBalanceAmount(): number {
    return this.siteWiseRows.reduce((s, r) => s + (r.balanceAmount || 0), 0);
  }

  // ─── Voc Type Change ──────────────────────────────────────────────────────

  onVocTypeChange(val: string): void {
    this.clearFieldError('vocType');
    this.siteWiseRows = [];
    this.payForOptions = [];
    this.voucherForm.get('payFor')?.setValue('');

    if (val === 'P') {
      this.activeTab = null;
      this.voucherForm.get('amount')?.enable();
      this.voucherForm.get('amount')?.setValue('');

      ['accountType', 'accountName', 'payFor', 'nameThrough'].forEach(f => {
        this.voucherForm.get(f)?.setValue('');
        this.voucherForm.get(f)?.disable();
      });
      this.accountNameOptions = [];
      this.selectedAccountTypeId = 0;
      this.selectedAccountNameId = 0;

      this.loadPayForOptions('P');

    } else if (val === 'A') {
      this.activeTab = 'sitewise';
      this.voucherForm.get('amount')?.setValue('');
      this.voucherForm.get('amount')?.disable();

      ['accountType', 'accountName', 'payFor', 'nameThrough'].forEach(f => {
        if (!this.isViewMode && !this.isEditMode && !this.isApproveMode) {
          this.voucherForm.get(f)?.enable();
        }
      });

      this.loadPayForOptions('A');
    } else {
      this.voucherForm.get('payFor')?.setValue('');
      if (!this.isViewMode && !this.isEditMode && !this.isApproveMode) {
        this.voucherForm.get('payFor')?.enable();
      }
    }

    this.cdr.detectChanges();
  }

  addSiteWiseRow(): void {
    this.siteWiseRows.push({
      id: 0,   // ← was: rowCounter++
      purOrdMasId: 0, billNo: '', poNo: '', projectName: '',
      siteName: '', siteId: 0, paymentType: '', paymentTypeValue: '',
      netAmt: 0, billAmount: 0, advanceAmt: 0, balanceAmount: 0, amount: 0,
    });
    this.cdr.detectChanges();
  }

  removeSiteWiseRow(index: number): void {
    this.siteWiseRows.splice(index, 1);
    this.cdr.detectChanges();
  }

  private isDuplicateRow(excludeIndex: number, siteName: string, paymentType: string): boolean {
    return this.siteWiseRows.some((row, i) =>
      i !== excludeIndex &&
      row.siteName === siteName &&
      row.paymentType === paymentType &&
      siteName !== '' &&
      paymentType !== ''
    );
  }

  onRowSiteChange(row: SiteWiseRow, siteName: string): void {
    const index = this.siteWiseRows.indexOf(row);
    if (this.isDuplicateRow(index, siteName, row.paymentType)) {
      this.showAlert('This Site Name and Payment Type combination already exists.');
      row.siteName = '';
      row.siteId = 0;
      this.cdr.detectChanges();
      return;
    }
    const site = this.originalSites.find(s => s.siteName === siteName);
    row.siteName = siteName;
    row.siteId = site?.id || 0;
  }


  onRowPaymentTypeChange(row: SiteWiseRow, typeName: string): void {
    const index = this.siteWiseRows.indexOf(row);
    if (this.isDuplicateRow(index, row.siteName, typeName)) {
      this.showAlert('This Site Name and Payment Type combination already exists.');
      row.paymentType = '';
      row.paymentTypeValue = '';
      this.cdr.detectChanges();
      return;
    }
    row.paymentType = typeName;
    row.paymentTypeValue = this.paymentTypeValueMap.get(typeName) || typeName;
    this.cdr.detectChanges();
  }

  private syncAdvanceAmount(): void {
    if (this.isAdvanceType) {
      this.voucherForm.get('amount')?.setValue(
        this.siteWiseTotalAmount > 0 ? this.siteWiseTotalAmount.toFixed(2) : '',
        { emitEvent: false }
      );
    }
    this.cdr.detectChanges();
  }

  // ─── Change Handlers ──────────────────────────────────────────────────────

  onProjectChange(projectLabel: string): void {
    this.clearFieldError('projectName');
    this.selectedProjectId = this.projectMap.get(projectLabel) || 0;
    this.siteWiseRows = [];
    this.siteOptions = [];

    if (this.selectedProjectId) {
      this.loadSites(this.selectedProjectId, () => this.tryLoadAdvanceDetails());
    } else {
      this.tryLoadAdvanceDetails();
    }
    this.cdr.detectChanges();
  }

  onAccountTypeChange(typeName: string): void {
    this.clearFieldError('accountType');
    this.voucherForm.patchValue({ accountName: '', nameThrough: '' });
    this.accountNameOptions = [];
    this.accountNameMap.clear();
    this.selectedAccountTypeId = this.accountTypeMap.get(typeName) || 0;
    this.selectedAccountNameId = 0;

    if (this.selectedAccountTypeId) {
      this.loadAccountNames(this.selectedAccountTypeId);
    }

    if (this.selectedAccountTypeId === 4) {
      this.loadPayForOptions('A', 'AD', () => {
        const advanceOpt = this.payForOptions.find(
          o => o.value === 'AD' || o.label.toUpperCase().includes('ADVANCE')
        );
        if (advanceOpt) {
          this.voucherForm.get('payFor')?.setValue(advanceOpt.value);
        }
        this.voucherForm.get('payFor')?.disable();
        this.cdr.detectChanges();
      });
    } else {
      this.voucherForm.get('payFor')?.setValue('');
      if (!this.isViewMode && !this.isEditMode) {
        this.voucherForm.get('payFor')?.enable();
      }
    }

    this.cdr.detectChanges();
  }

  onAccountNameChange(name: string): void {
    this.clearFieldError('accountName');
    this.selectedAccountNameId = this.accountNameMap.get(name) || 0;
    this.voucherForm.patchValue({ nameThrough: name });
    this.tryLoadAdvanceDetails();
    this.cdr.detectChanges();
  }

  onPayForChange(val: string): void {
    if (!val || val === undefined) return;

    this.siteWiseRows = [];
    this.syncAdvanceAmount();
    this.clearFieldError('payFor');
    this.cdr.detectChanges();

    if (!this.isAdvanceType || !val) return;

    const accountType = (this.voucherForm.getRawValue().accountType || '').toUpperCase();
    const isSubcontract = accountType.includes('SUB') && accountType.includes('CONTRACT');
    const isSupplier = accountType.includes('SUPPLIER');

    if (isSupplier) {
      if (this.selectedAccountTypeId && this.selectedAccountNameId && this.selectedProjectId) {
        this.loadAdvanceDetails(val);
      }
      return;
    }

    if (isSubcontract && (val === 'A' || val === 'SU')) {
      if (this.selectedAccountTypeId && this.selectedAccountNameId && this.selectedProjectId) {
        this.loadAdvanceDetails(val);
      }
      return;
    }

    if (isSubcontract && val === 'AD') {
      this.addSiteWiseRow();
      return;
    }
  }

  // ─── Site Wise Table ──────────────────────────────────────────────────────

  onRowAmountChange(row: SiteWiseRow, event: Event): void {
    if (this.isViewMode) return;
    const input = event.target as HTMLInputElement;
    const num = parseFloat(input.value) || 0;

    if ((this.isSupplier || this.isSubcontractorApiTable) && num > row.balanceAmount) {
      this.showAlert(
        `Amount (${this.formatIndian(num)}) cannot exceed Balance Amount (${this.formatIndian(row.balanceAmount)}).`
      );
      row.amount = 0;
      input.value = '';
      this.invalidAmountRows = new Set([...this.invalidAmountRows, row.id]);
      this.syncAdvanceAmount();
      this.cdr.detectChanges();
    } else {
      row.amount = num;

      // ← For manual entry rows, mirror amount into netAmt & balanceAmount
      if (this.isManualEntryTable) {
        row.netAmt = num;
        row.balanceAmount = num;
      }

      if (num > 0) {
        const updated = new Set(this.invalidAmountRows);
        updated.delete(row.id);
        this.invalidAmountRows = updated;
      }
      this.syncAdvanceAmount();
      this.cdr.detectChanges();
    }
  }

  // ─── Numeric Helpers ──────────────────────────────────────────────────────

  blockNonNumeric(event: KeyboardEvent, allowDecimal = true): void {
    const input = event.target as HTMLInputElement;
    if (event.key === '-') { event.preventDefault(); return; }
    const ok = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);
    if (ok.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (allowDecimal && event.key === '.' && !input.value.includes('.')) return;
    event.preventDefault();
  }

  onAmountFocus(event: any): void {
    if (this.isViewMode) return; // ← guard
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.voucherForm.get('amount')?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onAmountInput(event: any): void {
    if (this.isViewMode) return; // ← guard
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    input.value = val;
    this.voucherForm.get('amount')?.setValue(val, { emitEvent: false });
  }

  onAmountBlur(event: any): void {
    if (this.isViewMode) return; // ← guard
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    input.value = val.toFixed(2);
    this.voucherForm.get('amount')?.setValue(val.toFixed(2), { emitEvent: false });
  }

  formatIndian(value: number): string {
    if (!value || isNaN(value)) return '0.00';
    const isNeg = value < 0;
    const abs = Math.abs(value);
    const [intPart, decPart] = abs.toFixed(2).split('.');
    const lastThree = intPart.slice(-3);
    const other = intPart.slice(0, -3);
    const formatted = other.length > 0
      ? other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
      : lastThree;
    return (isNeg ? '-' : '') + formatted + '.' + decPart;
  }

  // ─── Edit / View ──────────────────────────────────────────────────────────

  loadEditData(id: number): void {

    const checkEdit = (this.isViewMode || this.isApproveMode) ? false : true;

    this.http.get<any>(`${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetAdvanceReqVoucherById?id=${id}&CheckEdit=${checkEdit}`).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          const d = res.result;

          this.companyId = d.companyId || 0;
          const vocTypeVal = d.paymentType === 'SP' ? 'A' : 'P';

          // ─── STEP 1: Set IDs first (before any form patching) ────────────────
          this.selectedAccountTypeId = d.accountTypeId;
          this.selectedAccountNameId = d.accountNameId;
          this.selectedProjectId = d.projectId;

          // ─── STEP 2: Load dependent dropdowns (fire & don't wait) ────────────
          if (d.accountTypeId) {
            this.loadAccountNames(d.accountTypeId);
          }
          if (d.projectId) {
            this.loadSites(d.projectId);
          }

          // ─── STEP 3: Temporarily pause vocType subscription ──────────────────
          // Patch without triggering onVocTypeChange side effects
          this.voucherForm.get('vocType')?.setValue(vocTypeVal, { emitEvent: false });

          // ─── STEP 4: Patch all other fields ──────────────────────────────────
          this.voucherForm.patchValue({
            vocNo: d.advanceReqVoucherNo,
            entryDate: d.advanceReqVoucherDate?.substring(0, 10),
            projectName: d.projectName,
            accountType: d.accountTypeName,
            accountName: d.accountName,
            amount: d.advanceReqVoucherAmount,
            nameThrough: d.nameThrough,
            narration: d.remarks,
          }, { emitEvent: false });

          // ─── STEP 5: Set active tab based on vocType ─────────────────────────
          this.activeTab = vocTypeVal === 'A' ? 'sitewise' : 'direct';

          this.loadPayForOptions(vocTypeVal, '', () => {

            // Patch payFor only after its options are loaded
            // Use setTimeout to ensure options are rendered before value is set
            setTimeout(() => {
              this.voucherForm.get('payFor')?.enable({ emitEvent: false });
              this.voucherForm.get('payFor')?.setValue(d.payForType, { emitEvent: false });

              // ─── STEP 7: Build table rows ──────────────────────────────────────
              if (vocTypeVal === 'A') {
                const accountTypeUpper = (d.accountTypeName || '').toUpperCase();
                const isSubcontract = accountTypeUpper.includes('SUB');
                const isSupplier = accountTypeUpper.includes('SUPPLIER');

                if (isSubcontract && d.payForType === 'AD') {
                  if (d.accountAdvanceReqVoucherSWPayments?.length) {
                    this.siteWiseRows = d.accountAdvanceReqVoucherSWPayments.map((sw: any) => {
                      const payTypeValue = (sw.payType || '').trim();
                      const matchedOption = this.paymentTypeOptions.find(
                        o => this.paymentTypeValueMap.get(o.value) === payTypeValue || o.value === sw.payTypeDesc?.trim()
                      );
                      return {
                        id: sw.id,
                        purOrdMasId: sw.purOrdmasId || 0,
                        billNo: '', poNo: '', projectName: '',
                        siteName: sw.siteName || '',
                        siteId: sw.siteId || 0,
                        paymentType: matchedOption?.value || sw.payTypeDesc?.trim() || '',
                        paymentTypeValue: payTypeValue,
                        netAmt: 0, billAmount: 0, advanceAmt: 0, balanceAmount: 0,
                        amount: sw.amount || 0,
                      };
                    });
                  } else {
                    this.addSiteWiseRow();
                  }
                } else if (isSupplier && (d.payForType === 'A' || d.payForType === 'AD')) {
                  const rows: any[] = d.supplierAdvanceDetails ?? [];
                  this.siteWiseRows = rows.map((sw: any) => ({
                    id: sw.swPayId || 0,
                    purOrdMasId: sw.purOrdMasId || 0,
                    billNo: sw.billNo || '', poNo: sw.poNo || '',
                    projectName: sw.projectName || '', siteName: sw.siteName || '',
                    siteId: sw.siteId || 0,
                    paymentType: (sw.paymentTypeName || '').trim(),
                    paymentTypeValue: (sw.payType || '').trim(),
                    netAmt: sw.netAmt || 0, billAmount: sw.billAmt || 0,
                    advanceAmt: sw.advanceAmt || 0, balanceAmount: sw.bAmount || 0,
                    amount: sw.amount || 0,
                  }));
                  this.syncAdvanceAmount();
                } else if (isSubcontract && (d.payForType === 'A' || d.payForType === 'SU')) {
                  const rows: any[] = d.subContractorAdvanceDetails ?? [];
                  this.siteWiseRows = rows.map((sw: any) => ({
                    id: sw.swPayId || 0,
                    purOrdMasId: sw.purOrdMasId || 0,
                    billNo: sw.billNo || '', poNo: sw.poNo || '',
                    projectName: sw.projectName || '', siteName: sw.siteName || '',
                    siteId: sw.siteId || 0,
                    paymentType: (sw.paymentTypeName || '').trim(),
                    paymentTypeValue: (sw.payType || '').trim(),
                    netAmt: sw.netAmt || 0, billAmount: sw.billAmt || 0,
                    advanceAmt: sw.advanceAmt || 0, balanceAmount: sw.bAmount || 0,
                    amount: sw.amount || 0,
                  }));
                  this.syncAdvanceAmount();
                } else if (d.accountAdvanceReqVoucherSWPayments?.length) {
                  this.siteWiseRows = d.accountAdvanceReqVoucherSWPayments.map((sw: any) => ({
                    id: sw.id, purOrdMasId: sw.purOrdmasId || 0,
                    billNo: '', poNo: '', projectName: '',
                    siteName: sw.siteName || '', siteId: sw.siteId || 0,
                    paymentType: sw.payTypeDesc?.trim() || '',
                    paymentTypeValue: (sw.payType || '').trim(),
                    netAmt: sw.netAmount || 0, billAmount: 0, advanceAmt: 0,
                    balanceAmount: sw.actualNetAmount || 0, amount: sw.amount || 0,
                  }));
                }
              }

              // ─── STEP 8: Apply field-level disables ──────────────────────────────
              if (this.isEditMode || this.isApproveMode) {
                this.voucherForm.get('vocType')?.disable({ emitEvent: false });
                this.voucherForm.get('projectName')?.disable({ emitEvent: false });
                this.voucherForm.get('accountType')?.disable({ emitEvent: false });
                this.voucherForm.get('accountName')?.disable({ emitEvent: false });
                this.voucherForm.get('payFor')?.disable({ emitEvent: false });
                this.voucherForm.get('entryDate')?.disable({ emitEvent: false });
                // this.voucherForm.get('narration')?.disable({ emitEvent: false });
              }

              if (vocTypeVal === 'A') {
                this.voucherForm.get('amount')?.disable({ emitEvent: false });
              }

              // ─── STEP 9: Disable entire form for view mode ────────────────────
              if (this.isViewMode) {
                Object.keys(this.voucherForm.controls).forEach(key => {
                  this.voucherForm.get(key)?.disable({ emitEvent: false });
                });
              }

              this.cdr.detectChanges();
            }, 0);
          });
        }
      },
      error: () => this.showAlert('Failed to load voucher data.'),
    });
  }

  private loadDetEditData(voucherId: number): void {
    const accountTypeId = this.selectedAccountTypeId || 0;
    const projectId = this.selectedProjectId || 0;
    const accountNameId = this.selectedAccountNameId || 0;

    const url = `${environment.apiBaseUrl}/api/AdvanceReqVoucher/AdvanceReqVocDetEditLoad?voucherId=${voucherId}&AccountTypeId=${accountTypeId}&ProjectId=${projectId}&AccountNameId=${accountNameId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res.success && res.result?.length) {
          this.siteWiseRows = res.result.map((item: any) => ({
            id: item.swPayId || 0,
            purOrdMasId: item.purOrdMasId || 0,
            billNo: item.BillNo || '',
            poNo: item.PoNo || '',
            projectName: item.ProjectName || '',
            siteName: item.SiteName || '',
            siteId: item.siteid || 0,
            paymentType: item.paymentTypeName || '',
            paymentTypeValue: (item.payType || '').trim(),
            netAmt: item.netamt || 0,
            billAmount: item.BillAmt || 0,
            advanceAmt: item.AdvanceAmt || 0,
            balanceAmount: item.BAmount || 0,
            amount: item.Amount || 0,
          }));
          this.syncAdvanceAmount();
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load voucher detail data.'),
    });
  }

  // ─── Save / Update ────────────────────────────────────────────────────────

  onSave(): void {
    const payload = this.validateAndBuild();
    if (!payload) return;

    this.isLoading = true;
    this.http.post<any>(`${environment.apiBaseUrl}/api/AdvanceReqVoucher/AddAdvanceReqVoucher`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success !== false) {
          const redirectUrl = this.getRedirectUrl();
          this.ngZone.run(() => {
            this.successModalService.show({
              message: 'Advance Requisition Voucher saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to save voucher.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.showAlert('Failed to save voucher. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;

    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/AdvanceReqVoucher/UpdateAdvanceReqVoucher?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success !== false) {
          const redirectUrl = this.getRedirectUrl();
          this.ngZone.run(() => {
            this.successModalService.show({
              message: 'Advance Requisition Voucher updated successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to update voucher.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.showAlert('Failed to update voucher. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onApprove(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;

    const now = new Date().toISOString();
    const empId = this.authService?.getEmployeeId?.() || 0;

    const approvePayload = {
      ...(payload as any),
      verifyBy: empId,
      verifyStatus: 'Y',
      verifyDt: now,
      approvedBy: empId,
      approveStatus: 'Y',
      approveDt: now,
    };

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/AdvanceReqVoucher/UpdateAdvanceReqVoucher?id=${this.updateId}`,
      approvePayload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success !== false) {
          const redirectUrl = this.getRedirectUrl();
          this.ngZone.run(() => {
            this.successModalService.show({
              message: 'Advance Requisition Voucher approved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to approve voucher.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.showAlert('Failed to approve voucher. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  private validateAndBuild(): object | null {
    if (!this.validateForm()) return null;
    return this.buildPayload(this.voucherForm.getRawValue());
  }

  private buildPayload(f: any): object {
    const paymentType = this.isAdvanceType ? 'SP' : 'DP';

    const testpayForOptions = this.payForOptions.map(o => o.value);
    console.log('Available payFor options:', testpayForOptions);
    console.log('Selected payFor value:', f.payFor);

    const totalAmount = this.siteWiseTotalAmount;

    const swPayments = this.isAdvanceType
      ? this.siteWiseRows.filter(r => Number(r.amount) > 0).map(r => {

        let payType = '';
        let payTypeDesc = '';

        if (this.isSubcontractor) {
          if (f.payFor === 'AD') {
            payType = r.paymentTypeValue || '';
            payTypeDesc = r.paymentType || '';
          } else {
            payType = f.payFor || '';
            payTypeDesc = this.payForOptions.find(o => o.value === f.payFor)?.label || f.payFor || '';
          }
        } else if (this.isSupplier) {
          payType = 'A';
          payTypeDesc = this.payForOptions.find(o => o.value === 'A')?.label || 'ADVANCE';
        } else {
          payType = r.paymentTypeValue || '';
          payTypeDesc = r.paymentType || '';
        }

        return {
          id: this.updateId ? (r.id || 0) : 0,
          advanceReqVoucherId: this.updateId || 0,

          payType: payType,
          payTypeDesc: payTypeDesc,

          siteId: r.siteId || 0,
          purOrdmasId: this.isSubcontractorApiTable ? 0 : (r.purOrdMasId || 0),
          purOrdBillmasId: 0,
          workOrderId: this.isSubcontractorApiTable ? (r.purOrdMasId || 0) : 0,
          workId: 0,
          tdsPercentage: 0,
          tdsAmount: 0,
          amount: Number(r.amount) || 0,
          // netAmount: this.isManualEntryTable ? totalAmount : (Number(r.netAmt) || 0),
          // actualNetAmount: this.isManualEntryTable ? totalAmount : (Number(r.balanceAmount) || 0),
          netAmount: Number(r.amount) || 0,
          actualNetAmount: Number(r.amount) || 0,
          siteName: r.siteName || '',
          payModeId: 1,
        };
      })
      : [];

    return {
      id: this.updateId || 0,
      advanceReqVoucherNo: f.vocNo || '',
      advanceReqVoucherDate: f.entryDate || this.getCurrentDate(),
      advanceReqVoucherType: f.vocType || '',
      projectId: this.selectedProjectId,
      companyId: this.companyId || 0,
      accountTypeId: this.selectedAccountTypeId,
      accountNameId: this.selectedAccountNameId,
      payForType: f.payFor || '',
      payModeId: 1,
      paymentType,                                 // Top level: SP or DP
      advanceReqVoucherAmount: parseFloat(f.amount) || 0,
      paidBy: 0,
      remarks: f.narration || '',
      companyBankId: 0,
      chequeNo: '',
      chequeDate: f.entryDate || this.getCurrentDate(),
      nameThrough: f.nameThrough || '',
      actualVoucherAmount: parseFloat(f.amount) || 0,
      createdBy: this.authService?.getEmployeeId?.() || 0,
      createdDt: new Date().toISOString(),

      verifyBy: 0,
      verifyStatus: 'N',
      verifyDt: null,
      approvedBy: 0,
      approveStatus: 'N',
      approveDt: null,

      projectName: f.projectName || '',
      companyName: '',
      accountName: f.accountName || '',
      accountTypeName: f.accountType || '',
      accountVoucherType: this.isSitePettyCash ? 'Site Petty Cash' : 'Advance',
      accountPayForName: this.payForOptions.find(p => p.value === f.payFor)?.label || '',
      payModeName: '',
      createdName: f.preparedBy || '',
      paidByName: '',
      verifiedName: '',
      approvedName: '',
      status: 'Pending',

      accountAdvanceReqVoucherSWPayments: swPayments,
    };
  }

  // ─── Validation ───────────────────────────────────────────────────────────

  private validateForm(): boolean {
    if (this.isViewMode) return false;

    this.voucherForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidAmountRows.clear();
    const f = this.voucherForm.getRawValue();
    let valid = true;

    // ─── Required Fields ───────────────────────────────────────────────────
    const required: [string, string][] = [
      ['vocType', 'Voc Type is required'],
      ['projectName', 'Project Name is required'],
    ];

    if (this.isAdvanceType) {
      required.push(
        ['accountType', 'Account Type is required'],
        ['accountName', 'Account Name is required'],
        ['payFor', 'Pay For is required'],
      );
    }

    for (const [field, msg] of required) {
      if (!f[field]) {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = msg;
        valid = false;
      }
    }

    // ─── Site Petty Cash ───────────────────────────────────────────────────
    if (this.isSitePettyCash) {
      if (!f.amount || parseFloat(f.amount) <= 0) {
        this.fieldValidationErrors['amount'] = true;
        this.validationErrors['amount'] = 'Amount must be greater than zero';
        valid = false;
      }
    }

    // ─── Show generic required fields alert & stop early ──────────────────
    if (!valid) {
      this.showAlert('Please fill all required fields.');
      this.cdr.detectChanges();
      return false;
    }

    // ─── Advance Type ──────────────────────────────────────────────────────
    if (this.isAdvanceType) {

      // At least one row must exist
      if (this.siteWiseRows.length === 0) {
        this.showAlert('At least one Site Wise Payment row is required for Advance type.');
        this.cdr.detectChanges();
        return false;
      }

      // // Supplier
      // if (this.isSupplier) {
      //   const invalidIds = new Set<number>();
      //   this.siteWiseRows.forEach(r => {
      //     if (!r.amount || r.amount <= 0) invalidIds.add(r.id);
      //   });
      //   if (invalidIds.size > 0) {
      //     this.invalidAmountRows = new Set(invalidIds); // ← reassign triggers CD
      //     this.showAlert('Amount is required for all rows in the Site Wise Payment table.');
      //     this.cdr.detectChanges();
      //     return false;
      //   }
      //   const exceedsBalance = this.siteWiseRows.some(r => r.amount > r.balanceAmount);
      //   if (exceedsBalance) {
      //     const exceedIds = new Set<number>();
      //     this.siteWiseRows.forEach(r => {
      //       if (r.amount > r.balanceAmount) exceedIds.add(r.id);
      //     });
      //     this.invalidAmountRows = new Set(exceedIds); // ← reassign triggers CD
      //     this.showAlert('One or more row amounts exceed the Balance Amount. Please correct them.');
      //     this.cdr.detectChanges();
      //     return false;
      //   }
      // }

      // Supplier
      if (this.isSupplier) {
        const filledRows = this.siteWiseRows.filter(r => r.amount && r.amount > 0);

        if (filledRows.length === 0) {
          this.invalidAmountRows = new Set(this.siteWiseRows.map(r => r.id)); // ← reassign triggers CD
          this.showAlert('Please enter the amount for at least one record in the Site Wise Payment table.');
          this.cdr.detectChanges();
          return false;
        }

        const exceedsBalance = filledRows.some(r => r.amount > r.balanceAmount);
        if (exceedsBalance) {
          const exceedIds = new Set<number>();
          filledRows.forEach(r => {
            if (r.amount > r.balanceAmount) exceedIds.add(r.id);
          });
          this.invalidAmountRows = new Set(exceedIds); // ← reassign triggers CD
          this.showAlert('One or more row amounts exceed the Balance Amount. Please correct them.');
          this.cdr.detectChanges();
          return false;
        }
      }


      // Subcontractor + AD
      if (this.isSubcontractor && f.payFor === 'AD') {
        const hasEmptySite = this.siteWiseRows.some(r => !r.siteName);
        if (hasEmptySite) {
          this.showAlert('Site Name is required for all rows in the manual entry table.');
          this.cdr.detectChanges();
          return false;
        }
        const hasEmptyPaymentType = this.siteWiseRows.some(r => !r.paymentType);
        if (hasEmptyPaymentType) {
          this.showAlert('Payment Type is required for all rows in the manual entry table.');
          this.cdr.detectChanges();
          return false;
        }
        const invalidIds = new Set<number>();
        this.siteWiseRows.forEach(r => {
          if (!r.amount || r.amount <= 0) invalidIds.add(r.id);
        });
        if (invalidIds.size > 0) {
          this.invalidAmountRows = new Set(invalidIds); // ← reassign triggers CD
          this.showAlert('Amount must be greater than zero for all rows in the manual entry table.');
          this.cdr.detectChanges();
          return false;
        }
      }


      if (this.isSubcontractor && (f.payFor === 'A' || f.payFor === 'SU')) {
        const filledRows = this.siteWiseRows.filter(r => r.amount && r.amount > 0);

        if (filledRows.length === 0) {
          this.invalidAmountRows = new Set(this.siteWiseRows.map(r => r.id));
          this.showAlert('Please enter the amount for at least one record in the Site Wise Payment table.');
          this.cdr.detectChanges();
          return false;
        }

        const exceedsBalance = filledRows.some(r => r.amount > r.balanceAmount);
        if (exceedsBalance) {
          const exceedIds = new Set<number>();
          filledRows.forEach(r => {
            if (r.amount > r.balanceAmount) exceedIds.add(r.id);
          });
          this.invalidAmountRows = new Set(exceedIds);
          this.showAlert('One or more row amounts exceed the Balance Amount. Please correct them.');
          this.cdr.detectChanges();
          return false;
        }
      }

      // Total amount must be > 0
      if (this.siteWiseTotalAmount <= 0) {
        this.showAlert('Total amount must be greater than zero.');
        this.cdr.detectChanges();
        return false;
      }
    }

    this.cdr.detectChanges();
    return true;
  }


  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  // ─── Clear ────────────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const vocNo = this.voucherForm.get('vocNo')?.value;
    this.voucherForm.reset({
      vocNo,
      entryDate: this.getCurrentDate(),
      vocType: '',
      projectName: '',
      accountType: '',
      accountName: '',
      payFor: '',
      amount: '',
      nameThrough: '',
      preparedBy: this.getLoggedInUser(),
      narration: '',
    });

    this.voucherForm.get('amount')?.enable();
    this.activeTab = null;
    this.siteWiseRows = [];
    this.showClearConfirm = false;
    this.accountNameOptions = [];
    this.siteOptions = [];
    this.originalSites = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.selectedAccountTypeId = 0;
    this.selectedAccountNameId = 0;
    this.selectedProjectId = 0;
    this.voucherForm.markAsPristine();
    this.voucherForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  // ─── Alert ────────────────────────────────────────────────────────────────

  showAlert(msg: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = msg;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onExit(): void { this.navigationHistory.goBack(); }

  private getRedirectUrl(): string {
    if (this.fromPage) return `/${this.fromPage}`;
    return '/adv-req-voucher-list';
  }

  private getLoggedInUser(): string {
    return this.authService?.getEmployeeName?.() || 'Current User';
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
