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
import { faTrash, faPlus, faUpload } from '@fortawesome/free-solid-svg-icons';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { WorkorderBoqTermsConditions } from '../../../../shared/form/modal/workorder-boq-terms-conditions/workorder-boq-terms-conditions';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface TableRow {
  id: number;
  itemDescription: string;
  unit: string;
  rate: number;
  netQty: number;
  amount: number;
  itemDescriptionError?: boolean;
  unitError?: boolean;
  headItemId?: number;
  subItemId?: number;
  level3ItemId?: number;
  boqCode?: string;
  workRemarks?: string;
}

let rowIdCounter = 1;

@Component({
  selector: 'app-subcontractor-work-order-direct',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    WorkorderBoqTermsConditions,
  ],
  templateUrl: './workorder-direct.html',
})
export class WorkorderDirect implements OnInit {
  icons = { trash: faTrash, plus: faPlus, upload: faUpload };

  workOrderForm!: FormGroup;
  private editSiteId: number = 0;
  private editSubContractorId: number = 0;
  isViewMode = false;
  isEditMode = false;
  isVerifyMode = false;
  isApproveMode = false;
  verifyStatus: string | null = null;
  approveStatus: string | null = null;
  private editVerifyBy: number = 0;
  private editVerifyDt: string | null = null;
  verifyName: string = '';
  approveName: string = '';

  preparedBy: string = this.authService.getEmployeeName();
  private fromPage: string = 'workorder-direct-list';
  activeTab = 0;
  tabs = [
    { id: 0, label: 'Work Order Details', icon: 'fa-file-alt' },
    { id: 1, label: 'Add/Less & Summary', icon: 'fa-calculator' },
  ];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Work Order – Direct Entry',
    redirectURL: '/workorder-direct-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];

  activeStatusOptions: { value: string; label: string }[] = [
    { value: 'Y', label: 'Active' },
    { value: 'N', label: 'Inactive' },
  ];

  workStatusOptions: { value: string; label: string }[] = [
    { value: 'P', label: 'Pending' },
    { value: 'C', label: 'Completed' },
  ];


