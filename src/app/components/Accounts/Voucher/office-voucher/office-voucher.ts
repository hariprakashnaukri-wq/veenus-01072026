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
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { environment } from '../../../../../environment/environment';

interface FinancialYear {
  id: number;
  accountYear: string;
  startDate: string;
  endDate: string;
}

interface SupplierPendingRow {
  id: number;
  billNo: string;
  orderNo: string;
  selected: boolean;
  invoiceNo: string;
  billDate: string;
  siteName: string;
  netAmount: number;
  paidAmt: number;
  balanceAmt: number;
  reqAmt: number;        // ← ADD
  amount: number;
  tdsPercent: number;
  tdsAmount: number;
  rowNetAmount: number;
  swId: number;
  projectId: number;
  siteId: number;
  originalAmount: number;
  originalTdsPercent: number;
  materialPurOrdMasId: number;
  materialPurOrdBillMasId: number;
  paymentReqId: number;
  poNo: string;
  billNoFull: string;
}

interface SubContractorPendingRow {
  id: number;
  billNo: string;
  orderNo: string;
  selected: boolean;
  clientBillNo: string;
  dcDate: string;
  siteName: string;
  netAmount: number;
  paidAmt: number;
  balanceAmt: number;
  reqAmt: number;        // ← ADD
  amount: number;
  tdsPercent: number;
  tdsAmount: number;
  rowNetAmount: number;
  swId: number;
  projectId: number;
  siteId: number;
  workId: number;
  paymentReqId: number;
}

interface AccountType {
  id: number;
  accountTypeName: string;
}

interface AccountName {
  id: number;
  accountName: string;
}

interface AccountHead {
  id: number;
  accountHeadName: string;
}

interface AccountGroup {
  id: number;
  accountMainGroupName: string;
}

interface AccountPayFor {
  id: number;
  accountPayForName: string;
  accountPayForType: string;
  active: string;
}

interface Company {
  id: number;
  companyName: string;
}

interface Project {
  id: number;
  projectName: string;
}

interface ProjectWiseRow {
  id: number;
  swId: number;
  projectId: number;
  projectName: string;
  siteId: number;
  siteName: string;
  paymentType: string;
  paymentTypeName: string;
  amount: number;
  tdsPercent: number;
  tdsAmount: number;
  netAmount: number;
}

interface AdvReqPendingRow {
  id: number;
  billNo: string;
  purchaseOrderNo: string;
  selected: boolean;
  siteName: string;
  projectId: number;
  projectName: string;
  netAmount: number;
  reqAmt: number;
  balanceAmt: number;
  amount: number;
  tdsPercent: number;
  tdsAmount: number;
  rowNetAmount: number;
  siteId: number;
  paymentReqId: number;
  purOrdMasId: number;
  originalAmount: number;
  originalTdsPercent: number;
}

interface AdvDirectSubConRow {
  id: number;
  projectId: number;
  projectName: string;
  siteId: number;
  siteName: string;
  payType: string;
  payTypeName: string;
  amount: number;
  tdsPercent: number;
  tdsAmount: number;
  netAmount: number;
  swId: number;
  paymentReqId: number;
}

let rowCounter = 1;

@Component({
  selector: 'app-office-voucher',
  standalone: true,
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
  templateUrl: './office-voucher.html',
})
export class OfficeVoucher implements OnInit {
  // ─── Payment tab ──────────────────────────────────────────────────────────────
  activePaymentTab: 'direct' | 'projectwise' = 'direct';
  private isLoadingExistingData = false;
  voucherForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  isVerifyMode = false;
  isApproveMode = false;
  private updateId: number | null = null;
  private fromPage = '';
  advReqPendingRows: AdvReqPendingRow[] = [];
  newRowErrors: Record<string, boolean> = {};
  originalProjects: Project[] = [];
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Office Voucher',
    redirectURL: '/office-voucher-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Supplier Pending rows ────────────────────────────────────────────────────
  supplierPendingRows: SupplierPendingRow[] = [];
  isFromAdvDirectSubCon = false;
  advDirectSubConRows: AdvDirectSubConRow[] = [];
  private subContractorPendingBillType = '';

  // ─── Supplier Payment Pending mode ───────────────────────────────────────────
  isFromSupplierPending = false;
  private supplierPendingId = 0;
  private supplierPendingSupplierId = 0;
  private supplierPendingCompanyId = 0;

  // Add after isFromSupplierPending block properties
  isFromSubContractorPending = false;
  private subContractorPendingSubContId = 0;
  private subContractorPendingCompanyId = 0;
  subContractorPendingRows: SubContractorPendingRow[] = [];

  get isSupplierPendingFieldDisabled(): boolean {
    return this.isFromSupplierPending || this.isFromSubContractorPending || this.isViewMode;
  }

  // ─── Advance Requisition Payment mode ────────────────────────────────────────
  isFromAdvReqPayment = false;
  private advReqVoucherId = 0;

  // ─── Dropdown options ─────────────────────────────────────────────────────────
  companyOptions: { value: any; label: string }[] = [];
  vocTypeOptions: { value: string; label: string }[] = [
    { value: 'P', label: 'PAYMENT' },
    { value: 'R', label: 'RECEIPT' },
  ];
  accountTypeOptions: { value: any; label: string }[] = [];
  accountNameOptions: { value: any; label: string }[] = [];
  payForOptions: { value: string; label: string }[] = [];
  originalPayForList: AccountPayFor[] = [];
  financialYearOptions: { value: any; label: string }[] = [];
  modeOptions: { value: string; label: string }[] = [];
  paidByOptions: { value: string; label: string }[] = [];
  bankOptions: { value: any; label: string }[] = [];
  projectOptions: { value: string; label: string }[] = [];
  newRowSiteOptions: { value: string; label: string }[] = [];
  private newRowOriginalSites: { id: number; siteName: string }[] = [];

  paymentTypeOptions: { value: string; label: string }[] = [
    { value: 'A', label: 'Advance' },
    { value: 'P', label: 'Payment' },
  ];

  // ─── Internal maps ───────────────────────────────────────────────────────────
  private accountTypeMap: Map<number, string> = new Map();
  private accountNameMap: Map<number, string> = new Map();
  private modeIdMap: Map<string, number> = new Map();
  private financialYears: FinancialYear[] = [];
  private selectedCompanyId = 0;
  private selectedAccTypeId = 0;
  private selectedAccNameId = 0;
  private selectedFinYearId = 0;
  accountHeadIdMap: Map<string, number> = new Map();
  accountGroupIdMap: Map<string, number> = new Map();

  // ─── Add Account Name Modal ───────────────────────────────────────────────────
  showAccountNameModal = false;
  isAccountNameSaving = false;

  accountNameModal = {
    isPrimary: false,
    accountName: '',
    accountHeadId: 0,
    accountHeadName: '',
    accountGroupId: 0,
    accountGroupName: '',
    accountSubGroup: '',
  };

  accountHeadOptions: { value: string; label: string }[] = [];
  accountGroupOptions: { value: string; label: string }[] = [];

  // ─── Project wise table ───────────────────────────────────────────────────────
  projectWiseRows: ProjectWiseRow[] = [];

  newRow = {
    projectId: 0,
    projectName: '',
    siteId: 0,
    siteName: '',
    paymentType: '',
    amount: 0,
    tdsPercent: 0,
    tdsAmount: 0,
    netAmount: 0,
  };

  // ─── UI state ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  maxDate = this.getCurrentDate();
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};

  paidToOptions: { value: any; label: string }[] = [
    { value: 1, label: 'Petty Cash' },
    { value: 2, label: 'Prepaid Card' },
  ];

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

  get isCompanyFieldDisabled(): boolean {
    // Enable ONLY on a brand-new direct office voucher screen
    const isDirectNewVoucher =
      !this.isFromSupplierPending &&
      !this.isFromSubContractorPending &&
      !this.isFromAdvReqPayment &&
      !this.isFromAdvDirectSubCon &&
      !this.isEditMode &&
      !this.isViewMode &&
      !this.isVerifyMode &&
      !this.isApproveMode;

    return !isDirectNewVoucher;
  }

  private disableCompanyField(): void {
    this.voucherForm.get('company')?.disable();
  }

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdowns();

    this.route.queryParams.subscribe((params) => {
      const snap = this.route.snapshot.queryParams;
      const id = Number(snap['id'] || params['id'] || 0);
      const mode = (snap['mode'] || params['mode'] || '').toLowerCase().trim();
      const fromPage = (snap['fromPage'] || params['fromPage'] || '').toLowerCase().trim();
      const type = (snap['type'] || params['type'] || '').toUpperCase().trim();

      if (fromPage === 'adv-requisition-payment-pending') {
        const voucherId = Number(snap['voucherId'] || params['voucherId'] || 0);
        const supplierId = Number(snap['supplierId'] || params['supplierId'] || 0);
        const subconId = Number(snap['subconId'] || params['subconId'] || 0);

        const resolvedSupplierId = supplierId;
        const resolvedSubconId = subconId;

        if (voucherId) {
          this.loadAdvReqPaymentData(voucherId, resolvedSupplierId, resolvedSubconId);
        }
        return;
      }

      // 2. Fix ngOnInit subcontractor block — capture all query params
      if (fromPage === 'subcontractor-payment-pending') {
        this.isFromSubContractorPending = true;
        this.subContractorPendingSubContId = Number(snap['subContId'] || params['subContId'] || 0);
        this.subContractorPendingCompanyId = Number(snap['companyId'] || params['companyId'] || 0);

        const subConId = Number(snap['id'] || params['id'] || 0);
        const workId = Number(snap['workId'] || params['workId'] || 0);
        const billType = snap['billType'] || params['billType'] || '';
        const typeParam = snap['type'] || params['type'] || '';

        this.loadSubContractorPendingData(
          this.subContractorPendingSubContId,
          this.subContractorPendingCompanyId,
          subConId,
          workId,
          billType,
          typeParam,
        );
        return;
      }

      // if (fromPage === 'supplier-payment-pending') {
      //   this.isFromSupplierPending = true;
      //   this.supplierPendingId = id;
      //   this.supplierPendingSupplierId = Number(snap['supplierId'] || params['supplierId'] || 0);
      //   this.supplierPendingCompanyId = Number(snap['companyId'] || params['companyId'] || 0);

      //   this.loadSupplierPendingData(this.supplierPendingSupplierId, this.supplierPendingCompanyId);
      //   return;
      // }

      if (fromPage === 'supplier-payment-pending') {
        this.isFromSupplierPending = true;
        this.supplierPendingId = id;
        this.supplierPendingSupplierId = Number(snap['supplierId'] || params['supplierId'] || 0);
        this.supplierPendingCompanyId = Number(snap['companyId'] || params['companyId'] || 0);
        const supplierPendingType = Number(snap['type'] || params['type'] || 1);

        this.loadSupplierPendingData(
          this.supplierPendingSupplierId,
          this.supplierPendingCompanyId,
          supplierPendingType,
        );
        return;
      }

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';
      this.fromPage = snap['from'] || params['from'] || snap['fromPage'] || params['fromPage'] || '';


      // if (this.isViewMode || this.isVerifyMode || this.isApproveMode) {
      //   this.containerConfig = { ...this.containerConfig, showRightButton: false };
      // }

if (this.isViewMode || this.isVerifyMode || this.isApproveMode) {
  this.supplierPendingRows.forEach((row) => {
    row.selected = true;
    this.recalcSupplierRow(row);
  });
  this.syncSupplierTotal();
} else if (this.isEditMode) {
  this.supplierPendingRows.forEach((row) => {
    if (row.selected) this.recalcSupplierRow(row);
  });
  this.syncSupplierTotal();
}

      // if ((this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) && id > 0) {
      //   this.updateId = id;

      //   if (type === 'SUPPLIER' || type === 'SUPP') {
      //     this.loadEditDataAsSupplier(id);
      //   } else if (type === 'SUBCONTRACTOR' || type === 'SUBCON') {
      //     this.loadEditDataAsSubContractor(id);
      //   } else {
      //     this.loadEditData(id);
      //   }
      // }

      if (
        (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) &&
        id > 0
      ) {
        this.updateId = id;

        if (type === 'SUPPLIER' || type === 'SUPP') {
          this.loadEditDataAsSupplier(id);
        } else if (type === 'SUBCONTRACTOR' || type === 'SUBCON') {
          this.loadEditDataAsSubContractor(id);
        } else if (type === 'ADVANCE' || type === 'ADV') {
          this.loadEditData(id, 'Adv');
        } else {
          this.loadEditData(id, 'Off');
        }
      }

      if (this.isViewMode || this.isVerifyMode || this.isApproveMode) this.voucherForm.disable();
      this.cdr.detectChanges();
    });
  }

  onAdvReqRowAmountChange(row: ProjectWiseRow, rawVal: string): void {
    const val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    row.amount = val;
    this.recalcProjectWiseRow(row);
    this.syncAdvReqTotal();
  }

  onAdvReqRowAmountBlur(row: ProjectWiseRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    row.amount = val;
    input.value = val.toFixed(2);
    this.recalcProjectWiseRow(row);
    this.syncAdvReqTotal();
  }

  onAdvReqRowTdsChange(row: ProjectWiseRow, rawVal: string): void {
    const val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    row.tdsPercent = val > 100 ? 100 : val;
    this.recalcProjectWiseRow(row);
    this.syncAdvReqTotal();
  }

  onAdvReqRowTdsBlur(row: ProjectWiseRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    row.tdsPercent = val > 100 ? 100 : val;
    input.value = row.tdsPercent.toFixed(2);
    this.recalcProjectWiseRow(row);
    this.syncAdvReqTotal();
  }

  private recalcProjectWiseRow(row: ProjectWiseRow): void {
    row.tdsAmount = parseFloat(((row.amount * row.tdsPercent) / 100).toFixed(2));
    row.netAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));
    this.cdr.detectChanges();
  }

  private syncAdvReqTotal(): void {
    const total = this.projectWiseRows.reduce((s, r) => s + r.amount, 0);
    this.voucherForm.patchValue({ amount: total.toFixed(2) }, { emitEvent: false });
    this.cdr.detectChanges();
  }


