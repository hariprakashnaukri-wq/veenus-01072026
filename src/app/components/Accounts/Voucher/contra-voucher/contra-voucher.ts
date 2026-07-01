import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { environment } from '../../../../../environment/environment';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';

const BASE_URL = `${environment.apiBaseUrl}/api`;

interface Bank {
  id: number;
  bankName: string;
}

interface Company {
  id: number;
  companyName: string;
}

@Component({
  selector: 'app-contra-voucher',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SmartContainerComponent,
    FormInputComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
  ],
  templateUrl: './contra-voucher.html',
})
export class ContraVoucher implements OnInit {
  contraForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  updateId: number | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Contra Voucher',
    redirectURL: '/contra-voucher-list',
    rightButtonText: 'List',
    hideCTA: true,
    showRightButton: true,
  };

  voucherTypeOptions = [
    { value: 'D', label: 'Deposit' },
    { value: 'W', label: 'Withdraw' },
    { value: 'T', label: 'Transfer' },
  ];

  bankOptions: { value: number; label: string }[] = [];
  companyOptions: { value: number; label: string }[] = [];

  maxDate = this.getCurrentDate();
  preparedByName = '';

  // UI States
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  formSubmitted = false;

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
  ) {}

  ngOnInit(): void {
    this.preparedByName = this.authService.getEmployeeName() || 'Admin';
    this.initializeForm();
    this.loadDropdowns();

    this.route.queryParams.subscribe((params) => {
      const id = Number(params['id'] || 0);
      const mode = (params['mode'] || '').toLowerCase();

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';

      if ((this.isEditMode || this.isViewMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateVoucherNo();
      }

      if (this.isViewMode) this.contraForm.disable();
      this.cdr.detectChanges();
    });
  }

  initializeForm(): void {
    this.contraForm = this.fb.group({
      contraVoucherNo: [{ value: '', disabled: true }],
      contraVoucherDate: [this.getCurrentDate(), Validators.required],
      contraVoucherType: ['T', Validators.required],
      company: ['', Validators.required],
      fromBank: ['', Validators.required],
      toBank: ['', Validators.required],
      chequeNo: [''],
      particulars: [''],
      contraVoucherAmount: ['', [Validators.required, Validators.min(0.01)]],
      remarks: [''],
      preparedBy: [{ value: this.preparedByName, disabled: true }],
    });
  }

  loadDropdowns(): void {
    this.loadBanks();
    this.loadCompanies();
  }

  loadBanks(): void {
    this.http.get<any>(`${BASE_URL}/GenericMaster/GetBank`).subscribe({
      next: (res) => {
        if (res?.success) {
          this.bankOptions = [
            { value: 0, label: 'Cash' },
            ...res.result.map((b: Bank) => ({
              value: b.id,
              label: b.bankName,
            })),
          ];
        }
      },
      error: (err) => console.error('Failed to load banks', err),
    });
  }

  loadCompanies(): void {
    this.http.get<any>(`${BASE_URL}/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.success) {
          this.companyOptions = res.result.map((c: Company) => ({
            value: c.id,
            label: c.companyName,
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load companies', err),
    });
  }

  generateVoucherNo(): void {
    this.http
      .get<any>(`${BASE_URL}/GenericMaster/GetAutoNumber`, {
        params: {
          projectId: '0',
          fieldName: 'ContraVoucherNo',
          tableName: 'AccountContraVoucher',
          formName: 'AccountContraVoucher',
        },
      })
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.contraForm.patchValue({ contraVoucherNo: res.entryAutoNo });
            this.cdr.detectChanges();
          }
        },
        error: () => this.contraForm.patchValue({ contraVoucherNo: 'CNV/26-27/00001' }),
      });
  }

  loadEditData(id: number): void {
    this.isLoading = true;
    this.http
      .get<any>(`${BASE_URL}/AccountContraVoucher/GetByIdAccountContraVoucher`, {
        params: { id: String(id) },
      })
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.success && res.result?.length > 0) {
            const d = res.result[0];
            this.contraForm.patchValue({
              contraVoucherNo: d.contraVoucherNo,
              contraVoucherDate: d.contraVoucherDate?.substring(0, 10),
              contraVoucherType: d.contraVoucherType,
              company: d.companyId,
              fromBank: d.fromBankId,
              toBank: d.toBankId,
              chequeNo: d.chequeNo || '',
              particulars: d.particulars || '',
              contraVoucherAmount: d.contraVoucherAmount?.toFixed(2) || '',
              remarks: d.remarks || '',
            });
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.isLoading = false;
          this.showAlert('Failed to load contra voucher data.');
        },
      });
  }

  // ====================== Save / Update ======================
  onSave(): void {
    if (!this.validateForm()) return;
    this.saveOrUpdate();
  }

  onUpdate(): void {
    if (!this.updateId) return;
    if (!this.validateForm()) return;
    this.saveOrUpdate();
  }

  private saveOrUpdate(): void {
    this.isLoading = true;
    const payload = this.buildPayload();

    this.http
      .post<any>(`${BASE_URL}/AccountContraVoucher/AddOrUpdateAccountContraVoucher`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res?.success || res?.id > 0) {
            this.successModalService.show({
              message: this.updateId ? 'Contra voucher updated successfully!' : 'Contra voucher saved successfully!',
              autoHideDuration: 2000,
              autoRedirectUrl: '/contra-voucher-list',
            });
          } else {
            this.showAlert(res?.message || 'Failed to save. Please try again.');
          }
        },
        error: (err) => {
          console.error(err);
          this.isLoading = false;
          this.showAlert('An error occurred while saving.');
        },
      });
  }

  private buildPayload(): any {
    const f = this.contraForm.getRawValue();
    const empId = this.authService.getEmployeeId?.() || 1;

    return {
      id: this.updateId || 0,
      contraVoucherNo: f.contraVoucherNo,
      contraVoucherDate: f.contraVoucherDate,
      contraVoucherType: f.contraVoucherType,
      companyId: Number(f.company),
      chequeNo: f.chequeNo || '0',
      fromBankId: Number(f.fromBank),
      toBankId: Number(f.toBank),
      particulars: f.particulars || '',
      contraVoucherAmount: parseFloat(f.contraVoucherAmount) || 0,
      remarks: f.remarks || '',
      createdBy: empId,
      createdByName: this.preparedByName,
      companyName: this.companyOptions.find(c => c.value === Number(f.company))?.label || '',
      fromBankName: this.bankOptions.find(b => b.value === Number(f.fromBank))?.label || '',
      toBankName: this.bankOptions.find(b => b.value === Number(f.toBank))?.label || '',
      voucherType: this.voucherTypeOptions.find(v => v.value === f.contraVoucherType)?.label || '',
    };
  }

  private validateForm(): boolean {
    this.formSubmitted = true;
    this.contraForm.markAllAsTouched();
    if (this.contraForm.invalid) {
      this.showAlert('Please fill all required fields.');
      return false;
    }
    const amount = parseFloat(this.contraForm.get('contraVoucherAmount')?.value || '0');
    if (amount <= 0) {
      this.showAlert('Amount must be greater than zero.');
      return false;
    }
    return true;
  }

  // ====================== Clear Form ======================
  onClearClick(): void {          // ← Add this button in HTML if needed
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    const currentVocNo = this.contraForm.get('contraVoucherNo')?.value;

    this.contraForm.reset({
      contraVoucherNo: currentVocNo,
      contraVoucherDate: this.getCurrentDate(),
      contraVoucherType: 'T',
      company: '',
      fromBank: '',
      toBank: '',
      chequeNo: '',
      particulars: '',
      contraVoucherAmount: '',
      remarks: '',
    });

    this.formSubmitted = false;
    this.showClearConfirm = false;
    this.cdr.detectChanges();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
    this.cdr.detectChanges();
  }

  // ====================== Helpers ======================
  showAlert(msg: string): void {
    this.alertModalMessage = msg;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
  }

  onExit(): void {
    this.navigationHistory.goBack();
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}