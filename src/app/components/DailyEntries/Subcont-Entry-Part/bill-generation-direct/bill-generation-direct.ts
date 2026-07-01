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
import { faTrash, faPlus } from '@fortawesome/free-solid-svg-icons';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { TitleCaseDirective } from '../../../../directives/title-case.directive';
import { NumericDirective } from '../../../../directives/numeric.directive';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface TableRow {
  id: number; // client-side row id
  itemDescription: string;
  unit: string;
  rate: number;
  netQty: number;
  amount: number; // rate * netQty (auto)
  itemDescriptionError?: boolean;
  unitError?: boolean;
}

let rowIdCounter = 1;

@Component({
  selector: 'app-bill-generation-direct',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    TitleCaseDirective,
    NumericDirective
  ],
  templateUrl: './bill-generation-direct.html',
})
export class BillGenerationDirect implements OnInit {
  icons = { trash: faTrash, plus: faPlus };

  activeTab = 0;

  tabs = [
    { id: 0, label: 'Bill Details', icon: 'fa-file-invoice' },
    { id: 1, label: 'Bill & Deductions', icon: 'fa-calculator' },
  ];

  billEntryForm!: FormGroup;
  private fromPage: string = 'subcontractor-bill-direct-list';
  isVerifyMode = false;
  isApproveMode = false;
  isEditMode = false;
  isViewMode = false;

  verifiedByName: string = '';
  approvedByName: string = '';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Bill Generation - Direct',
    redirectURL: '/subcontractor-bill-direct-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // Audit fields preserved for edit/update
  private updateId: number | null = null;
  private editCreatedBy: number = 1;
  private editCreatedDt: string = '';
  private editVerifyBy: number = 0;
  private editVerifyStatus: string = '';
  private editVerifyDt: string | null = null;
  private editApprovedBy: number = 0;
  private editApproveStatus: string = '';
  private editApproveDt: string | null = null;

  // ID tracking for edit payloads
  private editDetIds: { id: number; billMasId: number }[] = [];
  private editAddLessIds: { id: number; addLessId: number; billMasId: number }[] = [];
  private masterAddLessList: { id: number; addLessName: string; addLessType: '+' | '-' }[] = [];
  private apiPopulatedRowIds = new Set<number>();
  private apiPopulatedAddLessControlNames = new Set<string>();

