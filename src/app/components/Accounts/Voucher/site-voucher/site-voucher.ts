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
import { ConfirmModalComponent } from '../../../../shared/form/modal/confirm-modal/confirm-modal';
import { ActivatedRoute, Router } from '@angular/router';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { environment } from '../../../../../environment/environment';

// ─── Constants ────────────────────────────────────────────────────────────────

const BASE_URL = `${environment.apiBaseUrl}/api`;

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface SiteWiseRow {
  id: number;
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

interface AccountPayFor {
  id: number;
  accountPayForName: string;
  accountPayForType: string;
}

interface AccountName {
  id: number;
  accountName: string;
  accountTypeId: number;
  accountTypeName: string;
}

interface Company {
  companyId: number;
  companyName: string;
}

interface Project {
  id: number;
  projectName: string;
}

interface Site {
  id: number;
  siteName: string;
}

interface SiteVoucherImage {
  id: number;
  name: string;
  url: string;
}

let rowCounter = 1;

@Component({
  selector: 'app-site-voucher',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './site-voucher.html',
})
export class SiteVoucher implements OnInit {
  // ─── Payment type tab ──────────────────────────────────────────────────────
  activePaymentTab: 'direct' | 'sitewise' = 'direct';
  editingAmountRowId: number | null = null;

  preparedBy: string = '';

  voucherForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  isApproveMode = false;
  isVerifyMode = false;
  private fromPage = '';
  private updateId: number | null = null;
  newRowErrors: Record<string, boolean> = {};

  originalProjects: Project[] = [];
  originalSites: Site[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Site Voucher',
    redirectURL: '/site-voucher-list',
    rightButtonText: 'List',
    hideCTA: true,
    showRightButton: true,
  };

  paymentTypeOptions: { value: string; label: string }[] = [];
  private paymentTypeIdMap: Map<string, number> = new Map();

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions: { value: string; label: string }[] = [];
  companyOptions: { value: string; label: string }[] = [];
  accountTypeOptions: { value: string; label: string }[] = [];
  accountNameOptions: { value: string; label: string }[] = [];
  modeOptions: { value: string; label: string }[] = [];
  paidByOptions: { value: string; label: string }[] = [];
  payForOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  private modeIdMap: Map<string, number> = new Map();

  // Internal maps for IDs (needed for API payloads)
  private accountTypeMap: Map<string, number> = new Map();
  private accountNameMap: Map<string, number> = new Map();
  private payForMap: Map<string, string> = new Map();
  private payForIdMap: Map<string, number> = new Map();
  private selectedCompanyId = 0;
  private selectedProjectId = 0;

  bankOptions: { value: any; label: string }[] = [];

  // Static options
  vocTypeOptions: { value: string; label: string }[] = [
    { value: 'P', label: 'PAYMENT' },
    { value: 'R', label: 'RECEIPT' },
  ];

  paidFromOptions: { value: string; label: string }[] = [
    { value: '1', label: 'Petty Cash' },
    { value: '2', label: 'Prepaid Card' },
  ];

  // ─── Site wise table ───────────────────────────────────────────────────────
  siteWiseRows: SiteWiseRow[] = [];

  newRow: {
    siteId: number;
    siteName: string;
    paymentType: string;
    amount: number | string;
    tdsPercent: number | string;
    tdsAmount: number;
    netAmount: number;
  } = {
      siteId: 0,
      siteName: '',
      paymentType: '',
      amount: '0.00',
      tdsPercent: '0.00',
      tdsAmount: 0,
      netAmount: 0,
    };

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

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

  accountHeadOptions: { value: string; label: string }[] = [];
  accountGroupOptions: { value: string; label: string }[] = [];
  accountSubGroupOptions: { value: string; label: string }[] = [];

  private selectedAccountNameId = 0;

  // ─── Image Upload ──────────────────────────────────────────────────────────
  newUploadedFiles: File[] = [];
  newUploadPreviews: string[] = [];

  // ─── Image List Modal ─────────────────────────────────────────────────────
  showSiteVoucherImageModal = false;
  siteVoucherImages: SiteVoucherImage[] = [];
  siteVoucherImagesLoading = false;
  siteVoucherImagesError: string | null = null;

  /**
   * CHANGED: Tracks the count of saved images so the badge on the
   * Images button stays correct even when the modal is closed.
   */
  siteVoucherImageCount = 0;

  // ─── Delete Image Confirm ──────────────────────────────────────────────────
  showDeleteImageConfirm = false;
  deleteImageConfirmStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  deleteImageErrorMessage = '';
  private pendingDeleteImage: SiteVoucherImage | null = null;
  deletingImageId: number | null = null;

  // ─── CHANGED: Lightbox state ───────────────────────────────────────────────
  lightbox: { open: boolean; url: string; name: string } = {
    open: false,
    url: '',
    name: '',
  };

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

      if (
        this.fromPage === 'site-voucher-approval-list' ||
        this.fromPage === 'site-voucher-approval-pending'
      ) {
        this.containerConfig.showRightButton = false;
      } else {
        this.containerConfig.showRightButton = true;
      }

      if (
        (this.isEditMode || this.isViewMode || this.isApproveMode || this.isVerifyMode) &&
        id > 0
      ) {
        this.updateId = id;
        this.loadEditData(id);
        // Pre-fetch image count so the badge shows on load
        this.fetchImageCount(id);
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
      projectName: ['', Validators.required],
      company: ['', Validators.required],
      accountType: ['', Validators.required],
      mode: ['BY CASH', Validators.required],
      accountName: ['', Validators.required],
      paidBy: [{ value: this.authService.getEmployeeName(), disabled: false }],
      payFor: ['', Validators.required],
      amount: ['', Validators.required],
      paidFrom: ['', Validators.required],
      nameThrough: [''],
      narration: [''],
      chequeNo: [''],
      chequeDate: [this.getCurrentDate()],
      bankName: [''],
      acPayee: [false],
    });
  }

  // ─── Dropdowns ─────────────────────────────────────────────────────────────

  loadDropdowns(): void {
    this.loadAccountTypes();
    this.loadPayForOptions();
    this.loadModeOptions();
    this.loadPaidByOptions();
    this.loadProjects();
    this.loadPaymentTypes();
  }

  getPaymentTypeLabel(value: string): string {
    return this.paymentTypeOptions.find((o) => o.value === value)?.label || value;
  }

  private loadPaymentTypes(): void {
    this.http
      .get<{
        success: boolean;
        result: { id: number; paymentTypeName: string; paymentTypeValue: string; active: string }[];
      }>(`${BASE_URL}/SiteVoucher/GetPaymentTypeDet`)
      .subscribe({
        next: (res) => {
          if (res.success) {
            const active = res.result.filter((p) => p.active === 'Y');
            this.paymentTypeOptions = active.map((p) => ({
              value: p.paymentTypeValue,
              label: p.paymentTypeName,
            }));
            this.paymentTypeIdMap.clear();
            active.forEach((p) => this.paymentTypeIdMap.set(p.paymentTypeValue, p.id));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetPaymentTypeDet error:', err),
      });
  }

  get isChequeMode(): boolean {
    return this.voucherForm.get('mode')?.value === 'BY CHEQUE';
  }

  /**
   * CHANGED: Replaces [isStaffSalary].
   * The + button on Account Name is now enabled for:
   *   MD, Labour, Others, Site-Others, Staff
   * (case-insensitive partial match)
   */
  get isAccountNameAddAllowed(): boolean {
    const val = (this.voucherForm.get('accountType')?.value || '').toUpperCase().trim();
    if (!val) return false;
    return (
      val.includes('MD') ||
      val.includes('LABOUR') ||
      val.includes('OTHERS') ||
      val.includes('SITE-OTHERS') ||
      val.includes('SITE OTHERS')
      // val.includes('STAFF')
    );
  }

  /** @deprecated Use isAccountNameAddAllowed instead */
  get isStaffSalary(): boolean {
    return this.isAccountNameAddAllowed;
  }

  private getRedirectUrl(): string {
    if (this.fromPage) {
      return `/${this.fromPage}`;
    }
    if (this.isApproveMode || this.isVerifyMode) {
      return '/site-voucher-approval-list';
    }
    return '/site-voucher-list';
  }

  private loadAccountTypes(): void {
    this.http
      .get<{ success: boolean; result: AccountType[] }>(`${BASE_URL}/SiteVoucher/GetAccountType`)
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.accountTypeOptions = res.result.map((a) => ({
              value: a.accountTypeName,
              label: a.accountTypeName,
            }));
            this.accountTypeMap.clear();
            res.result.forEach((a) => this.accountTypeMap.set(a.accountTypeName, a.id));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetAccountType error:', err),
      });
  }

  private loadPayForOptions(): void {
    this.http
      .get<{ success: boolean; result: AccountPayFor[] }>(`${BASE_URL}/SiteVoucher/GetAccountPayFor`)
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.payForOptions = res.result.map((p) => ({
              value: p.accountPayForName,
              label: p.accountPayForName,
            }));
            this.payForMap.clear();
            this.payForIdMap.clear();
            res.result.forEach((p) => {
              this.payForMap.set(p.accountPayForName, p.accountPayForType?.trim());
              this.payForIdMap.set(p.accountPayForName, p.id);
            });
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetAccountPayFor error:', err),
      });
  }

  loadModeOptions(): void {
    this.http.get<any>(`${BASE_URL}/GenericMaster/GetPaymentMode`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.modeOptions = res.result.map((m: any) => ({
            value: m.payMode?.trim(),
            label: m.payMode?.trim(),
          }));
          this.modeIdMap.clear();
          res.result.forEach((m: any) => this.modeIdMap.set(m.payMode?.trim(), m.id));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load payment modes:', err),
    });
  }

  private loadPaidByOptions(): void {
    this.paidByOptions = [
      { value: this.authService.getEmployeeName(), label: this.authService.getEmployeeName() },
    ];
  }


  loadBanks(companyId: number, bankIdToSelect?: number): void {
    if (!companyId) { this.bankOptions = []; return; }
    this.http.get<any>(`${BASE_URL}/SiteVoucher/GetBankByCompany?id=${companyId}`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.bankOptions = res.result.map((b: any) => ({
            value: b.id,          // ← number, not string
            label: b.bankName?.trim(),
          }));
          if (bankIdToSelect) {
            // patch AFTER options are ready
            this.voucherForm.patchValue({ bankName: bankIdToSelect });
          }
        } else {
          this.bankOptions = [];
        }
        this.cdr.detectChanges();
      },
      error: () => { this.bankOptions = []; },
    });
  }

  loadProjects(): void {
    this.http.get<any>(`${BASE_URL}/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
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
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load projects:', err),
    });
  }

  loadSites(projectId: number, callback?: () => void): void {
    this.http
      .get<any>(`${BASE_URL}/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`)
      .subscribe({
        next: (res) => {
          this.originalSites = res?.result || [];
          this.siteOptions = this.originalSites.map((s) => ({
            value: s.siteName,
            label: s.siteName,
          }));
          this.cdr.detectChanges();
          callback?.();
        },
        error: (err) => {
          console.error('Failed to load sites:', err);
          callback?.();
        },
      });
  }

  generateVocNo(): void {
    this.http
      .get<{ success: boolean; entryAutoNo: string }>(`${BASE_URL}/GenericMaster/GetAutoNumber`, {
        params: {
          projectId: '0',
          fieldName: 'SiteVoucherNo',
          tableName: 'AccountSiteVoucher',
          formName: 'AccountSiteVoucher',
        },
      })
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.voucherForm.patchValue({ vocNo: res.entryAutoNo });
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('GetAutoNumber error:', err);
          const yr = new Date().getFullYear();
          const num = Math.floor(10000 + Math.random() * 90000);
          this.voucherForm.patchValue({
            vocNo: `VST/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/${String(num).padStart(5, '0')}`,
          });
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Change Handlers ───────────────────────────────────────────────────────

  onProjectChange(projectLabel: string): void {
    this.clearFieldError('projectName');
    this.voucherForm.patchValue({ company: '', bankName: '' });
    this.companyOptions = [];
    this.bankOptions = [];
    this.selectedCompanyId = 0;
    this.siteOptions = [];
    this.siteWiseRows = [];

    const found = this.originalProjects.find((p) => p.projectName === projectLabel);
    const projectId = found?.id || 0;
    this.selectedProjectId = projectId;

    if (!projectId) return;

    this.loadSites(projectId);

    this.http
      .get<{ success: boolean; result: Company }>(`${BASE_URL}/SiteVoucher/GetCompanyByProject`, {
        params: { projectId: String(projectId) },
      })
      .subscribe({
        next: (res) => {
          if (res.success && res.result) {
            this.selectedCompanyId = res.result.companyId;
            this.companyOptions = [
              { value: res.result.companyName, label: res.result.companyName },
            ];
            this.voucherForm.patchValue({ company: res.result.companyName });
            this.loadBanks(this.selectedCompanyId);
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetCompanyByProject error:', err),
      });
  }

  onAccountTypeChange(typeName: string): void {
    this.clearFieldError('accountType');
    this.voucherForm.patchValue({ accountName: '', nameThrough: '' });
    this.accountNameOptions = [];
    this.accountNameMap.clear();
    this.selectedAccountNameId = 0;
    this.showAccountNameModal = false;

    const typeId = this.accountTypeMap.get(typeName);
    if (!typeId) return;

    this.http
      .get<{ success: boolean; result: AccountName[] }>(`${BASE_URL}/SiteVoucher/GetAccountName`, {
        params: { typeId: String(typeId) },
      })
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.accountNameOptions = res.result.map((a) => ({
              value: a.accountName.trim(),   // ← ADD .trim()
              label: a.accountName.trim(),   // ← ADD .trim()
            }));
            this.accountNameMap.clear();
            res.result.forEach((a) => this.accountNameMap.set(a.accountName, a.id));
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

  onAddAccountName(): void {
    if (!this.isAccountNameAddAllowed) return;
    this.accountNameModal = {
      isPrimary: false,
      accountName: '',
      accountHead: '',
      accountGroup: '',
      accountSubGroup: '',
    };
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

    const typeName = this.voucherForm.get('accountType')?.value;
    const typeId = this.accountTypeMap.get(typeName) || 0;

    const body = {
      id: 0,
      accountTypeId: typeId,
      accountHeadId: 0,
      accountMainGroupId: 0,
      accountName: this.accountNameModal.accountName.trim(),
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

    this.http
      .post<{ success: boolean; result?: AccountName; id?: number }>(
        `${BASE_URL}/SiteVoucher/AddAccountName`,
        body,
      )
      .subscribe({
        next: (res) => {
          this.isAccountNameSaving = false;
          if (res.success) {
            const newName = this.accountNameModal.accountName.trim();
            const newId = res.result?.id ?? (res as any).id ?? 0;

            this.accountNameOptions = [
              ...this.accountNameOptions,
              { value: newName, label: newName },
            ];
            this.accountNameMap.set(newName, newId);
            this.selectedAccountNameId = newId;

            this.voucherForm.patchValue({ accountName: newName, nameThrough: newName });
            this.showAccountNameModal = false;
          } else {
            this.showAlert('Failed to add account name. Please try again.');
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

  clearNewRow(): void {
    this.newRow = {
      siteId: 0,
      siteName: '',
      paymentType: '',
      amount: '0.00',
      tdsPercent: '0.00',
      tdsAmount: 0,
      netAmount: 0,
    };
    this.newRowErrors = {};
    this.cdr.detectChanges();
  }

  onClearAccountName(): void {
    const currentName = this.voucherForm.get('accountName')?.value;
    const id = this.selectedAccountNameId || this.accountNameMap.get(currentName) || 0;

    if (!currentName) return;

    if (id > 0) {
      this.http
        .delete<{ success: boolean }>(`${BASE_URL}/SiteVoucher/DeleteAccountName`, {
          params: { id: String(id) },
        })
        .subscribe({
          next: (res) => {
            if (res.success) {
              this.accountNameOptions = this.accountNameOptions.filter(
                (o) => o.value !== currentName,
              );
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

  // ─── Image Upload ──────────────────────────────────────────────────────────

  onImageFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const files = Array.from(input.files);
    files.forEach((file) => {
      const alreadyAdded = this.newUploadedFiles.some(
        (f) => f.name === file.name && f.size === file.size,
      );
      if (alreadyAdded) return;

      this.newUploadedFiles.push(file);

      const reader = new FileReader();
      reader.onload = (e) => {
        this.newUploadPreviews.push(e.target?.result as string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    });

    input.value = '';
    this.cdr.detectChanges();
  }

  removeNewUploadedFile(index: number): void {
    this.newUploadedFiles.splice(index, 1);
    this.newUploadPreviews.splice(index, 1);
    this.cdr.detectChanges();
  }

  clearNewUploadedFiles(): void {
    this.newUploadedFiles = [];
    this.newUploadPreviews = [];
  }

  // ─── Image List Modal ─────────────────────────────────────────────────────

  /**
   * CHANGED: openSiteVoucherImageModal now works even without updateId
   * (so pending uploads can be reviewed before saving).
   * For new vouchers without an ID yet, only pending images are shown.
   */
  openSiteVoucherImageModal(): void {
    this.showSiteVoucherImageModal = true;
    this.siteVoucherImages = [];
    this.siteVoucherImagesError = null;

    if (!this.updateId) {
      // No saved voucher yet — only show pending uploads
      this.siteVoucherImagesLoading = false;
      this.cdr.detectChanges();
      return;
    }

    this.siteVoucherImagesLoading = true;
    this.cdr.detectChanges();

    this.http
      .get<SiteVoucherImage[]>(`${BASE_URL}/SiteVoucher/GetSiteVoucherImageList`, {
        params: { id: String(this.updateId) },
      })
      .subscribe({
        next: (response) => {
          this.siteVoucherImages = Array.isArray(response) ? response : [];
          this.siteVoucherImageCount = this.siteVoucherImages.length;
          this.siteVoucherImagesLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.siteVoucherImagesError = 'Failed to load images. Please try again.';
          this.siteVoucherImagesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  closeSiteVoucherImageModal(): void {
    this.showSiteVoucherImageModal = false;
    this.siteVoucherImages = [];
    this.siteVoucherImagesError = null;
    this.cdr.detectChanges();
  }

  /**
   * CHANGED: Pre-fetch image count for the badge when editing/viewing.
   */
  private fetchImageCount(id: number): void {
    this.http
      .get<SiteVoucherImage[]>(`${BASE_URL}/SiteVoucher/GetSiteVoucherImageList`, {
        params: { id: String(id) },
      })
      .subscribe({
        next: (response) => {
          this.siteVoucherImageCount = Array.isArray(response) ? response.length : 0;
          this.cdr.detectChanges();
        },
        error: () => {
          this.siteVoucherImageCount = 0;
        },
      });
  }

  /**
   * CHANGED: Opens the lightbox overlay instead of a new browser tab.
   */
  openLightbox(url: string, name: string): void {
    this.lightbox = { open: true, url, name };
    this.cdr.detectChanges();
  }

  closeLightbox(): void {
    this.lightbox = { open: false, url: '', name: '' };
    this.cdr.detectChanges();
  }

  /** @deprecated Kept for safety — replaced by openLightbox() */
  openImageViewer(img: SiteVoucherImage): void {
    this.openLightbox(img.url, img.name);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  deleteVoucherImage(img: SiteVoucherImage, event: Event): void {
    event.stopPropagation();
    this.pendingDeleteImage = img;
    this.deleteImageConfirmStatus = 'idle';
    this.deleteImageErrorMessage = '';
    this.showDeleteImageConfirm = true;
    this.cdr.detectChanges();
  }

  confirmDeleteImage(): void {
    if (!this.pendingDeleteImage) return;
    const img = this.pendingDeleteImage;

    this.deleteImageConfirmStatus = 'processing';
    this.cdr.detectChanges();

    this.http
      .delete<any>(`${BASE_URL}/SiteVoucher/DeleteSitVoucherImg`, {
        params: { Id: String(img.id) },
      })
      .subscribe({
        next: () => {
          this.siteVoucherImages = this.siteVoucherImages.filter((i) => i.id !== img.id);
          this.siteVoucherImageCount = this.siteVoucherImages.length;
          this.deleteImageConfirmStatus = 'success';
          this.deletingImageId = null;
          this.pendingDeleteImage = null;
          this.cdr.detectChanges();
        },
        error: () => {
          this.deleteImageConfirmStatus = 'error';
          this.deleteImageErrorMessage = 'Failed to delete image. Please try again.';
          this.deletingImageId = null;
          this.cdr.detectChanges();
        },
      });
  }

  cancelDeleteImage(): void {
    this.showDeleteImageConfirm = false;
    this.deleteImageConfirmStatus = 'idle';
    this.pendingDeleteImage = null;
    this.cdr.detectChanges();
  }

  // ─── Site Wise Table ───────────────────────────────────────────────────────

  onNewRowAmountInput(val: number): void {
    this.newRow.amount = val || 0;
    this.recalcNewRow();
  }

  onNewRowTdsInput(val: number): void {
    const amt = parseFloat(String(this.newRow.amount)) || 0;
    if (val > amt) {
      this.showAlert(`TDS % cannot be greater than Amount (${amt.toFixed(2)}).`);
      this.newRow.tdsPercent = '0.00';
      this.recalcNewRow();
      return;
    }
    this.newRow.tdsPercent = val || 0;
    this.recalcNewRow();
  }

  private recalcNewRow(): void {
    const amt = parseFloat(String(this.newRow.amount)) || 0;
    const tds = parseFloat(String(this.newRow.tdsPercent)) || 0;
    this.newRow.tdsAmount = parseFloat(((amt * tds) / 100).toFixed(2));
    this.newRow.netAmount = parseFloat((amt - this.newRow.tdsAmount).toFixed(2));
    this.cdr.detectChanges();
  }

  onNewRowSiteChange(val: string): void {
    const found = this.originalSites.find((s) => s.siteName === val);
    this.newRow.siteId = found ? found.id : 0;
    this.newRow.siteName = found ? found.siteName : val;
    this.newRowErrors['siteName'] = false;
  }

  addSiteWiseRow(): void {
    this.newRowErrors = {};
    let hasError = false;

    if (!this.newRow.siteName) {
      this.newRowErrors['siteName'] = true;
      hasError = true;
    }
    if (!this.newRow.paymentType) {
      this.newRowErrors['paymentType'] = true;
      hasError = true;
    }
    if (parseFloat(String(this.newRow.amount)) <= 0) {
      this.newRowErrors['amount'] = true;
      hasError = true;
    }

    if (hasError) return;

    const duplicate = this.siteWiseRows.some(
      (r) => r.siteName === this.newRow.siteName && r.paymentType === this.newRow.paymentType,
    );

    if (duplicate) {
      this.showAlert(
        `"${this.newRow.siteName}" with payment type "${this.newRow.paymentType}" already exists.`,
      );
      return;
    }

    this.siteWiseRows.push({
      id: rowCounter++,
      siteName: this.newRow.siteName,
      siteId: this.newRow.siteId,
      paymentType: this.newRow.paymentType,
      amount: parseFloat(String(this.newRow.amount)) || 0,
      tdsPercent: parseFloat(String(this.newRow.tdsPercent)) || 0,
      tdsAmount: this.newRow.tdsAmount,
      netAmount: this.newRow.netAmount,
    });

    this.newRow = {
      siteId: 0,
      siteName: '',
      paymentType: '',
      amount: '0.00',
      tdsPercent: '0.00',
      tdsAmount: 0,
      netAmount: 0,
    };
    this.newRowErrors = {};
    this.updateMainAmountFromSiteWise();
    this.cdr.detectChanges();
  }

  removeSiteWiseRow(id: number): void {
    this.siteWiseRows = this.siteWiseRows.filter((r) => r.id !== id);
    this.updateMainAmountFromSiteWise();
    this.cdr.detectChanges();
  }

  get totalSiteAmount(): number {
    return this.siteWiseRows.reduce((s, r) => s + r.amount, 0);
  }
  get totalSiteTds(): number {
    return this.siteWiseRows.reduce((s, r) => s + r.tdsAmount, 0);
  }
  get totalSiteNet(): number {
    return this.siteWiseRows.reduce((s, r) => s + r.netAmount, 0);
  }

  // ─── Numeric input helpers ────────────────────────────────────────────────

  blockNonNumeric(event: KeyboardEvent, allowDecimal = true): void {
    const input = event.target as HTMLInputElement;
    if (event.key === '-') {
      event.preventDefault();
      return;
    }
    const ok = new Set([
      'Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End',
    ]);
    if (ok.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (allowDecimal && event.key === '.' && !input.value.includes('.')) return;
    event.preventDefault();
  }

  onTabChange(tab: 'direct' | 'sitewise'): void {
    this.activePaymentTab = tab;
    if (tab === 'sitewise') {
      this.updateMainAmountFromSiteWise();
    }
    this.cdr.detectChanges();
  }

  private updateMainAmountFromSiteWise(): void {
    const total = this.totalSiteNet;
    this.voucherForm.get('amount')?.setValue(total.toFixed(2), { emitEvent: false });
  }

  onRowInputFocus(event: any, rowId?: number): void {
    if (rowId !== undefined) this.editingAmountRowId = rowId;
    const input = event.target as HTMLInputElement;
    const raw = parseFloat(input.value.replace(/,/g, '')) || 0;
    input.value = raw === 0 ? '' : raw.toString();
    input.select();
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
    const tds = parseFloat(input.value) || 0;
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
    }
  }

  onAmountFocus(event: any): void {
    if (this.activePaymentTab === 'sitewise') return;
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.voucherForm.get('amount')?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onAmountInput(event: any): void {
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
    const formatted =
      other.length > 0
        ? other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
        : lastThree;
    return (isNeg ? '-' : '') + formatted + '.' + decPart;
  }

  // ─── Edit / View ───────────────────────────────────────────────────────────
  loadEditData(id: number): void {
    this.isLoading = true;

    this.http
      .get<{ success: boolean; result: any }>(
        `${BASE_URL}/SiteVoucher/GetAccountSiteVoucherById`,
        { params: { id: String(id), CheckEdit: 'false' } },
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.success && res.result) {
            const d = res.result;

            const projObj = this.originalProjects.find(
              (p) => p.id === d.projectId || p.projectName === d.projectName,
            );
            const projLabel = projObj?.projectName || d.projectName || '';
            this.selectedProjectId = d.projectId || 0;

            if (d.projectId) {
              this.loadSites(d.projectId);
              this.selectedCompanyId = d.companyId || 0;
              this.companyOptions = d.companyName
                ? [{ value: d.companyName, label: d.companyName }]
                : [];
              // ← pass bankId so it patches AFTER options are ready
              this.loadBanks(this.selectedCompanyId, d.companyBankId || 0);
            }

            if (d.accountTypeId) {
              this.http
                .get<{ success: boolean; result: AccountName[] }>(
                  `${BASE_URL}/SiteVoucher/GetAccountName`,
                  { params: { typeId: String(d.accountTypeId) } },
                )
                .subscribe((anRes) => {
                  if (anRes.success) {
                    this.accountNameOptions = anRes.result.map((a) => ({
                      value: a.accountName.trim(),
                      label: a.accountName.trim(),
                    }));
                    anRes.result.forEach((a) => this.accountNameMap.set(a.accountName, a.id));
                    this.selectedAccountNameId =
                      d.accountNameId || this.accountNameMap.get(d.accountName) || 0;
                  }
                  this.cdr.detectChanges();
                });
            }

            this.preparedBy = d.createdName || this.authService.getEmployeeName() || '';

            this.voucherForm.patchValue({
              vocNo: d.siteVoucherNo || '',
              entryDate: d.siteVoucherDate
                ? d.siteVoucherDate.substring(0, 10)
                : this.getCurrentDate(),
              vocType: d.siteVoucherType,
              projectName: projLabel,
              company: d.companyName || '',
              accountType: d.accountTypeName || '',
              mode: d.payModeName || 'BY CASH',
              accountName: d.accountName?.trim() || '',
              paidBy: d.paidByName,
              payFor: d.accountPayForName || '',
              amount: d.siteVoucherAmount ? d.siteVoucherAmount.toFixed(2) : '0.00',
              paidFrom: d.paidFrom ? String(d.paidFrom) : '',
              nameThrough: d.nameThrough?.trim() || '',
              narration: d.remarks || '',
              chequeNo: d.cheQueNo || '',
              chequeDate: d.cheQueDate ? d.cheQueDate.substring(0, 10) : this.getCurrentDate(),
              // ← bankName patched inside loadBanks callback, not here
              acPayee: d.accountPayee === 1 || d.accountPayee === 'Y',
            });

            const swPayments = d.accountSiteVoucherSWPayments;
            if (Array.isArray(swPayments) && swPayments.length > 0) {
              this.activePaymentTab = 'sitewise';
              this.siteWiseRows = swPayments.map((sw: any) => ({
                id: rowCounter++,
                siteName: sw.siteName || '',
                siteId: sw.siteId || 0,
                paymentType: sw.paytypeDesc || '',
                amount: sw.amount || 0,
                tdsPercent: sw.tdsPercentage || 0,
                tdsAmount: sw.tdsAmount || 0,
                netAmount: sw.netAmount || 0,
              }));
            } else {
              this.activePaymentTab = 'direct';
            }
          }
          if (this.isViewMode) {
            this.voucherForm.disable();
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('GetAccountSiteVoucherById error:', err);
          this.showAlert('Failed to load voucher data.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Save / Update ─────────────────────────────────────────────────────────

  onSave(): void {
    const fd = this.validateAndBuildFormData();
    if (!fd) return;

    this.isLoading = true;

    this.http
      .post<{ success: boolean; message?: string }>(
        `${BASE_URL}/SiteVoucher/AddAccountSiteVoucher`,
        fd,
      )
      .subscribe({
        next: (res) => {
          this.clearNewUploadedFiles();
          this.handleSaveResponse(res.success, false, res.message);
        },
        error: (err) => this.handleSaveError(err),
      });
  }

  onUpdate(): void {
    if (!this.updateId) return;

    const fd = this.validateAndBuildFormData();
    if (!fd) return;

    this.isLoading = true;

    this.http
      .put<{ success: boolean; message?: string }>(
        `${BASE_URL}/SiteVoucher/UpdateAccountSiteVoucher`,
        fd,
        { params: { id: String(this.updateId) } },
      )
      .subscribe({
        next: (res) => {
          this.clearNewUploadedFiles();
          this.handleSaveResponse(res.success, true, res.message);
        },
        error: (err) => this.handleSaveError(err),
      });
  }

  private validateAndBuildFormData(): FormData | null {
    if (!this.validateForm()) return null;

    if (this.activePaymentTab === 'sitewise' && this.siteWiseRows.length === 0) {
      this.showAlert('Please add at least one site wise payment row.');
      return null;
    }

    return this.buildFormData(this.voucherForm.getRawValue());
  }

  private buildFormData(f: any): FormData {
    const accountTypeId = this.accountTypeMap.get(f.accountType) || 0;
    const accountNameId = this.selectedAccountNameId || this.accountNameMap.get(f.accountName) || 0;
    const payForType = this.payForMap.get(f.payFor) || '';
    const payModeId = this.getModeId(f.mode);
    const employeeId = this.authService.getEmployeeId?.() || 0;
    const today = new Date().toISOString();

    const swPayments =
      this.activePaymentTab === 'sitewise' && this.siteWiseRows.length > 0
        ? this.siteWiseRows.map((r) => ({
          id: 0,
          siteVoucherId: this.updateId || 0,
          siteId: r.siteId || 0,
          siteName: r.siteName,
          payType: r.paymentType,
          amount: r.amount,
          tdsPercentage: r.tdsPercent,
          tdsAmount: r.tdsAmount,
          netAmount: r.netAmount,
          reqAmount: r.amount,
          projectId: this.selectedProjectId,
          projectName: f.projectName || '',
          purOrdmasId: 0,
          nmrWorkDetId: 0,
          workId: 0,
          paymentReqId: 0,
          workOrderId: 0,
          nmrWorkId: 0,
          purOrdBillmasId: 0,
        }))
        : [];

    const fd = new FormData();

    this.newUploadedFiles.forEach((file) => fd.append('siteVouImg', file, file.name));

    fd.append('id', String(this.updateId || 0));
    fd.append('SiteVoucherNo', f.vocNo || '');
    fd.append('SiteVoucherDate', f.entryDate || this.getCurrentDate());
    fd.append('SiteVoucherType', f.vocType || 'P');
    fd.append('ProjectId', String(this.selectedProjectId));
    fd.append('ProjectName', f.projectName || '');
    fd.append('CompanyId', String(this.selectedCompanyId));
    fd.append('CompanyName', f.company || '');
    fd.append('AccountTypeId', String(accountTypeId));
    fd.append('AccountTypeName', f.accountType || '');
    fd.append('AccountNameId', String(accountNameId));
    fd.append('AccountName', f.accountName || '');
    fd.append('PayModeId', String(payModeId));
    fd.append('PayModeName', f.mode || '');
    fd.append('PaidBy', String(employeeId));
    fd.append('PaidByName', this.authService.getEmployeeName() || '');
    fd.append('AccountPayForName', f.payFor || '');
    fd.append('PayForType', payForType);
    fd.append('SiteVoucherAmount', String(parseFloat(f.amount) || 0));
    fd.append('PaidFrom', String(parseInt(f.paidFrom, 10) || 0));
    fd.append('NameThrough', f.nameThrough || '');
    fd.append('Remarks', f.narration || '-');
    fd.append('PaymentType', this.activePaymentTab === 'sitewise' ? 'SP' : 'DP');
    fd.append('Status', 'PENDING');
    fd.append('CreatedBy', String(employeeId));
    fd.append('CreatedDt', today);
    fd.append('CreatedName', this.authService.getEmployeeName() || '');
    fd.append('CheQueNo', this.isChequeMode ? f.chequeNo || '-' : '-');
    fd.append('CheQueDate', this.isChequeMode ? new Date(f.chequeDate).toISOString() : today);
    fd.append('CompanyBankId', String(this.isChequeMode ? parseInt(f.bankName, 10) || 0 : 0));
    fd.append('AccountPayee', f.acPayee ? '1' : '0');
    fd.append('RequisitionId', '0');
    fd.append('VerifyBy', String(this.isVerifyMode || this.isApproveMode ? employeeId : 0));
    fd.append('VerifyStatus', (this.isVerifyMode || this.isApproveMode) ? 'Y' : 'N');
    fd.append('VerifyDt', today);
    fd.append('ApprovedBy', String(this.isApproveMode ? employeeId : 0));
    fd.append('ApproveStatus', this.isApproveMode ? 'Y' : 'N');
    fd.append('ApproveDt', today);
    fd.append('ApprovedName', '');

    swPayments.forEach((row, i) => {
      const p = `accountSiteVoucherSWPayments[${i}]`;
      fd.append(`${p}.id`, String(row.id));
      fd.append(`${p}.siteVoucherId`, String(row.siteVoucherId));
      fd.append(`${p}.siteId`, String(row.siteId));
      fd.append(`${p}.siteName`, row.siteName);

      let paymentTypeValue = '';
      if (row.payType) {
        const option = this.paymentTypeOptions.find(
          (opt) =>
            opt.label.trim().toLowerCase() === String(row.payType).trim().toLowerCase() ||
            opt.value === String(row.payType),
        );
        paymentTypeValue = option ? option.value : String(row.payType);
      }
      fd.append(`${p}.payType`, paymentTypeValue);
      fd.append(`${p}.amount`, String(row.amount));
      fd.append(`${p}.tdsPercentage`, String(row.tdsPercentage));
      fd.append(`${p}.tdsAmount`, String(row.tdsAmount));
      fd.append(`${p}.netAmount`, String(row.netAmount));
      fd.append(`${p}.reqAmount`, String(row.reqAmount));
      fd.append(`${p}.projectId`, String(row.projectId));
      fd.append(`${p}.projectName`, row.projectName);
      fd.append(`${p}.purOrdmasId`, String(row.purOrdmasId));
      fd.append(`${p}.nmrWorkDetId`, String(row.nmrWorkDetId));
      fd.append(`${p}.workId`, String(row.workId));
      fd.append(`${p}.paymentReqId`, String(row.paymentReqId));
      fd.append(`${p}.workOrderId`, String(row.workOrderId));
      fd.append(`${p}.nmrWorkId`, String(row.nmrWorkId));
      fd.append(`${p}.purOrdBillmasId`, String(row.purOrdBillmasId));
    });

    return fd;
  }

  private getModeId(mode: string): number {
    return this.modeIdMap.get(mode) || 0;
  }

  private handleSaveResponse(success: boolean, isUpdate: boolean, responseMessage?: string): void {
    this.isLoading = false;
    if (success) {
      const redirectUrl = this.getRedirectUrl();
      const message =
        responseMessage?.trim() ||
        (this.isApproveMode
          ? 'Site voucher approved successfully!'
          : this.isVerifyMode
            ? 'Site voucher verified successfully!'
            : isUpdate
              ? 'Site voucher updated successfully!'
              : 'Site voucher saved successfully!');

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
        (this.isApproveMode
          ? 'Failed to approve voucher.'
          : this.isVerifyMode
            ? 'Failed to verify voucher.'
            : isUpdate
              ? 'Failed to update voucher.'
              : 'Failed to save voucher.'),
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

  // ─── Validation ────────────────────────────────────────────────────────────

  private validateForm(): boolean {
    this.voucherForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const f = this.voucherForm.getRawValue();
    let valid = true;

    const required: { key: string; label: string }[] = [
      { key: 'projectName', label: 'Project Name' },
      { key: 'company', label: 'Company' },
      { key: 'accountType', label: 'Account Type' },
      { key: 'accountName', label: 'Account Name' },
      { key: 'payFor', label: 'Pay For' },
      { key: 'paidFrom', label: 'Paid From' },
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

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    const vocNo = this.voucherForm.get('vocNo')?.value;
    this.voucherForm.reset({
      vocNo,
      entryDate: this.getCurrentDate(),
      vocType: 'P',
      projectName: '',
      company: '',
      accountType: '',
      mode: 'BY CASH',
      accountName: '',
      paidBy: this.authService.getEmployeeName(),
      payFor: '',
      amount: '',
      paidFrom: '',
      nameThrough: '',
      narration: '',
      chequeNo: '',
      chequeDate: this.getCurrentDate(),
      bankName: '',
      acPayee: false,
    });

    this.siteWiseRows = [];
    this.activePaymentTab = 'direct';
    this.showClearConfirm = false;
    this.companyOptions = [];
    this.accountNameOptions = [];
    this.accountNameMap.clear();
    this.selectedAccountNameId = 0;
    this.selectedCompanyId = 0;
    this.selectedProjectId = 0;
    this.showAccountNameModal = false;
    this.accountNameModal = {
      isPrimary: false,
      accountName: '',
      accountHead: '',
      accountGroup: '',
      accountSubGroup: '',
    };
    this.newRow = {
      siteId: 0,
      siteName: '',
      paymentType: '',
      amount: '0.00',
      tdsPercent: '0.00',
      tdsAmount: 0,
      netAmount: 0,
    };
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.clearNewUploadedFiles();
    this.siteVoucherImageCount = 0;
    this.lightbox = { open: false, url: '', name: '' };
    this.voucherForm.markAsPristine();
    this.voucherForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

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

  onExit(): void {
    this.navigationHistory.goBack();
  }

  onBack(): void {
    const url = this.fromPage ? `/${this.fromPage}` : '/site-voucher-approval-list';
    this.router.navigate([url]);
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