  // ─── Source arrays ─────────────────────────────────────────────────────────
  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];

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

  // ─── Table ─────────────────────────────────────────────────────────────────
  tableRows: TableRow[] = [];

  // ─── Terms & Conditions ───────────────────────────────────────────────────────
  showTermsModal = false;
  showTermsManagementModal = false;
  termsLoading = false;
  termsError = '';
  allTerms: any[] = [];
  filteredTerms: any[] = [];
  termsSearchText = '';
  selectAllTermsChecked = false;
  selectedTerms: any[] = [];
  termsLoaded = false;

  // ─── File upload ───────────────────────────────────────────────────────────
  selectedFile: File | null = null;
  selectedFileName: string = '';

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

  // ─── Edit/audit ────────────────────────────────────────────────────────────
  private updateId: number | null = null;
  private editCreatedBy = 1;
  private editCreatedDt = '';
  private editDetIds: { id: number; woMasId: number }[] = [];
  private editAddLessIds: { id: number; addLessId: number; woMasId: number }[] = [];

  // ─── Computed ──────────────────────────────────────────────────────────────
  get showVerifiedBy(): boolean {
    return this.isVerifyMode ||
      this.isApproveMode ||
      (this.isViewMode && (
        this.fromPage === 'workorder-direct-verification-pending' ||
        this.fromPage === 'workorder-direct-approval-pending'
      ));
  }

  get showApproveBy(): boolean {
    return this.isApproveMode;
  }

  /** View-only from verification-pending */
  get isViewFromVerification(): boolean {
    return this.isViewMode && this.fromPage === 'workorder-direct-verification-pending';
  }

  /** View-only from approval-pending — show Prepared By + Verified By only */
  get isViewFromApproval(): boolean {
    return this.isViewMode && this.fromPage === 'workorder-direct-approval-pending';
  }

  get workOrderAmt(): number {
    return this.tableRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }

  get afterRebateAmt(): number {
    return this.workOrderAmt;
  }

  private calcNetBeforeRound(): number {
    const base = this.workOrderAmt;
    const addLessTotal = this.addLessItems.reduce(
      (sum, item) => sum + this.getAddLessAmount(item), 0
    );
    return parseFloat((base + addLessTotal).toFixed(2));
  }

  get netAmt(): number {
    const roundOff = parseFloat(this.workOrderForm.get('roundOff')?.value || '0') || 0;
    return parseFloat((this.calcNetBeforeRound() + roundOff).toFixed(2));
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
    this.initializeForm();
    this.loadProjects();
    this.loadMasterAddLess();

    this.route.queryParams.subscribe((params) => {
      const id = Number(params['id'] || 0);
      const mode = (params['mode'] || '').toLowerCase().trim();

      this.fromPage = params['fromPage'] || 'workorder-direct-list';

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      // Hide the List button in view/verify/approve modes
      if (this.isViewMode || this.isVerifyMode || this.isApproveMode) {
        this.containerConfig = { ...this.containerConfig, showRightButton: false };
      }

      if ((this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else if (id > 0) {
        this.isEditMode = true;
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateWorkOrderNo();
      }

      this.cdr.detectChanges();
    });
  }

  // ─── Form Init ─────────────────────────────────────────────────────────────

  initializeForm(): void {
    this.workOrderForm = this.fb.group({
      workOrderNo: [{ value: '', disabled: true }],
      workOrderDate: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      activeStatus: ['', Validators.required],
      workStatus: ['', Validators.required],
      addLess: this.fb.group({}),
      preparedBy: [{ value: this.authService.getEmployeeName() || 'VEENUS', disabled: true }],
      verifiedBy: [{ value: '', disabled: true }],
      approvedBy: [{ value: '', disabled: true }],
      termsCondition: [''],
      remarks: [''],
      roundOff: [0],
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

  loadMasterAddLess(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAddLess`).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length) {
          this.masterAddLessList = res.result.map((item: any) => ({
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

          const addLessGroup = this.addLessItems.reduce((group, item) => {
            group[item.controlName] = this.fb.control(0);
            return group;
          }, {} as any);
          this.workOrderForm.setControl('addLess', this.fb.group(addLessGroup));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load master AddLess:', err),
    });
  }


  capitalizeFirstLetter(event: any, row: any): void {
    if (!row || !event?.target) return;

    let value = event.target.value || '';
    value = value.replace(/\b\w/g, (char: any) => char.toUpperCase());

    row.itemDescription = value;
    event.target.value = value;
  }

  generateWorkOrderNo(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=WorkOrderNo&tableName=SubcontractWorkOrderMas&formName=SubcontractWorkOrderMas`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.workOrderForm.patchValue({ workOrderNo: res.entryAutoNo });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to generate work order number:', err);
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Change Handlers ───────────────────────────────────────────────────────
  onProjectChange(projectName: string): void {
    this.workOrderForm.patchValue({ siteName: '', subContractorName: '' });
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.originalSites = [];
    this.originalSubContractors = [];

    const project = this.originalProjects.find((p) => p.projectName === projectName);
    if (!project) return;

    this.loadSites(project.id);
    this.loadSubContractors(project.id);
  }

  // ─── Add/Less ──────────────────────────────────────────────────────────────

  getAddLessControl(controlName: string): FormControl {
    return this.workOrderForm.get(`addLess.${controlName}`) as FormControl;
  }

  getAddLessAmount(item: { addLessType: '+' | '-'; controlName: string }): number {
    const control = this.getAddLessControl(item.controlName);
    const percent = Number(control?.value) || 0;
    const base = this.workOrderAmt;
    return item.addLessType === '+' ? (base * percent) / 100 : -((base * percent) / 100);
  }

  getTotalAddLessAmount(): number {
    return this.addLessItems.reduce((sum, item) => sum + this.getAddLessAmount(item), 0);
  }

  onPercentageFocus(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    if (val === 0) {
      input.value = '';
    } else {
      setTimeout(() => input.select(), 0);
    }
  }


  onPercentageInput(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    input.value = val;

    if (val.endsWith('.')) {
      this.cdr.detectChanges();
      return;
    }

    let numberVal = parseFloat(val);
    if (isNaN(numberVal)) numberVal = 0;
    if (numberVal > 100) {
      numberVal = 100;
      input.value = '100';
    }

    // Save previous value for potential revert
    const prevPercent = item.percentValue;

    item.percentValue = numberVal;
    const control = this.getAddLessControl(item.controlName);
    control?.setValue(numberVal, { emitEvent: false });

    if (this.netAmt <= 0) {
      // Revert
      item.percentValue = prevPercent;
      input.value = prevPercent.toFixed(2);
      control?.setValue(prevPercent, { emitEvent: false });
      this.showAlert('Net Amount cannot be zero or negative.');
    }

    this.cdr.detectChanges();
  }

  onPercentageBlur(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    item.percentValue = val;
    item.displayValue = val.toFixed(2);
    input.value = item.displayValue;
    const control = this.getAddLessControl(item.controlName);
    control?.setValue(val, { emitEvent: false });
    this.cdr.detectChanges();
  }

  // ─── Table Row Management ──────────────────────────────────────────────────

  addTableRow(): void {
    if (this.tableRows.length > 0) {
      const lastRow = this.tableRows[this.tableRows.length - 1];

      if (!lastRow.itemDescription?.trim()) {
        lastRow.itemDescriptionError = true;
        this.cdr.detectChanges();
        this.showAlert('Please fill Item Description in the current row before adding a new one.');
        return;
      }

      if (!lastRow.unit?.trim()) {
        lastRow.unitError = true;
        this.cdr.detectChanges();
        this.showAlert('Please fill Unit in the current row before adding a new one.');
        return;
      }

      if (!lastRow.rate || lastRow.rate <= 0) {
        this.showAlert('Please fill Rate in the current row before adding a new one.');
        return;
      }

      if (!lastRow.netQty || lastRow.netQty <= 0) {
        this.showAlert('Please fill Net Qty in the current row before adding a new one.');
        return;
      }
    }

    this.tableRows.push({ id: rowIdCounter++, itemDescription: '', unit: '', rate: 0, netQty: 0, amount: 0 });
    this.cdr.detectChanges();
  }

  removeTableRow(rowId: number): void {
    this.tableRows = this.tableRows.filter((r) => r.id !== rowId);
    this.cdr.detectChanges();
  }

  onRowRateFocus(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    input.value = row.rate === 0 ? '' : row.rate.toString();
    input.select();
  }


  onRowRateInput(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const firstDot = val.indexOf('.');
    if (firstDot !== -1) {
      val = val.substring(0, firstDot + 1) + val.substring(firstDot + 1).replace(/\./g, '');
      if (val.split('.')[1]?.length > 2) {
        val = val.split('.')[0] + '.' + val.split('.')[1].substring(0, 2);
      }
    }
    if (input.value !== val) input.value = val;
    row.rate = parseFloat(val) || 0;
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.cdr.detectChanges();
  }

  onRowQtyInput(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const firstDot = val.indexOf('.');
    if (firstDot !== -1) {
      val = val.substring(0, firstDot + 1) + val.substring(firstDot + 1).replace(/\./g, '');
      if (val.split('.')[1]?.length > 2) {
        val = val.split('.')[0] + '.' + val.split('.')[1].substring(0, 2);
      }
    }
    if (input.value !== val) input.value = val;
    row.netQty = parseFloat(val) || 0;
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.cdr.detectChanges();
  }


  onRowRateBlur(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    row.rate = parseFloat(input.value) || 0;
    input.value = row.rate.toFixed(2);
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.cdr.detectChanges();
  }

  onRowQtyFocus(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    input.value = row.netQty === 0 ? '' : row.netQty.toString();
    input.select();
  }



  onRowQtyBlur(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    row.netQty = parseFloat(input.value) || 0;
    input.value = row.netQty.toFixed(2);
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.cdr.detectChanges();
  }

  // ─── File Upload ───────────────────────────────────────────────────────────

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      this.selectedFileName = file.name;
      this.cdr.detectChanges();
    }
  }

  onUpload(): void {
    if (!this.selectedFile) {
      this.showAlert('Please select a file first.');
      return;
    }
    this.showAlert(`File "${this.selectedFileName}" uploaded successfully.`);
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
    const isNegative = value < 0;
    const absValue = Math.abs(value);
    const [intPart, decPart] = absValue.toFixed(2).split('.');
    const lastThree = intPart.slice(-3);
    const otherNums = intPart.slice(0, -3);
    const formatted = otherNums.length > 0
      ? otherNums.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
      : lastThree;
    return (isNegative ? '-' : '') + formatted + '.' + decPart;
  }

  // ─── Edit/View load ────────────────────────────────────────────────────────
  loadEditData(id: number): void {
    this.isLoading = true;

    const fetchData = () => {
      this.http.get<any>(
        `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetlSubcontractWorkOrderById?id=${id}`
      ).subscribe({
        next: (res) => {
          this.isLoading = false;
          if (!res?.result) { this.showAlert('Work order not found.'); return; }
          this.populateForm(res.result);
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          this.showAlert(err?.error?.message || 'Failed to load work order.');
          this.cdr.detectChanges();
        },
      });
    };

    if (this.originalProjects.length > 0) {
      fetchData();
    } else {
      const check = setInterval(() => {
        if (this.originalProjects.length > 0) {
          clearInterval(check);
          fetchData();
        }
      }, 100);
    }
  }


  private populateForm(data: any): void {
    this.editSiteId = data.siteId || 0;
    this.editSubContractorId = data.subContractorId || 0;
    this.editCreatedBy = data.createdBy || 1;
    this.editCreatedDt = data.createdDt || new Date().toISOString();
    this.verifyStatus = data.verifyStatus || 'N';
    this.editVerifyBy = data.verifyBy || 0;
    this.editVerifyDt = data.verifyDt || null;
    this.approveStatus = data.approveStatus || 'N';
    this.verifyName = this.isVerifyMode
      ? (this.authService.getEmployeeName() || '-')
      : (data.verifyName || '-');
    this.approveName = this.isApproveMode
      ? (this.authService.getEmployeeName() || '-')
      : (data.approveName || '-');
    this.workOrderForm.patchValue({
      verifiedBy: this.verifyName,
      approvedBy: this.approveName,
    });

    // Patch all master fields
    this.workOrderForm.patchValue({
      workOrderNo: (data.workOrderNo || '').trim(),
      workOrderDate: this.formatDateForInput(data.entryDate),
      projectName: data.projectName || '',
      activeStatus: data.active || 'Y',
      workStatus: data.workStatus || 'IP',
      preparedBy: data.createdName || '',
      termsCondition: data.termsCondition || '',
      remarks: data.remarks || '',
      roundOff: (data.roundOff ?? 0).toFixed(2),
    });

    // Load sites then patch siteName
    this.loadSites(data.projectId, () => {
      setTimeout(() => {
        this.workOrderForm.patchValue({ siteName: data.siteName || '' });
        if (this.isViewMode || this.isEditMode || this.isVerifyMode || this.isApproveMode) {
          this.workOrderForm.get('siteName')?.disable();
        }
        this.cdr.detectChanges();
      }, 0);
    });

    this.loadSubContractors(data.projectId, () => {
      setTimeout(() => {
        const sub = this.originalSubContractors.find((s) => s.id === data.subContractorId);
        const subName = sub?.subcontractorName || data.subContractorName || '';
        this.workOrderForm.patchValue({ subContractorName: subName });
        this.editSubContractorId = data.subContractorId || 0;
        if (this.isViewMode || this.isEditMode || this.isVerifyMode || this.isApproveMode) {
          this.workOrderForm.get('subContractorName')?.disable();
        }
        this.cdr.detectChanges();
      }, 0);
    });

    // Populate Terms & Conditions
    if (data.termsCondition && data.termsCondition.trim() !== '') {
      const savedIds = data.termsCondition
        .split(',')
        .map((s: string) => parseInt(s.trim(), 10))
        .filter((n: number) => !isNaN(n));
      if (savedIds.length > 0) {
        this.http.get<any>(
          `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionSubcontractorWo`
        ).subscribe({
          next: (res) => {
            const allTerms: any[] = res?.result || [];
            this.selectedTerms = savedIds
              .map((id: number) => allTerms.find((t: any) => t.id === id))
              .filter(Boolean)
              .map((t: any) => ({ id: t.id, termsAndCondition: t.termsAndCondition }));
            this.cdr.detectChanges();
          },
          error: () => this.cdr.detectChanges(),
        });
      }
    }

    // Populate table rows
    if (Array.isArray(data.subcontractWorkOrderDetlink)) {
      this.editDetIds = data.subcontractWorkOrderDetlink.map((d: any) => ({
        id: d.id,
        woMasId: d.subcontractWorkOrderMasId,
      }));
      this.tableRows = data.subcontractWorkOrderDetlink.map((d: any) => ({
        id: rowIdCounter++,
        itemDescription: d.itemDescription || '',
        unit: d.unit || '',
        rate: d.rate ?? 0,
        netQty: d.qty ?? 0,
        amount: d.amount ?? 0,
        headItemId: d.headItemId ?? 0,
        subItemId: d.subItemId ?? 0,
        level3ItemId: d.level3ItemId ?? 0,
        boqCode: d.boqCode || '',
        workRemarks: d.workRemarks || '',
      }));
    }

    // Wait for masterAddLessList then patch addLess values
    const waitForMaster = () => {
      if (this.masterAddLessList.length > 0) {
        const savedMap = new Map<number, any>();
        (data.subcontractWorkOrderAddLessSetuplink || []).forEach((a: any) =>
          savedMap.set(a.addLessId, a)
        );

        this.editAddLessIds = [];
        this.addLessItems = this.masterAddLessList.map((master) => {
          const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
          const saved = savedMap.get(master.id);
          this.editAddLessIds.push(
            saved
              ? { id: saved.id, addLessId: saved.addLessId, woMasId: saved.subcontractWorkOrderMasId ?? data.id }
              : { id: 0, addLessId: master.id, woMasId: data.id }
          );
          const percent = saved ? Number(saved.percentValue || 0) : 0;
          return {
            addLessId: master.id,
            addLessName: master.addLessName,
            addLessType: master.addLessType,
            percentValue: percent,
            controlName,
            displayValue: percent.toFixed(2),
          };
        });

        const addLessGroup = this.addLessItems.reduce((group, item) => {
          group[item.controlName] = this.fb.control(item.percentValue);
          return group;
        }, {} as any);
        this.workOrderForm.setControl('addLess', this.fb.group(addLessGroup));

        // disable the field
        if (this.isViewMode) {
          this.workOrderForm.disable();
        } else if (this.isEditMode || this.isVerifyMode || this.isApproveMode) {

          this.workOrderForm.get('workOrderNo')?.disable();
          this.workOrderForm.get('projectName')?.disable();
          this.workOrderForm.get('siteName')?.disable();
          this.workOrderForm.get('subContractorName')?.disable();
        }

        this.cdr.detectChanges();
      } else {
        const check = setInterval(() => {
          if (this.masterAddLessList.length > 0) {
            clearInterval(check);
            waitForMaster();
          }
        }, 100);
      }
    };
    waitForMaster();
  }

  private formatDateForInput(dateStr: string): string {
    if (!dateStr) return this.getCurrentDate();
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return this.getCurrentDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Payload ───────────────────────────────────────────────────────────────
  private buildPayload(isEdit: boolean): any | null {
    const f = this.workOrderForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === f.projectName);

    const siteId = isEdit
      ? this.editSiteId
      : this.originalSites.find((s) => s.siteName === f.siteName)?.id ?? 0;

    const subId = isEdit
      ? this.editSubContractorId
      : this.originalSubContractors.find((s) => s.subcontractorName === f.subContractorName)?.id ?? 0;

    if (!project) { this.showAlert('Please select a Project.'); return null; }
    if (!siteId) { this.showAlert('Please select a Site.'); return null; }
    if (!subId) { this.showAlert('Please select a Sub-Contractor.'); return null; }

    const masId = isEdit ? (this.updateId ?? 0) : 0;

    return {
      id: masId,
      workOrderNo: f.workOrderNo,
      entryDate: f.workOrderDate,
      entryType: 'D',
      projectId: project.id,
      siteId: siteId,
      subContractorId: subId,
      roundOff: parseFloat(f.roundOff) || 0,
      workOrderAmount: this.workOrderAmt,
      netAmount: this.netAmt,
      remarks: f.remarks || '',
      termsCondition: this.selectedTerms.map((t: any) => t.id).join(',') || '',
      workStatus: f.workStatus,
      mailStatus: '',
      downloadStatus: '',
      active: f.activeStatus,
      createdBy: isEdit ? this.editCreatedBy : this.authService.getEmployeeId?.() ?? 1,
      createdDt: isEdit ? this.editCreatedDt : new Date().toISOString(),
      verifyBy: this.isVerifyMode ? (this.authService.getEmployeeId?.() ?? 1) : this.editVerifyBy,
      verifyStatus: this.isVerifyMode ? 'Y' : (this.verifyStatus ?? 'N'),
      verifyDt: this.isVerifyMode ? new Date().toISOString() : this.editVerifyDt,
      approvedBy: this.isApproveMode ? (this.authService.getEmployeeId?.() ?? 1) : 0,
      approveStatus: this.isApproveMode ? 'Y' : (this.approveStatus ?? 'N'),
      approveDt: this.isApproveMode ? new Date().toISOString() : null,
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdName: f.preparedBy || '',
      verifyName: '',
      approveName: '',
      subcontractWorkOrderDetlink: this.tableRows.map((r, index) => {
        const editEntry = this.editDetIds[index];
        return {
          id: editEntry?.id ?? 0,
          subcontractWorkOrderMasId: editEntry?.woMasId ?? masId,
          siteId: siteId,
          headItemId: r.headItemId ?? 0,
          subItemId: r.subItemId ?? 0,
          level3ItemId: r.level3ItemId ?? 0,
          boqCode: r.boqCode ?? '',
          itemDescription: r.itemDescription,
          qty: r.netQty,
          unit: r.unit,
          rate: r.rate,
          oldRate: r.rate,
          amount: r.amount,
          workRemarks: r.workRemarks ?? '',
          workOrderStatus: false,
        };
      }),
      subcontractWorkOrderAddLessSetuplink: this.addLessItems
        .filter((item) => (Number(this.getAddLessControl(item.controlName)?.value) || 0) !== 0)
        .map((item) => {
          const editEntry = this.editAddLessIds.find((e) => e.addLessId === (item.addLessId ?? 0));
          return {
            id: editEntry?.id ?? 0,
            subcontractWorkOrderMasId: editEntry?.woMasId ?? masId,
            workOrderNo: f.workOrderNo,
            addLessId: item.addLessId ?? 0,
            percentValue: Number(this.getAddLessControl(item.controlName)?.value) || 0,
            amount: Math.abs(this.getAddLessAmount(item)),
          };
        }),
    };
  }


  // ─── Save / Update ─────────────────────────────────────────────────────────
  onSave(): void {
    if (!this.validateForm()) return;
    if (this.tableRows.length === 0) { this.showAlert('Please add at least one item before saving.'); return; }
    if (this.tableRows.some((r) => !r.itemDescription.trim())) { this.showAlert('Please fill Item Description for all rows.'); return; }

    const payload = this.buildPayload(false);
    if (!payload) return;

    this.isLoading = true;
    this.http.post<any>(`${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/AddWorkOrder`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success !== false) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message,
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/workorder-direct-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/workorder-direct-list',
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to save work order.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'An error occurred while saving.');
        this.cdr.detectChanges();
      },
    });
  }


  onUpdate(): void {
    if (!this.validateForm()) return;
    if (this.tableRows.length === 0) { this.showAlert('No items to update.'); return; }
    if (!this.updateId) { this.showAlert('Update ID is missing.'); return; }

    const payload = this.buildPayload(true);
    if (!payload) return;

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateWorkOrder?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success !== false) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message,
              ctaText: 'Go Back',
              onCTA: () => this.router.navigate([`/${this.fromPage}`]),
              autoHideDuration: 2000,
              autoRedirectUrl: `/${this.fromPage}`,
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to update work order.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'An error occurred while updating.');
        this.cdr.detectChanges();
      },
    });
  }

  onVerify(): void {
    if (!this.updateId) { this.showAlert('No record selected for verification.'); return; }
    const payload = this.buildPayload(true);
    if (!payload) return;

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateWorkOrder?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success !== false) {
          this.verifyStatus = 'Y';
          this.ngZone.run(() => this.successModalService.show({
            message: res?.message,
            ctaText: 'Go Back',
            onCTA: () => this.router.navigate([`/${this.fromPage}`]),
            autoHideDuration: 2000,
            autoRedirectUrl: `/${this.fromPage}`,
          }));
        } else {
          this.showAlert(res?.message || 'Verification failed.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'Verification error.');
        this.cdr.detectChanges();
      },
    });
  }

  onApprove(): void {
    if (!this.updateId) { this.showAlert('No record selected for approval.'); return; }
    const payload = this.buildPayload(true);
    if (!payload) return;

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateWorkOrder?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success !== false) {
          this.approveStatus = 'Y';
          this.ngZone.run(() => this.successModalService.show({
            message: res?.message,
            ctaText: 'Go Back',
            onCTA: () => this.router.navigate([`/${this.fromPage}`]),
            autoHideDuration: 2000,
            autoRedirectUrl: `/${this.fromPage}`,
          }));
        } else {
          this.showAlert(res?.message || 'Approval failed.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'Approval error.');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Tab Navigation ────────────────────────────────────────────────────────
  selectTab(index: number): void { this.activeTab = index; }

  goToNextTab(): void {
    if (!this.validateForm()) return;
    if (this.activeTab === 0 && this.tableRows.length === 0) {
      this.showAlert('Please add at least one item before proceeding.');
      return;
    }

    // Validate table rows - itemDescription and unit must be filled
    if (this.activeTab === 0) {
      let hasError = false;
      this.tableRows.forEach((row) => {
        if (!row.itemDescription || !row.itemDescription.trim()) { row.itemDescriptionError = true; hasError = true; }
        if (!row.unit || !row.unit.trim()) { row.unitError = true; hasError = true; }
      });
      if (hasError) {
        this.showAlert('Please fill Item Description and Unit for all rows.');
        this.cdr.detectChanges();
        return;
      }
    }

    if (this.activeTab < this.tabs.length - 1) this.activeTab++;
  }

  onUnitInput(row: TableRow): void {
    if (row.unit && row.unit.trim()) row.unitError = false;
    this.cdr.detectChanges();
  }

  onItemDescriptionInput(row: TableRow): void {
    if (row.itemDescription && row.itemDescription.trim()) row.itemDescriptionError = false;
    this.cdr.detectChanges();
  }

  goToPreviousTab(): void {
    if (this.activeTab > 0) this.activeTab--;
  }


  private validateForm(): boolean {
    this.workOrderForm.markAllAsTouched();
    this.cdr.detectChanges();

    const workStatus = this.workOrderForm.get('workStatus')?.value;
    if (!workStatus) {
      this.fieldValidationErrors['workStatus'] = true;
      this.validationErrors['workStatus'] = 'Required';
    }

    if (this.workOrderForm.invalid) {
      this.showFieldValidationErrors();
      this.showAlert('Please fill all required fields before saving!');
      return false;
    }
    return true;
  }

  private showFieldValidationErrors(): void {
    const controls = this.workOrderForm.controls;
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

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.workOrderForm.get('roundOff')?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onRoundOffInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.\-]/g, '');
    if (val.includes('-')) val = '-' + val.replace(/-/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    this.workOrderForm.get('roundOff')?.setValue(val, { emitEvent: false });

    // Guard: net amount cannot go zero or negative while typing
    const enteredVal = parseFloat(val) || 0;
    const netBeforeRoundOff = this.calcNetBeforeRound();
    const projectedNet = parseFloat((netBeforeRoundOff + enteredVal).toFixed(2));
    if (projectedNet <= 0) {
      this.showAlert('Net Amount cannot be zero or negative.');
      input.value = '0';
      this.workOrderForm.get('roundOff')?.setValue('0', { emitEvent: false });
    }

    this.cdr.detectChanges();
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    const enteredVal = parseFloat(input.value) || 0;
    const netBeforeRoundOff = this.calcNetBeforeRound();
    const projectedNet = parseFloat((netBeforeRoundOff + enteredVal).toFixed(2));

    if (projectedNet <= 0) {
      this.showAlert('Net Amount cannot be zero or negative.');
      input.value = '0.00';
      this.workOrderForm.get('roundOff')?.setValue('0.00', { emitEvent: false });
    } else {
      input.value = enteredVal.toFixed(2);
      this.workOrderForm.get('roundOff')?.setValue(enteredVal.toFixed(2), { emitEvent: false });
    }

    this.cdr.detectChanges();
  }

  // ─── Terms & Conditions ────────────────────────────────────────────────────

  openTermsModal(): void {
    const f = this.workOrderForm.getRawValue();
    if (!f.projectName || !f.siteName || !f.subContractorName) {
      this.activeTab = 0;
      if (!f.projectName) this.fieldValidationErrors['projectName'] = true;
      if (!f.siteName) this.fieldValidationErrors['siteName'] = true;
      if (!f.subContractorName) this.fieldValidationErrors['subContractorName'] = true;
      this.cdr.detectChanges();
      this.showAlert('Please fill Project, Site, and Sub-Contractor first.');
      return;
    }
    this.showTermsModal = true;
    this.termsSearchText = '';
    if (!this.termsLoaded) {
      this.loadAllTerms();
    } else {
      this.refreshTermsSelection();
    }
  }

  closeTermsModal(): void {
    this.showTermsModal = false;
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

  loadAllTerms(): void {
    this.termsLoading = true;
    this.termsError = '';
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionSubcontractorWo`
    ).subscribe({
      next: (res) => {
        this.termsLoading = false;
        this.termsLoaded = true;
        const items: any[] = res?.success && Array.isArray(res.result) ? res.result : [];
        const selectedIds = new Set(this.selectedTerms.map((t: any) => t.id));
        this.allTerms = items.map((t: any) => ({
          ...t,
          selected: false,
          alreadyAdded: selectedIds.has(t.id),
        }));
        this.filteredTerms = [...this.allTerms];
        this.selectAllTermsChecked = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.termsLoading = false;
        this.termsError = 'Failed to load terms and conditions.';
        this.cdr.detectChanges();
      },
    });
  }

  private refreshTermsSelection(): void {
    const selectedIds = new Set(this.selectedTerms.map((t: any) => t.id));
    this.allTerms = this.allTerms.map((t: any) => ({
      ...t,
      selected: false,
      alreadyAdded: selectedIds.has(t.id),
    }));
    this.filteredTerms = [...this.allTerms];
    this.selectAllTermsChecked = false;
    this.cdr.detectChanges();
  }

  onTermsSearch(): void {
    const q = this.termsSearchText.toLowerCase();
    this.filteredTerms = q
      ? this.allTerms.filter((t: any) => t.termsAndCondition?.toLowerCase().includes(q))
      : [...this.allTerms];
    this.selectAllTermsChecked = false;
  }

  toggleSelectAllTerms(): void {
    this.filteredTerms.forEach((t: any) => {
      if (!t.alreadyAdded) t.selected = this.selectAllTermsChecked;
    });
  }

  onTermCheckChange(): void {
    const selectable = this.filteredTerms.filter((t: any) => !t.alreadyAdded);
    this.selectAllTermsChecked = selectable.length > 0 && selectable.every((t: any) => t.selected);
  }

  addSelectedTerms(): void {
    const toAdd = this.filteredTerms.filter((t: any) => t.selected && !t.alreadyAdded);
    if (toAdd.length === 0) return;
    this.selectedTerms = [
      ...this.selectedTerms,
      ...toAdd.map((t: any) => ({ id: t.id, termsAndCondition: t.termsAndCondition })),
    ];
    const selectedIds = new Set(this.selectedTerms.map((t: any) => t.id));
    this.allTerms = this.allTerms.map((t: any) => ({
      ...t,
      selected: false,
      alreadyAdded: selectedIds.has(t.id),
    }));
    this.filteredTerms = this.allTerms.filter((t: any) =>
      this.termsSearchText
        ? t.termsAndCondition?.toLowerCase().includes(this.termsSearchText.toLowerCase())
        : true
    );
    this.closeTermsModal();
  }

  removeSelectedTerm(index: number): void {
    this.selectedTerms.splice(index, 1);
    const selectedIds = new Set(this.selectedTerms.map((t: any) => t.id));
    this.allTerms = this.allTerms.map((t: any) => ({
      ...t,
      alreadyAdded: selectedIds.has(t.id),
    }));
    this.filteredTerms = [...this.allTerms];
    this.cdr.detectChanges();
  }

  // ─── Clear / Exit ──────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const woNo = this.workOrderForm.get('workOrderNo')?.value;
    this.workOrderForm.reset({
      workOrderNo: woNo,
      workOrderDate: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      subContractorName: '',
      activeStatus: '',
      workStatus: '',
      preparedBy: this.authService.getEmployeeName(),
      termsCondition: '',
      remarks: '',
      roundOff: 0,
    });

    this.tableRows = [];
    this.showClearConfirm = false;
    this.updateId = null;
    this.activeTab = 0;
    this.editDetIds = [];
    this.editAddLessIds = [];
    this.selectedTerms = [];
    this.termsLoaded = false;
    this.selectedFile = null;
    this.selectedFileName = '';
    this.siteOptions = [];
    this.subContractorOptions = [];

    this.addLessItems.forEach((item) => { item.percentValue = 0; item.displayValue = '0.00'; });
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(0);
      return group;
    }, {} as any);
    this.workOrderForm.setControl('addLess', this.fb.group(addLessGroup));

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.workOrderForm.markAsPristine();
    this.workOrderForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }
  onExit(): void {
    this.router.navigate([`/${this.fromPage}`]);
  }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }
}
