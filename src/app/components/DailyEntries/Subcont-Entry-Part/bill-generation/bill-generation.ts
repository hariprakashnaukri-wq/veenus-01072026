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
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { AuthService } from '../../../../services/api/auth/auth.service';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface BOQRow {
  id: number;               // client-side only
  boqCode: string;
  blockName: string;        // flatNo in API
  itemDescription: string;
  unit: string;
  rate: number;
  balBillQty: number;       // balanceBillQty in API
  curBillQty: number;       // currentBillQty in API
  totalQty: number;
  toBeAppQty: number;       // qty in API — ONLY editable column
  amount: number;           // toBeAppQty × rate (auto)
  toBeAppQtyError?: string;
  closeBalQty?: boolean;
  // Payload fields preserved from fetch / edit load
  detId?: number;
  detMasId?: number;
  siteId?: number;
  headItemid?: number;
  subItemid?: number;
  level3ItemId?: number;
  dbrWorkDetId?: number;
  refWorkDetId?: number;
  workType?: string;
  actualQty?: number;
  actualAmount?: number;
  qtysClosed?: string;
  balanceQty?: number;
  partRateStatus?: number;
}

let rowIdCounter = 1;

@Component({
  selector: 'app-bill-generation-boq',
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
  templateUrl: './bill-generation.html',
})
export class BillGenerationBOQ implements OnInit {
  icons = { trash: faTrash };

  activeTab = 0;

  tabs = [
    { id: 0, label: 'Bill Details', icon: 'fa-file-invoice' },
    { id: 1, label: 'Summary & Deductions', icon: 'fa-calculator' },
  ];

  billForm!: FormGroup;
  private fromPage: string = 'subcontractor-bill-generation-list';

  isViewMode = false;
  isEditMode = false;
  isVerifyMode = false;
  isApproveMode = false;

  // Header lock: set true after Submit is clicked
  isHeaderLocked = false;
  // Whether Submit has been clicked at least once (controls table editability)
  isSubmitted = false;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Bill Generation - BOQ',
    redirectURL: '/subcontractor-bill-generation-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // Audit fields for edit
  private updateId: number | null = null;
  private editCreatedBy: number = 1;
  private editCreatedDt: string = '';
  private editVerifyBy: number = 0;
  private editVerifyStatus: string = '';
  private editVerifyDt: string | null = null;
  private editApprovedBy: number = 0;
  private editApproveStatus: string = '';
  private editApproveDt: string | null = null;
  private editDetIds: { id: number; billMasId: number }[] = [];
  private editAddLessIds: { id: number; addLessId: number; billMasId: number }[] = [];

