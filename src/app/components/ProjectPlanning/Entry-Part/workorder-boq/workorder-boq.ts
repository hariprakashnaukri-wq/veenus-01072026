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
import { WorkorderBoqTermsConditions } from "../../../../shared/form/modal/workorder-boq-terms-conditions/workorder-boq-terms-conditions";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface BOQTableRow {
  id: number;
  rowId: number;
  boqCode: string;
  itemDescription: string;
  unit: string;
  boqBalQty: number;
  boqLabRate: number;
  qty: number;
  rate: number;
  amount: number;
  remarks: string;
  selected: boolean;
  // source ids for payload
  headId: number;
  boqItemId: number;    // subItemId  (level 2)
  level3ItemId: number; // level 3 id (0 if level 2 item)
}

interface ModalItem {
  boqItemId: number;
  boqCode: string;
  itemDescription: string;
  unit: string;
  labRate: number;
  balanceQty: number;
  selected: boolean;
  level: 2 | 3;
  parentId?: number;
  hasChildren?: boolean;
  alreadyAdded?: boolean;
}

let rowCounter = 1;

@Component({
  selector: 'app-work-order-boq-entry',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    WorkorderBoqTermsConditions
  ],
  templateUrl: './workorder-boq.html',
})
export class WorkorderBoq implements OnInit {

  workOrderForm!: FormGroup;
  activeTab = 0;
  isViewMode = false;
  isEditMode = false;
  isVerifyMode = false;
  isApproveMode = false;
  tableInputsDisabled = false;
  private fromPage = 'workorder-boq-list'; // default


  private updateId: number | null = null;
  private _roundOffValue: number = 0;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Work Order Creation – BOQ',
    redirectURL: '/workorder-boq-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  headNameOptions: { value: string; label: string }[] = [];
  preparedByOptions: { value: string; label: string }[] = [];


  private editCreatedBy = 0;
  private editCreatedDt = '';
  private editVerifyBy = 0;
  private editVerifyStatus = 'N';
  private editVerifyDt: string | null = null;
  private editApprovedBy = 0;
  private editApproveStatus = 'N';
  private editApproveDt: string | null = null;
  private editWorkStatus = 'N';
  private editMailStatus = 'N';
  private editDownloadStatus = 'N';

