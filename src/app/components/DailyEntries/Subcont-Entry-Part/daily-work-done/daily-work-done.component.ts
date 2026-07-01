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
import { DailyWorkDoneService } from './daily-work-done.service';
import { DailyWorkDoneTableRow } from './daily-work-done.interfaces';
import { PaginationService, PaginationState } from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';

@Component({
  selector: 'app-daily-work-done',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
    PaginationComponent,
  ],
  templateUrl: './daily-work-done.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class DailyWorkDoneComponent implements OnInit {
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
    breadcrumbSuffix: 'Daily Work Done',
    redirectURL: '/daily-work-done-list',
    rightButtonText: 'List',
    listRoute: '/daily-work-done-list',
    hideCTA: true,
  };

  showAlertModal = false;
  alertModalMessage = '';
  showClearConfirm = false;

  // Form fields
  entryNo = '';
  entryDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();
  projectId = '';
  projectName_ = '';
  siteId = '';
  siteName_ = '';
  subContractorId = '';
  subContractorName_ = '';
  entryType = 'B';
  refNo = '';
  remarks = '';
  preparedBy = '';
  isSaving = false;
  isUpdating = false;

  // Dropdown options
  projectOptions: SelectOption[] = [];
  siteOptions: SelectOption[] = [];
  subContractorOptions: SelectOption[] = [];
  entryTypeOptions: SelectOption[] = [
    { value: 'B', label: 'BOQ' },
  ];

  projectsLoading = false;
  sitesLoading = false;
  subContractorsLoading = false;
  dprLoading = false;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  tableRows: DailyWorkDoneTableRow[] = [];
  paginatedRows: DailyWorkDoneTableRow[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private service: DailyWorkDoneService,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private paginationService: PaginationService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.preparedBy = this.authService.getEmployeeName() || '';
    this.paginationService.initialize(0, 10);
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
        this.generateEntryNo();
      }
    });
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  onPaginationChange(_state: PaginationState): void {
    this.paginatedRows = this.paginationService.getPaginatedData(this.tableRows);
    this.cdr.detectChanges();
  }

  private updatePagination(): void {
    this.paginationService.updateTotalItems(this.tableRows.length);
    this.paginatedRows = this.paginationService.getPaginatedData(this.tableRows);
    this.cdr.detectChanges();
  }

  generateEntryNo(): void {
    this.service.getEntryAutoNumber().subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.entryNo = res.entryAutoNo;
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Error generating entry number:', err),
    });
  }

  // ── Loaders ────────────────────────────────────────────────────────────────
  loadProjects(): void {
    this.projectsLoading = true;
    this.service.getProjects().subscribe({
      next: (res) => {
        if (res?.result) {
          this.projectOptions = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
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
    if (!restoreSiteId) {
      this.siteId = '';
      this.siteName_ = '';
    }
    this.service.getSitesByProject(projectId).subscribe({
      next: (res) => {
        if (res?.result) {
          this.siteOptions = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.siteName,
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

  loadSubContractors(restoreSubId?: string): void {
    if (!this.projectId || !this.siteId) return;
    this.subContractorsLoading = true;
    this.subContractorOptions = [];
    this.service.getSubContractorsByProjectSite(this.projectId, this.siteId).subscribe({
      next: (res) => {
        if (res?.result) {
          this.subContractorOptions = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.subContractorName,
          }));
          if (restoreSubId) {
            this.subContractorId = restoreSubId;
            const found = this.subContractorOptions.find((s) => s.value === restoreSubId);
            this.subContractorName_ = found?.label || this.subContractorName_;
          }
        }
        this.subContractorsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.subContractorsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadDPRDetails(): void {
    if (!this.projectId || !this.siteId || !this.subContractorId) return;
    this.dprLoading = true;
    this.tableRows = [];
    this.service.getDPRDetLoad(this.projectId, this.siteId, this.subContractorId).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.tableRows = res.result.map((item: any) => ({
            id: 0,
            subContractDailyWorkMasId: 0,
            workMasDetId: item.Workdetid || item.workMasDetId || 0,
            boqCode: (item.boqCode || '').trim(),
            itemDescription: (item.itemdesc || item.itemDescription || '').trim(),
            scaleId: item.Unit || item.scaleId || item.unit || 0,
            scaleName: (item.ScaleName || item.scaleName || item.unitName || item.scaleUnitName || '').trim(),
            rate: item.Rate || item.rate || 0,
            balBoqQty: item.balQty ?? item.balBoqQty ?? 0,
            qty: 0,
            qtyDisplay: '0.000',
            amount: 0,
            qtyError: false,
            workRemarks: '',
            headItemId: item.HeadItemIdd || item.headItemId || 0,
            subItemId: item.SubItemId || item.measuresubItemId || item.subItemId || 0,
            level3ItemId: item.measureLevel3ItemId || item.level3ItemId || 0,
            siteId: item.siteid || item.siteId || parseInt(this.siteId) || 0,
          }));
        }
        this.dprLoading = false;
        this.updatePagination();
      },
      error: () => {
        this.dprLoading = false;
        this.showAlert('Failed to load work items. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // ── Field change handlers ──────────────────────────────────────────────────
  onProjectChange(value: string): void {
    this.projectId = value;
    const found = this.projectOptions.find((p) => p.value === value);
    this.projectName_ = found?.label || '';
    this.clearFieldError('projectName');
    this.siteId = '';
    this.siteName_ = '';
    this.siteOptions = [];
    this.subContractorId = '';
    this.subContractorName_ = '';
    this.subContractorOptions = [];
    this.tableRows = [];
    this.paginatedRows = [];
    this.paginationService.initialize(0, 10);
    if (value) this.loadSites(value);
  }

  onSiteChange(value: string): void {
    this.siteId = value;
    const found = this.siteOptions.find((s) => s.value === value);
    this.siteName_ = found?.label || '';
    this.clearFieldError('siteName');
    this.subContractorId = '';
    this.subContractorName_ = '';
    this.subContractorOptions = [];
    this.tableRows = [];
    this.paginatedRows = [];
    this.paginationService.initialize(0, 10);
    if (value) this.loadSubContractors();
  }

  onSubContractorChange(value: string): void {
    this.subContractorId = value;
    const found = this.subContractorOptions.find((s) => s.value === value);
    this.subContractorName_ = found?.label || '';
    this.clearFieldError('subContractorName');
    this.tableRows = [];
    this.paginatedRows = [];
    this.paginationService.initialize(0, 10);
    if (value) this.loadDPRDetails();
  }

  onEntryTypeChange(value: string): void {
    this.entryType = value;
    this.clearFieldError('entryType');
  }

  // ── Qty input handlers ─────────────────────────────────────────────────────
  onQtyFocus(_event: FocusEvent, row: DailyWorkDoneTableRow): void {
    if (!row.qtyDisplay || parseFloat(row.qtyDisplay) === 0) row.qtyDisplay = '';
  }

  onQtyModelChange(row: DailyWorkDoneTableRow): void {
    const parts = row.qtyDisplay.split('.');
    if (parts.length === 2 && parts[1].length > 3) {
      row.qtyDisplay = parts[0] + '.' + parts[1].substring(0, 3);
    }
    const num = parseFloat(row.qtyDisplay) || 0;
    row.qty = num;
    row.amount = parseFloat((row.rate * num).toFixed(2));
    if (num > (row.balBoqQty || 0)) {
      row.qtyError = true;
      if (!this.showAlertModal) {
        this.showAlert(`Qty (${num.toFixed(3)}) cannot exceed Bal BOQ Qty (${(row.balBoqQty || 0).toFixed(3)}).`);
        this.cdr.detectChanges();
      }
    } else {
      if (num > 0) row.qtyError = false;
    }
  }

  onQtyBlur(_event: FocusEvent, row: DailyWorkDoneTableRow): void {
    const val = (row.qtyDisplay || '').trim();
    if (!val) {
      row.qty = 0;
      row.amount = 0;
      row.qtyDisplay = '0.000';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      const qty = isNaN(num) ? 0 : num;
      if (qty > (row.balBoqQty || 0)) {
        row.qty = 0;
        row.amount = 0;
        row.qtyDisplay = '0.000';
        row.qtyError = false;
      } else {
        row.qty = qty;
        row.amount = parseFloat((row.rate * qty).toFixed(2));
        row.qtyDisplay = qty.toFixed(3);
      }
    }
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const allowed = ['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight'];
    if (allowed.includes(event.key)) return;
    if (event.key === '.') {
      const input = event.target as HTMLInputElement;
      if (input.value.includes('.')) event.preventDefault();
      return;
    }
    if (!/[0-9]/.test(event.key)) event.preventDefault();
  }

  get totalAmount(): number {
    return this.tableRows.reduce((sum, r) => sum + (r.amount || 0), 0);
  }

  // ── Validation ─────────────────────────────────────────────────────────────
  clearFieldError(field: string): void {
    delete this.fieldValidationErrors[field];
    delete this.validationErrors[field];
  }

  validate(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let valid = true;

    if (!this.projectId) {
      this.fieldValidationErrors['projectName'] = true;
      this.validationErrors['projectName'] = 'Required';
      valid = false;
    }
    if (!this.siteId) {
      this.fieldValidationErrors['siteName'] = true;
      this.validationErrors['siteName'] = 'Required';
      valid = false;
    }
    if (!this.subContractorId) {
      this.fieldValidationErrors['subContractorName'] = true;
      this.validationErrors['subContractorName'] = 'Required';
      valid = false;
    }
    if (!this.entryType) {
      this.fieldValidationErrors['entryType'] = true;
      this.validationErrors['entryType'] = 'Required';
      valid = false;
    }
    if (!this.entryDate) {
      this.fieldValidationErrors['entryDate'] = true;
      this.validationErrors['entryDate'] = 'Required';
      valid = false;
    }
    if (this.tableRows.length === 0) {
      this.showAlert('No work items loaded. Please select a Sub-Contractor.');
      valid = false;
    }
    if (this.tableRows.length > 0) {
      this.tableRows.forEach((row) => (row.qtyError = false));
      const zeroQty = this.tableRows.filter((row) => !row.qty || row.qty <= 0);
      if (zeroQty.length > 0) {
        zeroQty.forEach((row) => (row.qtyError = true));
        this.showAlert('Qty should not be zero for any item.');
        this.cdr.detectChanges();
        valid = false;
      }
    }
    return valid;
  }

  // ── Save / Update ──────────────────────────────────────────────────────────
  onSave(): void {
    if (!this.validate()) return;
    this.isSaving = true;
    const payload = this.buildPayload(0);
    this.service.addDailyWorkDone(payload).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.successModalService.show({
          message: res?.message || 'Daily Work Done saved successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/daily-work-done-list',
        });
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSaving = false;
        this.showAlert(err?.error?.message || 'Failed to save. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.validate() || !this.updateId) return;
    this.isUpdating = true;
    const payload = this.buildPayload(this.updateId);
    this.service.updateDailyWorkDone(this.updateId, payload).subscribe({
      next: (res) => {
        this.isUpdating = false;
        this.successModalService.show({
          message: res?.message || 'Daily Work Done updated successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/daily-work-done-list',
        });
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isUpdating = false;
        this.showAlert(err?.error?.message || 'Failed to update. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  buildPayload(id: number, forApprove = false): FormData {
    const fd = new FormData();

    fd.append('Id', id.toString());
    fd.append('WorkNo', this.entryNo);
    fd.append('WorkDate', this.entryDate);
    fd.append('WorkType', this.entryType);
    fd.append('ProjectId', (parseInt(this.projectId) || 0).toString());
    fd.append('SiteId', (parseInt(this.siteId) || 0).toString());
    fd.append('SubContractorId', (parseInt(this.subContractorId) || 0).toString());
    fd.append('EntryType', this.entryType);
    fd.append('DPRType', '1');
    fd.append('BillStatus', 'N');
    fd.append('TotalAmount', this.totalAmount.toString());
    fd.append('RefNo', this.refNo || '-');
    fd.append('Remarks', this.remarks || '-');
   fd.append('CreatedBy', this.authService.getEmployeeId()?.toString() || '0');
    fd.append('CreatedName', this.preparedBy);
    fd.append('ProjectName', this.projectName_);
    fd.append('SiteName', this.siteName_);
    fd.append('SubcontractorName', this.subContractorName_);
    fd.append('Status', '');
    fd.append('VerifyBy', '0');
    fd.append('VerifyStatus', forApprove ? 'Y' : 'N');
    fd.append('ApprovedBy', '0');
    fd.append('ApproveStatus', forApprove ? 'Y' : 'N');

    this.tableRows.forEach((row, i) => {
      const p = `SubContractDailyWorkDets[${i}]`;
      fd.append(`${p}.Id`, row.id.toString());
      fd.append(`${p}.SubContractDailyWorkMasId`, id.toString());
      fd.append(`${p}.SubContarctWorkdetid`, row.workMasDetId.toString());
      fd.append(`${p}.BoqCode`, row.boqCode || '');
      fd.append(`${p}.ItemDescription`, row.itemDescription || '');
      fd.append(`${p}.ScaleId`, row.scaleId.toString());
      fd.append(`${p}.ScaleName`, row.scaleName || '');
      fd.append(`${p}.HeadItemId`, row.headItemId.toString());
      fd.append(`${p}.SubItemId`, row.subItemId.toString());
      fd.append(`${p}.Level3ItemId`, row.level3ItemId.toString());
      fd.append(`${p}.SiteId`, row.siteId.toString());
      fd.append(`${p}.SiteName`, '');
      fd.append(`${p}.Rate`, row.rate.toString());
      fd.append(`${p}.Qty`, row.qty.toString());
      fd.append(`${p}.Amount`, row.amount.toString());
      fd.append(`${p}.WorkRemarks`, row.workRemarks?.trim() || '-');
      fd.append(`${p}.WorkType`, this.entryType);
      fd.append(`${p}.BillStatus`, 'N');
      fd.append(`${p}.Cement`, '0');
      fd.append(`${p}.AvgLabRate`, '0');

    });

    return fd;
  }

  // ── Edit / View ────────────────────────────────────────────────────────────
  loadEditData(id: number): void {
    this.dprLoading = true;
    this.service.getDPRDetById(id).subscribe({
      next: (res) => {
        if (!res?.result) {
          this.dprLoading = false;
          this.showAlert('Failed to load data.');
          this.cdr.detectChanges();
          return;
        }

        const m = res.result;

        // Fill master fields
        this.entryNo            = (m.workNo || m.entryNo || '').trim();
        this.entryDate          = m.workDate ? m.workDate.substring(0, 10) : this.getCurrentDate();
        this.entryType          = m.entryType || '';
        this.refNo              = (m.refNo || '').trim();
        this.projectId          = m.projectId?.toString() || '';
        this.projectName_       = (m.projectName || '').trim();
        this.siteId             = m.siteId?.toString() || '';
        this.siteName_          = (m.siteName || '').trim();
        this.subContractorId    = m.subContractorId?.toString() || '';
        this.subContractorName_ = (m.subcontractorName || m.subContractorName || '').trim();
        this.remarks            = m.remarks || '';
        this.preparedBy         = (m.createdName || this.preparedBy).trim();

        if (this.projectId) this.loadSites(this.projectId, this.siteId || undefined);
        if (this.projectId && this.siteId) {
          this.loadSubContractors(this.subContractorId || undefined);
        }

        // Fill detail rows from the same response
        const dets: any[] = Array.isArray(m.subContractDailyWorkDets) ? m.subContractDailyWorkDets : [];
        this.tableRows = dets.map((d: any) => {
          const qty = d.Qty ?? d.qty ?? 0;
          return {
            id: d.id || 0,
            subContractDailyWorkMasId: d.subContractDailyWorkMasId || 0,
            workMasDetId: d.subContarctWorkdetid || 0,
            boqCode: (d.boqcode || '').trim(),
            itemDescription: (d.itemdesc || '').trim(),
            scaleId: d.unit || 0,
            scaleName: (d.scaleName || '').trim(),
            rate: d.Rate ?? d.rate ?? 0,
            balBoqQty: d.balqty ?? d.balBoqQty ?? 0,
            qty,
            qtyDisplay: qty.toFixed(3),
            amount: d.amount || 0,
            qtyError: false,
            workRemarks: (d.workRemarks || '').trim(),
            headItemId: d.headItemId || 0,
            subItemId: d.subItemId || 0,
            level3ItemId: d.level3ItemId || 0,
            siteId: d.siteId || parseInt(this.siteId) || 0,
          };
        });

        this.dprLoading = false;
        this.updatePagination();
      },
      error: () => {
        this.dprLoading = false;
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
    this.generateEntryNo();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  resetForm(): void {
    this.entryNo = '';
    this.entryDate = this.getCurrentDate();
    this.projectId = '';
    this.projectName_ = '';
    this.siteId = '';
    this.siteName_ = '';
    this.siteOptions = [];
    this.subContractorId = '';
    this.subContractorName_ = '';
    this.subContractorOptions = [];
    this.entryType = '';
    this.refNo = '';
    this.remarks = '';
    this.tableRows = [];
    this.paginatedRows = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.paginationService.initialize(0, 10);
    this.cdr.detectChanges();
  }

  onCancel(): void { this.router.navigate(['/daily-work-done-list']); }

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
    this.service.updateDailyWorkDone(this.updateId, payload).subscribe({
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

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }
}