  // Dropdown sources
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  workOrderOptions: { value: string; label: string }[] = [];
  preparedByOptions: { value: string; label: string }[] = [];

  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];
  private originalWorkOrders: { id: number; workOrderNo: string }[] = [];

  // Selected IDs (needed for API payloads)
  private selectedProjectId = 0;
  private selectedSiteId = 0;
  private selectedSubContractorId = 0;
  private selectedWorkOrderId = 0;
  private toBeDeductionAdvanceCeiling = 0;

  // Add/Less
  addLessItems: {
    id?: number;
    addLessId?: number;
    addLessName: string;
    addLessType: '+' | '-';
    percentValue: number;
    controlName: string;
    displayValue?: string;
  }[] = [];
  private masterAddLessList: { id: number; addLessName: string; addLessType: '+' | '-' }[] = [];

  // Table
  tableRows: BOQRow[] = [];

  // UI state
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

  // ─── Computed totals ──────────────────────────────────────────────────────

  get billAmt(): number {
    return parseFloat(this.tableRows.reduce((s, r) => s + r.amount, 0).toFixed(2));
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private http: HttpClient,
    private route: ActivatedRoute,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private navigationHistory: NavigationHistoryService,
  ) { }

  ngOnInit(): void {
    this.initializeAddLessFromMaster();
    this.initializeForm();
    this.loadDropdowns();
    this.loadMasterAddLess();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;
      const id = Number(snap['id'] || params['id'] || state?.id || 0);
      const mode = (snap['mode'] || params['mode'] || state?.mode || '').toLowerCase().trim();

      this.fromPage = snap['fromPage'] || params['fromPage'] || state?.fromPage || 'subcontractor-bill-generation-list';

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      if (this.isVerifyMode || this.isApproveMode) {
        this.containerConfig = { ...this.containerConfig, showRightButton: false };
      }

      if ((this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateEntryNo();
      }

      this.cdr.detectChanges();
    });
  }

  // ─── Form Init ────────────────────────────────────────────────────────────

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

  initializeForm(): void {
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(0);
      return group;
    }, {} as Record<string, any>);

    this.billForm = this.fb.group({
      entryNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      entryType: [{ value: 'BOQ', disabled: true }],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      billNo: [''],
      paymentWkDate: [this.getCurrentDate(), Validators.required],
      dateFrom: [this.getCurrentDate(), Validators.required],
      dateTo: [this.getCurrentDate(), Validators.required],
      workOrderNo: ['', Validators.required],
      // Tab 2
      addLess: this.fb.group(addLessGroup),
      billAmt: [{ value: '0.00', disabled: true }],
      materialDebitAmt: ['0.00'],
      materialDebitRemarks: [''],
      creditAmt: ['0.00'],
      creditRemarks: [''],
      debitAmt: ['0.00'],
      debitRemarks: [''],
      toBeDeductionAdvance: [{ value: '0.00', disabled: true }],
      advanceDeductionAmt: [{ value: '0.00', disabled: true }],
      roundOff: ['0.00'],
      netBillAmt: [{ value: '0.00', disabled: true }],
      finalBillAmt: [{ value: '0.00', disabled: true }],
      netPayAmt: [{ value: '0.00', disabled: true }],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName() || '', disabled: true }],
    });
  }

  // ─── Dropdowns ────────────────────────────────────────────────────────────

  private loadDropdowns(): void {
    this.loadProjects();
    this.preparedByOptions = [
      { value: this.authService.getEmployeeName(), label: this.authService.getEmployeeName() },
    ];
  }

  loadProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
          this.projectOptions = this.originalProjects.map(p => ({ value: p.projectName, label: p.projectName }));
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
        this.siteOptions = this.originalSites.map(s => ({ value: s.siteName, label: s.siteName }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load sites:', err); callback?.(); },
    });
  }

  loadSubContractors(projectId: number, siteId: number, callback?: () => void): void {
    if (!siteId) { callback?.(); return; }
    this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorDailyWork/GetSubcontractorNameDailyWrk?projectId=${projectId}&siteId=${siteId}`).subscribe({
      next: (res) => {
        this.originalSubContractors = (res?.result || []).map((s: any) => ({
          id: s.id,
          subcontractorName: s.subContractorName,
        }));
        this.subContractorOptions = this.originalSubContractors.map(s => ({ value: s.subcontractorName, label: s.subcontractorName }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load subcontractors:', err); callback?.(); },
    });
  }

  loadWorkOrders(projectId: number, siteId: number, subContractorId: number, callback?: () => void): void {
    this.originalWorkOrders = [];
    this.workOrderOptions = [];
    if (!siteId || !subContractorId) { this.cdr.detectChanges(); callback?.(); return; }
    const f = this.billForm.getRawValue();
    const fromDate = f.dateFrom || this.getCurrentDate();
    const toDate = f.dateTo || this.getCurrentDate();
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetWorkOrderNoDd?projectId=${projectId}&siteId=${siteId}&subcontractorId=${subContractorId}&fromDate=${fromDate}&toDate=${toDate}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result?.length) {
          this.originalWorkOrders = res.result.map((w: any) => ({ id: w.id, workOrderNo: w.workOrderNoDd }));
          this.workOrderOptions = this.originalWorkOrders.map(w => ({ value: w.workOrderNo, label: w.workOrderNo }));
        }
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load work orders:', err); callback?.(); },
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

          const addLessGroup = this.addLessItems.reduce((group, item) => {
            group[item.controlName] = this.fb.control(0);
            return group;
          }, {} as Record<string, any>);
          this.billForm.setControl('addLess', this.fb.group(addLessGroup));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load AddLess master:', err),
    });
  }

  generateEntryNo(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=workno&tableName=SubcontractorWorkQtyMas&formName=SubcontractorWorkQtyMasBOQ`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.billForm.patchValue({ entryNo: res.entryAutoNo });
        }
        this.cdr.detectChanges();
      },
      error: () => {
        const yr = new Date().getFullYear();
        const num = Math.floor(10000 + Math.random() * 90000);
        this.billForm.patchValue({
          entryNo: `SWM/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/${String(num).padStart(5, '0')}`,
        });
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Change Handlers ──────────────────────────────────────────────────────

  onProjectChange(projectName: string): void {
    this.clearFieldError('projectName');
    this.billForm.patchValue({ siteName: '', subContractorName: '', workOrderNo: '', billNo: '' });
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.workOrderOptions = [];
    this.originalWorkOrders = [];
    this.tableRows = [];
    this.isHeaderLocked = false;
    this.isSubmitted = false;
    this.selectedSiteId = 0;
    this.selectedSubContractorId = 0;
    this.selectedWorkOrderId = 0;

    const project = this.originalProjects.find(p => p.projectName === projectName);
    if (!project) return;
    this.selectedProjectId = project.id;
    this.loadSites(project.id);
  }

  onSiteChange(siteName: string): void {
    this.clearFieldError('siteName');
    const site = this.originalSites.find(s => s.siteName === siteName);
    this.selectedSiteId = site?.id || 0;
    this.billForm.patchValue({ subContractorName: '', workOrderNo: '', billNo: '' });
    this.subContractorOptions = [];
    this.workOrderOptions = [];
    this.originalWorkOrders = [];
    this.selectedSubContractorId = 0;
    this.selectedWorkOrderId = 0;
    this.tableRows = [];
    this.isHeaderLocked = false;
    this.isSubmitted = false;

    if (this.selectedSiteId) {
      this.loadSubContractors(this.selectedProjectId, this.selectedSiteId);
    }
  }

  onSubContractorChange(subcontractorName: string): void {
    this.clearFieldError('subContractorName');
    const sub = this.originalSubContractors.find(s => s.subcontractorName === subcontractorName);
    this.selectedSubContractorId = sub?.id || 0;
    this.billForm.patchValue({ workOrderNo: '', billNo: '' });
    this.tableRows = [];
    this.isHeaderLocked = false;
    this.isSubmitted = false;

    if (this.selectedSiteId && this.selectedSubContractorId) {
      this.loadWorkOrders(this.selectedProjectId, this.selectedSiteId, this.selectedSubContractorId);
    }

    if (!sub) return;

    // Load Bill No from API
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetBillNo?fieldName=billNo&tableName=View_SubContractorWorkNMRBill&projectId=${this.selectedProjectId}&subContractorId=${sub.id}`
    ).subscribe({
      next: (res) => {
        this.billForm.patchValue({ billNo: res?.success && res.result?.length > 0 ? res.result[0].EntryAutoNo : '' });
        this.cdr.detectChanges();
      },
      error: () => this.billForm.patchValue({ billNo: '' }),
    });

    // Load advance amount
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetSubContractorAdvanceAmount?subcontractorId=${sub.id}&projectId=${this.selectedProjectId}`
    ).subscribe({
next: (res) => {
  let advanceAmt = 0;
  if (res?.success && res.result != null) {
    advanceAmt = Math.abs(Number(res.result?.AdvanceAmount ?? 0));
  }
        this.toBeDeductionAdvanceCeiling = advanceAmt;
        this.billForm.patchValue({ toBeDeductionAdvance: advanceAmt.toFixed(2) }, { emitEvent: false });
        const advCtrl = this.billForm.get('advanceDeductionAmt');
        if (advanceAmt === 0) {
          advCtrl?.disable();
          advCtrl?.setValue('0.00', { emitEvent: false });
        } else {
          advCtrl?.enable();
        }
        this.calculateNetAmounts();
        this.cdr.detectChanges();
      },
      error: () => {
        this.toBeDeductionAdvanceCeiling = 0;
        this.billForm.patchValue({ toBeDeductionAdvance: '0.00' }, { emitEvent: false });
        this.billForm.get('advanceDeductionAmt')?.disable();
      },
    });

    // Rebuild addLess
    this.rebuildAddLessGroup();
    this.calculateNetAmounts();
  }

  onWorkOrderChange(workOrderNo: string): void {
    this.clearFieldError('workOrderNo');
    const wo = this.originalWorkOrders.find(w => w.workOrderNo === workOrderNo);
    this.selectedWorkOrderId = wo?.id || 0;
  }

  onDateFromChange(value: string): void {
    this.clearFieldError('dateFrom');
    this.billForm.patchValue({ workOrderNo: '' }, { emitEvent: false });
    this.selectedWorkOrderId = 0;
    if (this.selectedProjectId && this.selectedSiteId && this.selectedSubContractorId) {
      this.loadWorkOrders(this.selectedProjectId, this.selectedSiteId, this.selectedSubContractorId);
    }
  }

  onDateToChange(value: string): void {
    this.clearFieldError('dateTo');
    this.billForm.patchValue({ workOrderNo: '' }, { emitEvent: false });
    this.selectedWorkOrderId = 0;
    if (this.selectedProjectId && this.selectedSiteId && this.selectedSubContractorId) {
      this.loadWorkOrders(this.selectedProjectId, this.selectedSiteId, this.selectedSubContractorId);
    }
  }

  // ─── Submit: Fetch BOQ rows ───────────────────────────────────────────────

  onSubmit(): void {
    if (!this.validateHeaderBeforeSubmit()) return;

    const f = this.billForm.getRawValue();
    if (new Date(f.dateFrom) > new Date(f.dateTo)) {
      this.showAlert('Work Done Date From cannot be greater than Date To.');
      return;
    }

    // If no work order selected, use dummy rows for testing
    if (!this.selectedWorkOrderId) {
      this.tableRows = this.getDummyBOQRows();
      this.lockHeaderAfterSubmit();
      this.calculateNetAmounts();
      this.cdr.detectChanges();
      return;
    }

    // Fetch BOQ data from API
    this.isLoading = true;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetBillBOQDetLoad?workOrderId=${this.selectedWorkOrderId}&projectId=${this.selectedProjectId}&subContractorId=${this.selectedSubContractorId}&toDate=${f.dateTo}`
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success && res.result?.length) {
          this.tableRows = res.result.map((d: any) => ({
            id: rowIdCounter++,
            boqCode: d.boqcode || d.ItemCode || '',
            blockName: (d.SIteName || d.siteName || '').trim(),
            itemDescription: d.itemdesc || '',
            unit: d.ScaleName || d.scaleName || '',
            rate: d.Rate || 0,
            balBillQty: d.balbillqty || 0,
            curBillQty: d.CurBillQty || 0,
            totalQty: d.Totalqty || 0,
            toBeAppQty: 0,
            amount: 0,
            detId: 0,
            detMasId: 0,
            siteId: d.SiteId || this.selectedSiteId,
            headItemid: d.HeadItem_id || 0,
            subItemid: d.SubItem_id || 0,
            level3ItemId: d.Level3ItemId || 0,
            dbrWorkDetId: d.dworkDet_id || 0,
            refWorkDetId: 0,
            workType: 'B',
            actualQty: d.qty || 0,
            actualAmount: d.Amt1 || 0,
            qtysClosed: '0',
            balanceQty: 0,
            partRateStatus: d.Status || 0,
          }));
        } else {
          this.tableRows = [];
          this.showAlert('No BOQ data found for the selected criteria.');
        }
        this.lockHeaderAfterSubmit();
        this.calculateNetAmounts();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.tableRows = [];
        this.showAlert(err?.error?.message || 'Failed to load BOQ data. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  private getDummyBOQRows(): BOQRow[] {
    return [
      {
        id: rowIdCounter++,
        boqCode: 'DUMMY-001',
        blockName: '',
        itemDescription: 'Dummy Item 1',
        unit: 'Nos',
        rate: 500,
        balBillQty: 100,
        curBillQty: 50,
        totalQty: 100,
        toBeAppQty: 10,
        amount: 5000,
        detId: 0, detMasId: 0,
        siteId: this.selectedSiteId,
        headItemid: 0, subItemid: 0, level3ItemId: 0,
        dbrWorkDetId: 0, refWorkDetId: 0,
        workType: 'B', actualQty: 0, actualAmount: 0,
        qtysClosed: '0', balanceQty: 0, partRateStatus: 0,
      },
      {
        id: rowIdCounter++,
        boqCode: 'DUMMY-002',
        blockName: '',
        itemDescription: 'Dummy Item 2',
        unit: 'Sqft',
        rate: 200,
        balBillQty: 500,
        curBillQty: 200,
        totalQty: 500,
        toBeAppQty: 20,
        amount: 4000,
        detId: 0, detMasId: 0,
        siteId: this.selectedSiteId,
        headItemid: 0, subItemid: 0, level3ItemId: 0,
        dbrWorkDetId: 0, refWorkDetId: 0,
        workType: 'B', actualQty: 0, actualAmount: 0,
        qtysClosed: '0', balanceQty: 0, partRateStatus: 0,
      },
    ];
  }

  private getMockBOQRows(): BOQRow[] {
    return [
      {
        id: rowIdCounter++, boqCode: 'BOQ-001', blockName: 'Block A',
        itemDescription: 'Excavation & Earth Work', unit: 'Cum',
        rate: 320, balBillQty: 150, curBillQty: 50, totalQty: 200,
        toBeAppQty: 0, amount: 0,
      },
      {
        id: rowIdCounter++, boqCode: 'BOQ-002', blockName: 'Block B',
        itemDescription: 'PCC Concrete M15', unit: 'Cum',
        rate: 4500, balBillQty: 12, curBillQty: 4, totalQty: 16,
        toBeAppQty: 0, amount: 0,
      },
      {
        id: rowIdCounter++, boqCode: 'BOQ-003', blockName: 'Block A',
        itemDescription: 'Reinforcement Steel Fe500', unit: 'MT',
        rate: 68000, balBillQty: 5, curBillQty: 2, totalQty: 7,
        toBeAppQty: 0, amount: 0,
      },
      {
        id: rowIdCounter++, boqCode: 'BOQ-004', blockName: 'Block C',
        itemDescription: 'Shuttering & Centering', unit: 'Sqft',
        rate: 55, balBillQty: 800, curBillQty: 200, totalQty: 1000,
        toBeAppQty: 0, amount: 0,
      },
    ];
  }

  private lockHeaderAfterSubmit(): void {
    this.isHeaderLocked = true;
    this.isSubmitted = true;
    const toLock = ['projectName', 'siteName', 'subContractorName', 'workOrderNo', 'dateFrom', 'dateTo'];
    toLock.forEach(f => this.billForm.get(f)?.disable());
    this.cdr.detectChanges();
  }

  // ─── BOQ Table: To Be App Qty ─────────────────────────────────────────────

  onToBeAppQtyFocus(event: any, row: BOQRow): void {
    const input = event.target as HTMLInputElement;
    input.value = row.toBeAppQty === 0 ? '' : row.toBeAppQty.toString();
    input.select();
  }

  onToBeAppQtyInput(event: any, row: BOQRow): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    let num = parseFloat(val) || 0;

    if (num > row.totalQty) {
      this.showAlert(`To Be App Qty cannot be greater than Total Qty (${row.totalQty})`);
      num = row.totalQty;
      input.value = num.toFixed(2);
    }

    row.toBeAppQty = num;
    row.amount = parseFloat((row.rate * num).toFixed(2));
    if (num > 0) row.toBeAppQtyError = '';
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onToBeAppQtyBlur(event: any, row: BOQRow): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value) || 0;

    if (val > row.totalQty) {
      this.showAlert(`To Be App Qty cannot be greater than Total Qty (${row.totalQty})`);
      val = row.totalQty;
    }

    row.toBeAppQty = val;
    row.amount = parseFloat((row.rate * val).toFixed(2));
    if (val > 0) row.toBeAppQtyError = '';
    input.value = val.toFixed(2);
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  // ─── Add/Less ─────────────────────────────────────────────────────────────

  getAddLessControl(controlName: string): FormControl {
    return this.billForm.get(`addLess.${controlName}`) as FormControl;
  }

  getAddLessAmount(item: { addLessType: '+' | '-'; controlName: string }): number {
    const percent = Number(this.getAddLessControl(item.controlName)?.value) || 0;
    const base = this.billAmt;
    const raw = (base * percent) / 100;
    return item.addLessType === '+' ? raw : -raw;
  }

  getTotalAddLessAmount(): number {
    return this.addLessItems.reduce((sum, item) => sum + this.getAddLessAmount(item), 0);
  }

  onPercentageFocus(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    if (val === 0) input.value = '';
    else setTimeout(() => input.select(), 0);
  }

  onPercentageInput(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    if (val.endsWith('.')) { this.cdr.detectChanges(); return; }

    let num = parseFloat(val);
    if (isNaN(num)) num = 0;
    if (num > 100) { num = 100; input.value = '100'; }
    if (num < 0) num = 0;

    item.percentValue = num;
    this.getAddLessControl(item.controlName)?.setValue(num, { emitEvent: false });
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onPercentageBlur(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    item.percentValue = val;
    item.displayValue = val.toFixed(2);
    input.value = item.displayValue;
    this.getAddLessControl(item.controlName)?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  private rebuildAddLessGroup(): void {
    this.initializeAddLessFromMaster();
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(0);
      return group;
    }, {} as Record<string, any>);
    this.billForm.setControl('addLess', this.fb.group(addLessGroup));
    this.cdr.detectChanges();
  }

  // ─── Net Amount Calculation ───────────────────────────────────────────────
  //
  // Net Bill Amt  = Bill Amt − Material Debit + Credit − Debit
  //                + (S-GST + C-GST + I-GST) − (RETENTION + TDS + GST HOLD)
  // Final Bill Amt = Net Bill Amt + Round Off
  // Net Pay Amt   = Final Bill Amt − Advance Deduction Amt

  calculateNetAmounts(): void {
    const f = this.billForm.getRawValue();
    const base = this.billAmt;
    const addLessTotal = this.getTotalAddLessAmount();
    const materialDebit = parseFloat(f.materialDebitAmt) || 0;
    const creditAmt = parseFloat(f.creditAmt) || 0;
    const debitAmt = parseFloat(f.debitAmt) || 0;
    const roundOff = parseFloat(f.roundOff) || 0;

    const netBillAmt = parseFloat((base - materialDebit + creditAmt - debitAmt + addLessTotal).toFixed(2));
    const finalBillAmt = parseFloat((netBillAmt + roundOff).toFixed(2));

    const maxAdvance = parseFloat(f.toBeDeductionAdvance) || 0;
    let advDeduction = parseFloat(f.advanceDeductionAmt) || 0;
    if (advDeduction > maxAdvance) advDeduction = maxAdvance;
    const netPayAmt = parseFloat((finalBillAmt - advDeduction).toFixed(2));

    this.billForm.patchValue(
      {
        billAmt: base.toFixed(2),
        netBillAmt: netBillAmt.toFixed(2),
        finalBillAmt: finalBillAmt.toFixed(2),
        netPayAmt: netPayAmt.toFixed(2),
      },
      { emitEvent: false }
    );
  }

  // ─── Advance Deduction ────────────────────────────────────────────────────

  onAdvanceDeductionInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    let entered = parseFloat(val) || 0;

    if (entered > this.toBeDeductionAdvanceCeiling) {
      this.showAlert(`Advance Deduction Amt cannot be more than Advance Balance Amount (₹${this.toBeDeductionAdvanceCeiling.toFixed(2)})`);
      entered = this.toBeDeductionAdvanceCeiling;
      input.value = entered.toFixed(2);
    } else {
      input.value = val;
    }

    this.billForm.get('advanceDeductionAmt')?.setValue(entered.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  onAdvanceDeductionBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let entered = parseFloat(input.value) || 0;

    if (entered > this.toBeDeductionAdvanceCeiling) {
      this.showAlert(`Advance Deduction Amt cannot be more than Advance Balance Amount (₹${this.toBeDeductionAdvanceCeiling.toFixed(2)})`);
      entered = this.toBeDeductionAdvanceCeiling;
    }

    input.value = entered.toFixed(2);
    this.billForm.get('advanceDeductionAmt')?.setValue(entered.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  // ─── Round Off ────────────────────────────────────────────────────────────

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billForm.get('roundOff')?.value || '0') || 0;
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
    this.billForm.get('roundOff')?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    input.value = val.toFixed(2);
    this.billForm.get('roundOff')?.setValue(val.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  // ─── Summary field numeric handlers ──────────────────────────────────────

  onNumericFocus(event: any, controlName: string): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billForm.get(controlName)?.value || '0') || 0;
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
    this.billForm.get(controlName)?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onNumericBlur(event: any, controlName: string): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.billForm.get(controlName)?.value || '0') || 0;
    input.value = val.toFixed(2);
    this.billForm.get(controlName)?.setValue(val.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  blockNonNumeric(event: KeyboardEvent, allowDecimal = true): void {
    if (event.key === '-') { event.preventDefault(); return; }
    const ok = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);
    if (ok.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    const input = event.target as HTMLInputElement;
    if (allowDecimal && event.key === '.' && !input.value.includes('.')) return;
    event.preventDefault();
  }

  // ─── Edit / Load ──────────────────────────────────────────────────────────

  loadEditData(id: number): void {
    this.isLoading = true;
    const isEdit = this.isEditMode;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetSubContractorWorkQtyById?id=${id}&isEdit=${isEdit}`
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

  private populateForm(data: any): void {
    this.editCreatedBy = data.createdBy || 1;
    this.editCreatedDt = data.createdDt || new Date().toISOString();
    this.editVerifyBy = data.verifyBy || 0;
    this.editVerifyStatus = data.verifyStatus || '';
    this.editVerifyDt = data.verifyDt || null;
    this.editApprovedBy = data.approvedBy || 0;
    this.editApproveStatus = data.approveStatus || '';
    this.editApproveDt = data.approveDt || null;

    this.billForm.patchValue({
      entryNo: (data.workNo || '').trim(),
      entryDate: this.formatDateForInput(data.workDate),
      entryType: 'BOQ',
      billNo: data.billNo || '',
      paymentWkDate: this.formatDateForInput(data.paymentDate || data.workDate),
      dateFrom: this.formatDateForInput(data.fromWorkDate),
      dateTo: this.formatDateForInput(data.toWorkDate),
      materialDebitAmt: Number(data.materialDebitAmount || 0).toFixed(2),
      materialDebitRemarks: data.materialDebitRemarks || '',
      creditAmt: Number(data.creditAmount || 0).toFixed(2),
      creditRemarks: data.creditRemarks || '',
      debitAmt: Number(data.debitAmount || 0).toFixed(2),
      debitRemarks: data.debitRemarks || '',
      roundOff: Number(data.roundOff || 0).toFixed(2),
      advanceDeductionAmt: Number(data.actualAdvanceAmount || 0).toFixed(2),
      toBeDeductionAdvance: Number(data.advanceAmount || 0).toFixed(2),
      remarks: data.remarks || '',
    });

    this.selectedProjectId = data.projectId || 0;
    this.billForm.patchValue({ projectName: data.projectName || '' });

    this.loadSites(data.projectId, () => {
      setTimeout(() => {
        this.billForm.patchValue({ siteName: data.siteName || '' });
        const site = this.originalSites.find(s => s.siteName === data.siteName);
        this.selectedSiteId = site?.id || data.siteId || 0;
        this.cdr.detectChanges();

        this.loadSubContractors(data.projectId, this.selectedSiteId, () => {
          setTimeout(() => {
            const sub = this.originalSubContractors.find(s => s.id === data.subContractorId)
              || this.originalSubContractors.find(s => s.subcontractorName === data.subContractorName);
            this.selectedSubContractorId = sub?.id || data.subContractorId || 0;
            this.billForm.patchValue({ subContractorName: sub?.subcontractorName || data.subContractorName || '' });
            this.cdr.detectChanges();

            // Load work orders and find the saved one by ID
            this.loadWorkOrders(this.selectedProjectId, this.selectedSiteId, this.selectedSubContractorId, () => {
              const wo = this.originalWorkOrders.find(w => w.id === data.workOrderId);
              if (wo) {
                this.selectedWorkOrderId = wo.id;
                this.billForm.patchValue({ workOrderNo: wo.workOrderNo });
              } else {
                this.selectedWorkOrderId = data.workOrderId || 0;
              }
              this.cdr.detectChanges();
            });
          }, 0);
        });
      }, 0);
    });

    // Advance
    this.toBeDeductionAdvanceCeiling = Number(data.advanceAmount || 0);
    const advCtrl = this.billForm.get('advanceDeductionAmt');
    if (this.toBeDeductionAdvanceCeiling === 0 && !this.isVerifyMode && !this.isApproveMode) {
      advCtrl?.disable();
    } else {
      advCtrl?.enable();
    }

    // Table rows
    const detRows = data.subContractorWorkQtyDetS || data.subContractorBOQBillDetS || [];
    if (Array.isArray(detRows)) {
      this.editDetIds = detRows.map((d: any) => ({
        id: d.id,
        billMasId: d.subContractorWorkQtyMasId || d.subContractorBOQBillMasId || data.id,
      }));
      this.tableRows = detRows.map((d: any) => ({
        id: rowIdCounter++,
        boqCode: d.boqCode || '',
        blockName: d.blockName || d.flatNo || '',
        itemDescription: d.itemDescription || '',
        unit: d.unit || '',
        rate: d.rate || 0,
        balBillQty: d.balanceBillQty ?? d.balBillQty ?? 0,
        curBillQty: d.currentBillQty ?? d.curBillQty ?? 0,
        totalQty: d.totalQty || 0,
        toBeAppQty: d.qty ?? d.toBeAppQty ?? 0,
        amount: d.amount || 0,
        detId: d.id || 0,
        detMasId: d.subContractorWorkQtyMasId || d.subContractorBOQBillMasId || 0,
        siteId: d.siteId || 0,
        headItemid: d.headItemid || 0,
        subItemid: d.subItemid || 0,
        level3ItemId: d.level3ItemId || 0,
        dbrWorkDetId: d.dbrWorkDetId || 0,
        refWorkDetId: d.refWorkDetId || 0,
        workType: d.workType || 'B',
        actualQty: d.actualQty || 0,
        actualAmount: d.actualAmount || 0,
        qtysClosed: d.qtysClosed ?? '0',
        balanceQty: d.balanceQty || 0,
        partRateStatus: d.partRateStatus || 0,
      }));
    }

    // Add/Less
    const addLessArr = data.subContractorBillAddLessSetupS || data.subContractorBOQBillAddLessS || [];
    const applyAddLess = () => {
      if (Array.isArray(addLessArr) && addLessArr.length > 0) {
        const savedMap = new Map<number, any>();
        addLessArr.forEach((a: any) => savedMap.set(a.addLessId, a));
        this.editAddLessIds = [];
        this.addLessItems = this.masterAddLessList.map((master) => {
          const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
          const saved = savedMap.get(master.id);
          this.editAddLessIds.push(
            saved
              ? { id: saved.id, addLessId: saved.addLessId, billMasId: saved.subContractorWorkQtyMasId || saved.subContractorBOQBillMasId || data.id }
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
        }, {} as Record<string, any>);
        this.billForm.setControl('addLess', this.fb.group(addLessGroup));
      }

      this.isHeaderLocked = true;
      this.isSubmitted = true;

      if (this.isEditMode || this.isVerifyMode || this.isApproveMode) {
        this.lockHeaderAfterSubmit();
      }
      if (this.isViewMode) {
        this.disableAllFields();
      }

      this.calculateNetAmounts();
      this.cdr.detectChanges();
    };

    if (this.masterAddLessList.length > 0) {
      applyAddLess();
    } else {
      const check = setInterval(() => {
        if (this.masterAddLessList.length > 0) { clearInterval(check); applyAddLess(); }
      }, 100);
    }
  }

  private formatDateForInput(dateStr: string): string {
    if (!dateStr) return this.getCurrentDate();
    const d = new Date(dateStr);
    if (isNaN(d.getTime()) || d.getFullYear() <= 1) return this.getCurrentDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ─── Disable Helpers ──────────────────────────────────────────────────────

  private disableAllFields(): void {
    Object.keys(this.billForm.controls).forEach(key => this.billForm.get(key)?.disable());
    const addLessGroup = this.billForm.get('addLess');
    if (addLessGroup) {
      Object.keys((addLessGroup as any).controls || {}).forEach(key => addLessGroup.get(key)?.disable());
    }
    this.cdr.detectChanges();
  }

  // ─── Payload ──────────────────────────────────────────────────────────────

  private buildPayload(isEdit: boolean): any | null {
    const f = this.billForm.getRawValue();
    const masId = isEdit ? (this.updateId ?? 0) : 0;
    const today = new Date().toISOString();
    const employeeId = this.authService.getEmployeeId?.() || 0;

    const detPayload = this.tableRows.map((r) => ({
      id: r.detId ?? 0,
      subContractorWorkQtyMasId: r.detMasId ?? masId,
      siteId: r.siteId ?? this.selectedSiteId,
      headItemid: r.headItemid ?? 0,
      subItemid: r.subItemid ?? 0,
      level3ItemId: r.level3ItemId ?? 0,
      dbrWorkDetId: r.dbrWorkDetId ?? 0,
      refWorkDetId: r.refWorkDetId ?? 0,
      unit: r.unit,
      rate: r.rate,
      qty: r.toBeAppQty,
      amount: r.amount,
      flatNo: r.blockName,
      itemDescription: r.itemDescription,
      workType: r.workType || 'B',
      actualQty: r.actualQty ?? 0,
      actualAmount: r.actualAmount ?? 0,
      totalQty: r.totalQty,
      qtysClosed: r.closeBalQty ? 'Y' : (r.qtysClosed ?? '0'),
      balanceBillQty: r.balBillQty,
      currentBillQty: r.curBillQty,
      balanceQty: r.balanceQty ?? 0,
      partRateStatus: r.partRateStatus ?? 0,
    }));

    const addLessPayload = this.addLessItems
      .filter(item => (Number(this.getAddLessControl(item.controlName)?.value) || 0) !== 0)
      .map((item) => {
        const editEntry = this.editAddLessIds.find(e => e.addLessId === (item.addLessId ?? 0));
        return {
          id: editEntry?.id ?? 0,
          subContractorWorkQtyMasId: editEntry?.billMasId ?? masId,
          workNo: f.entryNo || '',
          addLessId: item.addLessId ?? 0,
          percentValue: Number(this.getAddLessControl(item.controlName)?.value) || 0,
          amount: this.getAddLessAmount(item),
        };
      });

    return {
      id: masId,
      workNo: f.entryNo,
      workDate: f.entryDate,
      entryType: 'B',
      billType: 'C',
      projectId: this.selectedProjectId,
      siteId: this.selectedSiteId,
      subContractorId: this.selectedSubContractorId,
      workOrderId: this.selectedWorkOrderId,
      refWorkId: 0,
      fromWorkDate: f.dateFrom,
      toWorkDate: f.dateTo,
      billNo: f.billNo || '',
      paymentDate: f.paymentWkDate,
      netBillAmount: parseFloat(f.netBillAmt) || 0,
      finalBillAmount: parseFloat(f.finalBillAmt) || 0,
      netPayAmount: parseFloat(f.netPayAmt) || 0,
      roundOff: parseFloat(f.roundOff) || 0,
      penaltyAmount: 0,
      advanceAmount: this.toBeDeductionAdvanceCeiling,
      actualAdvanceAmount: parseFloat(f.advanceDeductionAmt) || 0,
      balanceAmount: 0,
      creditAmount: parseFloat(f.creditAmt) || 0,
      creditRemarks: f.creditRemarks || '',
      debitAmount: parseFloat(f.debitAmt) || 0,
      debitRemarks: f.debitRemarks || '',
      materialDebitAmount: parseFloat(f.materialDebitAmt) || 0,
      materialDebitRemarks: f.materialDebitRemarks || '',
      partRateStatus: 0,
      remarks: f.remarks || '',
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdBy: isEdit ? this.editCreatedBy : employeeId,
      createdDt: isEdit ? this.editCreatedDt : today,
      verifyBy: this.isVerifyMode ? employeeId : (isEdit ? this.editVerifyBy : 0),
      verifyStatus: this.isVerifyMode ? 'Y' : (isEdit ? this.editVerifyStatus : 'N'),
      verifyDt: this.isVerifyMode ? today : (isEdit ? this.editVerifyDt : null),
      approvedBy: this.isApproveMode ? employeeId : (isEdit ? this.editApprovedBy : 0),
      approveStatus: this.isApproveMode ? 'Y' : (isEdit ? this.editApproveStatus : 'N'),
      approveDt: this.isApproveMode ? today : (isEdit ? this.editApproveDt : null),
      subContractorWorkQtyDetS: detPayload,
      subContractorBillAddLessSetupS: addLessPayload,
    };
  }

  // ─── Validation ───────────────────────────────────────────────────────────

  private validateHeaderBeforeSubmit(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    const f = this.billForm.getRawValue();
    const required = [
      { key: 'projectName', label: 'Project Name' },
      { key: 'siteName', label: 'Site Name' },
      { key: 'subContractorName', label: 'Sub-Contractor Name' },
    ];
    let valid = true;
    for (const field of required) {
      if (!f[field.key]) {
        this.fieldValidationErrors[field.key] = true;
        this.validationErrors[field.key] = 'Required';
        valid = false;
      }
    }
    if (!valid) this.showAlert('Please fill all required header fields before submitting.');
    this.cdr.detectChanges();
    return valid;
  }

  private validateBeforeSave(): boolean {
    if (!this.isSubmitted && this.tableRows.length === 0) {
      this.showAlert('Please click Submit to load BOQ data before saving.');
      return false;
    }
    if (this.tableRows.length === 0) {
      this.showAlert('No BOQ rows found. Please submit to fetch data first.');
      return false;
    }
    const hasQty = this.tableRows.some(r => r.toBeAppQty > 0);
    if (!hasQty) {
      this.activeTab = 0;
      this.tableRows.forEach(r => { r.toBeAppQtyError = 'error'; });
      this.showAlert('At least one row must have a To Be App Qty greater than 0.');
      return false;
    }
    const hasExceeded = this.tableRows.some(r => r.toBeAppQty > r.totalQty);
    if (hasExceeded) {
      this.showAlert('To Be App Qty cannot exceed Total Qty for any row.');
      return false;
    }
    const advDeduction = parseFloat(this.billForm.getRawValue().advanceDeductionAmt) || 0;
    if (advDeduction > this.toBeDeductionAdvanceCeiling) {
      this.showAlert(`Advance Deduction Amt cannot exceed To Be Deduction in Advance (₹${this.toBeDeductionAdvanceCeiling.toFixed(2)}).`);
      return false;
    }
    // Date range
    const f = this.billForm.getRawValue();
    if (new Date(f.dateFrom) > new Date(f.dateTo)) {
      this.showAlert('Work Done Date From cannot be greater than Date To.');
      return false;
    }
    return true;
  }

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  // ─── Save / Update / Verify / Approve ────────────────────────────────────

  onSave(): void {
    if (!this.validateBeforeSave()) return;
    const payload = this.buildPayload(false);
    if (!payload) return;
    this.isLoading = true;
    this.http.post<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/AddSubContractorWorkQty`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'BOQ bill saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([`/${this.fromPage}`]),
              autoHideDuration: 2000,
              autoRedirectUrl: `/${this.fromPage}`,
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
    if (!this.validateBeforeSave()) return;
    if (!this.updateId) { this.showAlert('Update ID is missing.'); return; }
    const payload = this.buildPayload(true);
    if (!payload) return;
    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/UpdateSubContractorWorkQty?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'BOQ bill updated successfully!',
              ctaText: 'Go Back',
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
    if (!this.validateBeforeSave()) return;
    const payload = this.buildPayload(true);
    if (!payload) return;
    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/UpdateSubContractorWorkQty?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'BOQ bill verified successfully!',
              ctaText: 'Go Back',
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
    if (!this.validateBeforeSave()) return;
    const payload = this.buildPayload(true);
    if (!payload) return;
    this.isLoading = true;
    this.http.put<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/UpdateSubContractorWorkQty?id=${this.updateId}`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'BOQ bill approved successfully!',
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

  // ─── Tab Navigation ───────────────────────────────────────────────────────

  selectTab(index: number): void {
    this.activeTab = index;
  }

  goToNextTab(): void {
    if (this.activeTab === 0) {
      if (!this.isSubmitted && this.tableRows.length === 0) {
        this.showAlert('Please click Submit to load BOQ data before proceeding.');
        return;
      }
      if (this.tableRows.length === 0) {
        this.showAlert('No BOQ rows loaded. Please submit with valid header fields.');
        return;
      }
    }
    if (this.activeTab < this.tabs.length - 1) this.activeTab++;
  }

  goToPreviousTab(): void {
    if (this.activeTab > 0) this.activeTab--;
  }

  // ─── Clear ────────────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const entryNo = this.billForm.get('entryNo')?.value;
    this.billForm.reset({
      entryNo,
      entryDate: this.getCurrentDate(),
      entryType: 'BOQ',
      projectName: '',
      siteName: '',
      subContractorName: '',
      billNo: '',
      paymentWkDate: this.getCurrentDate(),
      dateFrom: this.getCurrentDate(),
      dateTo: this.getCurrentDate(),
      workOrderNo: '',
      materialDebitAmt: '0.00',
      materialDebitRemarks: '',
      creditAmt: '0.00',
      creditRemarks: '',
      debitAmt: '0.00',
      debitRemarks: '',
      toBeDeductionAdvance: '0.00',
      advanceDeductionAmt: '0.00',
      roundOff: '0.00',
      billAmt: '0.00',
      netBillAmt: '0.00',
      finalBillAmt: '0.00',
      netPayAmt: '0.00',
      remarks: '',
      preparedBy: this.authService.getEmployeeName(),
    });

    this.tableRows = [];
    this.isHeaderLocked = false;
    this.isSubmitted = false;
    this.showClearConfirm = false;
    this.updateId = null;
    this.activeTab = 0;
    this.selectedProjectId = 0;
    this.selectedSiteId = 0;
    this.selectedSubContractorId = 0;
    this.selectedWorkOrderId = 0;
    this.toBeDeductionAdvanceCeiling = 0;
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.workOrderOptions = [];
    this.editDetIds = [];
    this.editAddLessIds = [];

    const toEnable = ['projectName', 'siteName', 'subContractorName', 'workOrderNo', 'dateFrom', 'dateTo'];
    toEnable.forEach(f => this.billForm.get(f)?.enable());
    this.billForm.get('advanceDeductionAmt')?.disable();

    this.rebuildAddLessGroup();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.billForm.markAsPristine();
    this.billForm.markAsUntouched();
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

  onExit(): void { this.router.navigate([`/${this.fromPage}`]); }

  // ─── Utility ─────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  formatIndian(value: number): string {
    if (value === null || value === undefined || isNaN(value)) return '0.00';
    const isNeg = value < 0;
    const abs = Math.abs(value);
    const [intPart, decPart] = abs.toFixed(2).split('.');
    const last3 = intPart.slice(-3);
    const other = intPart.slice(0, -3);
    const formatted = other.length > 0
      ? other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3
      : last3;
    return (isNeg ? '-' : '') + formatted + '.' + decPart;
  }

  get isRoundOffDisabled(): boolean {
    return this.isViewMode;
  }

  get totalBillAmt(): number {
    return this.tableRows.reduce((s, r) => s + r.amount, 0);
  }
}
