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
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ActivatedRoute, Router } from '@angular/router';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { environment } from '../../../../../environment/environment';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface SiteWiseRow {
  id: number;
  projectName: string;
  projectId: number;
  siteName: string;
  siteId: number;
  paymentType: string;
  amount: number;
  tdsPercent: number;
  tdsAmount: number;
  netAmount: number;
}

interface AccountType {
  id: number;
  accountTypeName: string;
}

interface AccountName {
  id: number;
  accountName: string;
  accountTypeId: number;
}

interface Project {
  id: number;
  projectName: string;
}

interface Site {
  id: number;
  siteName: string;
}

let rowCounter = 1;

@Component({
  selector: 'app-staff-voucher',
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
  templateUrl: './staff-voucher.html',
})
export class StaffVoucher implements OnInit {

  // ─── Payment type tab ──────────────────────────────────────────────────────
  activePaymentTab: 'direct' | 'sitewise' = 'direct';

  preparedBy: string = '';
  editingAmountRowId: number | null = null;
  voucherForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  isApproveMode = false;
  isVerifyMode = false;
  private fromPage = '';
  private updateId: number | null = null;
  newRowErrors: Record<string, boolean> = {};

  originalProjects: Project[] = [];
  newRowOriginalSites: Site[] = [];
  newRowSiteOptions: { value: string; label: string }[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Staff Voucher',
    redirectURL: '/staff-voucher-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions: { value: string; label: string }[] = [];
  staffNameOptions: { value: string; label: string }[] = [];
  accountTypeOptions: { value: string; label: string }[] = [];
  accountNameOptions: { value: string; label: string }[] = [];
  modeOptions: { value: string; label: string }[] = [];
  bankOptions: { value: number; label: string }[] = [];
  payForOptions: { value: string; label: string }[] = [];
  newRowProjectOptions: { value: string; label: string }[] = [];
  paymentTypeOptions: { value: string; label: string }[] = [];
  private paymentTypeNameMap: Map<string, string> = new Map();

  // Internal maps
  private staffNameMap: Map<string, number> = new Map();  // employeeName → id
  private staffIdMap: Map<number, string> = new Map();    // id → employeeName
  private accountTypeMap: Map<string, number> = new Map(); // typeName → id
  private accountTypeIdMap: Map<number, string> = new Map(); // id → typeName
  private accountNameMap: Map<string, number> = new Map(); // name → id
  private modeIdMap: Map<string, number> = new Map();     // modeName → id
  private modeIdToNameMap: Map<number, string> = new Map(); // id → modeName
  private selectedAccountNameId = 0;
  newRowSitesLoading = false;

  // ─── Add Account Name Modal ────────────────────────────────────────────────
  showAccountNameModal = false;
  isAccountNameSaving = false;
  accountNameModal = {
    isPrimary: false,
    accountName: '',
    accountHead: '',
    accountGroup: '',
    accountSubGroup: '',
  };

  accountGroupOptions: SelectOption[] = [
    { value: 'Salary', label: 'Salary' },
    { value: 'Advance', label: 'Advance' },
    { value: 'Reimbursement', label: 'Reimbursement' },
    { value: 'Allowance', label: 'Allowance' },
    { value: 'Other', label: 'Other' },
  ];

  accountSubGroupOptions: SelectOption[] = [
    { value: 'Basic', label: 'Basic' },
    { value: 'DA', label: 'DA' },
    { value: 'HRA', label: 'HRA' },
    { value: 'Medical', label: 'Medical' },
    { value: 'Travel', label: 'Travel' },
    { value: 'Incentive', label: 'Incentive' },
    { value: 'Others', label: 'Others' },
  ];

  // Static options ───────────────────────────────────────────────────────────
  vocTypeOptions: { value: string; label: string }[] = [
    { value: 'P', label: 'PAYMENT' },
    { value: 'R', label: 'RECEIPT' },
  ];

  // ─── Site wise table ───────────────────────────────────────────────────────
  siteWiseRows: SiteWiseRow[] = [];

  newRow = {
    projectId: 0,
    projectName: '',
    siteId: 0,
    siteName: '',
    paymentType: '',
    amount: '0.00',
    tdsPercent: '0.00',
    tdsAmount: 0.00,
    netAmount: 0.00,
  };

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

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
    this.preparedBy = this.authService.getEmployeeName() || '';
    this.initializeForm();
    this.loadDropdowns();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;
      const id = Number(snap['id'] || params['id'] || state?.id || 0);
      const mode = (snap['mode'] || params['mode'] || state?.mode || '').toLowerCase().trim();

      this.fromPage = snap['fromPage'] || params['fromPage'] || state?.fromPage || '';

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isApproveMode = mode === 'approve';
      this.isVerifyMode = mode === 'verify';

      if ((this.isEditMode || this.isViewMode || this.isApproveMode || this.isVerifyMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateVocNo();
      }

      if (this.isViewMode) {
        this.voucherForm.disable();
      }

      this.cdr.detectChanges();
    });
  }

  // ─── Form Init ─────────────────────────────────────────────────────────────

  initializeForm(): void {
    this.voucherForm = this.fb.group({
      vocNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      vocType: ['P', Validators.required],
      staffName: ['', Validators.required],
      mode: ['', Validators.required],
      accountType: ['', Validators.required],
      amount: ['0.00', Validators.required],
      accountName: ['', Validators.required],
      payFor: ['', Validators.required],
      nameThrough: [''],
      narration: [''],
      chequeNo: [''],
      chequeDate: [this.getCurrentDate()],
      bankName: [''],
      acPayee: [false],
    });
  }

  getPaymentTypeName(value: string): string {
    return this.paymentTypeNameMap.get(value) || value;
  }

  // ─── API Dropdowns ────────────────────────────────────────────────────────

  loadDropdowns(): void {
    this.loadStaffNames();
    this.loadAccountTypes();
    this.loadPayForOptions();
    this.loadModeOptions();
    this.loadPaymentTypeOptions();
    this.loadProjects();
    this.loadBanks();
  }

  private loadStaffNames(): void {
    this.http.get<{ success: boolean; result: any }>(
      `${environment.apiBaseUrl}/api/StaffRequisition/GetStaffDd`
    ).subscribe({
      next: (res) => {
        if (res.success) {
          const raw = res.result;
          const list: { id: number; staffName: string }[] = Array.isArray(raw) ? raw : (raw ? [raw] : []);
          this.staffNameOptions = list.map(s => ({
            value: String(s.id),
            label: s.staffName,
          }));
          this.staffNameMap.clear();
          this.staffIdMap.clear();
          list.forEach(s => {
            this.staffNameMap.set(s.staffName, s.id);
            this.staffIdMap.set(s.id, s.staffName);
          });
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetStaffDd error:', err),
    });
  }

  private loadAccountTypes(): void {
    this.http.get<{ success: boolean; result: AccountType[] }>(
      `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountType`
    ).subscribe({
      next: (res) => {
        if (res.success) {
          this.accountTypeOptions = res.result.map(a => ({
            value: a.accountTypeName,
            label: a.accountTypeName,
          }));
          this.accountTypeMap.clear();
          this.accountTypeIdMap.clear();
          res.result.forEach(a => {
            this.accountTypeMap.set(a.accountTypeName, a.id);
            this.accountTypeIdMap.set(a.id, a.accountTypeName);
          });
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetAccountType error:', err),
    });
  }

  private loadPayForOptions(): void {
    this.http.get<{ success: boolean; result: any[] }>(
      `${environment.apiBaseUrl}/api/StaffVoucher/GetAccountPayFor`
    ).subscribe({
      next: (res) => {
        if (res.success) {
          const active = res.result.filter(p => p.staffVoucherActive?.trim() === 'Y');
          this.payForOptions = active.map(p => ({
            value: p.accountPayForName,
            label: p.accountPayForName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetAccountPayFor error:', err),
    });
  }

  private loadModeOptions(): void {
    this.http.get<{ success: boolean; result: { id: number; paymentMode: string }[] }>(
      `${environment.apiBaseUrl}/api/StaffVoucher/GetAllPaymentMode`
    ).subscribe({
      next: (res) => {
        if (res.success) {
          this.modeOptions = res.result.map(m => ({
            value: m.paymentMode,
            label: m.paymentMode,
          }));
          this.modeIdMap.clear();
          this.modeIdToNameMap.clear();
          res.result.forEach(m => {
            this.modeIdMap.set(m.paymentMode, m.id);
            this.modeIdToNameMap.set(m.id, m.paymentMode);
          });
          // Default to BY CASH if no mode selected yet
          if (!this.voucherForm.get('mode')?.value) {
            const byCash = this.modeOptions.find(m =>
              m.label.toUpperCase().includes('CASH')
            );
            if (byCash) {
              this.voucherForm.patchValue({ mode: byCash.value });
            }
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetAllPaymentMode error:', err),
    });
  }

  get isChequeMode(): boolean {
    return (this.voucherForm.get('mode')?.value || '').toUpperCase().includes('CHEQUE');
  }

  loadBanks(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetBank`).subscribe({
      next: (res) => {
        if (res?.success) {
          this.bankOptions = res.result.map((b: any) => ({
            value: b.id,
            label: b.bankName,
          }));
        } else {
          this.bankOptions = [];
        }
        this.cdr.detectChanges();
      },
      error: () => { this.bankOptions = []; },
    });
  }

  private loadPaymentTypeOptions(): void {
    this.http.get<{ success: boolean; result: { id: number; paymentTypeName: string; paymentTypeValue: string }[] }>(
      `${environment.apiBaseUrl}/api/SiteVoucher/GetPaymentTypeDet`
    ).subscribe({
      next: (res) => {
        if (res.success) {
          this.paymentTypeOptions = res.result.map(p => ({
            value: p.paymentTypeValue?.trim(),
            label: p.paymentTypeName,
          }));
        }
        res.result.forEach(p => this.paymentTypeNameMap.set(p.paymentTypeValue?.trim(), p.paymentTypeName));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetPaymentTypeDet error:', err),
    });
  }

  private loadProjects(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
          this.newRowProjectOptions = this.originalProjects.map(p => ({ value: p.projectName, label: p.projectName }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetProjectBasedOnUserAllocation error:', err),
    });
  }

  private loadSitesForNewRow(projectId: number, callback?: () => void): void {
    this.newRowSitesLoading = true;
    this.newRowSiteOptions = [];
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    ).subscribe({
      next: (res) => {
        this.newRowOriginalSites = res?.result || [];
        this.newRowSiteOptions = this.newRowOriginalSites.map((s: Site) => ({ value: s.siteName, label: s.siteName }));
        this.newRowSitesLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('GetProjectWiseSiteList error:', err);
        this.newRowSitesLoading = false;
        this.cdr.detectChanges();
        callback?.();
      },
    });
  }

  // ─── Auto Number ──────────────────────────────────────────────────────────

  generateVocNo(): void {
    this.http.get<{ success: boolean; entryAutoNo: string }>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber`,
      {
        params: {
          projectId: '0',
          fieldName: 'StaffVocNo',
          tableName: 'AccountStaffVoucher',
          formName: 'StaffVoucher',
        },
      }
    ).subscribe({
      next: (res) => {
        if (res.success) {
          this.voucherForm.patchValue({ vocNo: res.entryAutoNo });
        }
        this.cdr.detectChanges();
      },
      error: () => {
        const yr = new Date().getFullYear();
        const num = Math.floor(10000 + Math.random() * 90000);
        this.voucherForm.patchValue({
          vocNo: `VSF/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/${String(num).padStart(5, '0')}`,
        });
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Change Handlers ───────────────────────────────────────────────────────

  onAccountTypeChange(typeName: string): void {
    this.clearFieldError('accountType');
    this.voucherForm.patchValue({ accountName: '', nameThrough: '' });
    this.accountNameOptions = [];
    this.accountNameMap.clear();
    this.selectedAccountNameId = 0;
    this.showAccountNameModal = false;

    const typeId = this.accountTypeMap.get(typeName);
    if (!typeId) return;

    this.http.get<{ success: boolean; result: AccountName[] }>(
      `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName`,
      { params: { typeId: String(typeId) } }
    ).subscribe({
      next: (res) => {
        if (res.success) {
          this.accountNameOptions = res.result.map(a => ({ value: a.accountName, label: a.accountName }));
          this.accountNameMap.clear();
          res.result.forEach(a => this.accountNameMap.set(a.accountName, a.id));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetAccountName error:', err),
    });
  }

  onAccountNameChange(name: string): void {
    this.clearFieldError('accountName');
    this.selectedAccountNameId = this.accountNameMap.get(name) || 0;
    this.voucherForm.patchValue({ nameThrough: name });
    this.cdr.detectChanges();
  }

  get isStaffSalary(): boolean {
    const val = this.voucherForm.get('accountType')?.value || '';
    return val.toUpperCase().includes('STAFF');
  }

  // ─── Add Account Name Modal ───────────────────────────────────────────────

  onAddAccountName(): void {
    if (!this.isStaffSalary) return;
    this.accountNameModal = { isPrimary: false, accountName: '', accountHead: '', accountGroup: '', accountSubGroup: '' };
    this.showAccountNameModal = true;
    this.cdr.detectChanges();
  }

  onAccountNameModalClose(): void {
    this.showAccountNameModal = false;
    this.cdr.detectChanges();
  }

  onAccountNameModalSave(): void {
    if (!this.accountNameModal.accountName.trim()) {
      this.showAlert('Please enter an Account Name.');
      return;
    }
    const newName = this.accountNameModal.accountName.trim();
    if (this.accountNameOptions.some(o => o.value === newName)) {
      this.showAlert('This Account Name already exists.');
      return;
    }

    const typeName = this.voucherForm.get('accountType')?.value;
    const typeId = this.accountTypeMap.get(typeName) || 0;

    const body = {
      id: 0,
      accountTypeId: typeId,
      accountHeadId: 0,
      accountMainGroupId: 0,
      accountName: newName,
      active: 'Y',
      createdBy: this.authService.getEmployeeId?.() || 0,
      createdDt: new Date().toISOString(),
      ...(this.accountNameModal.isPrimary && {
        accountHead: this.accountNameModal.accountHead.trim(),
        accountGroup: this.accountNameModal.accountGroup.trim(),
        accountSubGroup: this.accountNameModal.accountSubGroup.trim(),
        isPrimary: true,
      }),
    };

    this.isAccountNameSaving = true;
    this.http.post<{ success: boolean; result?: AccountName; id?: number; message?: string }>(
      `${environment.apiBaseUrl}/api/SiteVoucher/AddAccountName`, body,
    ).subscribe({
      next: (res) => {
        this.isAccountNameSaving = false;
        if (res.success) {
          const newId = res.result?.id ?? (res as any).id ?? 0;
          this.accountNameOptions = [...this.accountNameOptions, { value: newName, label: newName }];
          this.accountNameMap.set(newName, newId);
          this.selectedAccountNameId = newId;
          this.voucherForm.patchValue({ accountName: newName, nameThrough: newName });
          this.showAccountNameModal = false;
        } else {
          this.showAlert(res.message?.trim() || 'Failed to add account name. Please try again.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isAccountNameSaving = false;
        console.error('AddAccountName error:', err);
        this.showAlert('Error adding account name.');
        this.cdr.detectChanges();
      },
    });
  }

  onClearAccountName(): void {
    const currentName = this.voucherForm.get('accountName')?.value;
    const id = this.selectedAccountNameId || this.accountNameMap.get(currentName) || 0;
    if (!currentName) return;

    if (id > 0) {
      this.http.delete<{ success: boolean }>(
        `${environment.apiBaseUrl}/api/SiteVoucher/DeleteAccountName`,
        { params: { id: String(id) } }
      ).subscribe({
        next: (res) => {
          if (res.success) {
            this.accountNameOptions = this.accountNameOptions.filter(o => o.value !== currentName);
            this.accountNameMap.delete(currentName);
            this.selectedAccountNameId = 0;
            this.voucherForm.patchValue({ accountName: '', nameThrough: '' });
          } else {
            this.showAlert('Could not delete account name.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('DeleteAccountName error:', err);
          this.showAlert('Error deleting account name.');
          this.cdr.detectChanges();
        },
      });
    } else {
      this.voucherForm.patchValue({ accountName: '', nameThrough: '' });
      this.selectedAccountNameId = 0;
      this.cdr.detectChanges();
    }
  }

  // ─── New Row — Project/Site cascade ───────────────────────────────────────

  onNewRowProjectChange(projectLabel: string): void {
    const found = this.originalProjects.find(p => p.projectName === projectLabel);
    this.newRow.projectId = found?.id || 0;
    this.newRow.projectName = projectLabel;
    this.newRow.siteId = 0;
    this.newRow.siteName = '';
    this.newRowErrors['projectName'] = false;
    this.newRowSiteOptions = [];

    if (found?.id) {
      this.loadSitesForNewRow(found.id);
    }
    this.cdr.detectChanges();
  }

  onNewRowSiteChange(val: string): void {
    const found = this.newRowOriginalSites.find(s => s.siteName === val);
    this.newRow.siteId = found ? found.id : 0;
    this.newRow.siteName = val;
    this.newRowErrors['siteName'] = false;
    this.cdr.detectChanges();
  }

  clearNewRow(): void {
    this.newRow = {
      projectId: 0, projectName: '', siteId: 0, siteName: '', paymentType: '',
      amount: '0.00', tdsPercent: '0.00', tdsAmount: 0.00, netAmount: 0.00,
    };
    this.newRowSiteOptions = [];
    this.newRowErrors = {};
    this.cdr.detectChanges();
  }

  private formatToTwoDecimal(value: any): string {
    if (!value || value === '' || value === '.') return '0.00';
    const num = parseFloat(value.toString().replace(/[^0-9.]/g, ''));
    return isNaN(num) ? '0.00' : num.toFixed(2);
  }

  onNewRowAmountInput(val: any): void {
    let cleaned = val ? val.toString().replace(/[^0-9.]/g, '') : '';
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
    this.newRow.amount = cleaned;
    this.recalcNewRow();
    this.newRowErrors['amount'] = false;
  }

  onNewRowTdsInput(val: any): void {
    let cleaned = val ? val.toString().replace(/[^0-9.]/g, '') : '';
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
    if (parseFloat(cleaned) > 100) cleaned = '100';

    const amt = parseFloat(String(this.newRow.amount)) || 0;
    if (parseFloat(cleaned) > amt) {
      this.showAlert(`TDS % cannot be greater than Amount (${amt.toFixed(2)}).`);
      this.newRow.tdsPercent = '0.00';
      this.recalcNewRow();
      return;
    }

    this.newRow.tdsPercent = cleaned;
    this.recalcNewRow();
  }

  onNewRowAmountBlur(): void {
    this.newRow.amount = this.formatToTwoDecimal(this.newRow.amount);
    this.recalcNewRow();
    this.cdr.detectChanges();
  }

  onNewRowTdsBlur(): void {
    this.newRow.tdsPercent = this.formatToTwoDecimal(this.newRow.tdsPercent);
    this.recalcNewRow();
    this.cdr.detectChanges();
  }

  private recalcNewRow(): void {
    const amountNum = parseFloat(this.newRow.amount) || 0;
    const tdsPercentNum = parseFloat(this.newRow.tdsPercent) || 0;
    this.newRow.tdsAmount = parseFloat(((amountNum * tdsPercentNum) / 100).toFixed(2));
    this.newRow.netAmount = parseFloat((amountNum - this.newRow.tdsAmount).toFixed(2));
    this.cdr.detectChanges();
  }

  addSiteWiseRow(): void {
    this.newRowErrors = {};
    let hasError = false;

    if (!this.newRow.projectName) { this.newRowErrors['projectName'] = true; hasError = true; }
    if (!this.newRow.siteName) { this.newRowErrors['siteName'] = true; hasError = true; }
    if (!this.newRow.paymentType) { this.newRowErrors['paymentType'] = true; hasError = true; }

    const amountNum = parseFloat(this.newRow.amount) || 0;
    if (amountNum <= 0) { this.newRowErrors['amount'] = true; hasError = true; }
    if (hasError) return;

    const duplicate = this.siteWiseRows.some(
      r => r.projectName === this.newRow.projectName && r.siteName === this.newRow.siteName && r.paymentType === this.newRow.paymentType
    );
    if (duplicate) {
      this.showAlert(`"${this.newRow.siteName}" with payment type "${this.newRow.paymentType}" already exists.`);
      return;
    }

    this.siteWiseRows.push({
      id: rowCounter++,
      projectName: this.newRow.projectName,
      projectId: this.newRow.projectId,
      siteName: this.newRow.siteName,
      siteId: this.newRow.siteId,
      paymentType: this.newRow.paymentType,
      amount: amountNum,
      tdsPercent: parseFloat(this.newRow.tdsPercent) || 0,
      tdsAmount: this.newRow.tdsAmount,
      netAmount: this.newRow.netAmount,
    });

    this.clearNewRow();
    this.updateMainAmountFromSiteWise();
  }

  removeSiteWiseRow(id: number): void {
    this.siteWiseRows = this.siteWiseRows.filter(r => r.id !== id);
    this.updateMainAmountFromSiteWise();
    this.cdr.detectChanges();
  }

  get totalSiteAmount(): number { return this.siteWiseRows.reduce((s, r) => s + r.amount, 0); }
  get totalSiteTds(): number { return this.siteWiseRows.reduce((s, r) => s + r.tdsAmount, 0); }
  get totalSiteNet(): number { return this.siteWiseRows.reduce((s, r) => s + r.netAmount, 0); }
  get isNetAmountMatching(): boolean {
    const headerAmount = +this.voucherForm.getRawValue().amount || 0;
    return Math.abs(headerAmount - this.totalSiteNet) <= 0.01;
  }
  get headerAmount(): number { return +this.voucherForm.getRawValue().amount || 0; }

  // ─── Numeric helpers ──────────────────────────────────────────────────────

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
    if (this.activePaymentTab === 'sitewise') return;
    const input = event.target as HTMLInputElement;
    const currentValue = this.voucherForm.get('amount')?.value || '';
    if (currentValue === '0' || currentValue === '0.00' || currentValue === '' || parseFloat(currentValue) === 0) {
      input.value = '';
      this.voucherForm.get('amount')?.setValue('', { emitEvent: false });
    } else {
      input.select();
    }
  }

  onAmountInput(event: any): void {
    this.clearFieldError('amount');
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    input.value = val;
    this.voucherForm.get('amount')?.setValue(val, { emitEvent: false });
  }

  onAmountBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    if (!val || val === '.' || parseFloat(val) === 0) { val = '0.00'; }
    else { const num = parseFloat(val); val = !isNaN(num) ? num.toFixed(2) : '0.00'; }
    input.value = val;
    this.voucherForm.get('amount')?.setValue(val, { emitEvent: false });
  }

  formatIndian(value: number): string {
    if (!value || isNaN(value)) return '0.00';
    const isNeg = value < 0;
    const abs = Math.abs(value);
    const [intPart, decPart] = abs.toFixed(2).split('.');
    const lastThree = intPart.slice(-3);
    const other = intPart.slice(0, -3);
    const formatted = other.length > 0 ? other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree : lastThree;
    return (isNeg ? '-' : '') + formatted + '.' + decPart;
  }

  // ─── Edit / View data load ────────────────────────────────────────────────

  loadEditData(id: number): void {
    this.isLoading = true;
    this.http.get<{ success: boolean; result: any }>(
      `${environment.apiBaseUrl}/api/StaffVoucher/GetStafVoucherById`,
      { params: { id: String(id) } }
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success && res.result) {
          const d = res.result;

          // Load account names for the type
          if (d.accTypeId) {
            this.http.get<{ success: boolean; result: AccountName[] }>(
              `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName`,
              { params: { typeId: String(d.accTypeId) } }
            ).subscribe(anRes => {
              if (anRes.success) {
                this.accountNameOptions = anRes.result.map(a => ({ value: a.accountName, label: a.accountName }));
                anRes.result.forEach(a => this.accountNameMap.set(a.accountName, a.id));
                this.selectedAccountNameId = d.accountNameId || this.accountNameMap.get(d.accountName) || 0;
              }
              this.cdr.detectChanges();
            });
          }

          const typeName = this.accountTypeIdMap.get(d.accTypeId) || '';
          const modeName = this.modeIdToNameMap.get(d.paymentMode) || '';

          this.preparedBy = d.createdName || this.authService.getEmployeeName() || '';

          this.voucherForm.patchValue({
            vocNo: d.staffVocNo || '',
            entryDate: d.vocDate ? d.vocDate.substring(0, 10) : this.getCurrentDate(),
            vocType: d.vocType || 'P',
            staffName: String(d.employeeId || ''),
            mode: modeName || d.payModeName || '',
            accountType: typeName,
            amount: d.vocAmount != null ? (+d.vocAmount).toFixed(2) : '0.00',
            accountName: d.accountName || '',
            payFor: d.payFor || '',
            nameThrough: d.nameThrough || '',
            narration: d.remarks || '',
            chequeNo: d.chequeNo || '',
            chequeDate: d.chequeDate ? d.chequeDate.substring(0, 10) : this.getCurrentDate(),
            bankName: d.bankId || '',
            acPayee: d.accountPayee === 1,
          });

          const swPayments = d.accStaffVocSWpaymentS;
          if (Array.isArray(swPayments) && swPayments.length > 0) {
            this.activePaymentTab = 'sitewise';
            this.siteWiseRows = swPayments.map((sw: any) => ({
              id: rowCounter++,
              projectName: sw.projectName || '',
              projectId: sw.projectId || 0,
              siteName: sw.siteName || '',
              siteId: sw.siteId || 0,
              paymentType: sw.payType || sw.payTypeName || '',
              amount: sw.amount || 0,
              tdsPercent: sw.tdsPercentage || 0,
              tdsAmount: sw.tdsAmount || 0,
              netAmount: sw.netAmount || 0,
            }));
          } else {
            this.activePaymentTab = 'direct';
          }
        }
        if (this.isViewMode) this.voucherForm.disable();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('GetStafVoucherById error:', err);
        this.showAlert('Failed to load voucher data.');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Save / Update ────────────────────────────────────────────────────────

  onSave(): void {
    const payload = this.validateAndBuild();
    if (!payload) return;
    this.isLoading = true;
    this.http.post<{ success: boolean; message?: string }>(
      `${environment.apiBaseUrl}/api/StaffVoucher/AddStaffVoc`, payload,
    ).subscribe({
      next: (res) => this.handleSaveResponse(res.success, false, res.message),
      error: (err) => this.handleSaveError(err),
    });
  }

  onUpdate(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;
    this.isLoading = true;
    this.http.put<{ success: boolean; message?: string }>(
      `${environment.apiBaseUrl}/api/StaffVoucher/UpdateAccountStafVoucher?id=${this.updateId}`, payload,
    ).subscribe({
      next: (res) => this.handleSaveResponse(res.success, true, res.message),
      error: (err) => this.handleSaveError(err),
    });
  }

  private validateAndBuild(): object | null {
    if (!this.validateForm()) return null;

    if (this.activePaymentTab === 'sitewise') {
      if (this.siteWiseRows.length === 0) {
        this.showAlert('Please add at least one site wise payment row.');
        return null;
      }
      const headerAmt = parseFloat(this.voucherForm.getRawValue().amount) || 0;
      const totalNet = parseFloat(this.totalSiteNet.toFixed(2));
      if (Math.abs(headerAmt - totalNet) > 0.01) {
        this.fieldValidationErrors['amount'] = true;
        this.validationErrors['amount'] = `Must equal Net Amount total (${this.formatIndian(totalNet)})`;
        this.showAlert(`Sum of Net Amounts (${this.formatIndian(totalNet)}) must equal the header Amount (${this.formatIndian(headerAmt)}).`);
        return null;
      }
    }

    return this.buildPayload(this.voucherForm.getRawValue());
  }

  private buildPayload(f: any): object {
    const accountTypeId = this.accountTypeMap.get(f.accountType) || 0;
    const accountNameId = this.selectedAccountNameId || this.accountNameMap.get(f.accountName) || 0;
    const employeeId = parseInt(f.staffName) || 0;
    const payModeId = this.modeIdMap.get(f.mode) || 0;
    const createdBy = this.authService.getEmployeeId?.() || 0;
    const today = new Date().toISOString();

    const swPayments = this.activePaymentTab === 'sitewise' && this.siteWiseRows.length > 0
      ? this.siteWiseRows.map(r => ({
        id: 0,
        staffVocherId: this.updateId || 0,
        payType: r.paymentType,
        amount: r.amount,
        tdsPercentage: r.tdsPercent,
        tdsAmount: r.tdsAmount,
        netAmount: r.netAmount,
        purOrdMasId: 0,
        purOrdBillMasId: 0,
        workOrderId: 0,
        workId: 0,
        nmrWorkDetId: 0,
        siteId: r.siteId,
        projectId: r.projectId,
        reqAmount: r.amount,
        paymentReqId: 0,
        nmrWorkId: 0,
        projectName: r.projectName,
        siteName: r.siteName,
      }))
      : [];

    return {
      id: this.updateId || 0,
      staffVocNo: f.vocNo || '',
      employeeId,
      vocType: f.vocType || 'P',
      vocDate: f.entryDate || this.getCurrentDate(),
      accTypeId: accountTypeId,
      payFor: f.payFor || '',
      paymentMode: payModeId,
      payType: this.activePaymentTab === 'sitewise' ? 'SP' : 'DP',
      vocAmount: parseFloat(f.amount) || 0,
      paidBy: createdBy,
      companyId: 0,
      remarks: f.narration || '',
      bankId: this.isChequeMode ? (Number(f.bankName) || 0) : 0,
      chequeNo: this.isChequeMode ? (f.chequeNo || '') : '',
      chequeDate: this.isChequeMode ? (f.chequeDate || today.substring(0, 10)) : today.substring(0, 10),
      nameThrough: f.nameThrough || '',
      requisitionId: 0,
      accountPayee: this.isChequeMode && f.acPayee ? 1 : 0,
      projectId: swPayments.length > 0 ? (swPayments[0].projectId || 0) : 0,
      verifyBy: this.isVerifyMode ? createdBy : 0,
      verifyStatus: this.isVerifyMode ? 'Y' : 'N',
      verifyDate: today,
      createdBy,
      createdDate: today,
      accountNameId,
      projectName: '',
      companyName: '',
      accountName: f.accountName || '',
      payModeName: f.mode || '',
      createdName: '',
      paidByName: '',
      status: 'PENDING',
      accStaffVocSWpaymentS: swPayments,
    };
  }

  private handleSaveResponse(success: boolean, isUpdate: boolean, responseMessage?: string): void {
    this.isLoading = false;
    const redirectUrl = this.getRedirectUrl();
    if (success) {
      const message = responseMessage?.trim() ||
        (this.isApproveMode ? 'Staff voucher approved successfully!' :
          this.isVerifyMode ? 'Staff voucher verified successfully!' :
            isUpdate ? 'Staff voucher updated successfully!' : 'Staff voucher saved successfully!');
      this.ngZone.run(() => {
        this.successModalService.show({
          message,
          ctaText: 'Go to List Page',
          onCTA: () => this.router.navigate([redirectUrl]),
          autoHideDuration: 2000,
          autoRedirectUrl: redirectUrl,
        });
      });
    } else {
      this.showAlert(
        responseMessage?.trim() ||
        (this.isApproveMode ? 'Failed to approve voucher.' :
          this.isVerifyMode ? 'Failed to verify voucher.' :
            isUpdate ? 'Failed to update voucher.' : 'Failed to save voucher.')
      );
    }
    this.cdr.detectChanges();
  }

  private handleSaveError(err: any): void {
    this.isLoading = false;
    console.error('Save/Update error:', err);
    this.showAlert('An error occurred while saving. Please try again.');
    this.cdr.detectChanges();
  }

  private getRedirectUrl(): string {
    if (this.fromPage) return `/${this.fromPage}`;
    if (this.isApproveMode || this.isVerifyMode) return '/staff-voucher-approval-list';
    return '/staff-voucher-list';
  }

  // ─── Validation ────────────────────────────────────────────────────────────

  private validateForm(): boolean {
    this.voucherForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    const f = this.voucherForm.getRawValue();
    let valid = true;

    const required: { key: string; label: string }[] = [
      { key: 'staffName', label: 'Staff Name' },
      { key: 'vocType', label: 'Voc Type' },
      { key: 'accountType', label: 'Account Type' },
      { key: 'accountName', label: 'Account Name' },
      { key: 'payFor', label: 'Pay For' },
      { key: 'amount', label: 'Amount' },
    ];

    for (const field of required) {
      if (!f[field.key]) {
        this.fieldValidationErrors[field.key] = true;
        this.validationErrors[field.key] = 'Required';
        valid = false;
      }
    }

    if (f.amount && parseFloat(f.amount) <= 0) {
      this.fieldValidationErrors['amount'] = true;
      this.validationErrors['amount'] = 'Amount must be greater than zero';
      valid = false;
    }

    if (!valid) this.showAlert('Please fill all required fields.');
    this.cdr.detectChanges();
    return valid;
  }

  clearFieldError(field: string): void {

    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  // ─── Clear ─────────────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const vocNo = this.voucherForm.get('vocNo')?.value;
    this.voucherForm.reset({
      vocNo,
      entryDate: this.getCurrentDate(),
      vocType: 'P',
      staffName: '',
      mode: '',
      accountType: '',
      amount: '0.00',
      accountName: '',
      payFor: '',
      nameThrough: '',
      narration: '',
    });
    this.siteWiseRows = [];
    this.activePaymentTab = 'direct';
    this.showClearConfirm = false;
    this.accountNameOptions = [];
    this.accountNameMap.clear();
    this.selectedAccountNameId = 0;
    this.newRowSiteOptions = [];
    this.showAccountNameModal = false;
    this.accountNameModal = { isPrimary: false, accountName: '', accountHead: '', accountGroup: '', accountSubGroup: '' };
    this.newRow = { projectId: 0, projectName: '', siteId: 0, siteName: '', paymentType: '', amount: '0.00', tdsPercent: '0.00', tdsAmount: 0, netAmount: 0 };
    this.newRowErrors = {};
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.voucherForm.markAsPristine();
    this.voucherForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  // ─── Alert ─────────────────────────────────────────────────────────────────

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

  onTabChange(tab: 'direct' | 'sitewise'): void {
    this.activePaymentTab = tab;
    if (tab === 'sitewise') {
      this.updateMainAmountFromSiteWise();
    }
    this.cdr.detectChanges();
  }

  private updateMainAmountFromSiteWise(): void {
    this.voucherForm.get('amount')?.setValue(this.totalSiteNet.toFixed(2), { emitEvent: false });
  }


  onRowInputFocus(event: any, rowId?: number): void {
    if (rowId !== undefined) this.editingAmountRowId = rowId;
    const input = event.target as HTMLInputElement;
    const raw = parseFloat(input.value.replace(/,/g, '')) || 0;
    input.value = raw === 0 ? '' : raw.toString();
    input.select();
  }

  onRowAmountBlur(row: SiteWiseRow, event: any): void {
    this.editingAmountRowId = null;
    const raw = (event.target as HTMLInputElement).value.replace(/,/g, '');
    const num = parseFloat(raw) || 0;
    row.amount = num;
    row.tdsAmount = parseFloat(((num * row.tdsPercent) / 100).toFixed(2));
    row.netAmount = parseFloat((num - row.tdsAmount).toFixed(2));
    (event.target as HTMLInputElement).value = this.formatIndian(num);
    this.updateMainAmountFromSiteWise();
    this.cdr.detectChanges();
  }

  onRowAmountInput(row: SiteWiseRow, event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    const num = parseFloat(val) || 0;
    row.amount = num;
    row.tdsAmount = parseFloat(((num * row.tdsPercent) / 100).toFixed(2));
    row.netAmount = parseFloat((num - row.tdsAmount).toFixed(2));
    this.updateMainAmountFromSiteWise();
    this.cdr.detectChanges();
  }

onRowTdsBlur(row: SiteWiseRow, event: any): void {
  const input = event.target as HTMLInputElement;
  const tds = Math.min(100, parseFloat(input.value) || 0);
  if (tds > row.amount) {
    row.tdsPercent = 0;
    row.tdsAmount = 0;
    row.netAmount = row.amount;
    input.value = '0.00';
    this.updateMainAmountFromSiteWise();
    this.cdr.detectChanges();
    setTimeout(() =>
      this.showAlert(`TDS % cannot be greater than Amount (${this.formatIndian(row.amount)}).`)
    );
    return;
  }
  row.tdsPercent = tds;
  row.tdsAmount = parseFloat(((row.amount * tds) / 100).toFixed(2));
  row.netAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));
  input.value = tds.toFixed(2);
  this.updateMainAmountFromSiteWise();
  this.cdr.detectChanges();
}

onRowTdsInput(row: SiteWiseRow, event: any): void {
  const input = event.target as HTMLInputElement;
  let val = input.value.replace(/[^0-9.]/g, '');
  const parts = val.split('.');
  if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
  if (parseFloat(val) > 100) {
    val = '100';
    input.value = val;
  }
  // Live recalc preview (don't update row.tdsPercent yet — wait for blur)
  const tds = parseFloat(val) || 0;
  row.tdsAmount = parseFloat(((row.amount * tds) / 100).toFixed(2));
  row.netAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));
  this.updateMainAmountFromSiteWise();
  this.cdr.detectChanges();
}

  onBack(): void {
    const url = this.fromPage ? `/${this.fromPage}` : '/staff-voucher-approval-list';
    this.router.navigate([url]);
  }

  onExit(): void { this.navigationHistory.goBack(); }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