  statusOptions: { value: string; label: string }[] = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'INACTIVE', label: 'Inactive' },
  ];

  private originalProjects: { id: number; projectName: string }[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];
  private originalHeads: { headId: number; headItemName: string }[] = [];
  private selectedHeadId = 0;
  showTermsManagementModal: boolean = false;

  // ─── Terms & Conditions ─────────────────────────────────────────────────────
  showTermsModal = false;
  termsLoading = false;
  termsError = '';
  allTerms: any[] = [];
  filteredTerms: any[] = [];
  termsSearchText = '';
  selectAllTermsChecked = false;
  selectedTerms: any[] = [];           // ← selected terms for this work order
  termsLoaded = false;

  // ─── BOQ Table ─────────────────────────────────────────────────────────────
  boqRows: BOQTableRow[] = [];

  // ─── Add/Less ──────────────────────────────────────────────────────────────
  addLessItems: {
    addLessId: number;
    linkId: number;
    name: string;
    type: '+' | '-';
    controlName: string;
    percent: number;
    displayValue: string;
  }[] = [];

  // ─── Modal ─────────────────────────────────────────────────────────────────
  showModal = false;
  modalItems: ModalItem[] = [];
  modalSearchText = '';
  modalLoading = false;

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  boqRowErrors = new Set<number>();
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();

  // ─── Computed getters ──────────────────────────────────────────────────────

  get workOrderAmt(): number {
    return parseFloat(this.boqRows.reduce((s, r) => s + r.amount, 0).toFixed(2));
  }

  get addLessTotal(): number {
    return this.addLessItems.reduce((sum, item) => {
      const amt = (this.workOrderAmt * item.percent) / 100;
      return item.type === '+' ? sum + amt : sum - amt;
    }, 0);
  }

  get roundOff(): number {
    return this._roundOffValue;
  }

  set roundOff(value: number) {
    this._roundOffValue = value;
  }


  // ─── Round Off Handlers ─────────────────────────────────────────────────────

  onRoundOffFocus(event: any): void {
    const input = event.target as HTMLInputElement;

    if (Math.abs(this.roundOff) < 0.01) {
      input.value = '';
    } else {
      input.value = this.roundOff.toString();
    }
    input.select();
  }

  onRoundOffInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.-]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (val.indexOf('-') > 0) val = val.replace(/-/g, '');

    input.value = val;
    const parsed = parseFloat(val) || 0;

    const net = this.workOrderAmt + this.addLessTotal + parsed;
    if (net <= 0) {
      input.value = '0';
      this.roundOff = 0;
      this.showAlert('Net Amount cannot be zero or negative.');
    } else {
      this.roundOff = parsed;
    }

    this.cdr.detectChanges();
  }

  onRoundOffBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = parseFloat(input.value) || 0;

    const base = this.workOrderAmt + this.addLessTotal;
    if (base + val <= 0) {
      this.showAlert('Net Amount cannot be zero or negative.');
      val = 0;
    }

    this.roundOff = val;
    input.value = val.toFixed(2);
    this.cdr.detectChanges();
  }


  openTermsManagementModal(): void {
    this.showTermsModal = false;

    console.log(' this.showTermsModal :', this.showTermsModal);
    setTimeout(() => {
      this.showTermsManagementModal = true;
      console.log('this.showTermsManagementModal :', this.showTermsManagementModal);
      this.cdr.detectChanges();
    }, 100);
  }

  onTermsManagementClosed(): void {
    this.showTermsManagementModal = false;
    this.termsLoaded = false;
    this.showTermsModal = true;
    this.loadAllTerms();
  }




  get netAmt(): number {
    const net = this.workOrderAmt + this.addLessTotal + this.roundOff;
    return parseFloat(Math.max(0, net).toFixed(2));   // Never allow negative net
  }

  getAddLessAmt(item: { type: '+' | '-'; percent: number }): number {
    const amt = (this.workOrderAmt * item.percent) / 100;
    return item.type === '+' ? amt : -amt;
  }

  get modalFilteredItems(): ModalItem[] {
    if (!this.modalSearchText.trim()) return this.modalItems;
    const q = this.modalSearchText.toLowerCase();

    const matchingL2Ids = new Set<number>();
    this.modalItems.forEach(i => {
      if (i.level === 3 && (i.itemDescription.toLowerCase().includes(q) || i.boqCode.toLowerCase().includes(q))) {
        if (i.parentId) matchingL2Ids.add(i.parentId);
      }
    });
    return this.modalItems.filter(i =>
      i.itemDescription.toLowerCase().includes(q) ||
      i.boqCode.toLowerCase().includes(q) ||
      (i.level === 2 && matchingL2Ids.has(i.boqItemId)) ||
      (i.level === 3 && matchingL2Ids.has(i.parentId ?? 0))
    );
  }


  constructor(
    private fb: FormBuilder,
    public cdr: ChangeDetectorRef,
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
    this.loadAddLess();

    this.preparedByOptions = [
      { value: this.authService.getEmployeeName(), label: this.authService.getEmployeeName() },
    ];

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;

      const id = Number(snap['id'] || params['id'] || state?.id || 0);
      const mode = (snap['mode'] || params['mode'] || state?.mode || '').toLowerCase().trim();

      // ← Read fromPage
      this.fromPage = snap['fromPage'] || params['fromPage'] || state?.fromPage || 'workorder-boq-list';

      this.isEditMode = mode === 'edit';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';
      this.isViewMode = mode === 'view' || mode === 'verify' || mode === 'approve';

      if ((this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) && id > 0) {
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
    const addLessGroup = this.addLessItems.reduce((g, item) => {
      g[item.controlName] = this.fb.control('0.00');
      return g;
    }, {} as any);

    this.workOrderForm = this.fb.group({
      workOrderNo: [{ value: '', disabled: true }],
      workOrderDate: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      status: ['', Validators.required],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: false }],
      headName: [''],
      addLess: this.fb.group(addLessGroup),
      termsCondition: [''],
      remarks: [''],
    });
  }


  // ─── Disable Fields ───────────────────────────────────────────────────────────

  private disableAllFields(): void {
    Object.keys(this.workOrderForm.controls).forEach((key) => {
      this.workOrderForm.get(key)?.disable({ emitEvent: false });
    });

    const addLessGroup = this.workOrderForm.get('addLess') as FormGroup;
    if (addLessGroup) {
      Object.keys(addLessGroup.controls).forEach((key) => {
        addLessGroup.get(key)?.disable({ emitEvent: false });
      });
    }

    this.tableInputsDisabled = true;

    this.cdr.detectChanges();
  }

  private disableForVerifyOrApprove(): void {

    ['projectName', 'siteName', 'subContractorName', 'headName', 'workOrderDate', 'status'].forEach(key => {
      this.workOrderForm.get(key)?.disable({ emitEvent: false });
    });

    this.workOrderForm.get('remarks')?.enable({ emitEvent: false });

    const addLessGroup = this.workOrderForm.get('addLess') as FormGroup;
    if (addLessGroup) {
      Object.keys(addLessGroup.controls).forEach((key) => {
        addLessGroup.get(key)?.enable({ emitEvent: false });
      });
    }

    this.tableInputsDisabled = false;

    this.cdr.detectChanges();
  }

  // ─── Auto Number ───────────────────────────────────────────────────────────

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

  // ─── API Loaders ───────────────────────────────────────────────────────────

  loadProjects(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    ).subscribe({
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

  loadAddLess(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAddLess`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result) && res.result.length > 0) {
          this.addLessItems = res.result.map((item: any) => ({

            addLessId: item.id,
            linkId: 0,              // ← initialize
            name: (item.addLessName || '').trim(),


            type: item.addLessType as '+' | '-',
            controlName: (item.addLessName || '').trim().toLowerCase().replace(/\s+/g, ''),
            percent: 0,
            displayValue: '0.00',
          }));

          // Rebuild addLess FormGroup with API items
          const addLessGroup = this.addLessItems.reduce((g, item) => {
            g[item.controlName] = this.fb.control('0.00');
            return g;
          }, {} as any);
          this.workOrderForm.setControl('addLess', this.fb.group(addLessGroup));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load AddLess:', err),
    });
  }


  loadSites(projectId: number, callback?: () => void): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    ).subscribe({
      next: (res) => {
        this.originalSites = res?.result || [];
        this.siteOptions = this.originalSites.map(s => ({ value: s.siteName, label: s.siteName }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load sites:', err); callback?.(); },
    });
  }



  loadSubContractors(projectId: number, callback?: () => void): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`
    ).subscribe({
      next: (res) => {
        this.originalSubContractors = (res?.result || []).map((s: any) => ({
          id: s.id, subcontractorName: s.subcontractorName,
        }));
        this.subContractorOptions = this.originalSubContractors.map(s => ({
          value: s.subcontractorName, label: s.subcontractorName,
        }));
        this.cdr.detectChanges();
        callback?.();
      },
      error: (err) => { console.error('Failed to load subcontractors:', err); callback?.(); },
    });
  }

  loadHeadNames(): void {
    const f = this.workOrderForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName === f.projectName);
    const site = this.originalSites.find(s => s.siteName === f.siteName);
    if (!project || !site) return;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetHeadItemName?projId=${project.id}&siteId=${site.id}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalHeads = res.result;
          this.headNameOptions = res.result.map((h: any) => ({
            value: String(h.headId),
            label: h.headItemName,
          }));
        } else {
          this.originalHeads = [];
          this.headNameOptions = [];
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load head names:', err),
    });
  }

  // ─── Change Handlers ───────────────────────────────────────────────────────

  onProjectChange(projectName: string): void {
    this.clearFieldError('projectName');
    this.workOrderForm.patchValue({ siteName: '', subContractorName: '', headName: '' });
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.headNameOptions = [];
    this.originalSites = [];
    this.originalSubContractors = [];
    this.originalHeads = [];
    this.boqRows = [];  // ← already here ✓
    this.selectedHeadId = 0;

    const project = this.originalProjects.find(p => p.projectName === projectName);
    if (!project) return;
    this.loadSites(project.id);
    this.loadSubContractors(project.id);
  }

  onSiteChange(siteName: string): void {
    this.clearFieldError('siteName');
    this.workOrderForm.patchValue({ headName: '' });
    this.headNameOptions = [];
    this.originalHeads = [];
    this.boqRows = [];        // ← add this
    this.selectedHeadId = 0;  // ← add this
    this.loadHeadNames();
  }


  onSubcontractorChange(): void {
    this.clearFieldError('subContractorName');
  }

  onHeadNameChange(headId: string): void {
    this.selectedHeadId = Number(headId);
    this.boqRows = [];        // ← add this
    this.cdr.detectChanges();
  }



  // ─── Show Modal ────────────────────────────────────────────────────────────

  onShowModal(): void {
    if (!this.selectedHeadId) {
      this.showAlert('Please select a Head Name first.');
      return;
    }

    const f = this.workOrderForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName === f.projectName);
    const site = this.originalSites.find(s => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find(s => s.subcontractorName === f.subContractorName);

    if (!project || !site || !sub) {
      this.showAlert('Please select Project, Site, and Sub-Contractor first.');
      return;
    }

    this.modalLoading = true;
    this.modalItems = [];
    this.modalSearchText = '';

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetL2L3Item?HeadItemId=${this.selectedHeadId}`
    ).subscribe({
      next: (res) => {
        this.modalLoading = false;
        if (res?.success && Array.isArray(res.message) && res.message.length > 0) {
          this.showModal = true;
          const flat: ModalItem[] = [];

          res.message.forEach((l2: any) => {
            const hasChildren = Array.isArray(l2.measureLevel3ItemS) && l2.measureLevel3ItemS.length > 0;

            // L2 is always a parent — never selectable
            flat.push({
              boqItemId: l2.id || 0,
              boqCode: String(l2.subSeqNo || ''),
              itemDescription: l2.subItem?.trim() || '',
              unit: l2.scaleName?.trim() || '',
              labRate: Number(l2.labourrate || l2.rate || 0),
              balanceQty: Number(l2.qty || 0),
              selected: false,
              level: 2,
              hasChildren,
            });

            if (Array.isArray(l2.measureLevel3ItemS)) {
              l2.measureLevel3ItemS.forEach((l3: any) => {
                flat.push({
                  boqItemId: l3.id || 0,
                  boqCode: l3.seqNo?.trim() || '',
                  itemDescription: l3.level3Item?.trim() || '',
                  unit: l3.scaleName?.trim() || '',
                  labRate: Number(l3.labourrate || l3.rate || 0),
                  balanceQty: Number(l3.qty || 0),
                  selected: false,
                  level: 3,
                  parentId: l2.id,
                  hasChildren: false,
                });
              });
            }
          });

          // Mark already-added items
          const existingKeys = new Set(this.boqRows.map(r =>
            r.level3ItemId > 0 ? r.level3ItemId : r.boqItemId
          ));
          flat.forEach(item => {
            item.alreadyAdded = existingKeys.has(item.boqItemId);
          });

          this.modalItems = flat;
        } else {
          this.modalItems = [];
          this.showModal = false;
          const msg = typeof res?.message === 'string' && res.message
            ? res.message
            : 'No BOQ items found for the selected Head Name.';
          this.showAlert(msg);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.modalLoading = false;
        console.error('Failed to load BOQ items:', err);
        this.showAlert('Failed to load BOQ items. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  toggleAllModal(checked: boolean): void {
    this.modalFilteredItems
      .filter(i => i.level === 3 && !i.alreadyAdded)
      .forEach(i => i.selected = checked);
    this.cdr.detectChanges();
  }

  get allModalSelected(): boolean {
    const selectable = this.modalFilteredItems.filter(i => i.level === 3 && !i.alreadyAdded);
    return selectable.length > 0 && selectable.every(i => i.selected);
  }

  get modalSelectedCount(): number {
    return this.modalItems.filter(i => i.level === 3 && i.selected && !i.alreadyAdded).length;
  }



  onModalAdd(): void {
    const selected = this.modalItems.filter(i => i.selected && !i.alreadyAdded);
    if (selected.length === 0) {
      this.showAlert('Please select at least one item.');
      return;
    }

    const selectedL3ParentIds = new Set(
      selected.filter(i => i.level === 3).map(i => i.parentId ?? 0)
    );

    const existingKeys = new Set(this.boqRows.map(r =>
      r.level3ItemId > 0 ? r.level3ItemId : r.boqItemId
    ));

    selected.forEach(item => {
      if (item.level === 2 && selectedL3ParentIds.has(item.boqItemId)) return;

      const uniqueKey = item.boqItemId;
      if (!existingKeys.has(uniqueKey)) {
        const subItemId = item.level === 3 ? (item.parentId ?? 0) : item.boqItemId;
        const level3ItemId = item.level === 3 ? item.boqItemId : 0;
        this.boqRows.push({
          id: rowCounter++,
          rowId: 0,
          boqCode: item.boqCode,
          itemDescription: item.itemDescription,
          unit: item.unit,
          boqBalQty: item.balanceQty,
          boqLabRate: item.labRate,
          qty: 0,
          rate: 0,
          amount: 0,
          remarks: '',
          selected: false,
          headId: this.selectedHeadId,
          boqItemId: subItemId,
          level3ItemId,
        });
      }
    });

    this.showModal = false;
    this.cdr.detectChanges();
  }

  closeModal(): void {
    this.showModal = false;
    this.cdr.detectChanges();
  }

  // ─── BOQ Table ─────────────────────────────────────────────────────────────

  onQtyFocus(row: BOQTableRow, event: any): void {
    const input = event.target as HTMLInputElement;
    if (row.qty === 0) input.value = '';
    else input.value = row.qty.toString();
    input.select();
  }

  onRateFocus(row: BOQTableRow, event: any): void {
    const input = event.target as HTMLInputElement;
    if (row.rate === 0) input.value = '';
    else input.value = row.rate.toString();
    input.select();
  }

  onQtyChange(row: BOQTableRow, event: any): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value.replace(/[^0-9.]/g, '');
    const p = raw.split('.');
    let val = p.length > 2 ? p[0] + '.' + p.slice(1).join('') : raw;
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    row.qty = parseFloat(val) || 0;
    row.amount = parseFloat((row.qty * row.rate).toFixed(2));
    this.cdr.detectChanges();
  }

  onRateChange(row: BOQTableRow, event: any): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value.replace(/[^0-9.]/g, '');
    const p = raw.split('.');
    let val = p.length > 2 ? p[0] + '.' + p.slice(1).join('') : raw;
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    row.rate = parseFloat(val) || 0;
    row.amount = parseFloat((row.qty * row.rate).toFixed(2));
    this.cdr.detectChanges();
  }

  onQtyBlur(row: BOQTableRow, event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    row.qty = val;
    row.amount = parseFloat((row.qty * row.rate).toFixed(2));
    input.value = val.toFixed(2);
    if (row.qty > 0 && row.rate > 0) this.boqRowErrors.delete(row.id);
    this.cdr.detectChanges();
  }

  onRateBlur(row: BOQTableRow, event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    row.rate = val;
    row.amount = parseFloat((row.qty * row.rate).toFixed(2));
    input.value = val.toFixed(2);
    if (row.qty > 0 && row.rate > 0) this.boqRowErrors.delete(row.id);
    this.cdr.detectChanges();
  }

  removeRow(id: number): void {
    this.boqRows = this.boqRows.filter(r => r.id !== id);
    this.cdr.detectChanges();
  }

  removeSelectedRows(): void {
    this.boqRows = this.boqRows.filter(r => !r.selected);
    this.cdr.detectChanges();
  }

  get anyRowSelected(): boolean {
    return this.boqRows.some(r => r.selected);
  }

  get allBoqSelected(): boolean {
    return this.boqRows.length > 0 && this.boqRows.every(r => r.selected);
  }

  toggleAllBoqRows(checked: boolean): void {
    this.boqRows.forEach(r => r.selected = checked);
    this.cdr.detectChanges();
  }

  // ─── Add/Less ──────────────────────────────────────────────────────────────

  getAddLessControl(controlName: string): FormControl {
    return this.workOrderForm.get(`addLess.${controlName}`) as FormControl;
  }

  onAddLessFocus(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    if (parseFloat(item.displayValue) === 0) {
      input.value = '';
    }
    setTimeout(() => input.select(), 0);
  }

  onAddLessInput(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const p = val.split('.');
    if (p.length > 2) val = p[0] + '.' + p.slice(1).join('');
    if (p[1] && p[1].length > 2) val = p[0] + '.' + p[1].substring(0, 2);
    let num = parseFloat(val);
    if (isNaN(num)) num = 0;
    if (num > 100) {
      num = 100;
      val = '100';
      input.value = '100';
    }

    const prevPercent = item.percent;
    item.percent = num;
    const projectedNet = this.workOrderAmt + this.addLessTotal + this.roundOff;

    if (projectedNet <= 0) {
      item.percent = prevPercent;
      item.displayValue = prevPercent.toFixed(2);
      input.value = prevPercent.toFixed(2);
      this.getAddLessControl(item.controlName)?.setValue(prevPercent.toFixed(2), { emitEvent: false });
      this.showAlert('Net Amount cannot be zero or negative.');
    } else {
      item.displayValue = val;
      this.getAddLessControl(item.controlName)?.setValue(val, { emitEvent: false });
    }

    this.cdr.detectChanges();
  }

  onAddLessBlur(event: any, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    item.percent = val;
    item.displayValue = val.toFixed(2);
    input.value = val.toFixed(2);
    // Store as formatted string so the input always shows 0.00 not 0
    this.getAddLessControl(item.controlName)?.setValue(val.toFixed(2), { emitEvent: false });
    this.cdr.detectChanges();
  }

  // ─── Numeric helpers ───────────────────────────────────────────────────────

  blockNonNumeric(event: KeyboardEvent, allowDecimal = true): void {
    const input = event.target as HTMLInputElement;
    const allowed = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Home', 'End']);

    if (allowed.has(event.key) || event.ctrlKey || event.metaKey) return;

    // Allow minus only at the beginning
    if (event.key === '-' && input.selectionStart === 0 && !input.value.includes('-')) return;

    if (/^[0-9]$/.test(event.key)) return;

    if (allowDecimal && event.key === '.' && !input.value.includes('.')) return;

    event.preventDefault();
  }

  formatIndian(value: number): string {
    if (!value && value !== 0) return '0.00';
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
    // ── Stash audit fields for update payload ──────────────────────────────
    this.editCreatedBy = data.createdBy ?? 0;
    this.editCreatedDt = data.createdDt ?? '';
    this.editVerifyBy = data.verifyBy ?? 0;
    this.editVerifyStatus = data.verifyStatus ?? 'N';
    this.editVerifyDt = data.verifyDt ?? null;
    this.editApprovedBy = data.approvedBy ?? 0;
    this.editApproveStatus = data.approveStatus ?? 'N';
    this.editApproveDt = data.approveDt ?? null;
    this.editWorkStatus = data.workStatus ?? 'N';
    this.editMailStatus = data.mailStatus ?? 'N';
    this.editDownloadStatus = data.downloadStatus ?? 'N';

    const projectId = data.projectId ?? 0;
    const siteId = data.siteId ?? 0;

    // ── Patch flat fields immediately ─────────────────────────────────────
    this.roundOff = data.roundOff ?? 0;
    this.workOrderForm.patchValue({
      workOrderNo: data.workOrderNo || '',
      workOrderDate: data.entryDate ? data.entryDate.split('T')[0] : this.getCurrentDate(),
      projectName: data.projectName || '',
      status: data.active === 'Y' ? 'ACTIVE' : 'INACTIVE',
      preparedBy: data.createdName || '',
      termsCondition: data.termsCondition || '',
      remarks: data.remarks || '',
    });

    // ── Load Sites → then Sub-Contractors → then Heads → then BOQ rows ────
    this.loadSites(projectId, () => {
      this.workOrderForm.patchValue({ siteName: data.siteName || '' });

      this.loadSubContractors(projectId, () => {
        this.workOrderForm.patchValue({ subContractorName: data.subContractorName || '' });

        this.loadHeadNames();

        // Wait for heads to load then set headName & BOQ rows
        const waitForHeads = setInterval(() => {
          if (this.headNameOptions.length > 0) {
            clearInterval(waitForHeads);

            // Find matching head
            const firstRow = data.subcontractWorkOrderDetlink?.[0];
            const headItemId = firstRow?.headItemId ?? 0;
            const matchedHead = this.originalHeads.find(h => h.headId === headItemId);

            if (matchedHead) {
              this.selectedHeadId = matchedHead.headId;
              this.workOrderForm.patchValue({ headName: String(matchedHead.headId) });
            }

            // ── Populate BOQ rows ────────────────────────────────────────
            this.boqRows = (data.subcontractWorkOrderDetlink || []).map((r: any) => ({
              id: rowCounter++,
              rowId: r.id ?? 0,
              boqCode: r.boqCode || '',
              itemDescription: r.itemDescription || '',
              unit: r.unit || '',
              boqBalQty: r.qty ?? 0,
              boqLabRate: r.oldRate ?? 0,
              qty: r.qty ?? 0,
              rate: r.rate ?? 0,
              amount: r.amount ?? 0,
              remarks: r.workRemarks || '',
              selected: false,
              headId: r.headItemId ?? 0,
              boqItemId: r.subItemId ?? 0,
              level3ItemId: r.level3ItemId ?? 0,
            }));

            // ── Populate Add/Less ────────────────────────────────────────
            const addLessLinks: any[] = data.subcontractWorkOrderAddLessSetuplink || [];
            if (addLessLinks.length > 0) {
              addLessLinks.forEach(link => {
                const item = this.addLessItems.find(i => i.addLessId === link.addLessId);
                if (item) {
                  item.linkId = link.id ?? 0;
                  item.percent = link.percentValue ?? 0;
                  item.displayValue = (link.percentValue ?? 0).toFixed(2);
                  this.getAddLessControl(item.controlName)
                    ?.setValue(item.displayValue, { emitEvent: false });
                }
              });
            }

            // ── Populate Terms & Conditions ──────────────────────────────
            const rawTerms = data.termsCondition ?? data.termandCondition ?? '';
            if (rawTerms && rawTerms !== 'string' && rawTerms.trim() !== '') {
              const savedIds = rawTerms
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
                      .map((t: any) => ({
                        id: t.id,
                        termsAndCondition: t.termsAndCondition,
                      }));
                    this.cdr.detectChanges();
                  },
                  error: () => this.cdr.detectChanges()
                });
              }
            }

            // ── Apply disable logic AFTER everything is populated ────────
            if (this.isViewMode && !this.isVerifyMode && !this.isApproveMode) {
              this.disableAllFields();
            } else if (this.isVerifyMode || this.isApproveMode) {
              this.disableForVerifyOrApprove();
            } else if (this.isEditMode) {
              ['projectName', 'siteName', 'subContractorName'].forEach(key => {
                this.workOrderForm.get(key)?.disable({ emitEvent: false });
              });
            }

            this.cdr.detectChanges();
          }
        }, 100);
      });
    });
  }

  // ─── Save ──────────────────────────────────────────────────────────────────

  onSave(): void {
    if (!this.validateForm()) return;

    const f = this.workOrderForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName === f.projectName);
    const site = this.originalSites.find(s => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find(s => s.subcontractorName === f.subContractorName);

    const payload = {
      id: 0,
      workOrderNo: f.workOrderNo || '',
      entryDate: f.workOrderDate || this.getCurrentDate(),
      entryType: 'B',
      projectId: project?.id ?? 0,
      siteId: site?.id ?? 0,
      subContractorId: sub?.id ?? 0,
      roundOff: this.roundOff,
      workOrderAmount: this.workOrderAmt,
      netAmount: this.netAmt,
      remarks: f.remarks || '',
      termsCondition: this.selectedTerms.map((t: any) => t.id).join(',') || '',
      workStatus: 'N',
      mailStatus: 'N',
      downloadStatus: 'N',
      active: 'Y',
      createdBy: this.authService.getEmployeeId?.() || 0,
      createdDt: new Date().toISOString(),
      verifyBy: 0,
      verifyStatus: 'N',
      verifyDt: null,
      approvedBy: 0,
      approveStatus: 'N',
      approveDt: null,
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdName: f.preparedBy || '',
      verifyName: '',
      approveName: '',
      subcontractWorkOrderDetlink: this.boqRows.map(r => ({
        id: 0,
        subcontractWorkOrderMasId: 0,
        siteId: site?.id ?? 0,
        headItemId: r.headId,
        subItemId: r.boqItemId,
        level3ItemId: r.level3ItemId,
        boqCode: r.boqCode,
        itemDescription: r.itemDescription,
        qty: r.qty,
        unit: r.unit || '',
        rate: r.rate,
        oldRate: r.boqLabRate,
        amount: r.amount,
        workRemarks: r.remarks || '',
        workOrderStatus: true,
      })),
      subcontractWorkOrderAddLessSetuplink: this.addLessItems
        .filter(i => i.percent > 0)
        .map(i => ({
          id: 0,
          subcontractWorkOrderMasId: 0,
          workOrderNo: f.workOrderNo || '',
          addLessId: i.addLessId,
          percentValue: i.percent,
          amount: Math.abs(this.getAddLessAmt(i)),
        })),
    };

    console.log('Save Payload:', payload);
    this.isLoading = true;

    this.http.post<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/AddWorkOrder`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'Work Order saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/workorder-boq-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/workorder-boq-list',
            });
          });
        } else {
          this.showAlert(res?.message || 'Failed to save work order.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Save error:', err);
        this.showAlert('Failed to save work order. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  private buildUpdatePayload(): any {
    const f = this.workOrderForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName === f.projectName);
    const site = this.originalSites.find(s => s.siteName === f.siteName);
    const sub = this.originalSubContractors.find(s => s.subcontractorName === f.subContractorName);

    const base = {
      id: this.updateId ?? 0,
      workOrderNo: f.workOrderNo || '',
      entryDate: f.workOrderDate || this.getCurrentDate(),
      entryType: 'B',
      projectId: project?.id ?? 0,
      siteId: site?.id ?? 0,
      subContractorId: sub?.id ?? 0,
      roundOff: this.roundOff,
      workOrderAmount: this.workOrderAmt,
      netAmount: this.netAmt,
      remarks: f.remarks || '',
      termsCondition: this.selectedTerms.map((t: any) => t.id).join(',') || '',
      workStatus: this.editWorkStatus,
      mailStatus: this.editMailStatus,
      downloadStatus: this.editDownloadStatus,
      active: 'Y',
      createdBy: this.editCreatedBy,
      createdDt: this.editCreatedDt || new Date().toISOString(),
      verifyBy: this.editVerifyBy,
      verifyStatus: this.editVerifyStatus,
      verifyDt: this.editVerifyDt,
      approvedBy: this.editApprovedBy,
      approveStatus: this.editApproveStatus,
      approveDt: this.editApproveDt,
      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdName: f.preparedBy || '',
      verifyName: '',
      approveName: '',
      subcontractWorkOrderDetlink: this.boqRows.map(r => ({
        id: r.rowId,
        subcontractWorkOrderMasId: this.updateId ?? 0,
        siteId: site?.id ?? 0,
        headItemId: r.headId,
        subItemId: r.boqItemId,
        level3ItemId: r.level3ItemId,
        boqCode: r.boqCode,
        itemDescription: r.itemDescription,
        qty: r.qty,
        unit: r.unit || '',
        rate: r.rate,
        oldRate: r.boqLabRate,
        amount: r.amount,
        workRemarks: r.remarks || '',
        workOrderStatus: true,
      })),
      subcontractWorkOrderAddLessSetuplink: this.addLessItems
        .filter(i => i.percent > 0)
        .map(i => ({
          id: i.linkId,                         // ← was 0, now uses stored DB id
          subcontractWorkOrderMasId: this.updateId ?? 0,
          workOrderNo: f.workOrderNo || '',
          addLessId: i.addLessId,
          percentValue: i.percent,
          amount: Math.abs(this.getAddLessAmt(i)),
        })),
    };

    // Verify mode — stamp verify fields
    if (this.isVerifyMode) {
      base.verifyBy = this.authService.getEmployeeId?.() || 0;
      base.verifyStatus = 'Y';
      base.verifyDt = new Date().toISOString();
    }

    // Approve mode — stamp approve fields
    if (this.isApproveMode) {
      base.approvedBy = this.authService.getEmployeeId?.() || 0;
      base.approveStatus = 'Y';
      base.approveDt = new Date().toISOString();
    }

    return base;
  }

  onUpdate(): void {
    if (!this.validateForm()) return;
    if (!this.updateId) { this.showAlert('Update ID is missing.'); return; }

    const payload = this.buildUpdatePayload();
    this.isLoading = true;

    this.http.put<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateWorkOrder?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || 'Work Order updated successfully!',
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
        console.error('Update error:', err);
        this.showAlert('Failed to update work order. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }


  // ─── Terms & Conditions ─────────────────────────────────────────────────────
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

  closeTermsModal(): void {
    this.showTermsModal = false;
  }

  private validateTab0RequiredFieldsForTerms(): boolean {
    const f = this.workOrderForm.getRawValue();
    return !f.projectName || !f.siteName || !f.subContractorName;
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
      error: (err) => {
        this.termsLoading = false;
        this.termsError = 'Failed to load terms and conditions.';
        console.error(err);
        this.cdr.detectChanges();
      }
    });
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
      ...toAdd.map((t: any) => ({
        id: t.id,
        termsAndCondition: t.termsAndCondition,
      })),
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
  // ─── Validation ────────────────────────────────────────────────────────────

  private validateForm(): boolean {
    this.workOrderForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const f = this.workOrderForm.getRawValue();
    let valid = true;

    const required = [
      { key: 'projectName', label: '' },
      { key: 'siteName', label: '' },
      { key: 'subContractorName', label: '' },
      { key: 'status', label: '' },
    ];

    for (const field of required) {
      if (!f[field.key]) {
        this.fieldValidationErrors[field.key] = true;
        this.validationErrors[field.key] = `${field.label} is required`;
        valid = false;
      }
    }

    if (this.boqRows.length === 0) {
      this.showAlert('Please add at least one BOQ item row.');
      return false;
    }

    const incompleteRow = this.boqRows.find(r => r.qty <= 0 || r.rate <= 0);
    if (incompleteRow) {
      this.activeTab = 0;
      this.boqRowErrors = new Set(this.boqRows.filter(r => r.qty <= 0 || r.rate <= 0).map(r => r.id));
      this.cdr.detectChanges();
      this.showAlert('Please fill Qty and Rate for all BOQ rows.');
      return false;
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
    const woNo = this.workOrderForm.get('workOrderNo')?.value;
    this.workOrderForm.reset({
      workOrderNo: woNo,
      workOrderDate: this.getCurrentDate(),
      projectName: '',
      siteName: '',
      subContractorName: '',
      status: '',
      preparedBy: this.authService.getEmployeeName(),
      headName: '',
      termsCondition: '',
      remarks: '',
    });

    this.activeTab = 0;
    this.boqRows = [];
    this.siteOptions = [];

    this.subContractorOptions = [];
    this.headNameOptions = [];
    this.originalSites = [];
    this.originalSubContractors = [];
    this.originalHeads = [];
    this.selectedHeadId = 0;
    this.showClearConfirm = false;

    this.addLessItems.forEach(i => { i.percent = 0; i.displayValue = '0.00'; });
    const addLessGroup = this.addLessItems.reduce((g, item) => {
      g[item.controlName] = this.fb.control('0.00');
      return g;
    }, {} as any);
    this.workOrderForm.setControl('addLess', this.fb.group(addLessGroup));
    this.loadAddLess();

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.workOrderForm.markAsPristine();
    this.workOrderForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  // ─── Alert ─────────────────────────────────────────────────────────────────

  showAlert(msg: string): void {
    this.ngZone.run(() => { this.alertModalMessage = msg; this.showAlertModal = true; this.cdr.detectChanges(); });
  }
  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; this.cdr.detectChanges(); }

  onExit(): void {
    this.router.navigate([`/${this.fromPage}`]);
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
