import {
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { DailyWorkDoneNewService } from './daily-work-done-new.service';
import {
  BoqDetail,
  DwmModalItem,
  LabourAttendanceRow,
  MaterialConsumedRow,
  MeasurementEntryRow,
} from './daily-work-done-new.interfaces';

@Component({
  selector: 'app-daily-work-done-new',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
  ],
  templateUrl: './daily-work-done-new.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class DailyWorkDoneNewComponent implements OnInit {
  isEditMode = false;
  isViewMode = false;
  isApproveMode = false;
  isApproving = false;
  isRevertMode = false;
  isReverting = false;
  updateId: number | null = null;
  private approvalBackUrl = '/daily-work-done-approval-list';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Daily Work Done New',
    redirectURL: '/daily-work-done-new-list',
    rightButtonText: 'List',
    listRoute: '/daily-work-done-new-list',
    hideCTA: true,
    width: 'md',
  };

  // Alert / confirm
  showAlertModal = false;
  alertModalMessage = '';
  showClearConfirm = false;

  // Header form fields
  orderNo = '';
  entryDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();
  projectId = '';
  projectName_ = '';
  siteId = '';
  siteName_ = '';
  type = '';
  subContractorId = '';
  subContractorName_ = '';
  headItemId = '';
  headItemName_ = '';
  preparedBy = '';
  netAmount = 0;
  remarks = '';
  activeTab: 'work-details' | 'labour-materials' | 'measurements' = 'work-details';
  isSaving = false;
  isUpdating = false;

  // Dropdown options
  projectOptions: SelectOption[] = [];
  siteOptions: SelectOption[] = [];
  subContractorOptions: SelectOption[] = [];
  headItemOptions: SelectOption[] = [];
  typeOptions: SelectOption[] = [
    { value: 'N', label: 'NMR' },
    { value: 'B', label: 'RATE' },
  ];
  materialOptions: SelectOption[] = [];

  projectsLoading = false;
  sitesLoading = false;
  subContractorsLoading = false;
  headItemsLoading = false;
  materialsLoading = false;

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // BOQ Details (selected item)
  boqDetail: BoqDetail = this.emptyBoqDetail();

  // BOQ Modal
  showBoqModal = false;
  boqModalItems: DwmModalItem[] = [];
  boqModalLoading = false;
  boqModalSearchText = '';

  // Material consumed input row
  materialInputId = '';
  materialInputName = '';
  materialInputQty = '';
  materialInputScaleId = 0;
  materialInputScaleName = '';

  // Measurement entry input row
  measInputDesc = '';
  measDescError = false;
  measInputNo = '0';
  measInputL = '0';
  measInputB = '0';
  measInputD = '0';

  // Tables
  labourRows: LabourAttendanceRow[] = [];
  materialRows: MaterialConsumedRow[] = [];
  measurementRows: MeasurementEntryRow[] = [];

  // Original materials for UOM lookup
  private originalMaterials: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private service: DailyWorkDoneNewService,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.preparedBy = this.authService.getEmployeeName() || '';
    this.loadProjects();

    this.route.queryParams.subscribe((params) => {
      if (params['fromPage']) {
        this.approvalBackUrl = `/${params['fromPage']}`;
      }
      if (params['id']) {
        const id = parseInt(params['id']);
        if (params['edit'] === '1') {
          this.isEditMode = true;
          this.updateId = id;
          this.loadEditData(id);
        } else if (params['mode'] === 'approve') {
          this.isApproveMode = true;
          this.containerConfig = { ...this.containerConfig, showRightButton: false };
          this.updateId = id;
          this.loadEditData(id);
        } else if (params['mode'] === 'revert') {
          this.isRevertMode = true;
          this.containerConfig = { ...this.containerConfig, showRightButton: false };
          this.updateId = id;
          this.loadEditData(id);
        } else if (params['view'] === '1') {
          this.isViewMode = true;
          this.loadEditData(id);
        }
      } else {
        this.generateOrderNo();
      }
    });
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  emptyBoqDetail(): BoqDetail {
    return {
      workMasDetId: 0,
      boqCode: '', description: '', unit: '', rate: 0,
      boqQty: 0, completedQty: 0, balQty: 0,
      measureHeadItemId: 0, measureSubItemId: 0, measureLevel3ItemId: 0, scaleId: 0,
    };
  }

  generateOrderNo(): void {
    this.service.getOrderAutoNumber().subscribe({
      next: (res: any) => {
        if (res?.success && res.entryAutoNo) {
          this.orderNo = res.entryAutoNo;
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => console.error('Error generating order number:', err),
    });
  }

  // ── Loaders ────────────────────────────────────────────────────────────────
  loadProjects(): void {
    this.projectsLoading = true;
    this.service.getProjects().subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.projectOptions = res.result.map((p: any) => ({
            value: p.id.toString(), label: (p.projectName || '').trim(),
          }));
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.projectsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadSites(projectId: string, restoreSiteId?: string): void {
    this.sitesLoading = true;
    this.siteOptions = [];
    if (!restoreSiteId) { this.siteId = ''; this.siteName_ = ''; this.resetHeadItems(); }
    this.service.getSitesByProject(projectId).subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.siteOptions = res.result.map((s: any) => ({
            value: s.id.toString(), label: (s.siteName || '').trim(),
          }));
          if (restoreSiteId) {
            this.siteId = restoreSiteId;
            const found = this.siteOptions.find((s) => s.value === restoreSiteId);
            this.siteName_ = found?.label || this.siteName_;
          }
        }
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadSubContractors(restoreId?: string): void {
    if (!this.projectId || !this.siteId || !this.type) return;
    this.subContractorOptions = [];
    if (!restoreId) {
      this.subContractorId = '';
      this.subContractorName_ = '';
      this.labourRows = [];
    }
    this.subContractorsLoading = true;
    this.cdr.detectChanges();
    this.service.getSubContractors(this.projectId, this.siteId, this.type).subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.subContractorOptions = res.result.map((s: any) => ({
            value: (s.subContractorId || s.subcontractorId || s.id).toString(),
            label: (s.subContractorName || s.subcontractName || s.name || '').trim(),
          }));
          if (restoreId) {
            this.subContractorId = restoreId;
            const found = this.subContractorOptions.find((s) => s.value === restoreId);
            this.subContractorName_ = found?.label || this.subContractorName_;
          }
        }
        this.subContractorsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.subContractorsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadHeadItems(siteId: string, restoreId?: string): void {
    this.headItemsLoading = true;
    this.headItemOptions = [];
    if (!restoreId) { this.headItemId = ''; this.headItemName_ = ''; }
    this.service.getHeadItems(siteId).subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.headItemOptions = res.result.map((h: any) => ({
            value: h.id.toString(), label: (h.headItemName || h.name || '').trim(),
          }));
          if (restoreId) {
            this.headItemId = restoreId;
            const found = this.headItemOptions.find((h) => h.value === restoreId);
            this.headItemName_ = found?.label || this.headItemName_;
          }
        }
        this.headItemsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.headItemsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadMaterials(level3ItemId: number): void {
    if (!this.projectId || !this.siteId || !level3ItemId) return;
    this.materialsLoading = true;
    this.service.getMaterials(this.projectId, this.siteId, level3ItemId).subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.originalMaterials = res.result;
          this.materialOptions = res.result.map((m: any) => ({
            value: (m.materialId || m.id)?.toString(),
            label: (m.materialName || '').trim(),
          }));
        }
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.materialsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadLabourData(subcontractorId: string): void {
    if (!subcontractorId) return;
    this.service.getLabourData(subcontractorId).subscribe({
      next: (res: any) => {
        if (res?.result) {
          const items: any[] = Array.isArray(res.result) ? res.result : [];
          this.labourRows = items.map((r: any, i: number) => ({
            sno: i + 1,
            labourId: r.labourId || 0,
            labCategoryId: r.labCategoryId || 0,
            categoryId: r.labCategoryId || 0,
            categoryName: (r.categoryName || '').trim(),
            nos: r.nos || 0,
            wages: r.wages || 0,
            hrs: 0,
            amt: r.nos * r.wages || 0,
            amount: r.amount || 0,
            otHrs: r.otHrs || 0,
            otAmount: r.otAmount || 0,
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => { this.cdr.detectChanges(); },
    });
  }

  loadCementData(level3ItemId: number): void {
    if (!this.projectId || !this.siteId || !level3ItemId) return;
    this.service.getCementLoad(this.projectId, this.siteId, level3ItemId).subscribe({
      next: (res: any) => {
        if (res?.result) {
          const items: any[] = Array.isArray(res.result) ? res.result : [];
          this.materialRows = items.map((m: any, i: number) => ({
            sno: i + 1,
            materialId: m.materialId || 0,
            scaleId: m.scaleId || m.unitId || 0,
            materialName: (m.materialName || '').trim(),
            scaleName: (m.scaleName || m.unitName || m.uom || '').trim(),
            qty: m.qty || 0,
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => { this.cdr.detectChanges(); },
    });
  }

  private resetHeadItems(): void {
    this.headItemId = '';
    this.headItemName_ = '';
    this.headItemOptions = [];
    this.boqDetail = this.emptyBoqDetail();
  }

  private clearDependentEntries(): void {
    this.boqDetail = this.emptyBoqDetail();
    this.labourRows = [];
    this.materialRows = [];
    this.measurementRows = [];
    this.measInputDesc = '';
    this.measInputNo = '0';
    this.measInputL = '0';
    this.measInputB = '0';
    this.measInputD = '0';
    this.measDescError = false;
    this.materialInputId = '';
    this.materialInputName = '';
    this.materialInputQty = '';
    this.materialInputScaleId = 0;
    this.materialInputScaleName = '';
  }

  // ── Field change handlers ──────────────────────────────────────────────────
  onProjectChange(value: string): void {
    this.projectId = value;
    const found = this.projectOptions.find((p) => p.value === value);
    this.projectName_ = found?.label || '';
    this.clearFieldError('projectName');
    this.clearDependentEntries();
    this.siteId = '';
    this.siteName_ = '';
    this.siteOptions = [];
    this.subContractorId = '';
    this.subContractorName_ = '';
    this.subContractorOptions = [];
    this.resetHeadItems();
    if (value) {
      this.loadSites(value);
      this.loadSubContractors();
    }
  }

  onSiteChange(value: string): void {
    this.siteId = value;
    const found = this.siteOptions.find((s) => s.value === value);
    this.siteName_ = found?.label || '';
    this.clearFieldError('siteName');
    this.clearDependentEntries();
    this.subContractorId = '';
    this.subContractorName_ = '';
    this.subContractorOptions = [];
    this.resetHeadItems();
    if (value) {
      this.loadHeadItems(value);
      this.loadSubContractors();
    }
  }

  onSubContractorChange(value: string): void {
    this.subContractorId = value;
    const found = this.subContractorOptions.find((s) => s.value === value);
    this.subContractorName_ = found?.label || '';
    this.clearFieldError('subContractorName');
    this.clearDependentEntries();
  }

  onTypeChange(value: string): void {
    this.type = value;
    this.clearFieldError('type');
    this.clearDependentEntries();
    this.loadSubContractors();
  }

  onHeadItemChange(value: string): void {
    this.headItemId = value;
    const found = this.headItemOptions.find((h) => h.value === value);
    this.headItemName_ = found?.label || '';
    this.clearFieldError('headItemId');
    this.clearDependentEntries();
  }

  // ── BOQ Modal ──────────────────────────────────────────────────────────────
  onShowClick(): void {
    if (!this.projectId || !this.siteId) {
      this.showAlert('Please select Project and Site first.');
      return;
    }
    if (!this.type) {
      this.showAlert('Please select a Type first.');
      return;
    }
    if (!this.subContractorId) {
      this.showAlert('Please select a Sub-Contractor first.');
      return;
    }
    if (!this.headItemId) {
      this.showAlert('Please select a Head Name first.');
      return;
    }
    this.openBoqModal();
  }

  openBoqModal(): void {
    this.showBoqModal = true;
    this.boqModalSearchText = '';
    this.boqModalItems = [];
    this.boqModalLoading = true;
    this.service.getDetLoad(this.projectId, this.siteId, this.subContractorId, this.headItemId, this.type).subscribe({
      next: (res: any) => {
        if (res?.result) {
          const items: any[] = Array.isArray(res.result) ? res.result : [];
          this.boqModalItems = items.map((item: any) => {
            const boqQty = item.Boqqty ?? item.boqQty ?? 0;
            const completedQty = item.WorkQty ?? item.workQty ?? item.completedQty ?? 0;
            return {
              workMasDetId: item.Workdetid || item.workMasDetId || 0,
              measureHeadItemId: item.headItemId || item.measureHeadItemId || 0,
              headItemName: (item.headItemName || '').trim(),
              measureSubItemId: item.SubItemId || item.measuresubItemId || item.measureSubItemId || 0,
              subItem: (item.subItem || '').trim(),
              seqno: item.boqCode || item.boqcode || item.seqno || '',
              itemCode: item.ItemCode || item.itemCode || item.boqcode || item.boqCode || '',
              level3ItemId: item.measureLevel3ItemId || item.level3ItemId || 0,
              level3Name: (item.level3Name || item.itemdesc || '').trim(),
              scaleName: item.ScaleName || item.scaleName || null,
              scaleId: item.Unit || item.unit || item.scaleId || 0,
              rate: item.rate || item.Rate || 0,
              boqQty,
              completedQty,
              balQty: item.balQty != null ? item.balQty : boqQty - completedQty,
              isLevel2: false,
            };
          });
        }
        this.boqModalLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.boqModalLoading = false; this.cdr.detectChanges(); },
    });
  }

  closeBoqModal(): void {
    this.showBoqModal = false;
    this.boqModalItems = [];
    this.boqModalSearchText = '';
  }

  selectBoqItem(item: DwmModalItem): void {
    if (item.isLevel2) return;
    this.boqDetail = {
      workMasDetId: item.workMasDetId || 0,
      boqCode: item.seqno,
      description: item.level3Name,
      unit: item.scaleName || '',
      rate: item.rate,
      boqQty: item.boqQty,
      completedQty: item.completedQty,
      balQty: item.balQty,
      measureHeadItemId: item.measureHeadItemId,
      measureSubItemId: item.measureSubItemId,
      measureLevel3ItemId: item.level3ItemId,
      scaleId: item.scaleId,
    };
    this.closeBoqModal();
    if (item.level3ItemId) {
      this.loadCementData(item.level3ItemId);
      this.loadMaterials(item.level3ItemId);
      this.loadLabourData(this.subContractorId);
    }
    this.calculateNetAmount();
    this.cdr.detectChanges();
  }

  get filteredBoqModalItems(): DwmModalItem[] {
    if (!this.boqModalSearchText.trim()) return this.boqModalItems;
    const s = this.boqModalSearchText.toLowerCase();
    return this.boqModalItems.filter((i) =>
      (i.level3Name + ' ' + i.seqno).toLowerCase().includes(s),
    );
  }

  // ── Labour Attendance ──────────────────────────────────────────────────────
  removeLabourRow(index: number): void {
    this.labourRows.splice(index, 1);
    this.labourRows.forEach((r, i) => (r.sno = i + 1));
    this.calculateNetAmount();
    this.cdr.detectChanges();
  }

  recalcLabourRow(row: LabourAttendanceRow): void {
    row.amt = parseFloat((row.nos * row.wages).toFixed(2));
    row.amount = parseFloat((row.amt * (row.hrs || 1)).toFixed(2));
    row.otAmount = parseFloat((row.otHrs * row.wages).toFixed(2));
    this.calculateNetAmount();
    this.cdr.detectChanges();
  }

  get labourTotal(): number {
    return parseFloat(this.labourRows.reduce((sum, r) => sum + (r.amount || 0), 0).toFixed(3));
  }

  // ── Material Consumed ──────────────────────────────────────────────────────
  onMaterialInputChange(value: string): void {
    this.materialInputId = value;
    const mat = this.originalMaterials.find(
      (m) => (m.materialId?.toString() || m.id?.toString()) === value,
    );
    if (mat) {
      this.materialInputName = mat.materialName;
      this.materialInputScaleId = mat.scaleId || mat.unitId || 0;
      this.materialInputScaleName = (mat.scaleName || mat.unitName || '').trim();
    }
  }

  addMaterialRow(): void {
    if (!this.materialInputId) {
      this.showAlert('Please select a material.');
      return;
    }
    const qty = parseFloat(this.materialInputQty) || 0;
    if (qty <= 0) {
      this.showAlert('Please enter a valid quantity.');
      return;
    }
    const duplicate = this.materialRows.some((r) => r.materialId === parseInt(this.materialInputId));
    if (duplicate) {
      this.showAlert('Material already added.');
      return;
    }
    this.materialRows.push({
      sno: this.materialRows.length + 1,
      materialId: parseInt(this.materialInputId),
      scaleId: this.materialInputScaleId,
      materialName: this.materialInputName,
      scaleName: this.materialInputScaleName,
      qty,
    });
    this.materialInputId = '';
    this.materialInputName = '';
    this.materialInputQty = '';
    this.materialInputScaleId = 0;
    this.materialInputScaleName = '';
    this.cdr.detectChanges();
  }

  removeMaterialRow(index: number): void {
    this.materialRows.splice(index, 1);
    this.materialRows.forEach((r, i) => (r.sno = i + 1));
    this.cdr.detectChanges();
  }

  // ── Measurement Entries ────────────────────────────────────────────────────
  get measInputQty(): number {
    const no = parseFloat(this.measInputNo) || 0;
    const l = parseFloat(this.measInputL) || 0;
    const b = parseFloat(this.measInputB) || 0;
    const d = parseFloat(this.measInputD) || 0;
    return parseFloat((no * l * b * d).toFixed(3));
  }

  get measQtyExceeded(): boolean {
    const balQty = this.boqDetail.balQty || 0;
    return balQty > 0 && (this.measInputQty + this.measurementTotal) > balQty;
  }

  addMeasurementRow(): void {
    const qty = this.measInputQty;
    const balQty = this.boqDetail.balQty || 0;

    if (balQty > 0 && (qty + this.measurementTotal) > balQty) {
      this.showAlert(
        `Total Qty (${(qty + this.measurementTotal).toFixed(3)}) cannot be greater than Bal Qty (${balQty.toFixed(3)}).`
      );
      return;
    }

    this.measurementRows.push({
      sno: this.measurementRows.length + 1,
      descriptionOfWork: this.measInputDesc,
      no: (parseFloat(this.measInputNo) || 0).toFixed(1),
      l: (parseFloat(this.measInputL) || 0).toFixed(2),
      b: (parseFloat(this.measInputB) || 0).toFixed(2),
      d: (parseFloat(this.measInputD) || 0).toFixed(2),
      qty,
    });
    this.measInputDesc = '';
    this.measInputNo = '0';
    this.measInputL = '0';
    this.measInputB = '0';
    this.measInputD = '0';
    this.calculateNetAmount();
    this.cdr.detectChanges();
  }

  removeMeasurementRow(index: number): void {
    this.measurementRows.splice(index, 1);
    this.measurementRows.forEach((r, i) => (r.sno = i + 1));
    this.calculateNetAmount();
    this.cdr.detectChanges();
  }

  onMeasBlur(event: FocusEvent, row: MeasurementEntryRow, field: 'no' | 'l' | 'b' | 'd', decimals: number): void {
    const input = event.target as HTMLInputElement;
    const num = parseFloat(input.value.trim());
    row[field] = isNaN(num) ? (0).toFixed(decimals) : num.toFixed(decimals);
    input.value = row[field];
  }

  recalcMeasRow(row: MeasurementEntryRow): void {
    const no = parseFloat(row.no) || 0;
    const l = parseFloat(row.l) || 0;
    const b = parseFloat(row.b) || 0;
    const d = parseFloat(row.d) || 0;
    row.qty = parseFloat((no * l * b * d).toFixed(3));
    this.calculateNetAmount();
    this.cdr.detectChanges();
  }

  get measurementTotal(): number {
    return parseFloat(this.measurementRows.reduce((sum, r) => sum + (r.qty || 0), 0).toFixed(3));
  }

  // ── Net Amount ─────────────────────────────────────────────────────────────
  calculateNetAmount(): void {
    const totalQty = this.measurementRows.reduce((s, r) => s + (r.qty || 0), 0);
    this.netAmount = parseFloat((totalQty * (this.boqDetail.rate || 0)).toFixed(2));
  }

  formatIndian(value: number): string {
    return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  }

  // ── Numeric input helpers ──────────────────────────────────────────────────
  blockNonNumeric(event: KeyboardEvent): void {
    const allowed = ['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', '.'];
    if (allowed.includes(event.key)) return;
    if (!/[0-9]/.test(event.key)) event.preventDefault();
  }

  onNumFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    if (parseFloat(input.value) === 0) input.value = '';
  }

  onMeasInputBlur(event: FocusEvent, field: 'measInputNo' | 'measInputL' | 'measInputB' | 'measInputD'): void {
    const input = event.target as HTMLInputElement;
    const num = parseFloat(input.value.trim());
    const val = isNaN(num) ? '0' : num.toString();
    this[field] = val;
    input.value = val;
  }

  onNumBlur(event: FocusEvent, decimals: number = 2): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    const num = parseFloat(val);
    input.value = isNaN(num) ? (0).toFixed(decimals) : num.toFixed(decimals);
  }

  // ── Validation ─────────────────────────────────────────────────────────────
  clearFieldError(field: string): void {
    delete this.fieldValidationErrors[field];
    delete this.validationErrors[field];
  }

  validate(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.measDescError = false;

    // Step 1: Required header fields → redirect to Work Details
    const required: { field: string; value: string; label: string }[] = [
      { field: 'projectName', value: this.projectId, label: 'Project Name' },
      { field: 'siteName', value: this.siteId, label: 'Site Name' },
      { field: 'type', value: this.type, label: 'Type' },
      { field: 'subContractorName', value: this.subContractorId, label: 'Sub-Contractor Name' },
      { field: 'headItemId', value: this.headItemId, label: 'Head Name' },
      { field: 'entryDate', value: this.entryDate, label: 'Entry Date' },
    ];

    let headerInvalid = false;
    required.forEach(({ field, value }) => {
      if (!value) {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        headerInvalid = true;
      }
    });

    if (headerInvalid) {
      this.activeTab = 'work-details';
      this.showAlert('Please fill all required fields before saving.');
      return false;
    }

    // Step 2: BOQ item must be selected → redirect to Work Details
    if (!this.boqDetail.boqCode) {
      this.activeTab = 'work-details';
      this.showAlert('Please select a BOQ item using the Show button.');
      return false;
    }

    // Step 3: At least one Measurement Entry → redirect to Measurements tab
    if (this.measurementRows.length === 0) {
      this.activeTab = 'measurements';
      this.measDescError = true;
      this.showAlert('Please add at least one Measurement Entry before saving.');
      return false;
    }

    return true;
  }

  // ── Save / Update ──────────────────────────────────────────────────────────
  onSave(): void {
    if (!this.validate()) return;
    this.isSaving = true;
    const payload = this.buildPayload(0);
    this.service.addDailyWorkDoneNew(payload).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        this.successModalService.show({
          message: res?.message || 'Daily Work Done saved successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/daily-work-done-new-list',
        });
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.isSaving = false;
        this.showAlert(error?.error?.message || 'Failed to save. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.validate() || !this.updateId) return;
    this.isUpdating = true;
    const payload = this.buildPayload(this.updateId);
    this.service.updateDailyWorkDoneNew(this.updateId, payload).subscribe({
      next: (res: any) => {
        this.isUpdating = false;
        this.successModalService.show({
          message: res?.message || 'Daily Work Done updated successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/daily-work-done-new-list',
        });
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.isUpdating = false;
        this.showAlert(error?.error?.message || 'Failed to update. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  buildPayload(id: number, forApprove = false): FormData {
    const fd = new FormData();
    fd.append('Id', id.toString());
    fd.append('WorkNo', this.orderNo);
    fd.append('WorkDate', this.entryDate);
    fd.append('EntryType', this.type);
    fd.append('ProjectId', this.projectId);
    fd.append('SiteId', this.siteId);
    fd.append('SubcontractorId', this.subContractorId);
    fd.append('HeadItemId', this.headItemId);
    fd.append('BoqCode', this.boqDetail.boqCode);
    fd.append('BoqDescription', this.boqDetail.description);
    fd.append('Unit', this.boqDetail.unit);
    fd.append('Rate', this.boqDetail.rate.toString());
    fd.append('BoqQty', this.boqDetail.boqQty.toString());
    fd.append('CompletedQty', this.boqDetail.completedQty.toString());
    fd.append('BalQty', this.boqDetail.balQty.toString());
    fd.append('MeasureHeadItemId', this.boqDetail.measureHeadItemId.toString());
    fd.append('MeasureSubItemId', this.boqDetail.measureSubItemId.toString());
    fd.append('MeasureLevel3ItemId', this.boqDetail.measureLevel3ItemId.toString());
    fd.append('ScaleId', this.boqDetail.scaleId.toString());
    fd.append('NetAmount', this.netAmount.toString());
    fd.append('Remarks', this.remarks || '-');
    fd.append('PreparedBy', this.preparedBy);
    fd.append('VerifyStatus', forApprove ? 'Y' : 'N');
    fd.append('ApproveStatus', forApprove ? 'Y' : 'N');

    const p0 = 'SubContractDailyWorkDets[0]';
    fd.append(`${p0}.Id`, '0');
    fd.append(`${p0}.SubContractDailyWorkMasId`, id.toString());
    fd.append(`${p0}.SubContarctWorkdetid`, this.boqDetail.workMasDetId.toString());
    fd.append(`${p0}.BoqCode`, this.boqDetail.boqCode);
    fd.append(`${p0}.ItemDescription`, this.boqDetail.description);
    fd.append(`${p0}.ScaleId`, this.boqDetail.scaleId.toString());
    fd.append(`${p0}.ScaleName`, this.boqDetail.unit);
    fd.append(`${p0}.HeadItemId`, this.headItemId);
    fd.append(`${p0}.SubItemId`, this.boqDetail.measureSubItemId.toString());
    fd.append(`${p0}.Level3ItemId`, this.boqDetail.measureLevel3ItemId.toString());
    fd.append(`${p0}.SiteId`, this.siteId);
    fd.append(`${p0}.SiteName`, this.siteName_);
    fd.append(`${p0}.Rate`, this.boqDetail.rate.toString());
    fd.append(`${p0}.Qty`, this.measurementTotal.toString());
    fd.append(`${p0}.Amount`, this.netAmount.toString());
    fd.append(`${p0}.WorkRemarks`, this.remarks || '-');
    fd.append(`${p0}.WorkType`, this.type);
    fd.append(`${p0}.BillStatus`, 'N');
    fd.append(`${p0}.Cement`, '0');
    fd.append(`${p0}.AvgLabRate`, '0');

    this.labourRows.forEach((row, i) => {
      const p = `SubcontractDailyWorkLabours[${i}]`;
      fd.append(`${p}.Id`, '0');
      fd.append(`${p}.SubContractDailyWorkMasId`, id.toString());
      fd.append(`${p}.SubContractorId`, row.labourId.toString());
      fd.append(`${p}.CategoryId`, row.labCategoryId.toString());
      fd.append(`${p}.Nos`, row.nos.toString());
      fd.append(`${p}.Wages`, row.wages.toString());
      fd.append(`${p}.Amount`, row.amount.toString());
      fd.append(`${p}.OtHrs`, row.hrs.toString());
      fd.append(`${p}.OtAmount`, row.otAmount.toString());
    });

    this.materialRows.forEach((row, i) => {
      const p = `SubcontractDailyWorkCements[${i}]`;
      fd.append(`${p}.Id`, '0');
      fd.append(`${p}.SubContractDailyWorkMasId`, id.toString());
      fd.append(`${p}.MaterialId`, row.materialId.toString());
      fd.append(`${p}.ScaleId`, row.scaleId.toString());
      fd.append(`${p}.MaterialName`, row.materialName);
      fd.append(`${p}.ScaleName`, row.scaleName);
      fd.append(`${p}.Qty`, row.qty.toString());
    });

    this.measurementRows.forEach((row, i) => {
      const p = `SubcontractDailyWorkMeasurements[${i}]`;
      fd.append(`${p}.Id`, '0');
      fd.append(`${p}.DescriptionWork`, row.descriptionOfWork);
      fd.append(`${p}.No`, row.no.toString());
      fd.append(`${p}.length`, row.l.toString());
      fd.append(`${p}.breadth`, row.b.toString( ));
      fd.append(`${p}.depth`, row.d.toString());
      fd.append(`${p}.Qty`, row.qty.toString());
    });

    return fd;
  }

  // ── Edit / View ────────────────────────────────────────────────────────────
  loadEditData(id: number): void {
    this.service.getDailyWorkDoneNewById(id).subscribe({
      next: (res: any) => {
        if (res?.result) {
          const m = res.result;
          const det = (m.subContractDailyWorkDets || [])[0] || null;

          this.orderNo = (m.workNo || '').trim();
          this.entryDate = m.workDate ? m.workDate.substring(0, 10) : this.getCurrentDate();
          this.type = m.entryType || '';
          this.projectId = m.projectId?.toString() || '';
          this.projectName_ = (m.projectName || '').trim();
          this.siteId = m.siteId?.toString() || '';
          this.siteName_ = (m.siteName || '').trim();
          this.subContractorId = m.subContractorId?.toString() || '';
          this.subContractorName_ = (m.subcontractorName || '').trim();
          this.headItemId = det?.headItemId?.toString() || '';
          this.headItemName_ = '';
          this.netAmount = det?.amount || m.totalAmount || 0;
          this.remarks = (m.remarks || '').trim();
          this.preparedBy = m.preparedBy || this.preparedBy;

          this.boqDetail = {
            workMasDetId: det?.subContarctWorkdetid || 0,
            boqCode: det?.boqCode || '',
            description: (det?.itemDescription || '').trim(),
            unit: (det?.scaleName || '').trim(),
            rate: det?.rate || 0,
            boqQty: 0,
            completedQty: 0,
            balQty: 0,
            measureHeadItemId: det?.headItemId || 0,
            measureSubItemId: det?.subItemId || 0,
            measureLevel3ItemId: det?.level3ItemId || 0,
            scaleId: det?.scaleId || 0,
          };

          this.service.getDPRDetByIdNew(id).subscribe({
            next: (detRes: any) => {
              const d = (detRes?.result || [])[0];
              if (d) {
                this.boqDetail = {
                  ...this.boqDetail,
                  boqCode: d.boqcode || this.boqDetail.boqCode,
                  rate: d.Rate || this.boqDetail.rate,
                  boqQty: d.Boqqty || 0,
                  completedQty: d.WorkQty || 0,
                  balQty: d.balQty || 0,
                  measureHeadItemId: d.measureheadItemId || this.boqDetail.measureHeadItemId,
                  measureSubItemId: d.measuresubItemId || this.boqDetail.measureSubItemId,
                  measureLevel3ItemId: d.measureLevel3ItemId || this.boqDetail.measureLevel3ItemId,
                  scaleId: d.unit || this.boqDetail.scaleId,
                };
                this.cdr.detectChanges();
              }
            },
          });

          if (this.projectId) this.loadSites(this.projectId, this.siteId || undefined);
          if (this.siteId) this.loadHeadItems(this.siteId, this.headItemId || undefined);
          if (this.projectId && this.siteId && this.type) {
            this.loadSubContractors(this.subContractorId || undefined);
          }
          if (this.boqDetail.measureLevel3ItemId) {
            this.loadMaterials(this.boqDetail.measureLevel3ItemId);
          }

          const labourData: any[] = m.subcontractDailyWorkLabours || [];
          this.labourRows = labourData.map((r: any, i: number) => ({
            sno: i + 1,
            labourId: r.subContractorId || 0,
            labCategoryId: r.categoryId || 0,
            categoryId: r.categoryId || 0,
            categoryName: (r.categoryName || '').trim(),
            nos: r.nos || 0,
            wages: r.wages || 0,
            hrs: r.otHrs || 0,
            amt: parseFloat(((r.nos || 0) * (r.wages || 0)).toFixed(2)),
            amount: r.amount || 0,
            otHrs: r.otHrs || 0,
            otAmount: r.otAmount || 0,
          }));

          const cementData: any[] = m.subcontractDailyWorkCements || [];
          this.materialRows = cementData.map((r: any, i: number) => ({
            sno: i + 1,
            materialId: r.materialId || 0,
            scaleId: r.scaleId || 0,
            materialName: (r.materialName || '').trim(),
            scaleName: (r.scaleName || '').trim(),
            qty: r.qty || 0,
          }));

          const measData: any[] = m.subcontractDailyWorkMeasurements || [];
          this.measurementRows = measData.map((r: any, i: number) => ({
            sno: i + 1,
            descriptionOfWork: (r.descriptionWork || r.descriptionOfWork || '').trim(),
            no: (r.no || 0).toFixed(1),
            l: (r.length || r.l || 0).toFixed(2),
            b: (r.breadth || r.b || 0).toFixed(2),
            d: (r.depth || r.d || 0).toFixed(2),
            qty: r.qty || 0,
          }));

          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.showAlert('Failed to load data.');
        this.cdr.detectChanges();
      },
    });
  }

  // ── Clear ──────────────────────────────────────────────────────────────────
  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.resetForm();
    this.generateOrderNo();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  resetForm(): void {
    this.orderNo = '';
    this.entryDate = this.getCurrentDate();
    this.projectId = ''; this.projectName_ = '';
    this.siteId = ''; this.siteName_ = ''; this.siteOptions = [];
    this.type = '';
    this.subContractorId = ''; this.subContractorName_ = ''; this.subContractorOptions = [];
    this.headItemId = ''; this.headItemName_ = ''; this.headItemOptions = [];
    this.boqDetail = this.emptyBoqDetail();
    this.labourRows = [];
    this.materialRows = [];
    this.measurementRows = [];
    this.materialOptions = [];
    this.originalMaterials = [];
    this.netAmount = 0;
    this.remarks = '';
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }

  onCancel(): void { this.router.navigate(['/daily-work-done-new-list']); }

  onBackFromApprove(): void { this.router.navigate([this.approvalBackUrl]); }

  onBackFromRevert(): void { this.router.navigate([this.approvalBackUrl]); }

  onRevert(): void {
    if (!this.updateId) return;
    this.isReverting = true;
    this.cdr.detectChanges();
    this.service.revertDPRApproval(this.updateId).subscribe({
      next: (res: any) => {
        this.isReverting = false;
        this.successModalService.show({
          message: res?.message || 'Approval reverted successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/daily-work-done-approval-list',
        });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isReverting = false;
        this.showAlert(err?.error?.message || 'Failed to revert. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onApprove(): void {
    if (!this.updateId) return;
    this.isApproving = true;
    this.cdr.detectChanges();
    const payload = this.buildPayload(this.updateId, true);
    this.service.updateDailyWorkDoneNew(this.updateId, payload).subscribe({
      next: (res: any) => {
        this.isApproving = false;
        this.successModalService.show({
          message: res?.message || 'DPR approved successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/daily-work-done-approval-list',
        });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isApproving = false;
        this.showAlert(err?.error?.message || 'Failed to approve. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onRemarksChange(value: string): void {
    this.remarks = value.replace(/(^|\s)\S/g, (char) => char.toUpperCase());
  }

  // ── Alert ──────────────────────────────────────────────────────────────────
  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }
}