private buildSupplierPendingRowsFromSupplierArray(supplierArray: any[]): void {
  this.supplierPendingRows = supplierArray.map((sw: any, idx: number) => {
    const netAmt = sw.netAmount || 0;
    const paidAmt = sw.paidAmt || 0;
    const advAmt = sw.advanceAmt || 0;
    const balAmt = netAmt - paidAmt - advAmt > 0 ? netAmt - paidAmt - advAmt : sw.bAmount || 0;
    const reqAmt = sw.reqAmount || sw.ReqAmount || sw.ReqAmt || sw.reqAmt || balAmt || 0;
    const apiAmount = reqAmt;
    const apiTdsPercent = sw.tdsPercentage || 0;

    const isChecked =
      sw.checkBox === true ||
      String(sw.checkBox ?? '').trim().toLowerCase() === 'true';

    return {
      id: sw.voucherDetId || idx + 1,
      billNo: sw.billNo || '',
      orderNo: sw.poNo || '',
      selected: isChecked,
      invoiceNo: sw.clientbillno || '0',
      billDate: sw.billDate || sw.dc_date || '',
      siteName: (sw.siteName || '').trim(),
      netAmount: netAmt,
      paidAmt,
      balanceAmt: balAmt,
      reqAmt,
      amount: apiAmount,
      tdsPercent: apiTdsPercent,
      tdsAmount: 0,
      rowNetAmount: 0,
      swId: sw.poid || 0,
      projectId: sw.projectid || 0,
      siteId: sw.siteid || 0,
      originalAmount: apiAmount,
      originalTdsPercent: apiTdsPercent,
      materialPurOrdMasId: sw.poid || 0,
      materialPurOrdBillMasId: sw.pur_ord_bill_mas_id || 0,
      paymentReqId: sw.paymentReqId || 0,
      poNo: sw.poNo || '',
      billNoFull: sw.billNo || '',
    };
  });

  // ── FIX: recalc TDS/Net for every checked row, then sync the header Amount
  //         from the actual selection — instead of hardcoding it to 0.00.
  this.supplierPendingRows.forEach((row) => {
    if (row.selected) this.recalcSupplierRow(row);
  });
  this.syncSupplierTotal();
  this.cdr.detectChanges();
}