  // Dropdown source data
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  workOrderOptions: { value: string; label: string }[] = [];
  billingTypeOptions: { value: string; label: string }[] = [
    { value: 'C', label: 'Company' },
    { value: 'I', label: 'Client' },
  ];

  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];
  private originalWorkOrders: { id: number; workOrderNo: string }[] = [];

  /** Currently selected site IDs (multi-select) */
  selectedSiteIds: number[] = [];

  showAlertModal = false;
  alertModalMessage = '';
  isHeaderLocked = false;

  /** Add/Less items */
  addLessItems: {
    id?: number;
    addLessId?: number;
    addLessName: string;
    addLessType: '+' | '-';
    percentValue: number;
    controlName: string;
    displayValue?: string;
  }[] = [];

  isLoading = false;
  showClearConfirm = false;

  tableRows: TableRow[] = [];

  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};

  maxDate = this.getCurrentDate();

  // ─── Computed totals ────────────────────────────────────────────────────────

  get billAmt(): number {
    return this.tableRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private http: HttpClient,
    private route: ActivatedRoute,
    public authService: AuthService,
    private successModalService: SuccessModalService,
    private navigationHistory: NavigationHistoryService,
  ) { }

  ngOnInit(): void {
    this.initializeAddLessFromMaster();
    this.initializeForm();
    this.loadProjects();
    this.loadMasterAddLess();

    this.route.queryParams.subscribe((params) => {
      const id = Number(params['id'] || 0);
      const mode = (params['mode'] || '').toLowerCase().trim();

      this.fromPage = params['fromPage'] || 'subcontractor-bill-direct-list';

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      if ((this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else if (id > 0) {
        this.isEditMode = true;
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateEntryNo();
      }

      this.cdr.detectChanges();
    });
  }

  // ─── Initialise Add/Less from static master ──────────────────────────────

  private initializeAddLessFromMaster(): void {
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
  }

  private loadMasterAddLess(): void {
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

          // Rebuild addLess FormGroup
          const addLessGroup = this.addLessItems.reduce((group, item) => {
            group[item.controlName] = this.fb.control(0);
            return group;
          }, {} as any);
          this.billEntryForm.setControl('addLess', this.fb.group(addLessGroup));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load master AddLess:', err),
    });
  }

  // ─── Form Initialisation ─────────────────────────────────────────────────

  initializeForm(): void {
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(item.percentValue);
      return group;
    }, {} as any);

    this.billEntryForm = this.fb.group({
      entryNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      billingType: ['C', Validators.required],
      invoiceNo: [''],
      invoiceDate: [this.getCurrentDate(), Validators.required],
      paymentWkDate: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],  // display label only; actual IDs in selectedSiteIds
      subContractorName: ['', Validators.required],
      workOrderNo: [''],
      dateFrom: [this.getCurrentDate(), Validators.required],
      dateTo: [this.getCurrentDate(), Validators.required],
      // Tab 2 fields
      addLess: this.fb.group(addLessGroup),
      billAmt: [{ value: 0, disabled: true }],
      materialDebitAmt: [0],
      materialDebitRemarks: [''],
      creditAmt: [0],
      creditRemarks: [''],
      debitAmt: [0],
      debitRemarks: [''],
      toBeDeductionAdvance: [{ value: 0, disabled: true }],
      advanceDeductionAmt: [0],
      roundOff: [0],
      netBillAmt: [{ value: 0, disabled: true }],
      finalBillAmt: [{ value: 0, disabled: true }],
      netPayAmt: [{ value: 0, disabled: true }],
      generalRemarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName() || 'VEENUS', disabled: true }],
    });
  }

  // ─── Static data loaders ──────────────────────────────────────────────────

  loadProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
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
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?projectId=${projectId}`).subscribe({
      next: (res) => {
        this.originalSites = res?.result || [];
        this.siteOptions = this.originalSites.map((s) => ({ value: s.siteName, label: s.siteName }));
        this.selectedSiteIds = [];
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('Failed to load sites:', err);
        callback?.();
      },
    });
  }

  loadSubContractors(projectId: number, callback?: () => void): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`).subscribe({
      next: (res) => {
        this.originalSubContractors = (res?.result || []).map((s: any) => ({
          id: s.id,
          subcontractorName: s.subcontractorName,
        }));
        this.subContractorOptions = this.originalSubContractors.map((s) => ({
          value: s.subcontractorName,
          label: s.subcontractorName,
        }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => {
        console.error('Failed to load subcontractors:', err);
        callback?.();
      },
    });
  }

  loadWorkOrders(projectId: number, siteId?: number, subContractorId?: number): void {
    this.originalWorkOrders = [];
    this.workOrderOptions = [];

    if (!siteId || !subContractorId) {
      this.cdr.detectChanges();
      return;
    }

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetWorkOrderNoDd?projectId=${projectId}&siteId=${siteId}&subcontractorId=${subContractorId}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length) {
          this.originalWorkOrders = res.result.map((w: any) => ({
            id: w.id,
            workOrderNo: w.orderNo,
          }));
          this.workOrderOptions = this.originalWorkOrders.map((w) => ({
            value: w.workOrderNo,
            label: w.workOrderNo,
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load work orders:', err),
    });
  }

  generateEntryNo(): void {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=workno&tableName=SubcontractorWorkQtyMas&formName=SubcontractorWorkQtyMasDirect`;
    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.billEntryForm.patchValue({ entryNo: res.entryAutoNo });
        } else {
          this.billEntryForm.patchValue({ entryNo: '' });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to fetch auto number:', err);
        this.billEntryForm.patchValue({ entryNo: '' });
      },
    });
  }

  // ─── Change Handlers ─────────────────────────────────────────────────────

  onProjectChange(projectName: string): void {
    this.billEntryForm.patchValue({ siteName: '', subContractorName: '', workOrderNo: '', invoiceNo: '' });
    this.tableRows = [];
    this.isHeaderLocked = false;
    this.originalWorkOrders = [];
    this.workOrderOptions = [];
    const project = this.originalProjects.find((p) => p.projectName === projectName);
    if (!project) return;
    this.loadSites(project.id);
    this.loadSubContractors(project.id);
    // No loadWorkOrders here — needs site + subcontractor IDs
  }

  onSiteChange(siteName: string): void {
    const site = this.originalSites.find((s) => s.siteName === siteName);
    if (site && !this.selectedSiteIds.includes(site.id)) {
      this.selectedSiteIds = [site.id];
    }
    this.clearFieldError('siteName');
  }


  onSubcontractorChange(subcontractorName: string): void {

    this.tableRows = [];
    this.billEntryForm.patchValue({ invoiceNo: '' });
    const project = this.originalProjects.find(
      (p) => p.projectName === this.billEntryForm.getRawValue().projectName
    );
    const sub = this.originalSubContractors.find(
      (s) => s.subcontractorName === subcontractorName
    );
    const site = this.originalSites.find(
      (s) => s.siteName === this.billEntryForm.getRawValue().siteName
    );
    if (!sub || !project) return;

    this.loadWorkOrders(project.id, site?.id, sub.id);

    // ── Invoice No from API ──────────────────────────────────────────────
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetBillNo?fieldName=billNo&tableName=View_SubContractorWorkNMRBill&projectId=${project.id}&subContractorId=${sub.id}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length > 0) {
          this.billEntryForm.patchValue({ invoiceNo: res.result[0].EntryAutoNo });
        } else {
          this.billEntryForm.patchValue({ invoiceNo: '' });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to fetch Invoice No:', err);
        this.billEntryForm.patchValue({ invoiceNo: '' });
      },
    });

    // ── Advance Amount from API ──────────────────────────────────────────
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetSubContractorAdvanceAmount?subcontractorId=${sub.id}&projectId=${project.id}`
    ).subscribe({
      next: (res) => {
        let advanceAmt = 0;
        if (res?.success && res.result != null) {
          advanceAmt = Math.abs(Number(res.result?.AdvanceAmount ?? 0));
        }
        this.billEntryForm.patchValue(
          { toBeDeductionAdvance: advanceAmt.toFixed(2) },
          { emitEvent: false }
        );
        const advCtrl = this.billEntryForm.get('advanceDeductionAmt');
        if (advanceAmt === 0) {
          advCtrl?.disable();
          advCtrl?.setValue('0.00', { emitEvent: false });
        } else {
          advCtrl?.enable();
        }
        this.calculateNetAmounts();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to fetch advance amount:', err);
        this.billEntryForm.patchValue({ toBeDeductionAdvance: '0.00' }, { emitEvent: false });
        this.billEntryForm.get('advanceDeductionAmt')?.disable();
      },
    });

    // ── Reload Add/Less ──────────────────────────────────────────────────
    this.initializeAddLessFromMaster();
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(item.percentValue);
      return group;
    }, {} as any);
    this.billEntryForm.setControl('addLess', this.fb.group(addLessGroup));
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }


  onWorkOrderChange(workOrderNo: string): void {
    // ── Deselect: remove only API-populated rows & addLess, keep user entries ──
    if (!workOrderNo) {
      this.tableRows = this.tableRows.filter(r => !this.apiPopulatedRowIds.has(r.id));
      this.apiPopulatedRowIds.clear();

      // Reset only API-populated addLess controls back to 0
      this.apiPopulatedAddLessControlNames.forEach(controlName => {
        const item = this.addLessItems.find(i => i.controlName === controlName);
        if (item) {
          item.percentValue = 0;
          item.displayValue = '0.00';
          this.getAddLessControl(controlName)?.setValue(0, { emitEvent: false });
        }
      });
      this.apiPopulatedAddLessControlNames.clear();

      this.calculateNetAmounts();
      this.cdr.detectChanges();
      return;
    }

    const project = this.originalProjects.find(
      (p) => p.projectName === this.billEntryForm.getRawValue().projectName
    );
    const site = this.originalSites.find(
      (s) => s.siteName === this.billEntryForm.getRawValue().siteName
    );
    const sub = this.originalSubContractors.find(
      (s) => s.subcontractorName === this.billEntryForm.getRawValue().subContractorName
    );
    const wo = this.originalWorkOrders.find((w) => w.workOrderNo === workOrderNo);

    if (!project || !site || !sub || !wo) return;

    // ── Before loading new WO: remove previously API-populated rows ──────────
    this.tableRows = this.tableRows.filter(r => !this.apiPopulatedRowIds.has(r.id));
    this.apiPopulatedRowIds.clear();

    // Reset previously API-populated addLess controls
    this.apiPopulatedAddLessControlNames.forEach(controlName => {
      const item = this.addLessItems.find(i => i.controlName === controlName);
      if (item) {
        item.percentValue = 0;
        item.displayValue = '0.00';
        this.getAddLessControl(controlName)?.setValue(0, { emitEvent: false });
      }
    });
    this.apiPopulatedAddLessControlNames.clear();

    // ── Fetch AddLess for selected work order ─────────────────────────────────
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetWorkOrderAddLess?workOrderId=${wo.id}&projectId=${project.id}&siteId=${site.id}&subcontractorId=${sub.id}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length) {
          res.result.forEach((item: any) => {
            const controlName = item.addLessName.toLowerCase().replace(/\s+/g, '');
            const existing = this.addLessItems.find(i => i.controlName === controlName);
            if (existing) {

              const currentVal = Number(this.getAddLessControl(controlName)?.value) || 0;
              if (currentVal === 0) {
                existing.percentValue = item.percentValue;
                existing.displayValue = item.percentValue.toFixed(2);
                this.getAddLessControl(controlName)?.setValue(item.percentValue, { emitEvent: false });
              }

              this.apiPopulatedAddLessControlNames.add(controlName);
            }
          });
          this.calculateNetAmounts();
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load work order AddLess:', err),
    });

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetWorkOrderDet?workOrderId=${wo.id}&projectId=${project.id}&siteId=${site.id}&subcontractorId=${sub.id}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length) {
          const newApiRows: TableRow[] = res.result.map((d: any) => {
            const id = rowIdCounter++;
            this.apiPopulatedRowIds.add(id);
            return {
              id,
              itemDescription: d.itemDescription || '',
              unit: d.unit || '',
              rate: d.rate || 0,
              netQty: d.qty || 0,
              amount: parseFloat(((d.rate || 0) * (d.qty || 0)).toFixed(2)),
            };
          });
          this.tableRows = [...this.tableRows, ...newApiRows];
          this.calculateNetAmounts();
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load work order details:', err),
    });
  }

  // ─── Submit: Fetch/Generate Bill Rows ────────────────────────────────────
  onSubmitFetchBill(): void {
    if (!this.validateHeaderForm()) return;

    const f = this.billEntryForm.getRawValue();

    if (new Date(f.dateFrom) > new Date(f.dateTo)) {
      this.showAlert('Work Order From date cannot be greater than Work Order To date.');
      return;
    }

    const project = this.originalProjects.find((p) => p.projectName === f.projectName);
    const sub = this.originalSubContractors.find(
      (s) => s.subcontractorName === f.subContractorName
    );
    const site = this.originalSites.find((s) => s.siteName === f.siteName);

    if (!project || !sub || !site) {
      this.showAlert('Please select Project, Site, and SubContractor.');
      return;
    }

    // ── Static mock: simulate pre-filled rows from backend ──────────────
    const mockBackendRows: TableRow[] = [
      {
        id: rowIdCounter++,
        itemDescription: 'Excavation & Earth Work',
        unit: 'Cum',
        rate: 320,
        netQty: 150,
        amount: parseFloat((320 * 150).toFixed(2)),
      },
      {
        id: rowIdCounter++,
        itemDescription: 'PCC Concrete M15',
        unit: 'Cum',
        rate: 4500,
        netQty: 12,
        amount: parseFloat((4500 * 12).toFixed(2)),
      },
      {
        id: rowIdCounter++,
        itemDescription: 'Reinforcement Steel Fe500',
        unit: 'MT',
        rate: 68000,
        netQty: 2.5,
        amount: parseFloat((68000 * 2.5).toFixed(2)),
      },
      {
        id: rowIdCounter++,
        itemDescription: 'Shuttering & Centering Work',
        unit: 'Sqft',
        rate: 55,
        netQty: 800,
        amount: parseFloat((55 * 800).toFixed(2)),
      },
    ];

    this.tableRows = mockBackendRows;

    this.isHeaderLocked = true;
    this.disableHeaderFields();
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  addTableRow(): void {
    const f = this.billEntryForm.getRawValue();
    const requiredForAddRow = ['projectName', 'siteName', 'subContractorName'];
    let hasError = false;

    requiredForAddRow.forEach((field) => {
      if (!f[field]) {
        // Mark the control as touched so app-form-input shows the red border
        this.billEntryForm.get(field)?.markAsTouched();
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        hasError = true;
      }
    });

    if (hasError) {
      this.cdr.detectChanges();
      return;
    }

    this.tableRows.push({
      id: rowIdCounter++,
      itemDescription: '',
      unit: '',
      rate: 0,
      netQty: 0,
      amount: 0,
    });
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  // ─── Table Row Management ────────────────────────────────────────────────

  removeTableRow(rowId: number): void {
    this.tableRows = this.tableRows.filter((r) => r.id !== rowId);
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onRowChange(row: TableRow, field: 'rate' | 'netQty' | 'itemDescription' | 'unit', value: any): void {
    if (field === 'rate' || field === 'netQty') {
      (row as any)[field] = parseFloat(value) || 0;
      row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    } else {
      (row as any)[field] = value;
    }
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  // ─── Add/Less ────────────────────────────────────────────────────────────

  getAddLessControl(controlName: string): FormControl {
    return this.billEntryForm.get(`addLess.${controlName}`) as FormControl;
  }

  getAddLessAmount(item: { addLessType: '+' | '-'; controlName: string }): number {
    const control = this.getAddLessControl(item.controlName);
    const percent = Number(control?.value) || 0;
    const base = this.billAmt;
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

    // Preserve raw value so dot can be typed (e.g. "5.")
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
    if (numberVal < 0) numberVal = 0;

    item.percentValue = numberVal;
    const control = this.getAddLessControl(item.controlName);
    control?.setValue(numberVal, { emitEvent: false });

    this.calculateNetAmounts();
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
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  // ─── Net Amount Calculation ───────────────────────────────────────────────
  // Formula:
  //   Net Bill Amt = Bill Amt − Material Debit + Credit − Debit + AddLess (sum of +/-)
  //   Final Bill Amt = Net Bill Amt + Round Off (auto)
  //   Net Pay Amt   = Final Bill Amt − Advance Deduction

  calculateNetAmounts(): void {
    const f = this.billEntryForm.getRawValue();

    const base = this.billAmt;
    const addLessTotal = this.getTotalAddLessAmount();

    const materialDebit = parseFloat(f.materialDebitAmt) || 0;
    const creditAmt = parseFloat(f.creditAmt) || 0;
    const debitAmt = parseFloat(f.debitAmt) || 0;
    // Round Off is user-editable — read from form, do not auto-overwrite
    const roundOff = parseFloat(f.roundOff) || 0;

    const netBillAmtRaw = base - materialDebit + creditAmt - debitAmt + addLessTotal;
    const netBillAmt = parseFloat(netBillAmtRaw.toFixed(2));

    const finalBillAmt = parseFloat((netBillAmt + roundOff).toFixed(2));

    const maxAdvance = parseFloat(f.toBeDeductionAdvance) || 0;
    let advanceDeduction = parseFloat(f.advanceDeductionAmt) || 0;
    if (advanceDeduction > maxAdvance) advanceDeduction = maxAdvance;

    const netPayAmt = parseFloat((finalBillAmt - advanceDeduction).toFixed(2));

    this.billEntryForm.patchValue(
      {
        billAmt: parseFloat(base.toFixed(2)),
        netBillAmt: netBillAmt.toFixed(2),
        finalBillAmt: finalBillAmt.toFixed(2),
        netPayAmt: netPayAmt.toFixed(2),
      },
      { emitEvent: false }
    );
  }

  // ─── Advance Deduction: alert on input when value exceeds ceiling ────────

  onAdvanceDeductionInput(event: any): void {
    const input = event.target as HTMLInputElement;
    // Sanitise to numeric only
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;

    const entered = parseFloat(val) || 0;
    const maxAdvance = parseFloat(
      this.billEntryForm.get('toBeDeductionAdvance')?.value || '0'
    ) || 0;

    if (entered > maxAdvance) {
      this.showAlert(`Advance Deduction cannot exceed ₹${maxAdvance.toFixed(2)}`);
    }

    this.billEntryForm.get('advanceDeductionAmt')?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onAdvanceDeductionBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let entered = parseFloat(input.value) || 0;
    const maxAdvance = parseFloat(
      this.billEntryForm.get('toBeDeductionAdvance')?.value || '0'
    ) || 0;

    if (entered > maxAdvance) {
      entered = 0;
    }

    input.value = entered.toFixed(2);
    this.billEntryForm.get('advanceDeductionAmt')?.setValue(entered.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  // ─── Round Off: user-editable (supports negative for rounding down) ───────

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billEntryForm.get('roundOff')?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onRoundOffInput(event: any): void {
    const input = event.target as HTMLInputElement;
    // Allow digits, decimal point, and leading minus
    let val = input.value.replace(/[^0-9.\-]/g, '');
    if (val.includes('-')) {
      val = '-' + val.replace(/-/g, '');
    }
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    this.billEntryForm.get('roundOff')?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    input.value = val.toFixed(2);
    this.billEntryForm.get('roundOff')?.setValue(val.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  // ─── Numeric Input Helpers ────────────────────────────────────────────────

  blockNonNumeric(event: KeyboardEvent, allowDecimal = false): void {
    const input = event.target as HTMLInputElement;
    if (event.key === '-') {
      if (input.selectionStart === 0 && !input.value.includes('-')) return;
      event.preventDefault();
      return;
    }
    const allowedKeys = new Set([
      'Backspace', 'Tab', 'Enter', 'Escape',
      'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End',
    ]);
    if (allowedKeys.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (allowDecimal && event.key === '.') {
      if (!input.value.includes('.')) return;
    }
    event.preventDefault();
  }

  onNumericFocus(event: any, controlName: string): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billEntryForm.get(controlName)?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onNumericInput(event: any, controlName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    this.billEntryForm.get(controlName)?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onNumericBlur(event: any, controlName: string): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(this.billEntryForm.get(controlName)?.value || '0') || 0;
    input.value = val.toFixed(2);
    this.billEntryForm.get(controlName)?.setValue(val.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  onItemDescriptionInput(row: TableRow): void {
    if (row.itemDescription && row.itemDescription.trim()) row.itemDescriptionError = false;
    this.cdr.detectChanges();
  }

  onUnitInput(row: TableRow): void {
    if (row.unit && row.unit.trim()) row.unitError = false;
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
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    row.rate = parseFloat(val) || 0;
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onRowRateBlur(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    row.rate = parseFloat(input.value) || 0;
    input.value = row.rate.toFixed(2);
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onRowQtyFocus(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    input.value = row.netQty === 0 ? '' : row.netQty.toString();
    input.select();
  }

  onRowQtyInput(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    row.netQty = parseFloat(val) || 0;
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onRowQtyBlur(event: any, row: TableRow): void {
    const input = event.target as HTMLInputElement;
    row.netQty = parseFloat(input.value) || 0;
    input.value = row.netQty.toFixed(2);
    row.amount = parseFloat((row.rate * row.netQty).toFixed(2));
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  // ─── Disable Helpers ─────────────────────────────────────────────────────

  private disableHeaderFields(): void {
    const fieldsToDisable = [
      'billingType',
      'projectName',
      'siteName',
      'subContractorName',
      'workOrderNo',
      'dateFrom',
      'dateTo',
    ];
    fieldsToDisable.forEach((field) => {
      this.billEntryForm.get(field)?.disable();
    });
    this.cdr.detectChanges();
  }

  private disableAllFields(): void {
    Object.keys(this.billEntryForm.controls).forEach((key) => {
      this.billEntryForm.get(key)?.disable();
    });
    const addLessGroup = this.billEntryForm.get('addLess');
    if (addLessGroup) {
      Object.keys((addLessGroup as any).controls || {}).forEach((key) => {
        addLessGroup.get(key)?.disable();
      });
    }
    this.cdr.detectChanges();
  }

  // ─── Edit  ───────────────────────────────────────
  loadEditData(id: number): void {
    const isEdit = (
      this.isApproveMode ||
      (this.isViewMode && (
        this.fromPage === 'subcontractor-payment-requisition-list' ||
        this.fromPage === 'subcontractor-payment-requisition-approval'
      ))
    ) ? false : true;


    this.isLoading = true;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetSubContractorWorkQtyById?id=${id}&isEdit=${isEdit}`
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success && res.result) {
          this.populateForm(res.result);
        } else {
          this.showAlert('Failed to load bill data.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('GetById error:', err);
        this.showAlert('Error loading bill data. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  private isValidDate(dateStr: string): boolean {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return !isNaN(d.getTime()) && d.getFullYear() > 1000;
  }


private populateForm(data: any): void {
  console.log("data 1:", data);

  this.editCreatedBy = data.createdBy || 1;
  this.editCreatedDt = data.createdDt || new Date().toISOString();
  this.editVerifyBy = data.verifyBy || 0;
  this.editVerifyStatus = data.verifyStatus || '';
  this.editVerifyDt = data.verifyDt || null;
  this.editApprovedBy = data.approvedBy || 0;
  this.editApproveStatus = data.approveStatus || '';
  this.editApproveDt = data.approveDt || null;
  this.verifiedByName = data.verifiedName || '';
  this.approvedByName = data.approvedName || '';

  // Basic form fields
  this.billEntryForm.patchValue({
    entryNo: (data.workNo || '').trim(),
    entryDate: this.formatDateForInput(data.workDate),
    billingType: data.billType || 'C',
    invoiceNo: data.billNo || '',
    invoiceDate: this.formatDateForInput(data.workDate),
    paymentWkDate: this.formatDateForInput(data.paymentDate || data.workDate),
    dateFrom: this.isValidDate(data.fromWorkDate) ? this.formatDateForInput(data.fromWorkDate) : this.getCurrentDate(),
    dateTo: this.isValidDate(data.toWorkDate) ? this.formatDateForInput(data.toWorkDate) : this.getCurrentDate(),
    materialDebitAmt: Number(data.materialDebitAmount || 0).toFixed(2),
    materialDebitRemarks: data.materialDebitRemarks || '',
    creditAmt: Number(data.creditAmount || 0).toFixed(2),
    creditRemarks: data.creditRemarks || '',
    debitAmt: Number(data.debitAmount || 0).toFixed(2),
    debitRemarks: data.debitRemarks || '',
    roundOff: Number(data.roundOff || 0).toFixed(2),
    advanceDeductionAmt: Number(data.actualAdvanceAmount || 0).toFixed(2),
    toBeDeductionAdvance: Number(data.advanceAmount || 0).toFixed(2),
    generalRemarks: data.remarks || '',
  });

  // Project Name
  this.billEntryForm.patchValue({ projectName: data.projectName || '' });

  // ── WORK ORDER NO FIX ─────────────────────────────────────────────────────
  const workOrderNo = (data.workOrderNo || '').trim();
  console.log("workOrderNo from API:", workOrderNo);

  // Set dropdown options for edit/view modes
  if (workOrderNo) {
    this.workOrderOptions = [{ value: workOrderNo, label: workOrderNo }];
  } else {
    this.workOrderOptions = [];
  }

  // Patch the value after a small delay to ensure dropdown is ready
  setTimeout(() => {
    this.billEntryForm.patchValue({ workOrderNo: workOrderNo });
    this.cdr.detectChanges();
  }, 50);

  // ── Load dependent dropdowns ─────────────────────────────────────────────
  this.loadSites(data.projectId, () => {
    setTimeout(() => {
      this.billEntryForm.patchValue({ siteName: data.siteName || '' });
      this.cdr.detectChanges();
    }, 0);
  });

  this.loadSubContractors(data.projectId, () => {
    setTimeout(() => {
      this.billEntryForm.patchValue({ subContractorName: data.subContractorName || '' });
      this.cdr.detectChanges();
    }, 0);
  });

  // ── Table Rows ────────────────────────────────────────────────────────────
  if (Array.isArray(data.subContractorWorkQtyDetS)) {
    this.editDetIds = data.subContractorWorkQtyDetS.map((d: any) => ({
      id: d.id,
      billMasId: d.subContractorWorkQtyMasId,
    }));

    this.tableRows = data.subContractorWorkQtyDetS.map((d: any) => ({
      id: rowIdCounter++,
      itemDescription: d.itemDescription || '',
      unit: d.unit || '',
      rate: d.rate || 0,
      netQty: d.qty || 0,
      amount: d.amount || 0,
    }));
  }

  // ── Add/Less Handling ─────────────────────────────────────────────────────
  const applyAddLess = () => {
    if (
      Array.isArray(data.subContractorBillAddLessSetupS) &&
      data.subContractorBillAddLessSetupS.length > 0
    ) {
      const savedMap = new Map<number, any>();
      data.subContractorBillAddLessSetupS.forEach((a: any) =>
        savedMap.set(a.addLessId, a)
      );

      this.editAddLessIds = [];
      this.addLessItems = this.masterAddLessList.map((master) => {
        const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
        const saved = savedMap.get(master.id);

        this.editAddLessIds.push(
          saved
            ? {
                id: saved.id,
                addLessId: saved.addLessId,
                billMasId: saved.subContractorWorkQtyMasId,
              }
            : { id: 0, addLessId: master.id, billMasId: data.id }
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

      this.billEntryForm.setControl('addLess', this.fb.group(addLessGroup));
    } else {
      // No saved Add/Less → reset to master list with zeros
      this.initializeAddLessFromMaster();
      const addLessGroup = this.addLessItems.reduce((group, item) => {
        group[item.controlName] = this.fb.control(0);
        return group;
      }, {} as any);
      this.billEntryForm.setControl('addLess', this.fb.group(addLessGroup));
    }

    // Advance deduction enable/disable logic
    const advanceAmt = Number(data.advanceAmount || 0);
    const advCtrl = this.billEntryForm.get('advanceDeductionAmt');
    if (advanceAmt === 0) {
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

    this.calculateNetAmounts();
    this.cdr.detectChanges();
  };

  // Execute Add/Less after master list is loaded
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
}

  private formatDateForInput(dateStr: string): string {
    if (!dateStr) return this.getCurrentDate();
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return this.getCurrentDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Payload Builders ─────────────────────────────────────────────────────
  private prepareAddLessPayload(masId: number = 0): any[] {
    return this.addLessItems
      .filter((item) => {
        const percent = Number(this.getAddLessControl(item.controlName)?.value) || 0;
        return percent !== 0;   // skip zero-percent items
      })
      .map((item, index) => {
        const amount = this.getAddLessAmount(item);
        const editEntry = this.editAddLessIds.find(
          (e) => e.addLessId === (item.addLessId ?? 0)
        );
        return {
          id: editEntry?.id ?? 0,
          subContractorWorkQtyMasId: editEntry?.billMasId ?? masId,
          workNo: this.billEntryForm.getRawValue().entryNo || '',
          addLessId: item.addLessId ?? 0,
          percentValue: Number(this.getAddLessControl(item.controlName)?.value) || 0,
          amount,
        };
      });
  }

  private prepareDetPayload(
    projectId: number,
    siteId: number,
    subContractorId: number,
    masId: number = 0
  ): any[] {
    return this.tableRows.map((r, index) => {
      const editEntry = this.editDetIds[index];
      return {
        id: editEntry?.id ?? 0,
        subContractorWorkQtyMasId: editEntry?.billMasId ?? masId,
        siteId,
        headItemid: 0,
        subItemid: 0,
        level3ItemId: 0,
        dbrWorkDetId: 0,
        refWorkDetId: 0,
        unit: r.unit,
        rate: r.rate,
        qty: r.netQty,
        amount: r.amount,
        flatNo: '',
        itemDescription: r.itemDescription,
        workType: '',
        actualQty: 0,
        actualAmount: 0,
        totalQty: 0,
        qtysClosed: '',
        balanceBillQty: 0,
        currentBillQty: r.netQty,
        balanceQty: 0,
        partRateStatus: 0,
      };
    });
  }

  private buildPayload(isEdit: boolean): any | null {
    const f = this.billEntryForm.getRawValue();

    const project = this.originalProjects.find((p) => p.projectName === f.projectName);
    const site = this.originalSites.find((s) => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find((s) => s.subcontractorName === f.subContractorName);
    const wo = this.originalWorkOrders.find((w) => w.workOrderNo === f.workOrderNo);

    if (!project || !site || !sub) {
      this.showAlert('Please select Project, Site, and SubContractor.');
      return null;
    }

    const masId = isEdit ? (this.updateId ?? 0) : 0;

    return {
      id: masId,
      workNo: f.entryNo,
      workDate: f.entryDate,
      entryType: 'D',
      billType: f.billingType,
      projectId: project.id,
      siteId: site.id,
      subContractorId: sub.id,
      workOrderId: wo?.id || 0,
      refWorkId: 0,
      fromWorkDate: f.dateFrom,
      toWorkDate: f.dateTo,
      billNo: f.invoiceNo || '',
      netBillAmount: parseFloat(f.netBillAmt) || 0,
      finalBillAmount: parseFloat(f.finalBillAmt) || 0,
      netPayAmount: parseFloat(f.netPayAmt) || 0,
      roundOff: parseFloat(f.roundOff) || 0,
      penaltyAmount: 0,
      advanceAmount: parseFloat(f.toBeDeductionAdvance) || 0,
      actualAdvanceAmount: parseFloat(f.advanceDeductionAmt) || 0,
      balanceAmount: 0,
      creditAmount: parseFloat(f.creditAmt) || 0,
      creditRemarks: f.creditRemarks || '',
      debitAmount: parseFloat(f.debitAmt) || 0,
      debitRemarks: f.debitRemarks || '',
      materialDebitAmount: parseFloat(f.materialDebitAmt) || 0,
      materialDebitRemarks: f.materialDebitRemarks || '',
      partRateStatus: 0,
      paymentDate: f.entryDate,
      remarks: f.generalRemarks || '',
      createdBy: isEdit ? this.editCreatedBy : 1,
      createdDt: isEdit ? this.editCreatedDt : new Date().toISOString(),
      verifyBy: isEdit ? this.editVerifyBy : 0,
      verifyStatus: isEdit ? this.editVerifyStatus : 'N',
      verifyDt: isEdit ? this.editVerifyDt : null,
      approvedBy: isEdit ? this.editApprovedBy : 0,
      approveStatus: isEdit ? this.editApproveStatus : 'N',
      approveDt: isEdit ? this.editApproveDt : null,
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdName: '',
      verifiedName: '',
      approvedName: '',
      status: '',
      billTypeDesc: '',
      entryTypeDesc: 'DIRECT BILL',
      subContractorWorkQtyDetS: this.prepareDetPayload(project.id, site.id, sub.id, masId),
      subContractorBillAddLessSetupS: this.prepareAddLessPayload(masId),
    };
  }

  // ─── Verify / Approve payloads ────────────────────────────────────────────

  private buildVerifyPayload(): any | null {
    const base = this.buildPayload(true);
    if (!base) return null;
    return {
      ...base,
      verifyBy: 0,
      verifyStatus: 'Y',
      verifyDt: new Date().toISOString(),
      verifiedName: this.authService.getEmployeeName() || '',
    };
  }

  private buildApprovePayload(): any | null {
    const base = this.buildPayload(true);
    if (!base) return null;
    return {
      ...base,
      approvedBy: 0,
      approveStatus: 'Y',
      approveDt: new Date().toISOString(),
      approvedName: this.authService.getEmployeeName() || '',
    };
  }

  // ─── Save / Update / Verify / Approve ────────────────────────────────────

  onSave(): void {
    if (!this.validateHeaderForm()) {
      this.showAlert('Please fill all required fields before saving!');
      return;
    }
    if (this.tableRows.length === 0) {
      this.showAlert('Please add at least one bill item before saving!');
      return;
    }
    if (this.tableRows.some((r) => !r.itemDescription.trim())) {
      this.showAlert('Please fill Item Description for all rows.');
      return;
    }


    const payload = this.buildPayload(false);
    if (!payload) return;
    this.isLoading = true;
    this.http.post<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQty/AddSubContractorWorkQty`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'Bill saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/subcontractor-bill-direct-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/subcontractor-bill-direct-list',
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to save bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'Server error while saving.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.validateHeaderForm()) {
      this.showAlert('Please fill all required fields before updating!');
      return;
    }
    if (this.tableRows.length === 0) {
      this.showAlert('No bill rows to update!');
      return;
    }
    if (!this.updateId) {
      this.showAlert('Update ID is missing. Cannot proceed.');
      return;
    }

    const payload = this.buildPayload(true);
    if (!payload) return;
    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQty/UpdateSubContractorWorkQty?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'Bill updated successfully!',
              ctaText: 'Go Back',
              // ✅ Go back to fromPage
              onCTA: () => this.router.navigate([`/${this.fromPage}`]),
              autoHideDuration: 2000,
              autoRedirectUrl: `/${this.fromPage}`,
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to update bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'Server error while updating.');
        this.cdr.detectChanges();
      },
    });
  }


  onVerify(): void {
    if (!this.updateId) { this.showAlert('Record ID is missing.'); return; }
    if (this.tableRows.length === 0) { this.showAlert('No bill rows to verify!'); return; }
    const payload = this.buildVerifyPayload();
    if (!payload) return;
    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQty/UpdateSubContractorWorkQty?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'Bill verified successfully!',
              ctaText: 'Go Back',
              // ✅ Go back to fromPage
              onCTA: () => this.router.navigate([`/${this.fromPage}`]),
              autoHideDuration: 2000,
              autoRedirectUrl: `/${this.fromPage}`,
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to verify bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'Server error while verifying.');
        this.cdr.detectChanges();
      },
    });
  }

  onApprove(): void {
    if (!this.updateId) { this.showAlert('Record ID is missing.'); return; }
    if (this.tableRows.length === 0) { this.showAlert('No bill rows to approve!'); return; }
    const payload = this.buildApprovePayload();
    if (!payload) return;
    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQty/UpdateSubContractorWorkQty?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'Bill approved successfully!',
              ctaText: 'Go Back',
              onCTA: () => this.router.navigate([`/${this.fromPage}`]),
              autoHideDuration: 2000,
              autoRedirectUrl: `/${this.fromPage}`,
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to approve bill.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.showAlert(err?.error?.message || 'Server error while approving.');
        this.cdr.detectChanges();
      },
    });
  }


  // ─── Validation ───────────────────────────────────────────────────────────

  private validateHeaderForm(): boolean {
    this.billEntryForm.markAllAsTouched();
    this.cdr.detectChanges();
    if (this.billEntryForm.invalid) {
      this.showFieldValidationErrors();
      return false;
    }
    return true;
  }

  private showFieldValidationErrors(): void {
    const controls = this.billEntryForm.controls;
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

  // ─── Tab Navigation ───────────────────────────────────────────────────────

  selectTab(index: number): void {
    this.activeTab = index;
  }

  goToNextTab(): void {
    if (!this.validateHeaderForm()) {
      this.showAlert('Please fill all required fields!');
      return;
    }
    // Block moving to Tab 2 if table has no rows
    if (this.activeTab === 0 && this.tableRows.length === 0) {
      this.showAlert('Please add at least one bill item before proceeding.');
      return;
    }
    // Validate Item Description and Unit for all rows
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

  goToPreviousTab(): void {
    if (this.activeTab > 0) this.activeTab--;
  }

  // ─── Alert ────────────────────────────────────────────────────────────────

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

  // ─── Clear / Exit ─────────────────────────────────────────────────────────

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    const entryNo = this.billEntryForm.get('entryNo')?.value;
    this.billEntryForm.reset({
      entryNo,
      entryDate: this.getCurrentDate(),
      billingType: 'C',
      invoiceNo: '',
      invoiceDate: this.getCurrentDate(),
      paymentWkDate: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      subContractorName: '',
      workOrderNo: '',
      dateFrom: this.getCurrentDate(),
      dateTo: this.getCurrentDate(),
      materialDebitAmt: 0,
      materialDebitRemarks: '',
      creditAmt: 0,
      creditRemarks: '',
      debitAmt: 0,
      debitRemarks: '',
      toBeDeductionAdvance: 0,
      advanceDeductionAmt: 0,
      roundOff: 0,
      billAmt: 0,
      netBillAmt: 0,
      finalBillAmt: 0,
      netPayAmt: 0,
      generalRemarks: '',
      preparedBy: this.authService.getEmployeeName(),
    });

    this.tableRows = [];
    this.isHeaderLocked = false;
    this.showClearConfirm = false;
    this.updateId = null;
    this.isEditMode = false;
    this.editDetIds = [];
    this.editAddLessIds = [];
    this.selectedSiteIds = [];

    // Always return to Tab 1 on clear
    this.activeTab = 0;

    const fieldsToEnable = [
      'billingType', 'projectName', 'siteName', 'subContractorName',
      'workOrderNo', 'dateFrom', 'dateTo',
    ];
    fieldsToEnable.forEach((f) => this.billEntryForm.get(f)?.enable());

    this.siteOptions = [];
    this.subContractorOptions = [];
    this.workOrderOptions = [];

    this.initializeAddLessFromMaster();
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(0);
      return group;
    }, {} as any);
    this.billEntryForm.setControl('addLess', this.fb.group(addLessGroup));

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.billEntryForm.markAsPristine();
    this.billEntryForm.markAsUntouched();
    this.billEntryForm.updateValueAndValidity();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  onExit(): void {
    this.router.navigate([`/${this.fromPage}`]);
  }

  // ─── Utility ─────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  get totalRowAmount(): number {
    return this.tableRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }

  /** Format number in Indian style: 1,00,000.00 */
  formatIndian(value: number): string {
    if (value === null || value === undefined || isNaN(value)) return '0.00';

    // ✅ Extract sign and work with absolute value
    const isNegative = value < 0;
    const absValue = Math.abs(value);

    const [intPart, decPart] = absValue.toFixed(2).split('.');
    const lastThree = intPart.slice(-3);
    const otherNums = intPart.slice(0, -3);
    const formatted =
      otherNums.length > 0
        ? otherNums.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
        : lastThree;

    return (isNegative ? '-' : '') + formatted + '.' + decPart;
  }

  /** Round Off should be disabled when net amounts are all zero */
  get isRoundOffDisabled(): boolean {
    if (this.isViewMode) return true;
    const f = this.billEntryForm.getRawValue();
    const base = this.billAmt;
    const addLessTotal = this.getTotalAddLessAmount();
    const materialDebit = parseFloat(f.materialDebitAmt) || 0;
    const creditAmt = parseFloat(f.creditAmt) || 0;
    const debitAmt = parseFloat(f.debitAmt) || 0;
    const netBillAmt = base - materialDebit + creditAmt - debitAmt + addLessTotal;
    return netBillAmt === 0;
  }
}