private buildSupplierPendingRowsFromSwPayments(swPaymentsArray: any[]): void {
  this.supplierPendingRows = swPaymentsArray.map((sw: any, idx: number) => {
    const reqAmt = sw.reqAmount || sw.ReqAmount || sw.ReqAmt || sw.reqAmt || sw.amount || 0;
    const apiAmount = reqAmt;
    const apiTdsPercent = sw.tdsPercentage || 0;

    return {
      id: idx + 1,
      billNo: '',
      orderNo: '',
      selected: false,
      invoiceNo: '',
      billDate: '',
      siteName: (sw.siteName || '').trim(),
      netAmount: sw.netAmount || 0,
      paidAmt: 0,
      balanceAmt: sw.netAmount || 0,
      reqAmt,
      amount: apiAmount,
      tdsPercent: apiTdsPercent,
      tdsAmount: sw.tdsAmount || 0,
      rowNetAmount: sw.netAmount || 0,
      swId: sw.materialPurOrdMasId || 0,
      projectId: sw.projectId || 0,
      siteId: sw.siteId || 0,
      originalAmount: apiAmount,
      originalTdsPercent: apiTdsPercent,
      materialPurOrdMasId: sw.materialPurOrdMasId || 0,
      materialPurOrdBillMasId: sw.materialPurOrdBillMasId || 0,
      paymentReqId: sw.paymentReqId || 0,
      poNo: '',
      billNoFull: '',
    };
  });

  this.supplierPendingRows.forEach((row) => {
    if (row.selected) this.recalcSupplierRow(row);
  });
  this.syncSupplierTotal();
  this.cdr.detectChanges();
}

  private loadEditDataAsSupplier(id: number): void {
    this.isLoading = true;
    this.disableCompanyField();
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetByIdOffVOC?id=${id}&type=Supp`)
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          const d = res?.value?.result ?? res?.result;

          if (!d) {
            this.showAlert('Failed to load voucher data.');
            return;
          }

          this.selectedCompanyId = d.companyId || 0;
          this.selectedAccTypeId = d.accTypeId || 0;
          this.selectedAccNameId = d.accNameId || 0;
          this.selectedFinYearId = d.financialYearId || 0;

          if (d.companyId) this.loadBanks(d.companyId);
          if (d.accTypeId) this.loadAccountNames(d.accTypeId);

          const isValidChequeDate = d.chequeDate && !d.chequeDate.startsWith('0001-01-01');

          // ← GUARD START
          this.isLoadingExistingData = true;

          this.voucherForm.patchValue({
            company: d.companyId || null,
            vocNo: d.vocNo || '',
            vocType: d.vocType || 'P',
            accountType: d.accTypeId || null,
            accountName: d.accNameId || null,
            payFor: this.getPayForValue(d.payFor) || '',
            nameThrough: d.nameThrough || '',
            financialYear: d.financialYearId || null,
            entryDate: d.vocDate ? d.vocDate.substring(0, 10) : this.getCurrentDate(),
            mode: d.payModeName?.trim() || 'BY CASH',
            paidBy: this.authService.getEmployeeName(),
            amount: d.vocAmt != null ? d.vocAmt.toFixed(2) : '0.00',
            remarks: d.remarks || '',
            chequeNo: d.chequeNo || '',
            chequeDate: isValidChequeDate ? d.chequeDate.substring(0, 10) : '',
            bankName: d.bankId || null,
            acPayee: d.acPayee === 1 || d.acPayee === true,
          });

          this.isLoadingExistingData = false;
          // ← GUARD END

          if (this.isEditMode) {
            this.voucherForm.get('accountType')?.disable();
            this.voucherForm.get('accountName')?.disable();
            this.voucherForm.get('payFor')?.disable();
          }

          const supplierArray: any[] = d.accountOfficeVocSupplier ?? [];
          const swPaymentsArray: any[] = d.accountOfficeVocSwPaymentS ?? [];

          if (supplierArray.length > 0) {
            this.activePaymentTab = 'projectwise';
            this.isFromSupplierPending = true;
            this.buildSupplierPendingRowsFromSupplierArray(supplierArray);
          } else if (swPaymentsArray.length > 0) {
            this.activePaymentTab = 'projectwise';
            this.isFromSupplierPending = true;
            this.buildSupplierPendingRowsFromSwPayments(swPaymentsArray);
          }

          if (this.isViewMode || this.isVerifyMode || this.isApproveMode) {
            this.supplierPendingRows.forEach((row) => {
              row.selected = true;
              this.recalcSupplierRow(row);
            });
            this.syncSupplierTotal();
          }

          if (this.isViewMode || this.isVerifyMode || this.isApproveMode)
            this.voucherForm.disable();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('GetByIdOffVOC error:', err);
          this.showAlert('Failed to load voucher data.');
          this.cdr.detectChanges();
        },
      });
  }

  private loadEditDataAsSubContractor(id: number): void {
    this.isLoading = true;
    this.disableCompanyField();

    const snap = this.route.snapshot.queryParams;
    const subContId = Number(snap['subcontId'] || 0);
    const companyId = Number(snap['companyId'] || 0);
    const payForType = (snap['payForType'] || '').trim();
    const workId = Number(snap['workId'] || 0);
    const billType = '-';
    const spType = Number(snap['spType'] || 1);

    if (companyId) this.selectedCompanyId = companyId;

    const url = `${environment.apiBaseUrl}/api/OfficeVoucher/GetByIdOffVOC?id=${id}&type=SubCon&WorkId=${workId}&SubId=${subContId}&CompanyId=${companyId}&BillType=${billType}&PayForType=${payForType}&SpType=${spType}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.isLoading = false;
        const d = res?.value?.result ?? res?.result;
        if (!d) {
          this.showAlert('Failed to load voucher data.');
          return;
        }

        this.selectedCompanyId = d.companyId || companyId || 0;
        this.selectedAccTypeId = d.accTypeId || 0;
        this.selectedAccNameId = d.accNameId || 0;
        this.selectedFinYearId = d.financialYearId || 0;

        if (this.selectedCompanyId) this.loadBanks(this.selectedCompanyId);
        if (d.accTypeId) this.loadAccountNames(d.accTypeId);

        const isValidChequeDate = d.chequeDate && !d.chequeDate.startsWith('0001-01-01');

        // ← GUARD START
        this.isLoadingExistingData = true;

        this.voucherForm.patchValue({
          company: d.companyId || companyId || null,
          vocNo: d.vocNo?.trim() || '',
          vocType: d.vocType || 'P',
          accountType: d.accTypeId || null,
          accountName: d.accNameId || null,
          payFor: this.getPayForValue(d.payFor) || '',
          nameThrough: (d.nameThrough || '').trim(),
          financialYear: d.financialYearId || null,
          entryDate: d.vocDate ? d.vocDate.substring(0, 10) : this.getCurrentDate(),
          mode: d.payModeName?.trim() || 'BY CASH',
          paidBy: this.authService.getEmployeeName(),
          amount: d.vocAmt != null ? d.vocAmt.toFixed(2) : '0.00',
          remarks: d.remarks || '',
          chequeNo: d.chequeNo || '',
          chequeDate: isValidChequeDate ? d.chequeDate.substring(0, 10) : '',
          bankName: d.bankId || null,
          acPayee: d.acPayee === 1 || d.acPayee === true,
        });

        this.isLoadingExistingData = false;
        // ← GUARD END

        if (this.isEditMode) {
          this.voucherForm.get('accountType')?.disable();
          this.voucherForm.get('accountName')?.disable();
          this.voucherForm.get('payFor')?.disable();
        }

        // const subConRows: any[] = d.accountOfficeVocSubContractor ?? [];

        // if (subConRows.length > 0) {
        //   this.activePaymentTab = 'projectwise';
        //   this.isFromSubContractorPending = true;

        //   this.subContractorPendingRows = subConRows.map((sw: any, idx: number) => ({
        //     id: sw.voucherDetId || idx + 1,
        //     billNo: sw.billNo || '',
        //     orderNo: '',
        //     selected: true,
        //     clientBillNo: sw.invoiceNo || '',
        //     dcDate: sw.dcDate || '',
        //     siteName: (sw.siteName || '').trim(),
        //     netAmount: sw.netAmount || 0,
        //     paidAmt: sw.paidAmount || 0,
        //     balanceAmt: sw.balanceAmount || 0,
        //     amount: sw.reqAmount || sw.amount || 0,
        //     tdsPercent: sw.tdsPercentage || 0,
        //     tdsAmount: sw.tdsAmount || 0,
        //     rowNetAmount: parseFloat(((sw.reqAmount || 0) - (sw.tdsAmount || 0)).toFixed(2)),
        //     swId: sw.workId || 0,
        //     projectId: sw.projectId || 0,
        //     siteId: sw.siteId || 0,
        //     workId: sw.workId || 0,
        //     paymentReqId: sw.paymentReqId || 0,
        //   }));

        //   this.subContractorPendingRows.forEach((row) => {
        //     this.recalcSubContractorRow(row);
        //   });
        //   this.syncSubContractorTotal();
        // }


        const subConRows: any[] = d.accountOfficeVocSubContractor ?? [];

        if (subConRows.length > 0) {
          this.activePaymentTab = 'projectwise';
          this.isFromSubContractorPending = true;

          const payForType = (d.payFor || '').trim().toUpperCase();
          this.subContractorPendingBillType =
            payForType === 'NP' ? 'N' :
              payForType === 'SP' ? 'S' : 'W';

          this.subContractorPendingRows = subConRows.map((sw: any, idx: number) => {
            const balAmt = sw.balanceAmount || 0;
            const reqAmt = sw.reqAmount || sw.ReqAmount || sw.amount || balAmt || 0; // ← NEW
            const apiAmount = reqAmt;
            const apiTdsPercent = sw.tdsPercentage || 0;
            const tdsAmt = parseFloat(((apiAmount * apiTdsPercent) / 100).toFixed(2));

            return {
              id: sw.voucherDetId || idx + 1,
              billNo: sw.billNo || '',
              orderNo: '',
              selected: sw.checkBox === true || String(sw.checkBox).trim().toLowerCase() === 'true',
              clientBillNo: sw.invoiceNo || '',
              dcDate: sw.dcDate || '',
              siteName: (sw.siteName || '').trim(),
              netAmount: sw.netAmount || 0,
              paidAmt: sw.paidAmount || 0,
              balanceAmt: balAmt,
              reqAmt,
              amount: apiAmount,
              tdsPercent: apiTdsPercent,
              tdsAmount: tdsAmt,
              rowNetAmount: parseFloat((apiAmount - tdsAmt).toFixed(2)),
              swId: sw.workId || 0,
              projectId: sw.projectId || 0,
              siteId: sw.siteId || 0,
              workId: sw.workId || 0,
              paymentReqId: sw.paymentReqId || 0,
            };
          });

          this.subContractorPendingRows.forEach((row) => {
            this.recalcSubContractorRow(row);
          });
          this.syncSubContractorTotal();
        }

        if (this.isViewMode || this.isVerifyMode || this.isApproveMode) this.voucherForm.disable();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('GetByIdOffVOC subcontractor error:', err);
        this.showAlert('Failed to load voucher data.');
        this.cdr.detectChanges();
      },
    });
  }

  private loadEditData(id: number, apiType: string = 'Off'): void {
    this.isLoading = true;
    this.disableCompanyField();
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/OfficeVoucher/GetByIdOffVOC?id=${id}&type=${apiType}`,
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          const d = res?.value?.result ?? res?.result;
          if (!d) {
            this.showAlert('Failed to load voucher data.');
            return;
          }

          this.selectedCompanyId = d.companyId || 0;
          this.selectedAccTypeId = d.accTypeId || 0;
          this.selectedAccNameId = d.accNameId || 0;
          this.selectedFinYearId = d.financialYearId || 0;

          if (d.companyId) this.loadBanks(d.companyId);
          if (d.accTypeId) this.loadAccountNames(d.accTypeId);

          const isValidChequeDate = d.chequeDate && !d.chequeDate.startsWith('0001-01-01');

          // ← GUARD START
          this.isLoadingExistingData = true;

          this.voucherForm.patchValue({
            company: d.companyId || null,
            vocNo: d.vocNo || '',
            vocType: d.vocType || 'P',
            accountType: d.accTypeId || null,
            accountName: d.accNameId || null,
            payFor: this.getPayForValue(d.payFor) || '',
            nameThrough: d.nameThrough || '',
            financialYear: d.financialYearId || null,
            entryDate: d.vocDate ? d.vocDate.substring(0, 10) : this.getCurrentDate(),
            mode: d.payModeName?.trim() || 'BY CASH',
            paidBy: this.authService.getEmployeeName(),
            amount: d.vocAmt != null ? d.vocAmt.toFixed(2) : '0.00',
            remarks: d.remarks || '',
            chequeNo: d.chequeNo || '',
            chequeDate: isValidChequeDate ? d.chequeDate.substring(0, 10) : '',
            bankName: d.bankId || null,
            acPayee: d.acPayee === 1 || d.acPayee === true,
          });

          this.isLoadingExistingData = false;
          // ← GUARD END

          if (this.isEditMode) {
            this.voucherForm.get('accountType')?.disable();
            this.voucherForm.get('accountName')?.disable();
            this.voucherForm.get('payFor')?.disable();
          }

          const swPayments: any[] = d.accountOfficeVocSwPaymentS ?? [];
          const advRows: any[] = d.accountOfficeVocSupplierAdvance ?? [];

          if (advRows.length > 0) {
            // ── Advance-type voucher (type=ADV) ─────────────────────────────
            this.activePaymentTab = 'projectwise';
            this.isFromAdvReqPayment = true;

            this.advReqPendingRows = advRows.map((sw: any, idx: number) => {
              const balAmt = sw.bAmount ?? 0;
              const reqAmt = sw.reqAmt ?? sw.amount ?? balAmt ?? 0;
              const amt = sw.amount ?? reqAmt;
              const tdsPerc = sw.tdsPercentage ?? 0;
              const tdsAmt = sw.tdSamount ?? parseFloat(((amt * tdsPerc) / 100).toFixed(2));

              const isChecked =
                String(sw.checkBox ?? '').trim().toLowerCase() === 'true';

              return {
                id: sw.detId || idx + 1,
                billNo: sw.billNo || '',
                purchaseOrderNo: (sw.poNo || '').trim(),
                selected: isChecked,
                siteName: (sw.siteName || '').trim(),
                projectId: sw.projectId ?? 0,
                projectName: '',
                netAmount: sw.netAmount ?? 0,
                reqAmt,
                balanceAmt: balAmt,
                amount: amt,
                tdsPercent: tdsPerc,
                tdsAmount: tdsAmt,
                rowNetAmount: parseFloat((amt - tdsAmt).toFixed(2)),
                siteId: sw.siteId ?? 0,
                paymentReqId: sw.paymentReqId ?? 0,
                purOrdMasId: sw.purOrdMasId ?? 0,
                originalAmount: amt,
                originalTdsPercent: tdsPerc,
              };
            });

            this.syncAdvReqPendingTotal();
          } else {
            const isProjectWise =
              d.payType === 'SP' || swPayments.some((sw: any) => sw.projectId > 0);

            if (isProjectWise && swPayments.length > 0) {
              this.activePaymentTab = 'projectwise';
              this.projectWiseRows = swPayments.map((sw: any) => ({
                id: sw.id || rowCounter++,
                swId: sw.id || 0,
                projectId: sw.projectId || 0,
                projectName:
                  sw.projectName?.trim() ||
                  this.originalProjects.find((p) => p.id === sw.projectId)?.projectName ||
                  '',
                siteId: sw.siteId || 0,
                siteName: sw.siteName || '',
                paymentType: sw.payType?.trim() || '',
                paymentTypeName:
                  sw.paymentTypeName?.trim() ||
                  this.paymentTypeOptions.find((p) => p.value === sw.payType?.trim())?.label ||
                  '',
                amount: sw.amount || 0,
                tdsPercent: sw.tdsPercentage || 0,
                tdsAmount: sw.tdsAmount || 0,
                netAmount: sw.netAmount || 0,
              }));
            } else {
              this.activePaymentTab = 'direct';
            }
          }

          if (this.isViewMode || this.isVerifyMode || this.isApproveMode)
            this.voucherForm.disable();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('GetByIdOffVOC error:', err);
          this.showAlert('Failed to load voucher data.');
          this.cdr.detectChanges();
        },
      });
  }


  // ─── Form Init ────────────────────────────────────────────────────────────────

  private initializeForm(): void {
    this.voucherForm = this.fb.group({
      company: [null, Validators.required],
      vocNo: [{ value: '', disabled: true }],
      vocType: ['P', Validators.required],
      accountType: [null, Validators.required],
      accountName: [null, Validators.required],
      payFor: ['', Validators.required],
      nameThrough: [''],
      financialYear: [null, Validators.required],
      entryDate: [this.getCurrentDate(), Validators.required],
      mode: ['BY CASH', Validators.required],
      paidBy: [{ value: this.authService.getEmployeeName(), disabled: false }],
      amount: ['', Validators.required],
      remarks: [''],
      chequeNo: [''],
      chequeDate: [this.getCurrentDate()],
      paidTo: [null],
      bankName: [null],
      acPayee: [false],
    });
  }

  // ─── Dropdowns ────────────────────────────────────────────────────────────────

  private loadDropdowns(): void {
    this.loadCompanies();
    this.loadAccountTypes();
    this.loadPayForOptions();
    this.loadModeOptions();
    this.loadFinancialYears();
    this.loadProjects();
    this.loadAccountHeads();
    this.loadAccountGroups();
    this.paidByOptions = [
      { value: this.authService.getEmployeeName(), label: this.authService.getEmployeeName() },
    ];
  }

  private loadCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        const list: Company[] = res?.result ?? (Array.isArray(res) ? res : []);
        this.companyOptions = list.map((c) => ({
          value: c.id,
          label: (c.companyName || '').trim(),
        }));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetCompany error:', err),
    });
  }

  private loadAccountTypes(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetOfficeVocAccountType`)
      .subscribe({
        next: (res) => {
          const list: AccountType[] = res?.value?.result ?? res?.result ?? [];
          this.accountTypeOptions = list.map((a) => ({
            value: a.id,
            label: (a.accountTypeName || '').trim(),
          }));
          this.accountTypeMap.clear();
          list.forEach((a) => this.accountTypeMap.set(a.id, a.accountTypeName));
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetOfficeVocAccountType error:', err),
      });
  }

  private loadPayForOptions(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetOfficeVocPayFor`).subscribe({
      next: (res) => {
        const list: AccountPayFor[] = res?.result ?? [];

        // Filter active only (if needed)
        this.originalPayForList = list.filter(
          (p) => !p.active || p.active.trim().toUpperCase() === 'Y',
        );

        this.payForOptions = this.originalPayForList.map((p) => ({
          value: p.accountPayForType.trim(),
          label: p.accountPayForName.trim(),
        }));

        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetAccountPayFor error:', err),
    });
  }

  private getPayForValue(input: string | null | undefined): string {
    if (!input) return '';

    const trimmed = input.trim();

    // Case 1: Input is already a Type (like "P", "A", "SA")
    const directMatch = this.originalPayForList.find(
      (p) => p.accountPayForType?.trim().toUpperCase() === trimmed.toUpperCase(),
    );
    if (directMatch) return directMatch.accountPayForType.trim();

    // Case 2: Input is a Name (like "PAYMENT", "ADVANCE")
    const nameMatch = this.originalPayForList.find(
      (p) => p.accountPayForName?.trim().toUpperCase() === trimmed.toUpperCase(),
    );
    if (nameMatch) return nameMatch.accountPayForType.trim();

    // Fallback: return as-is
    return trimmed;
  }

  loadModeOptions(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetPaymentMode`).subscribe({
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
      error: (err) => console.error('GetPaymentMode error:', err),
    });
  }

  // 3. Fix loadSubContractorPendingData signature and API URL
  private loadSubContractorPendingData(
    subContId: number,
    companyId: number,
    id: number = 0,
    workId: number = 0,
    billType: string = '',
    type: string = ''
  ): void {
    this.subContractorPendingBillType = (billType || '').trim().toUpperCase(); // ← ADD THIS
    this.isLoading = true;
    this.selectedCompanyId = companyId;
    this.disableCompanyField(); // ← add this
    this.voucherForm.patchValue({ company: companyId });
    this.loadBanks(this.selectedCompanyId);

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/GetByIdSubContractPaymentPending?Id=${id}&workId=${workId}&SubContractID=${subContId}&CompanyId=${companyId}&BillType=${billType}&Type=${type}`,
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (!res?.success || !res?.result) {
            this.showAlert('Failed to load subcontractor payment data.');
            this.cdr.detectChanges();
            return;
          }

          const d = res.result;
          this.selectedAccTypeId = d.AccountTypeId || 0;

          const subContractorName = (d.SubcontractName || d.SubContractorName || '').trim();
          const payForType =
            d.AccountPayForType?.trim() ||
            this.getPayForValue(d.AccountPayFor || d.AccountPayForName);

          this.voucherForm.patchValue({
            company: companyId,
            vocType: 'P',
            accountType: this.selectedAccTypeId || null,
            payFor: payForType,
            paidBy: this.authService.getEmployeeName(),
            nameThrough: subContractorName,
          });

          if (this.selectedAccTypeId) {
            this.http
              .get<any>(
                `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName?typeId=${this.selectedAccTypeId}`,
              )
              .subscribe({
                next: (nameRes) => {
                  const list: AccountName[] = nameRes?.result ?? [];
                  this.accountNameOptions = list.map((a) => ({
                    value: a.id,
                    label: (a.accountName || '').trim(),
                  }));
                  this.accountNameMap.clear();
                  list.forEach((a) => this.accountNameMap.set(a.id, a.accountName));

                  if (subContractorName) {
                    const matched = list.find(
                      (a) =>
                        (a.accountName || '').trim().toLowerCase() ===
                        subContractorName.toLowerCase(),
                    );
                    if (matched) {
                      this.selectedAccNameId = matched.id;
                      this.voucherForm.patchValue({
                        accountName: matched.id,
                        nameThrough: matched.accountName || subContractorName,
                      });
                    }
                  }
                  this.cdr.detectChanges();
                },
                error: (err) => {
                  console.error('GetAccountName error:', err);
                  this.cdr.detectChanges();
                },
              });
          }

          const swPayments: any[] = d.AccountOfficeVocSwPaymentS ?? [];
          if (swPayments.length > 0) {
            this.activePaymentTab = 'projectwise';
            this.buildSubContractorPendingRows(swPayments);
          }

          this.voucherForm.get('accountType')?.disable();
          this.voucherForm.get('accountName')?.disable();
          this.voucherForm.get('payFor')?.disable();
          this.voucherForm.get('paidBy')?.disable();

          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('GetByIdSubContractPaymentPending error:', err);
          this.showAlert('Failed to load subcontractor payment data.');
          this.cdr.detectChanges();
        },
      });
  }


  private buildSubContractorPendingRows(swPayments: any[]): void {
    this.subContractorPendingRows = swPayments.map((sw: any, idx: number) => {
      const balAmt = sw.BalanceAmount ?? sw.balanceAmt ?? 0;
      const reqAmt = sw.ReqAmount ?? sw.reqAmount ?? sw.Amount ?? sw.amount ?? balAmt; // ← NEW
      const apiAmount = reqAmt;  // ← use reqAmt as starting amount
      const apiTdsPercent = sw.TDSPercentage ?? sw.tdsPercent ?? 0;
      const tdsAmt = parseFloat(((apiAmount * apiTdsPercent) / 100).toFixed(2));

      const isChecked = String(sw.CheckBox ?? sw.checkBox ?? '').trim().toLowerCase() === 'true';

      return {
        id: 0,
        billNo: sw.BillNo || sw.billNo || '',
        orderNo: sw.PoNo || sw.poNo || '',
        selected: isChecked,
        clientBillNo: sw.InvoiceNo || sw.invoiceNo || sw.clientBillNo || '',
        dcDate: sw.DcDate || sw.dcDate || sw.dc_date || '',
        siteName: (sw.SiteName || sw.siteName || '').trim(),
        netAmount: sw.NetAmount ?? sw.netAmount ?? sw.NetAmt ?? 0,
        paidAmt: sw.PaidAmount ?? sw.paidAmt ?? 0,
        balanceAmt: balAmt,
        reqAmt,             // ← ADD
        amount: apiAmount,
        tdsPercent: apiTdsPercent,
        tdsAmount: tdsAmt,
        rowNetAmount: parseFloat((apiAmount - tdsAmt).toFixed(2)),
        swId: sw.WorkId || sw.workId || 0,
        projectId: sw.ProjectId ?? sw.projectId ?? 0,
        siteId: sw.SiteId ?? sw.siteId ?? 0,
        workId: sw.WorkId || sw.workId || 0,
        paymentReqId: sw.PaymentReqId ?? sw.paymentReqId ?? 0,
      };
    });

    this.syncSubContractorTotal();
    this.cdr.detectChanges();
  }

  // ─── SubContractor Row Calculation Fix ───────────────────────────────────────

  private recalcSubContractorRow(row: SubContractorPendingRow): void {
    // Calculate TDS Amount
    row.tdsAmount = parseFloat(((row.amount * row.tdsPercent) / 100).toFixed(2));

    // Calculate Net Amount (Amount - TDS Amount)
    row.rowNetAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));

    this.cdr.detectChanges();
  }

  onSupplierRowAmountChange(row: SupplierPendingRow, rawVal: string): void {
    if (!row.selected) return;
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    if (val > row.reqAmt) {
      this.showAlert(`Amount cannot exceed Req Amount of ₹${this.formatIndian(row.reqAmt)}`);
      val = row.reqAmt;
    }
    row.amount = val;
    this.recalcSupplierRow(row);
    this.syncSupplierTotal();
  }

  onSupplierRowAmountBlur(row: SupplierPendingRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!row.selected) {
      input.value = '';
      row.amount = 0;
      row.tdsAmount = 0;
      row.rowNetAmount = 0;
      return;
    }
    let amt = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    if (amt > row.reqAmt) {
      this.showAlert(`Amount cannot exceed Req Amount of ₹${this.formatIndian(row.reqAmt)}`);
      amt = row.reqAmt;
    }
    row.amount = amt;
    input.value = amt.toFixed(2);
    this.recalcSupplierRow(row);
    this.syncSupplierTotal();
  }

  onSubContractorRowAmountChange(row: SubContractorPendingRow, rawVal: string): void {
    if (!row.selected) return;
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    if (val > row.reqAmt) {
      this.showAlert(`Amount cannot exceed Req Amount of ₹${this.formatIndian(row.reqAmt)}`);
      val = row.reqAmt;
    }
    row.amount = val;
    this.recalcSubContractorRow(row);
    this.syncSubContractorTotal();
  }

  onSubContractorRowAmountBlur(row: SubContractorPendingRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!row.selected) {
      input.value = '';
      row.amount = 0;
      row.tdsAmount = 0;
      row.rowNetAmount = 0;
      return;
    }
    let amt = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    if (amt > row.reqAmt) {
      this.showAlert(`Amount cannot exceed Req Amount of ₹${this.formatIndian(row.reqAmt)}`);
      amt = row.reqAmt;
    }
    row.amount = amt;
    input.value = amt.toFixed(2);
    this.recalcSubContractorRow(row);
    this.syncSubContractorTotal();
  }

  onSubContractorRowTdsChange(row: SubContractorPendingRow, rawVal: string): void {
    if (!row.selected) return;

    // Parse and validate TDS percentage
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;

    if (val > 100) {
      this.showAlert('TDS percentage cannot exceed 100%');
      val = 100;
    }
    if (val < 0) {
      val = 0;
    }

    // Update TDS percentage
    row.tdsPercent = val;

    // Recalculate TDS Amount and Net Amount
    this.recalcSubContractorRow(row);
    this.syncSubContractorTotal();
  }

  onSubContractorRowTdsBlur(row: SubContractorPendingRow, event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!row.selected) {
      input.value = '';
      row.tdsPercent = 0;
      this.recalcSubContractorRow(row);
      return;
    }

    // Parse and validate
    let tds = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;

    if (tds > 100) {
      this.showAlert('TDS percentage cannot exceed 100%');
      tds = 100;
    }
    if (tds < 0) {
      tds = 0;
    }

    // Update values
    row.tdsPercent = tds;
    input.value = tds.toFixed(2);

    // Recalculate
    this.recalcSubContractorRow(row);
    this.syncSubContractorTotal();
  }

  // ─── Supplier Row Calculation Fix ────────────────────────────────────────────

  private recalcSupplierRow(row: SupplierPendingRow): void {
    // Calculate TDS Amount
    row.tdsAmount = parseFloat(((row.amount * row.tdsPercent) / 100).toFixed(2));

    // Calculate Net Amount (Amount - TDS Amount)
    row.rowNetAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));

    this.cdr.detectChanges();
  }



  // onSupplierRowAmountChange(row: SupplierPendingRow, rawVal: string): void {
  //   if (!row.selected) return;

  //   // Clean and parse the input
  //   let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;

  //   // Validate against balance amount
  //   if (val > row.balanceAmt) {
  //     this.showAlert(
  //       `Amount cannot exceed Balance Amount of ₹${this.formatIndian(row.balanceAmt)}`,
  //     );
  //     val = row.balanceAmt;
  //   }

  //   // Update amount
  //   row.amount = val;

  //   // Recalculate TDS and Net Amount
  //   this.recalcSupplierRow(row);
  //   this.syncSupplierTotal();
  // }

  // onSupplierRowAmountBlur(row: SupplierPendingRow, event: Event): void {
  //   const input = event.target as HTMLInputElement;

  //   if (!row.selected) {
  //     input.value = '';
  //     row.amount = 0;
  //     row.tdsAmount = 0;
  //     row.rowNetAmount = 0;
  //     return;
  //   }

  //   // Parse and validate
  //   let amt = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;

  //   if (amt > row.balanceAmt) {
  //     this.showAlert(
  //       `Amount cannot exceed Balance Amount of ₹${this.formatIndian(row.balanceAmt)}`,
  //     );
  //     amt = row.balanceAmt;
  //   }

  //   // Update values
  //   row.amount = amt;
  //   input.value = amt.toFixed(2);

  //   // Recalculate
  //   this.recalcSupplierRow(row);
  //   this.syncSupplierTotal();
  // }

  onSupplierRowTdsChange(row: SupplierPendingRow, rawVal: string): void {
    if (!row.selected) return;

    // Parse and validate TDS percentage
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;

    if (val > 100) {
      this.showAlert('TDS percentage cannot exceed 100%');
      val = 100;
    }
    if (val < 0) {
      val = 0;
    }

    // Update TDS percentage
    row.tdsPercent = val;

    // Recalculate TDS Amount and Net Amount
    this.recalcSupplierRow(row);
    this.syncSupplierTotal();
  }

  onSupplierRowTdsBlur(row: SupplierPendingRow, event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!row.selected) {
      input.value = '';
      row.tdsPercent = 0;
      this.recalcSupplierRow(row);
      return;
    }

    // Parse and validate
    let tds = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;

    if (tds > 100) {
      this.showAlert('TDS percentage cannot exceed 100%');
      tds = 100;
    }
    if (tds < 0) {
      tds = 0;
    }

    // Update values
    row.tdsPercent = tds;
    input.value = tds.toFixed(2);

    // Recalculate
    this.recalcSupplierRow(row);
    this.syncSupplierTotal();
  }

  // ─── Selection Handler Fix ───────────────────────────────────────────────────

  // onSubContractorRowSelect(row: SubContractorPendingRow): void {
  //   if (row.selected) {
  //     this.recalcSubContractorRow(row);
  //   }
  //   this.syncSubContractorTotal();
  // }

  // ─── AFTER (fixed) ────────────────────────────────────────────────────────
  // onSupplierRowSelect(row: SupplierPendingRow): void {
  //   if (row.selected) {
  //     // Restore the exact values that came from the API
  //     row.amount = row.originalAmount;
  //     row.tdsPercent = row.originalTdsPercent;
  //     row.tdsAmount = parseFloat(((row.originalAmount * row.originalTdsPercent) / 100).toFixed(2));
  //     row.rowNetAmount = parseFloat((row.originalAmount - row.tdsAmount).toFixed(2));
  //   } else {
  //     // Uncheck — clear all calculated fields
  //     row.amount = 0;
  //     row.tdsPercent = 0;
  //     row.tdsAmount = 0;
  //     row.rowNetAmount = 0;
  //   }
  //   this.syncSupplierTotal();
  //   this.cdr.detectChanges();
  // }

  onAdvReqPendingRowSelect(row: AdvReqPendingRow): void {
    this.recalcAdvReqRow(row);
    this.syncAdvReqPendingTotal();
    this.cdr.detectChanges();
  }

  onSupplierRowSelect(row: SupplierPendingRow): void {
    this.recalcSupplierRow(row);
    this.syncSupplierTotal();
    this.cdr.detectChanges();
  }

  onSubContractorRowSelect(row: SubContractorPendingRow): void {
    this.recalcSubContractorRow(row);
    this.syncSubContractorTotal();
  }

  formatIndianNumberSimple(value: any, colType: string = 'text'): string {
    if (value == null || value === '') return '-';

    // console.log('Formatting value:', value, 'as type:', colType);

    const num = typeof value === 'string' ? parseFloat(value) : Number(value);
    if (isNaN(num)) return String(value);

    const isNegative = num < 0;
    const absoluteNum = Math.abs(num);

    let formatted = '';

    // 👉 Plain number (NO commas)
    if (colType === 'number') {
      formatted = absoluteNum.toFixed(2);
    }

    // 👉 Currency (Indian comma format + 2 decimals e.g. 1,22,000.00)
    else if (colType === 'currency') {
      formatted = absoluteNum.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }

    // 👉 Default (just return value)
    else {
      formatted = String(value);
    }

    // console.log('Formatted number:', formatted);
    return isNegative ? `-${formatted}` : formatted;
  }

  // ─── SubContractor Row Handlers ──────────────────────────────────────────────

  // 5. Fix syncSubContractorTotal — carry workId and paymentReqId into projectWiseRows
  private syncSubContractorTotal(): void {
    const total = this.subContractorPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.amount, 0);

    this.voucherForm.patchValue({ amount: total.toFixed(2) });
    this.formatMainAmountDisplay();

    this.projectWiseRows = this.subContractorPendingRows
      .filter((r) => r.selected)
      .map((r) => ({
        id: 0,
        swId: r.swId,
        projectId: r.projectId,
        projectName: this.originalProjects.find((p) => p.id === r.projectId)?.projectName || '',
        siteId: r.siteId,
        siteName: r.siteName,
        paymentType: 'P',
        paymentTypeName: this.paymentTypeOptions.find((p) => p.value === 'P')?.label || '',
        amount: r.amount,
        tdsPercent: r.tdsPercent,
        tdsAmount: r.tdsAmount,
        netAmount: r.rowNetAmount,
      }));

    this.cdr.detectChanges();
  }

  get subContractorSelectedCount(): number {
    return this.subContractorPendingRows.filter((r) => r.selected).length;
  }

  get subContractorSelectedTotal(): number {
    return this.subContractorPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.amount, 0);
  }

  get subContractorSelectedTds(): number {
    return this.subContractorPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.tdsAmount, 0);
  }

  get subContractorSelectedNet(): number {
    return this.subContractorPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.rowNetAmount, 0);
  }

  private syncSupplierTotal(): void {
    const total = this.supplierPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.amount, 0);

    this.voucherForm.patchValue({ amount: total.toFixed(2) });
    this.formatMainAmountDisplay();

    this.projectWiseRows = this.supplierPendingRows
      .filter((r) => r.selected)
      .map((r) => ({
        id: 0,
        swId: r.swId,
        projectId: r.projectId,
        projectName: this.originalProjects.find((p) => p.id === r.projectId)?.projectName || '',
        siteId: r.siteId,
        siteName: r.siteName,
        paymentType: 'P',
        paymentTypeName: this.paymentTypeOptions.find((p) => p.value === 'P')?.label || '',
        amount: r.amount,
        tdsPercent: r.tdsPercent,
        tdsAmount: r.tdsAmount,
        netAmount: r.rowNetAmount,
      }));

    this.cdr.detectChanges();
  }

  get supplierSelectedCount(): number {
    return this.supplierPendingRows.filter((r) => r.selected).length;
  }

  get supplierSelectedTotal(): number {
    return this.supplierPendingRows.filter((r) => r.selected).reduce((s, r) => s + r.amount, 0);
  }

  get supplierSelectedTds(): number {
    return this.supplierPendingRows.filter((r) => r.selected).reduce((s, r) => s + r.tdsAmount, 0);
  }

  get supplierSelectedNet(): number {
    return this.supplierPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.rowNetAmount, 0);
  }

  private loadFinancialYears(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAllFinacialYearSetUp`)
      .subscribe({
        next: (res) => {
          const list: FinancialYear[] = res?.message ?? res?.result ?? [];
          this.financialYears = list;
          this.financialYearOptions = list.map((fy) => ({
            value: fy.id,
            label: fy.accountYear,
          }));
          // Auto-select current financial year
          const today = new Date();
          const currentFY = list.find((fy) => {
            const start = new Date(fy.startDate);
            const end = new Date(fy.endDate);
            return today >= start && today <= end;
          });

          if (currentFY) {
            this.selectedFinYearId = currentFY.id;
            this.voucherForm.patchValue({ financialYear: currentFY.id }, { emitEvent: false });

            if (!this.isLoadingExistingData && this.selectedCompanyId) {
              this.generateVocNoWithFinancialYear();
            }
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetAllFinacialYearSetUp error:', err),
      });
  }

  private loadProjects(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.originalProjects = res.result.map((p: any) => ({
              id: p.id,
              projectName: (p.projectName || '').trim(),
            }));
            this.projectOptions = this.originalProjects.map((p) => ({
              value: p.projectName,
              label: p.projectName,
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetProjectBasedOnUserAllocation error:', err),
      });
  }

  private loadBanks(companyId: number): void {
    if (!companyId) {
      this.bankOptions = [];
      return;
    }
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/SiteVoucher/GetBankByCompany?id=${companyId}`)
      .subscribe({
        next: (res) => {
          this.bankOptions = (res?.result ?? []).map((b: any) => ({
            value: b.id,
            label: (b.bankName || '').trim(),
          }));
          this.cdr.detectChanges();
        },
        error: () => {
          this.bankOptions = [];
        },
      });
  }

  private loadAccountNames(typeId: number): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName?typeId=${typeId}`)
      .subscribe({
        next: (res) => {
          const list: AccountName[] = res?.result ?? [];
          this.accountNameOptions = list.map((a) => ({
            value: a.id,
            label: (a.accountName || '').trim(),
          }));
          this.accountNameMap.clear();
          list.forEach((a) => this.accountNameMap.set(a.id, a.accountName));
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetAccountName error:', err),
      });
  }

  private loadAccountHeads(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetActiveAccHead`).subscribe({
      next: (res) => {
        const list: AccountHead[] = res?.value?.result ?? res?.result ?? [];
        this.accountHeadIdMap.clear();
        this.accountHeadOptions = list.map((h) => {
          const name = (h.accountHeadName || '').trim();
          this.accountHeadIdMap.set(name, h.id);
          return { value: name, label: name };
        });
        this.cdr.detectChanges();
      },
      error: (err) => console.error('GetActiveAccHead error:', err),
    });
  }

  private loadAccountGroups(): void {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/GetActiveAccountGroup`)
      .subscribe({
        next: (res) => {
          const list: AccountGroup[] = res?.value?.result ?? res?.result ?? [];
          this.accountGroupIdMap.clear();
          this.accountGroupOptions = list.map((g) => {
            const name = (g.accountMainGroupName || '').trim();
            this.accountGroupIdMap.set(name, g.id);
            return { value: name, label: name };
          });
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetActiveAccountGroup error:', err),
      });
  }

  private generateVocNoWithFinancialYear(): void {
    // ← ADD THIS GUARD
    if (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) return;

    if (!this.selectedCompanyId || !this.selectedFinYearId) return;

    this.voucherForm.controls['vocNo'].setValue('');

    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoWithCompanyPrefix`, {
        params: {
          companyId: String(this.selectedCompanyId),
          fieldName: 'vocno',
          tableName: 'AccountOfficeVoucher',
          financialyr: String(this.selectedFinYearId),
        },
      })
      .subscribe({
        next: (res) => {
          if (res?.success === false) {
            console.warn('VocNo API failed:', res?.message);
            this.voucherForm.controls['vocNo'].setValue('');
            this.cdr.detectChanges();
            return;
          }
          const autoNo = this.extractAutoNo(res);
          this.voucherForm.controls['vocNo'].setValue(autoNo ? String(autoNo) : '');
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('GetAutoNoWithCompanyPrefix error:', err);
          this.voucherForm.controls['vocNo'].setValue('');
          this.cdr.detectChanges();
        },
      });
  }

  private extractAutoNo(res: any): string {
    const row = res?.result?.[0] ?? res?.message?.[0] ?? res?.data?.[0] ?? res?.[0] ?? {};
    return (
      res?.entryAutoNo ??
      res?.AutoNumber ??
      res?.autoNumber ??
      row?.entryAutoNo ??
      row?.AutoNumber ??
      row?.autoNumber ??
      row?.autonumber ??
      row?.auto_number ??
      row?.VocNo ??
      row?.vocNo ??
      row?.vocno ??
      (typeof res === 'string' ? res : '')
    );
  }

  // ─── CHANGED: isAccountNameAddAllowed getter ──────────────────────────────────
  get isAccountNameAddAllowed(): boolean {
    const typeId = this.selectedAccTypeId;
    if (!typeId) return false;
    const typeName = (this.accountTypeMap.get(typeId) || '').toUpperCase().trim();
    return (
      typeName.includes('MD') ||
      typeName.includes('LABOUR') ||
      typeName.includes('OTHERS') ||
      typeName.includes('SITE-OTHERS') ||
      typeName.includes('SITE OTHERS') ||
      typeName.includes('STAFF')
    );
  }

  get isAllSupplierRowsSelected(): boolean {
    return (
      this.supplierPendingRows.length > 0 && this.supplierPendingRows.every((row) => row.selected)
    );
  }

  // Supplier - Check if some (but not all) are selected
  get isSomeSupplierRowsSelected(): boolean {
    const selectedCount = this.supplierPendingRows.filter((row) => row.selected).length;
    return selectedCount > 0 && selectedCount < this.supplierPendingRows.length;
  }

  // toggleAllSupplierRows(): void {
  //   const newState = !this.isAllSupplierRowsSelected;
  //   this.supplierPendingRows.forEach(row => {
  //     row.selected = newState;
  //     if (newState) {
  //       row.amount = row.originalAmount;
  //       row.tdsPercent = row.originalTdsPercent;
  //       row.tdsAmount = parseFloat(((row.originalAmount * row.originalTdsPercent) / 100).toFixed(2));
  //       row.rowNetAmount = parseFloat((row.originalAmount - row.tdsAmount).toFixed(2));
  //     } else {
  //       row.amount = 0;
  //       row.tdsPercent = 0;
  //       row.tdsAmount = 0;
  //       row.rowNetAmount = 0;
  //     }
  //   });
  //   this.syncSupplierTotal();
  //   this.cdr.detectChanges();
  // }

  toggleAllSupplierRows(): void {
    const newState = !this.isAllSupplierRowsSelected;
    this.supplierPendingRows.forEach((row) => {
      row.selected = newState;
      this.recalcSupplierRow(row);
    });
    this.syncSupplierTotal();
    this.cdr.detectChanges();
  }

  toggleAllSubContractorRows(): void {
    const newState = !this.isAllSubContractorRowsSelected;
    this.subContractorPendingRows.forEach((row) => {
      row.selected = newState;
      this.recalcSubContractorRow(row);
    });
    this.syncSubContractorTotal();
  }

  get isAllSubContractorRowsSelected(): boolean {
    return (
      this.subContractorPendingRows.length > 0 &&
      this.subContractorPendingRows.every((row) => row.selected)
    );
  }

  // SubContractor - Check if some (but not all) are selected
  get isSomeSubContractorRowsSelected(): boolean {
    const selectedCount = this.subContractorPendingRows.filter((row) => row.selected).length;
    return selectedCount > 0 && selectedCount < this.subContractorPendingRows.length;
  }

  // toggleAllSubContractorRows(): void {
  //   const newState = !this.isAllSubContractorRowsSelected;

  //   this.subContractorPendingRows.forEach(row => {
  //     row.selected = newState;
  //     if (newState) {
  //       this.recalcSubContractorRow(row);
  //     } else {
  //       row.amount = 0;
  //       row.tdsAmount = 0;
  //       row.rowNetAmount = 0;
  //     }
  //   });

  //   this.syncSubContractorTotal();
  // }

  // ─── Supplier Payment Pending Pre-fill ───────────────────────────────────────
  private loadSupplierPendingData(supplierId: number, companyId: number, type: number = 1): void {
    this.isLoading = true;
    this.selectedCompanyId = companyId;
    this.disableCompanyField();
    this.voucherForm.patchValue({ company: companyId });
    this.loadBanks(this.selectedCompanyId);

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/GetByIdSupplierPaymentPending?supplierId=${supplierId}&companyId=${companyId}&Type=${type}`,
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (!res?.success || !res?.result) {
            this.showAlert('Failed to load supplier payment data.');
            this.cdr.detectChanges();
            return;
          }

          const d = res.result;
          this.selectedAccTypeId = d.AccountTypeId || 0;

          if (this.selectedAccTypeId) {
            this.http
              .get<any>(
                `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName?typeId=${this.selectedAccTypeId}`,
              )
              .subscribe({
                next: (nameRes) => {
                  const list: AccountName[] = nameRes?.result ?? [];
                  this.accountNameOptions = list.map((a) => ({
                    value: a.id,
                    label: (a.accountName || '').trim(),
                  }));
                  this.accountNameMap.clear();
                  list.forEach((a) => this.accountNameMap.set(a.id, a.accountName));
                  const supplierName = (d.SupplierName || '').trim();
                  const matched = list.find(
                    (a) =>
                      (a.accountName || '').trim().toLowerCase() === supplierName.toLowerCase(),
                  );
                  if (matched) {
                    this.selectedAccNameId = matched.id;
                    this.voucherForm.patchValue({
                      accountName: matched.id,
                      nameThrough: matched.accountName,
                    });
                  }
                  this.cdr.detectChanges();
                },
                error: () => this.cdr.detectChanges(),
              });
          }

          const payForType =
            this.originalPayForList
              .find(
                (p) =>
                  p.accountPayForName?.trim().toLowerCase() ===
                  (d.AccountPayFor || '').trim().toLowerCase(),
              )
              ?.accountPayForType?.trim() || '';

          this.voucherForm.patchValue({
            company: companyId,
            vocType: 'P',
            accountType: d.AccountTypeId || null,
            payFor: payForType,
            paidBy: this.authService.getEmployeeName(),
            accountName: (d.SubContractorName || '').trim(),
            nameThrough: (d.SubContractorName || '').trim(),
          });

          const swPayments: any[] =
            d.AccountOfficeVocSwPaymentS ?? d.accountOfficeVocSwPaymentS ?? [];
          if (swPayments.length > 0) {
            this.activePaymentTab = 'projectwise';
            this.buildSupplierPendingRows(swPayments);
          }

          this.voucherForm.get('accountType')?.disable();
          this.voucherForm.get('accountName')?.disable();
          this.voucherForm.get('payFor')?.disable();
          this.voucherForm.get('paidBy')?.disable();

          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('GetByIdSupplierPaymentPending error:', err);
          this.showAlert('Failed to load supplier payment data.');
          this.cdr.detectChanges();
        },
      });
  }

  private loadAdvReqPaymentData(voucherId: number, supplierId: number, subconId: number = 0): void {
    this.isLoading = true;
    this.disableCompanyField();

    const url =
      supplierId !== 0
        ? `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetClickToPayAdvReqToOffVoc?voucherId=${voucherId}&supplierId=${supplierId}&SubCon=${subconId}`
        : `${environment.apiBaseUrl}/api/AdvanceReqVoucher/GetClickToPayAdvReqToOffVoc?voucherId=${voucherId}&supplierId=${supplierId}&SubCon=${subconId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success && res.result) {
          this.prefillFromAdvReqPayment(res.result);
        } else {
          this.showAlert(res?.message || 'Failed to load advance requisition payment data.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.showAlert('Error loading advance requisition payment data.');
        this.cdr.detectChanges();
      },
    });
  }

  onAdvReqPendingRowTdsChange(row: AdvReqPendingRow, rawVal: string): void {
    if (!row.selected) return;
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    if (val > 100) val = 100;
    row.tdsPercent = val;
    this.recalcAdvReqRow(row);
    this.syncAdvReqPendingTotal();
  }

  onAdvReqPendingRowTdsBlur(row: AdvReqPendingRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!row.selected) {
      input.value = '';
      return;
    }
    let val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    if (val > 100) val = 100;
    row.tdsPercent = val;
    input.value = val.toFixed(2);
    this.recalcAdvReqRow(row);
    this.syncAdvReqPendingTotal();
  }

  private prefillFromAdvReqPayment(d: any): void {
    this.isFromAdvReqPayment = true;
    this.advReqVoucherId = d.id || 0;

    const companyId = d.companyid || d.companyId || 0;
    this.selectedCompanyId = companyId;
    this.selectedAccTypeId = d.AccountTypeId || d.accountTypeId || 0;
    this.selectedAccNameId = d.AccountNameId || d.accountNameId || 0;

    if (companyId) this.loadBanks(companyId);

    if (this.selectedAccTypeId) {
      this.http
        .get<any>(
          `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName?typeId=${this.selectedAccTypeId}`,
        )
        .subscribe({
          next: (res) => {
            const list: AccountName[] = res?.result ?? [];
            this.accountNameOptions = list.map((a) => ({
              value: a.id,
              label: (a.accountName || '').trim(),
            }));
            this.accountNameMap.clear();
            list.forEach((a) => this.accountNameMap.set(a.id, a.accountName));
            this.voucherForm.patchValue({ accountName: this.selectedAccNameId });
            this.cdr.detectChanges();
          },
          error: () => this.cdr.detectChanges(),
        });
    }

    // const payFor = (d.PayForType || d.payForType || '').trim();
    const payForRaw = (d.PayForType || d.payForType || '').trim();
    const payFor = this.getPayForValue(payForRaw);

    this.voucherForm.patchValue({
      company: companyId || null,
      vocType: 'P',
      accountType: this.selectedAccTypeId || null,
      payFor,
      nameThrough: (d.namethrough || d.nameThrough || '').trim(),
      amount: (d.AdvanceReqVoucherAmount ?? d.advanceReqVoucherAmount ?? 0).toFixed(2),
      remarks: d.remarks || '',
    });

    const swPayments: any[] = d.AccountOfficeVocSwPaymentS ?? d.accountOfficeVocSwPaymentS ?? [];
    const isAdvDirectSubCon =
      (d.AccountTypeId || d.accountTypeId || 0) === 5 &&
      (d.PayForType || d.payForType || '').trim().toUpperCase() === 'AD';

    if (swPayments.length > 0) {
      this.activePaymentTab = 'projectwise';

      if (isAdvDirectSubCon) {
        // ── Advance Direct → SubContractor flow ─────────────────────────────
        this.isFromAdvDirectSubCon = true;
        this.advDirectSubConRows = swPayments.map((sw: any, idx: number) => ({
          id: idx + 1,
          projectId: sw.projectId ?? sw.ProjectId ?? 0,
          projectName: (sw.projectName ?? sw.ProjectName ?? '').trim(),
          siteId: sw.siteId ?? sw.SiteId ?? 0,
          siteName: (sw.siteName ?? sw.SiteName ?? '').trim(),
          payType: (sw.payType ?? sw.PayType ?? '').trim(),
          payTypeName: (sw.PayTypeName ?? sw.payTypeName ?? '').trim(),
          amount: sw.amount ?? sw.Amount ?? 0,
          tdsPercent: sw.tdsPercentage ?? sw.TDSPercentage ?? 0,
          tdsAmount: sw.tdsAmount ?? sw.TdsAmount ?? 0,
          netAmount: sw.netAmount ?? sw.NetAmount ?? 0,
          swId: sw.id ?? 0,
          paymentReqId: sw.paymentReqId ?? sw.PaymentReqId ?? 0,
        }));
        this.syncAdvDirectSubConTotal();
      } else {
        // ── Standard advance req pending flow ────────────────────────────────
        this.advReqPendingRows = swPayments.map((sw: any, idx: number) => {
          const netAmt = sw.NetAmount ?? sw.netAmount ?? 0;
          const balAmt = sw.BAmount ?? sw.bAmount ?? netAmt;
          const reqAmt = sw.ReqAmt ?? sw.reqAmt ?? sw.Amount ?? sw.amount ?? balAmt; // ← NEW
          const amt = reqAmt; // ← use reqAmt as editable amount
          const tdsPerc = sw.TDSPercentage ?? sw.tdsPercentage ?? 0;
          const tdsAmt = parseFloat(((amt * tdsPerc) / 100).toFixed(2));

          // ✅ Auto-check based on CheckBox flag from API
          const isChecked =
            String(sw.CheckBox ?? sw.checkBox ?? '')
              .trim()
              .toLowerCase() === 'true';

          return {
            id: idx + 1,
            billNo: sw.BillNo || sw.billNo || '',
            purchaseOrderNo: (sw.PurchaseORdNo || sw.purchaseOrdNo || '').trim(),
            selected: isChecked,
            siteName: (sw.SiteName || sw.siteName || '').trim(),
            projectId: sw.ProjectId ?? sw.projectId ?? d.projectid ?? 0,
            projectName: (sw.ProjectName || sw.projectName || '').trim(),
            netAmount: netAmt,
            reqAmt,
            balanceAmt: balAmt,
            amount: amt,
            tdsPercent: tdsPerc,
            tdsAmount: tdsAmt,
            rowNetAmount: parseFloat((amt - tdsAmt).toFixed(2)),
            siteId: sw.SiteId ?? sw.siteId ?? 0,
            paymentReqId: sw.PaymentReqId ?? sw.paymentReqId ?? 0,
            purOrdMasId: sw.PurOrdMasId ?? sw.purOrdMasId ?? 0,
            originalAmount: amt,
            originalTdsPercent: tdsPerc,
          };
        });
        this.syncAdvReqPendingTotal();
        // this.voucherForm.patchValue({ amount: '0.00' });
        // this.formatMainAmountDisplay();
      }
    }

    this.voucherForm.get('accountType')?.disable();
    this.voucherForm.get('accountName')?.disable();
    this.voucherForm.get('payFor')?.disable();

    this.generateVocNoWithFinancialYear();
    this.cdr.detectChanges();
  }

  private recalcAdvReqRow(row: AdvReqPendingRow): void {
    row.tdsAmount = parseFloat(((row.amount * row.tdsPercent) / 100).toFixed(2));
    row.rowNetAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));
    this.cdr.detectChanges();
  }

  // ─── Advance Direct SubContractor helpers ────────────────────────────────────

  private syncAdvDirectSubConTotal(): void {
    const total = this.advDirectSubConRows.reduce((s, r) => s + r.amount, 0);
    this.voucherForm.patchValue({ amount: total.toFixed(2) }, { emitEvent: false });
    this.formatMainAmountDisplay();
    this.cdr.detectChanges();
  }

  removeAdvDirectSubConRow(id: number): void {
    this.advDirectSubConRows = this.advDirectSubConRows.filter((r) => r.id !== id);
    this.syncAdvDirectSubConTotal();
    this.cdr.detectChanges();
  }

  get advDirectSubConTotal(): number {
    return this.advDirectSubConRows.reduce((s, r) => s + r.amount, 0);
  }
  get advDirectSubConTotalTds(): number {
    return this.advDirectSubConRows.reduce((s, r) => s + r.tdsAmount, 0);
  }
  get advDirectSubConTotalNet(): number {
    return this.advDirectSubConRows.reduce((s, r) => s + r.netAmount, 0);
  }

  // onAdvReqPendingRowSelect(row: AdvReqPendingRow): void {
  //   if (row.selected) {
  //     row.amount = row.originalAmount;
  //     row.tdsPercent = row.originalTdsPercent;
  //     row.tdsAmount = parseFloat(((row.originalAmount * row.originalTdsPercent) / 100).toFixed(2));
  //     row.rowNetAmount = parseFloat((row.originalAmount - row.tdsAmount).toFixed(2));
  //   } else {
  //     row.amount = row.originalAmount;
  //     row.tdsPercent = row.originalTdsPercent;
  //     row.tdsAmount = parseFloat(((row.originalAmount * row.originalTdsPercent) / 100).toFixed(2));
  //     row.rowNetAmount = parseFloat((row.originalAmount - row.tdsAmount).toFixed(2));
  //   }
  //   this.syncAdvReqPendingTotal();
  //   this.cdr.detectChanges();
  // }

  // onAdvReqPendingRowAmountChange(row: AdvReqPendingRow, rawVal: string): void {
  //   if (!row.selected) return;
  //   let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
  //   if (val > row.balanceAmt) {
  //     this.showAlert(
  //       `Amount cannot exceed Balance Amount of ₹${this.formatIndian(row.balanceAmt)}`,
  //     );
  //     val = row.balanceAmt;
  //   }
  //   row.amount = val;
  //   this.recalcAdvReqRow(row);
  //   this.syncAdvReqPendingTotal();
  // }

  // onAdvReqPendingRowAmountBlur(row: AdvReqPendingRow, event: Event): void {
  //   const input = event.target as HTMLInputElement;
  //   if (!row.selected) {
  //     input.value = '';
  //     return;
  //   }
  //   let val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
  //   if (val > row.balanceAmt) {
  //     val = row.balanceAmt;
  //   }
  //   row.amount = val;
  //   input.value = val.toFixed(2);
  //   this.recalcAdvReqRow(row);
  //   this.syncAdvReqPendingTotal();
  // }

  onAdvReqPendingRowAmountChange(row: AdvReqPendingRow, rawVal: string): void {
    if (!row.selected) return;
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    if (val > row.reqAmt) { // ← changed
      this.showAlert(`Amount cannot exceed Req Amount of ₹${this.formatIndian(row.reqAmt)}`);
      val = row.reqAmt;
    }
    row.amount = val;
    this.recalcAdvReqRow(row);
    this.syncAdvReqPendingTotal();
  }

  onAdvReqPendingRowAmountBlur(row: AdvReqPendingRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!row.selected) {
      input.value = '';
      return;
    }
    let val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    if (val > row.reqAmt) { // ← changed
      val = row.reqAmt;
    }
    row.amount = val;
    input.value = val.toFixed(2);
    this.recalcAdvReqRow(row);
    this.syncAdvReqPendingTotal();
  }

  private syncAdvReqPendingTotal(): void {

    const total = this.advReqPendingRows
      .filter((r) => r.selected)
      .reduce((s, r) => s + r.amount, 0);
    this.voucherForm.patchValue({ amount: total.toFixed(2) }, { emitEvent: false });
    this.formatMainAmountDisplay();


    this.projectWiseRows = this.advReqPendingRows
      .filter((r) => r.selected)
      .map((r) => ({
        id: r.id,
        swId: r.paymentReqId,
        projectId: r.projectId,
        projectName: r.projectName,
        siteId: r.siteId,
        siteName: r.siteName,
        paymentType: 'A',
        paymentTypeName: 'Advance',
        amount: r.amount,
        tdsPercent: r.tdsPercent,
        tdsAmount: r.tdsAmount,
        netAmount: r.rowNetAmount,
      }));

    this.cdr.detectChanges();
  }

  get advReqSelectedCount(): number {
    return this.advReqPendingRows.filter((r) => r.selected).length;
  }

  get advReqSelectedTotal(): number {
    return this.advReqPendingRows.filter((r) => r.selected).reduce((s, r) => s + r.amount, 0);
  }

  get advReqSelectedTds(): number {
    return this.advReqPendingRows.filter((r) => r.selected).reduce((s, r) => s + r.tdsAmount, 0);
  }

  get advReqSelectedNet(): number {
    return this.advReqPendingRows.filter((r) => r.selected).reduce((s, r) => s + r.rowNetAmount, 0);
  }

  get isAllAdvReqRowsSelected(): boolean {
    return this.advReqPendingRows.length > 0 && this.advReqPendingRows.every((r) => r.selected);
  }

  get isSomeAdvReqRowsSelected(): boolean {
    const count = this.advReqPendingRows.filter((r) => r.selected).length;
    return count > 0 && count < this.advReqPendingRows.length;
  }

  toggleAllAdvReqRows(): void {
    const newState = !this.isAllAdvReqRowsSelected;
    this.advReqPendingRows.forEach((row) => {
      row.selected = newState;
      row.amount = row.originalAmount;
      row.tdsPercent = row.originalTdsPercent;
      row.tdsAmount = parseFloat(((row.originalAmount * row.originalTdsPercent) / 100).toFixed(2));
      row.rowNetAmount = parseFloat((row.originalAmount - row.tdsAmount).toFixed(2));
    });
    this.syncAdvReqPendingTotal();
  }

  private buildSupplierPendingRows(swPayments: any[]): void {
    this.supplierPendingRows = swPayments.map((sw: any, idx: number) => {
      const netAmt = sw.netamt || sw.NetAmt || 0;
      const paidAmt = sw.PaidAmt || sw.paidAmt || 0;
      const advAmt = sw.AdvanceAmt || sw.advanceAmt || 0;
      const balAmt = sw.BAmount || sw.bAmount || sw.balAmt || netAmt - paidAmt - advAmt;
      const reqAmt = sw.ReqAmt || sw.reqAmt || sw.Amount || sw.amount || balAmt || 0; // ← NEW
      const apiAmount = reqAmt;  // ← use reqAmt as starting amount
      const apiTdsPercent = sw.tdsper || sw.TdsPercent || sw.tdsPercent || 0;
      const tdsAmt = parseFloat(((apiAmount * apiTdsPercent) / 100).toFixed(2));

      const isChecked = String(sw.CheckBox ?? sw.checkBox ?? '').trim().toLowerCase() === 'true';

      return {
        id: 0,
        billNo: sw.BillNo || sw.billNo || '',
        orderNo: sw.PoNo || sw.poNo || sw.orderNo || '',
        selected: isChecked,
        invoiceNo: sw.invoiceno || sw.InvoiceNo || sw.invoiceNo || sw.clientbillno || '',
        billDate: sw.billdate || sw.BillDate || sw.dc_date || '',
        siteName: (sw.SiteName || sw.siteName || '').trim(),
        netAmount: netAmt,
        paidAmt,
        balanceAmt: balAmt,
        reqAmt,             // ← ADD
        amount: apiAmount,
        tdsPercent: apiTdsPercent,
        tdsAmount: tdsAmt,
        rowNetAmount: parseFloat((apiAmount - tdsAmt).toFixed(2)),
        swId: sw.Pur_ord_mas_id || sw.Poid || 0,
        projectId: sw.projectid || sw.projectId || 0,
        siteId: sw.siteid || sw.siteId || 0,
        originalAmount: apiAmount,
        originalTdsPercent: apiTdsPercent,
        materialPurOrdMasId: sw.Poid || 0,
        materialPurOrdBillMasId: sw.Pur_ord_mas_id || 0,
        paymentReqId: sw.PaymentReqId || sw.paymentReqId || sw.PaymentReqID || 0,
        poNo: sw.PoNo || sw.poNo || '',
        billNoFull: sw.BillNo || sw.billNo || '',
      };
    });

    this.syncSupplierTotal();
    this.cdr.detectChanges();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN');
    } catch {
      return dateStr;
    }
  }

  // ─── Account Name Modal (+/-) ─────────────────────────────────────────────────
  onAddAccountName(): void {
    this.accountNameModal = {
      isPrimary: false,
      accountName: '',
      accountHeadId: 0,
      accountHeadName: '',
      accountGroupId: 0,
      accountGroupName: '',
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

    const savedName = this.accountNameModal.accountName.trim();

    const body = {
      id: 0,
      accountTypeId: this.selectedAccTypeId,
      accountHeadId: this.accountNameModal.accountHeadId || 0,
      accountMainGroupId: this.accountNameModal.accountGroupId || 0,
      accountName: savedName,
      active: 'Y',
      createdBy: this.authService.getEmployeeId?.() || 0,
      createdDt: new Date().toISOString(),
      ...(this.accountNameModal.isPrimary && {
        accountHead: this.accountNameModal.accountHeadName.trim(),
        accountGroup: this.accountNameModal.accountGroupName.trim(),
        accountSubGroup: this.accountNameModal.accountSubGroup.trim(),
        isPrimary: true,
      }),
    };

    this.isAccountNameSaving = true;
    this.http
      .post<any>(`${environment.apiBaseUrl}/api/SiteVoucher/AddAccountName`, body)
      .subscribe({
        next: (res) => {
          this.isAccountNameSaving = false;
          if (res?.success) {
            this.showAccountNameModal = false;
            this.http
              .get<any>(
                `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountName?typeId=${this.selectedAccTypeId}`,
              )
              .subscribe({
                next: (listRes) => {
                  const list: AccountName[] = listRes?.result ?? [];
                  this.accountNameOptions = list.map((a) => ({
                    value: a.id,
                    label: (a.accountName || '').trim(),
                  }));
                  this.accountNameMap.clear();
                  list.forEach((a) => this.accountNameMap.set(a.id, a.accountName));

                  const found = list.find((a) => (a.accountName || '').trim() === savedName);
                  if (found) {
                    this.selectedAccNameId = found.id;
                    this.voucherForm.patchValue({
                      accountName: found.id,
                      nameThrough: (found.accountName || '').trim(),
                    });
                    this.clearFieldError('accountName');
                  }
                  this.cdr.detectChanges();
                },
                error: (err) => console.error('Reload GetAccountName error:', err),
              });
          } else {
            this.showAlert(res?.message || 'Failed to add account name.');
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
    const currentId = this.selectedAccNameId;
    if (!currentId) return;

    this.http
      .delete<any>(`${environment.apiBaseUrl}/api/SiteVoucher/DeleteAccountName`, {
        params: { id: String(currentId) },
      })
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.accountNameOptions = this.accountNameOptions.filter((o) => o.value !== currentId);
            this.accountNameMap.delete(currentId);
            this.selectedAccNameId = 0;
            this.voucherForm.patchValue({ accountName: null, nameThrough: '' });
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
  }

  // ─── Change Handlers ──────────────────────────────────────────────────────────

  onCompanyChange(companyId: any): void {
    this.clearFieldError('company');
    this.selectedCompanyId = Number(companyId) || 0;
    this.voucherForm.patchValue({ bankName: null });
    this.bankOptions = [];
    this.loadBanks(this.selectedCompanyId);

    this.generateVocNoWithFinancialYear();
  }

  onAccountTypeChange(typeId: any): void {
    this.clearFieldError('accountType');
    this.selectedAccTypeId = Number(typeId) || 0;
    this.voucherForm.patchValue({ accountName: null, nameThrough: '' });
    this.accountNameOptions = [];
    this.selectedAccNameId = 0;
    if (!this.selectedAccTypeId) return;
    this.loadAccountNames(this.selectedAccTypeId);
  }

  onAccountNameChange(nameId: any): void {
    this.clearFieldError('accountName');
    this.selectedAccNameId = Number(nameId) || 0;
    const label = this.accountNameMap.get(this.selectedAccNameId) || '';
    this.voucherForm.patchValue({ nameThrough: label });
    this.cdr.detectChanges();
  }

  onFinancialYearChange(fyId: any): void {
    this.clearFieldError('financialYear');
    const newFyId = Number(fyId) || 0;
    if (!newFyId) return;
    this.selectedFinYearId = newFyId;

    if (this.isLoadingExistingData) return; // ← GUARD

    const fy = this.financialYears.find((y) => y.id === this.selectedFinYearId);
    if (fy) {
      const startDate = fy.startDate ? fy.startDate.substring(0, 10) : this.getCurrentDate();
      this.voucherForm.patchValue({ entryDate: startDate }, { emitEvent: false });
    }
    this.generateVocNoWithFinancialYear();
  }

  get isChequeMode(): boolean {
    const mode = this.voucherForm.get('mode')?.value;
    return mode && mode.toUpperCase() !== 'BY CASH';
  }

  // ─── Project Wise Table ───────────────────────────────────────────────────────

  onNewRowProjectChange(val: string): void {
    const found = this.originalProjects.find((p) => p.projectName === val);
    this.newRow.projectId = found ? found.id : 0;
    this.newRow.projectName = found ? found.projectName : val;
    this.newRow.siteId = 0;
    this.newRow.siteName = '';
    this.newRowSiteOptions = [];
    this.newRowOriginalSites = [];
    this.newRowErrors['projectName'] = false;
    if (!this.newRow.projectId) return;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${this.newRow.projectId}`,
      )
      .subscribe({
        next: (res) => {
          this.newRowOriginalSites = res?.result ?? [];
          this.newRowSiteOptions = this.newRowOriginalSites.map((s) => ({
            value: s.siteName,
            label: s.siteName,
          }));
          this.cdr.detectChanges();
        },
        error: (err) => console.error('GetProjectWiseSiteList error:', err),
      });
  }

  onNewRowSiteChange(val: string): void {
    const found = this.newRowOriginalSites.find((s) => s.siteName === val);
    this.newRow.siteId = found ? found.id : 0;
    this.newRow.siteName = found ? found.siteName : val;
    this.newRowErrors['siteName'] = false;
  }

  onNewRowAmountInput(val: number): void {
    this.newRow.amount = val || 0;
    this.recalcNewRow();
  }

  onNewRowTdsInput(val: number): void {
    this.newRow.tdsPercent = val || 0;
    this.recalcNewRow();
  }

  private recalcNewRow(): void {
    this.newRow.tdsAmount = parseFloat(
      ((this.newRow.amount * this.newRow.tdsPercent) / 100).toFixed(2),
    );
    this.newRow.netAmount = parseFloat((this.newRow.amount - this.newRow.tdsAmount).toFixed(2));
    this.cdr.detectChanges();
  }

  addProjectWiseRow(): void {
    this.newRowErrors = {};
    let hasError = false;

    if (!this.newRow.projectName) {
      this.newRowErrors['projectName'] = true;
      hasError = true;
    }
    if (!this.newRow.siteName) {
      this.newRowErrors['siteName'] = true;
      hasError = true;
    }
    if (!this.newRow.paymentType) {
      this.newRowErrors['paymentType'] = true;
      hasError = true;
    }
    if (this.newRow.amount <= 0) {
      this.newRowErrors['amount'] = true;
      hasError = true;
    }

    if (hasError) return;

    const duplicate = this.projectWiseRows.some(
      (r) =>
        r.projectName === this.newRow.projectName &&
        r.siteName === this.newRow.siteName &&
        r.paymentType === this.newRow.paymentType,
    );
    if (duplicate) {
      this.showAlert(
        `"${this.newRow.projectName} / ${this.newRow.siteName}" with payment type "${this.newRow.paymentType}" already exists.`,
      );
      return;
    }

    this.projectWiseRows.push({
      id: rowCounter++,
      swId: 0,
      projectId: this.newRow.projectId,
      projectName: this.newRow.projectName,
      siteId: this.newRow.siteId,
      siteName: this.newRow.siteName,
      paymentType: this.newRow.paymentType,
      paymentTypeName:
        this.paymentTypeOptions.find((p) => p.value === this.newRow.paymentType)?.label || '',
      amount: this.newRow.amount,
      tdsPercent: this.newRow.tdsPercent,
      tdsAmount: this.newRow.tdsAmount,
      netAmount: this.newRow.netAmount,
    });

    this.clearNewRow();
  }

  removeProjectWiseRow(id: number): void {
    this.projectWiseRows = this.projectWiseRows.filter((r) => r.id !== id);
    this.cdr.detectChanges();
  }

  clearNewRow(): void {
    this.newRow = {
      projectId: 0,
      projectName: '',
      siteId: 0,
      siteName: '',
      paymentType: '',
      amount: 0,
      tdsPercent: 0,
      tdsAmount: 0,
      netAmount: 0,
    };
    this.newRowErrors = {};
    this.newRowSiteOptions = [];
    this.newRowOriginalSites = [];
    this.cdr.detectChanges();
  }

  get totalProjectAmount(): number {
    return this.projectWiseRows.reduce((s, r) => s + r.amount, 0);
  }
  get totalProjectTds(): number {
    return this.projectWiseRows.reduce((s, r) => s + r.tdsAmount, 0);
  }
  get totalProjectNet(): number {
    return this.projectWiseRows.reduce((s, r) => s + r.netAmount, 0);
  }

  // ─── Amount Helpers ───────────────────────────────────────────────────────────

  blockNonNumeric(event: KeyboardEvent, allowDecimal = true): void {
    if (event.key === '-') {
      event.preventDefault();
      return;
    }
    const ok = new Set([
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
      'Home',
      'End',
    ]);
    if (ok.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (
      allowDecimal &&
      event.key === '.' &&
      !(event.target as HTMLInputElement).value.includes('.')
    )
      return;
    event.preventDefault();
  }

  private formatMainAmountDisplay(): void {
    setTimeout(() => {
      const input = document.querySelector('input[formControlName="amount"]') as HTMLInputElement;
      if (input) {
        const currentValue = this.voucherForm.get('amount')?.value || '0';
        const num = parseFloat(currentValue) || 0;
        input.value = this.formatIndianNumberSimple(num, 'currency');
      }
    }, 50);
  }

  // ─── Main Amount Field Handlers ─────────────────────────────────────────────

  onAmountFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const formValue = this.voucherForm.get('amount')?.value || '0';
    const num = parseFloat(formValue) || 0;

    input.value = num.toString(); // Show plain number for editing
    input.select();
  }

  onAmountInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    input.value = val;
    this.voucherForm.get('amount')?.setValue(val, { emitEvent: false });
  }

  onAmountBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value) || 0;

    this.voucherForm.get('amount')?.setValue(val.toFixed(2), { emitEvent: false });
    input.value = this.formatIndianNumberSimple(val, 'currency');
  }

  formatIndian(value: number): string {
    if (!value || isNaN(value)) return '0.00';
    const isNeg = value < 0;
    const abs = Math.abs(value);
    const [intPart, decPart] = abs.toFixed(2).split('.');
    const lastThree = intPart.slice(-3);
    const other = intPart.slice(0, -3);
    const formatted =
      other.length > 0 ? other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree : lastThree;
    return (isNeg ? '-' : '') + formatted + '.' + decPart;
  }

  private getPayForType(storedValue: string | null | undefined): string {
    if (!storedValue) return '';

    const trimmed = storedValue.trim();

    // Try matching by Name first (most common case)
    const byName = this.originalPayForList.find(
      (p) => p.accountPayForName?.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (byName) return byName.accountPayForType.trim();

    // Fallback: match by Type
    const byType = this.originalPayForList.find(
      (p) => p.accountPayForType?.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (byType) return byType.accountPayForType.trim();

    return trimmed; // fallback
  }

  private recalcAdvDirectSubConRow(row: AdvDirectSubConRow): void {
    row.tdsAmount = parseFloat(((row.amount * row.tdsPercent) / 100).toFixed(2));
    row.netAmount = parseFloat((row.amount - row.tdsAmount).toFixed(2));
    this.cdr.detectChanges();
  }

  onAdvDirectSubConAmountChange(row: AdvDirectSubConRow, rawVal: string): void {
    const val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    row.amount = val;
    this.recalcAdvDirectSubConRow(row);
    this.syncAdvDirectSubConTotal();
  }

  onAdvDirectSubConAmountBlur(row: AdvDirectSubConRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    row.amount = val;
    input.value = val.toFixed(2);
    this.recalcAdvDirectSubConRow(row);
    this.syncAdvDirectSubConTotal();
  }

  onAdvDirectSubConTdsChange(row: AdvDirectSubConRow, rawVal: string): void {
    let val = parseFloat(rawVal.replace(/[^0-9.]/g, '')) || 0;
    if (val > 100) val = 100;
    row.tdsPercent = val;
    this.recalcAdvDirectSubConRow(row);
    this.syncAdvDirectSubConTotal();
  }

  onAdvDirectSubConTdsBlur(row: AdvDirectSubConRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value.replace(/[^0-9.]/g, '')) || 0;
    if (val > 100) val = 100;
    row.tdsPercent = val;
    input.value = val.toFixed(2);
    this.recalcAdvDirectSubConRow(row);
    this.syncAdvDirectSubConTotal();
  }

  // ─── Save / Update ────────────────────────────────────────────────────────────

  onSave(): void {
    const payload = this.validateAndBuild();
    if (!payload) return;
    this.isLoading = true;
    this.http
      .post<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/AddOrUpdateOfficeVoucher`, payload)
      .subscribe({
        next: (res) => {
          const data = res?.value ?? res;
          this.handleSaveResponse(data?.success ?? false, false, data?.result ?? data?.message);
        },
        error: (err) => this.handleSaveError(err),
      });
  }

  onUpdate(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;
    this.isLoading = true;
    this.http
      .post<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/AddOrUpdateOfficeVoucher`, payload)
      .subscribe({
        next: (res) => {
          const data = res?.value ?? res;
          this.handleSaveResponse(data?.success ?? false, true, data?.result ?? data?.message);
        },
        error: (err) => this.handleSaveError(err),
      });
  }

  // private validateAndBuild(): object | null {
  //   if (!this.validateForm()) return null;

  //   if (
  //     this.activePaymentTab === 'projectwise' &&
  //     this.projectWiseRows.length === 0 &&
  //     !this.isFromAdvReqPayment &&
  //     !this.isFromAdvDirectSubCon
  //   ) {
  //     this.showAlert('Please add at least one project wise payment row.');
  //     return null;
  //   }

  //   if (this.isFromAdvDirectSubCon && this.advDirectSubConRows.length === 0) {
  //     this.showAlert('No advance direct subcontractor rows to save.');
  //     return null;
  //   }
  //   const data = this.buildPayload(this.voucherForm.getRawValue());
  //   console.log('data :', data);
  //   return data;
  // }

  private validateAndBuild(): object | null {

    if (this.isFromSupplierPending && !this.supplierPendingRows.some((r) => r.selected)) {
      this.showAlert('Please select at least one row to proceed.');
      return null;
    }

    if (this.isFromSubContractorPending && !this.subContractorPendingRows.some((r) => r.selected)) {
      this.showAlert('Please select at least one row to proceed.');
      return null;
    }

    if (
      this.isFromAdvReqPayment &&
      !this.isFromAdvDirectSubCon &&
      !this.advReqPendingRows.some((r) => r.selected)
    ) {
      this.showAlert('Please select at least one row to proceed.');
      return null;
    }

    if (!this.validateForm()) return null;

    if (
      this.activePaymentTab === 'projectwise' &&
      this.projectWiseRows.length === 0 &&
      !this.isFromAdvReqPayment &&
      !this.isFromAdvDirectSubCon
    ) {
      this.showAlert('Please add at least one project wise payment row.');
      return null;
    }

    if (this.isFromAdvDirectSubCon && this.advDirectSubConRows.length === 0) {
      this.showAlert('No advance direct subcontractor rows to save.');
      return null;
    }
    const data = this.buildPayload(this.voucherForm.getRawValue());
    console.log('data :', data);
    return data;
  }

  // Determines which tab is locked based on current flow
  get lockedTab(): 'direct' | 'projectwise' | null {
    if (
      this.isFromSupplierPending ||
      this.isFromSubContractorPending ||
      this.isFromAdvReqPayment ||
      this.isFromAdvDirectSubCon
    ) {
      return 'projectwise';
    }
    if (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) {
      return this.activePaymentTab; // lock to whatever was loaded
    }
    return null; // new voucher — free to switch
  }

  private buildPayload(f: any): object {
    const employeeId = this.authService.getEmployeeId?.() || 0;
    const now = new Date().toISOString();
    const amount = parseFloat(f.amount) || 0;

    let swPayments: any[] = [];

    // ── PATH 1: SubContractor Pending ──────────────────────────────────────────
    if (this.isFromSubContractorPending && this.subContractorPendingRows.length > 0) {
      const billType = this.subContractorPendingBillType;

      swPayments = this.subContractorPendingRows
        .filter((r) => r.selected)
        .map((r) => ({
          id: this.updateId ? (r.id || 0) : 0,
          vocId: this.updateId || 0,
          payType: billType === 'N' ? 'M' : 'P',
          amount: r.amount,
          tdsPercentage: r.tdsPercent,
          tdsAmount: r.tdsAmount,
          netAmount: r.rowNetAmount,
          workId: billType === 'W' ? (r.workId || 0) : 0,
          nmrWorkId: billType === 'N' ? (r.workId || 0) : 0,
          stageBillWorkId: billType === 'S' ? (r.workId || 0) : 0,
          paymentReqId: 0,
          materialPurOrdMasId: 0,
          materialPurOrdBillMasId: 0,
          workOrdId: 0,
          projectId: r.projectId,
          nmrWorkDetId: 0,
          siteId: r.siteId,
          siteName: r.siteName || '',
          projectName: this.originalProjects.find((p) => p.id === r.projectId)?.projectName || '',
          paymentTypeName: 'Payment',
          reqAmount: r.amount,
          compNMRWorkId: 0,
          subConRateFixId: 0,
          subPaymentReqId: r.paymentReqId || 0,
        }));
    }
    // ── PATH 2: Supplier Pending ───────────────────────────────────────────────
    else if (this.isFromSupplierPending && this.supplierPendingRows.length > 0) {
      swPayments = this.supplierPendingRows
        .filter((r) => r.selected)
        .map((r) => ({
          id: r.id || 0,
          vocId: this.updateId || 0,
          payType: 'P',
          amount: r.amount,
          tdsPercentage: r.tdsPercent,
          tdsAmount: r.tdsAmount,
          netAmount: r.amount,
          materialPurOrdMasId: 0,
          materialPurOrdBillMasId: r.materialPurOrdBillMasId || 0,
          paymentReqId: r.paymentReqId || 0,
          workOrdId: 0,
          workId: 0,
          projectId: r.projectId,
          nmrWorkDetId: 0,
          siteId: r.siteId,
          siteName: r.siteName || '',
          projectName: this.originalProjects.find((p) => p.id === r.projectId)?.projectName || '',
          paymentTypeName: 'Payment',
          reqAmount: r.amount,
          nmrWorkId: 0,
          compNMRWorkId: 0,
          stageBillWorkId: 0,
          subConRateFixId: 0,
          subPaymentReqId: 0,
        }));
    }

    // ── PATH 2b: Advance Direct SubContractor ──────────────────────────────────
    else if (this.isFromAdvDirectSubCon && this.advDirectSubConRows.length > 0) {
      swPayments = this.advDirectSubConRows.map((r) => ({
        id: r.swId || 0,
        vocId: this.updateId || 0,
        payType: r.payType || 'A',
        amount: r.amount,
        tdsPercentage: r.tdsPercent,
        tdsAmount: r.tdsAmount,
        netAmount: r.netAmount,
        materialPurOrdMasId: 0,
        materialPurOrdBillMasId: 0,
        workOrdId: 0,
        workId: 0,
        projectId: r.projectId,
        nmrWorkDetId: 0,
        siteId: r.siteId,
        siteName: r.siteName,
        projectName: r.projectName,
        paymentTypeName: r.payTypeName,
        reqAmount: r.amount,
        paymentReqId: r.paymentReqId || 0,
        nmrWorkId: 0,
        compNMRWorkId: 0,
        stageBillWorkId: 0,
        subConRateFixId: 0,
        subPaymentReqId: 0,
      }));
    }
    // ── PATH 3: Project Wise (includes AdvReq flow) ────────────────────────────────
    else if (this.activePaymentTab === 'projectwise' && this.projectWiseRows.length > 0) {
      swPayments = this.projectWiseRows.map((r) => {
        const advReqRow = this.isFromAdvReqPayment
          ? this.advReqPendingRows.find((a) => a.id === r.id)
          : null;

        const payForType = (this.voucherForm.getRawValue().payFor || '').trim().toUpperCase();

        // Subcontractor advance = accTypeId 5 + payFor is any advance type ('A' or 'AD')
        // Supplier advance = accTypeId is NOT 5, but payFor is advance
        const isSubConAdvance =
          this.isFromAdvReqPayment &&
          this.selectedAccTypeId === 5 &&
          (payForType === 'A' || payForType === 'AD');

        return {
          id: r.swId || 0,
          vocId: this.updateId || 0,
          payType: r.paymentType,
          amount: r.amount,
          tdsPercentage: r.tdsPercent,
          tdsAmount: r.tdsAmount,
          netAmount: r.netAmount,

          // Subcontractor advance → workId, materialPurOrdMasId = 0
          // Supplier advance     → materialPurOrdMasId, workId = 0
          materialPurOrdMasId:
            this.isFromAdvReqPayment && !isSubConAdvance ? advReqRow?.purOrdMasId || 0 : 0,
          workId: 0,

          materialPurOrdBillMasId: 0,
          workOrdId: isSubConAdvance ? advReqRow?.purOrdMasId || 0 : 0,
          projectId: r.projectId,
          nmrWorkDetId: 0,
          siteId: r.siteId,
          siteName: r.siteName || '',
          projectName: r.projectName || '',
          paymentTypeName:
            r.paymentTypeName ||
            this.paymentTypeOptions.find((p) => p.value === r.paymentType)?.label ||
            '',
          reqAmount: r.amount,
          paymentReqId: this.isFromAdvReqPayment ? r.swId || 0 : 0,
          nmrWorkId: 0,
          compNMRWorkId: 0,
          stageBillWorkId: 0,
          subConRateFixId: 0,
          subPaymentReqId: 0,
        };
      });
    }
    // ── PATH 4: Direct Payment ─────────────────────────────────────────────────
    else {
      const payForType = (f.payFor || '').trim().toUpperCase();

      if (payForType === 'SU') {

        swPayments = [];
      } else {
        swPayments = [
          {
            id: 0,
            vocId: this.updateId || 0,
            payType: '',
            amount,
            tdsPercentage: 0,
            tdsAmount: 0,
            netAmount: amount,
            materialPurOrdMasId: 0,
            materialPurOrdBillMasId: 0,
            workOrdId: 0,
            workId: 0,
            projectId: 0,
            nmrWorkDetId: 0,
            siteId: 0,
            siteName: '',
            projectName: '',
            paymentTypeName: '',
            reqAmount: amount,
            paymentReqId: 0,
            nmrWorkId: 0,
            compNMRWorkId: 0,
            stageBillWorkId: 0,
            subConRateFixId: 0,
            subPaymentReqId: 0,
          },
        ];
      }
    }

    const payForName =
      this.originalPayForList
        .find((p) => p.accountPayForType?.trim() === (f.payFor || '').trim())
        ?.accountPayForName?.trim() || '';

    return {
      id: this.updateId || 0,
      vocNo: f.vocNo || '',
      vocDate: f.entryDate || this.getCurrentDate(),
      vocType: f.vocType || 'P',
      accTypeId: this.selectedAccTypeId,
      accountType: this.accountTypeMap.get(this.selectedAccTypeId) || '',
      accNameId: this.selectedAccNameId,
      accountName: this.accountNameMap.get(this.selectedAccNameId) || '',
      payFor: f.payFor || '',
      payForName,
      payMode: this.modeIdMap.get(f.mode) || 0,
      payModeName: f.mode || '',
      payType:
        this.isFromSupplierPending ||
          this.isFromSubContractorPending ||
          this.activePaymentTab === 'projectwise'
          ? 'SP'
          : 'DP',
      vocAmt: amount,
      paidBy: employeeId,
      paidByName: this.authService.getEmployeeName(),
      companyId: this.selectedCompanyId,
      companyName: this.companyOptions.find((c) => c.value === this.selectedCompanyId)?.label || '',
      preparedBy: employeeId,
      remarks: f.remarks || '',
      bankId: this.isChequeMode ? Number(f.bankName) || 0 : 0,
      chequeNo: this.isChequeMode ? f.chequeNo || '' : '',
      chequeDate: this.isChequeMode ? new Date(f.chequeDate).toISOString() : now,
      nameThrough: f.nameThrough || '',
      requisitionId: this.advReqVoucherId || 0,
      verifiedBy: 0,
      acPayee: f.acPayee ? 1 : 0,
      verifyStatus: 'N',
      verifiedDate: now,
      approvedBy: 0,
      approveStatus: 'N',
      approvedDate: now,
      approveName: '',
      projectId: 0,
      siteCashOptionId: (f.payFor || '').trim().toUpperCase() === 'SU' ? 1 : 0,
      financialYearId: this.selectedFinYearId,
      salaryDetID: 0,
      compNMRWorkId: 0,
      createdBy: employeeId,
      createdDate: now,
      createdName: '',
      accountOfficeVocSwPaymentS: swPayments,
    };
  }

  onVerify(): void {
    if (!this.updateId) return;
    const now = new Date().toISOString();
    const employeeId = this.authService.getEmployeeId?.() || 0;
    const payload = {
      ...this.buildPayload(this.voucherForm.getRawValue()),
      verifyStatus: 'Y',
      verifiedBy: employeeId,
      verifiedDate: now,
    };
    this.isLoading = true;
    this.http
      .post<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/AddOrUpdateOfficeVoucher`, payload)
      .subscribe({
        next: (res) => {
          const data = res?.value ?? res;
          this.isLoading = false;
          if (data?.success) {
            const redirectUrl = this.fromPage
              ? `/${this.fromPage}`
              : '/office-voucher-verification-list';
            this.ngZone.run(() => {
              this.successModalService.show({
                message: data?.result?.trim() || 'Voucher verified successfully!',
                ctaText: 'Go to List',
                onCTA: () => this.router.navigate([redirectUrl]),
                autoHideDuration: 2000,
                autoRedirectUrl: redirectUrl,
              });
            });
          } else {
            this.showAlert(data?.result?.trim() || 'Failed to verify voucher.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => this.handleSaveError(err),
      });
  }

  onApprove(): void {
    if (!this.updateId) return;
    const now = new Date().toISOString();
    const employeeId = this.authService.getEmployeeId?.() || 0;
    const payload = {
      ...this.buildPayload(this.voucherForm.getRawValue()),
      verifyStatus: 'Y',
      approveStatus: 'Y',
      approvedBy: employeeId,
      approvedDate: now,
    };
    this.isLoading = true;
    this.http
      .post<any>(`${environment.apiBaseUrl}/api/OfficeVoucher/AddOrUpdateOfficeVoucher`, payload)
      .subscribe({
        next: (res) => {
          // console.log('Approve response:', res);
          const data = res?.value ?? res;
          this.isLoading = false;
          if (data?.success) {
            // console.log('data?.success :', res);
            const redirectUrl = this.fromPage
              ? `/${this.fromPage}`
              : '/office-voucher-approval-list';
            this.ngZone.run(() => {
              this.successModalService.show({
                message: data?.result?.trim() || 'Voucher approved successfully!',
                ctaText: 'Go to List',
                onCTA: () => this.router.navigate([redirectUrl]),
                autoHideDuration: 2000,
                autoRedirectUrl: redirectUrl,
              });
            });
          } else {
            this.showAlert(data?.result?.trim() || 'Failed to approve voucher.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => this.handleSaveError(err),
      });
  }

  private handleSaveResponse(success: boolean, isUpdate: boolean, msg?: string): void {
    this.isLoading = false;
    if (success) {
      let redirectUrl: string;

      if (this.isEditMode) {
        redirectUrl = '/office-voucher-list';
      } else if (this.isFromAdvReqPayment) {
        redirectUrl = '/adv-requisition-payment-pending';
      } else if (this.isFromSupplierPending) {
        redirectUrl = '/supplier-payment-pending';
      } else if (this.isFromSubContractorPending) {
        redirectUrl = '/subcontractor-payment-pending';
      } else if (this.fromPage) {
        redirectUrl = `/${this.fromPage}`;
      } else {
        redirectUrl = '/office-voucher-list';
      }

      const message =
        msg?.trim() ||
        (isUpdate ? 'Office voucher updated successfully!' : 'Office voucher saved successfully!');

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
        msg?.trim() || (isUpdate ? 'Failed to update voucher.' : 'Failed to save voucher.'),
      );
    }
    this.cdr.detectChanges();
  }

  private handleSaveError(err: any): void {
    this.isLoading = false;
    console.error('Save error:', err);
    this.showAlert('An error occurred while saving. Please try again.');
    this.cdr.detectChanges();
  }

  // ─── Validation ───────────────────────────────────────────────────────────────

  private validateForm(): boolean {
    this.voucherForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const f = this.voucherForm.getRawValue();
    let valid = true;

    const required: { key: string; label: string }[] = [
      { key: 'company', label: 'Company' },
      { key: 'vocType', label: 'Voc Type' },
      { key: 'financialYear', label: 'Financial Year' },
      { key: 'entryDate', label: 'Entry Date' },
    ];

    const payFor = (f.payFor || '').trim().toUpperCase();
    if (payFor !== 'SU') {
      required.push(
        { key: 'accountType', label: 'Account Type' },
        { key: 'accountName', label: 'Account Name' },
      );
    }

    required.push({ key: 'payFor', label: 'Pay For' });

    for (const field of required) {
      if (!f[field.key]) {
        this.fieldValidationErrors[field.key] = true;
        this.validationErrors[field.key] = `${field.label} is required`;
        valid = false;
      }
    }

    // ─── Amount validation ─────────────────────────────────────────────────────
    if (this.isFromAdvReqPayment && this.projectWiseRows.length > 0) {
      const rowTotal = this.projectWiseRows.reduce((s, r) => s + r.amount, 0);
      if (rowTotal > 0) {
        const currentAmt = parseFloat(f.amount) || 0;
        if (currentAmt <= 0) {
          this.voucherForm.patchValue({ amount: rowTotal.toFixed(2) }, { emitEvent: false });
          f.amount = rowTotal.toFixed(2);
        }
      }
    }

    // Now validate amount
    if (!f.amount || parseFloat(f.amount) <= 0) {
      this.fieldValidationErrors['amount'] = true;
      this.validationErrors['amount'] = 'Amount must be greater than zero';
      valid = false;
    }

    if (!valid) this.showAlert('Please fill all required fields.');
    this.cdr.detectChanges();
    return valid;
  }

  get isSuPayFor(): boolean {
    return (this.voucherForm.get('payFor')?.value || '').trim().toUpperCase() === 'SU';
  }

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  // ─── Clear ────────────────────────────────────────────────────────────────────

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    const vocNo = this.voucherForm.get('vocNo')?.value;
    this.voucherForm.reset({
      company: null,
      vocNo,
      vocType: 'P',
      accountType: null,
      accountName: null,
      payFor: '',
      nameThrough: '',
      financialYear: null,
      entryDate: this.getCurrentDate(),
      mode: 'BY CASH',
      paidBy: this.authService.getEmployeeName(),
      amount: '',
      remarks: '',
      chequeNo: '',
      chequeDate: this.getCurrentDate(),
      bankName: null,
      acPayee: false,
    });

    this.selectedCompanyId = 0;
    this.selectedAccTypeId = 0;
    this.selectedAccNameId = 0;
    this.selectedFinYearId = 0;
    this.accountNameOptions = [];
    this.bankOptions = [];
    this.projectWiseRows = [];
    this.activePaymentTab = 'direct';
    this.showAccountNameModal = false;
    this.accountNameModal = {
      isPrimary: false,
      accountName: '',
      accountHeadId: 0,
      accountHeadName: '',
      accountGroupId: 0,
      accountGroupName: '',
      accountSubGroup: '',
    };
    this.newRow = {
      projectId: 0,
      projectName: '',
      siteId: 0,
      siteName: '',
      paymentType: '',
      amount: 0,
      tdsPercent: 0,
      tdsAmount: 0,
      netAmount: 0,
    };
    this.newRowSiteOptions = [];
    this.newRowOriginalSites = [];
    this.newRowErrors = {};
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.showClearConfirm = false;
    this.voucherForm.markAsPristine();
    this.voucherForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  // ─── Alert ────────────────────────────────────────────────────────────────────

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

  // Replace your existing onExit() with this improved version
  onExit(): void {
    const fromPage =
      this.fromPage ||
      this.route.snapshot.queryParams['fromPage'] ||
      this.route.snapshot.queryParams['from'];

    if (fromPage) {
      let redirectUrl = '';

      switch (fromPage.toLowerCase().trim()) {
        case 'supplier-payment-pending':
          redirectUrl = '/supplier-payment-pending';
          break;
        case 'subcontractor-payment-pending':
          redirectUrl = '/subcontractor-payment-pending';
          break;
        case 'adv-requisition-payment-pending':
          redirectUrl = '/adv-requisition-payment-pending';
          break;
        default:
          redirectUrl = fromPage.startsWith('/') ? fromPage : '/' + fromPage;
      }

      this.router.navigate([redirectUrl]);
    } else {
      // Fallback to history service
      this.navigationHistory.goBack();
    }
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
