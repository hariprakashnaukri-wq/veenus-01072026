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
import { BoqEstimationRevisedService } from './boq-estimation-revised.service';
import { BoqRevisedTableRow, BoqModalItem } from './boq-estimation-revised.interfaces';

@Component({
  selector: 'app-boq-estimation-revised',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
  ],
  templateUrl: './boq-estimation-revised.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BoqEstimationRevisedComponent implements OnInit {
  isEditMode = false;
  isViewMode = false;
  isApproveMode = false;
  isApproving = false;
  updateId: number | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Project Planning',
    breadcrumbSuffix: 'BOQ Estimation Revised',
    redirectURL: '/boq-revised-list',
    rightButtonText: 'List',
    listRoute: '/boq-revised-list',
    hideCTA: true,
  };

  // Alert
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
  headItemId = '';
  headItemName_ = '';
  remarks = '';
  preparedBy = '';
  isSaving = false;
  isUpdating = false;

  // Dropdown options
  projectOptions: SelectOption[] = [];
  siteOptions: SelectOption[] = [];
  headItemOptions: SelectOption[] = [];
  projectsLoading = false;
  sitesLoading = false;
  headItemsLoading = false;

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Table rows
  tableRows: BoqRevisedTableRow[] = [];

  // Modal
  showItemModal = false;
  modalItems: BoqModalItem[] = [];
  modalLoading = false;
  modalSearchText = '';
  selectAllChecked = false;

  fromPage = 'boq-revised-list'; // default

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private service: BoqEstimationRevisedService,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.preparedBy = this.authService.getEmployeeName() || '';
    this.loadProjects();

    this.route.queryParams.subscribe((params) => {
      // Read fromPage first
      this.fromPage = params['from'] || 'boq-revised-list';

      if (params['id']) {
        const id = parseInt(params['id']);
        if (params['edit'] === '1') {
          this.isEditMode = true;
          this.updateId = id;
          this.loadEditData(id);
        } else if (params['view'] === '1') {
          this.isViewMode = true;
          this.loadEditData(id);
        } else if (params['approve'] === '1') {
          this.isApproveMode = true;
          this.updateId = id;
          this.containerConfig = {
            ...this.containerConfig,
            breadcrumbSuffix: 'BOQ Estimation Revised - Approve',
            showRightButton: false,
            redirectURL: `/${this.fromPage}`,
            listRoute: `/${this.fromPage}`,
          };
          this.loadApproveData(id);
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

    // Always clear previous site/head/table data unless restoring (edit mode)
    if (!restoreSiteId) {
      this.siteId = '';
      this.siteName_ = '';
      this.headItemOptions = [];
      this.headItemId = '';
      this.headItemName_ = '';
      this.tableRows = [];           // ← Clear table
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
      error: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadHeadItems(siteId: string, restoreHeadItemId?: string): void {
    this.headItemsLoading = true;
    this.headItemOptions = [];

    if (!restoreHeadItemId) {
      this.headItemId = '';
      this.headItemName_ = '';
      this.tableRows = [];        // ← Also clear table when head items change
    }

    this.service.getHeadItemBySite(siteId).subscribe({
      next: (res) => {
        if (res?.result) {
          this.headItemOptions = res.result.map((h: any) => ({
            value: h.id.toString(),
            label: h.name,
          }));

          if (restoreHeadItemId) {
            this.headItemId = restoreHeadItemId;
            const found = this.headItemOptions.find((h) => h.value === restoreHeadItemId);
            this.headItemName_ = found?.label || '';
          }
        }
        this.headItemsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.headItemsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(value: string): void {
    if (this.isEditMode || this.isViewMode || this.isApproveMode) return; // ← Prevent change

    this.projectId = value;
    const found = this.projectOptions.find((p) => p.value === value);
    this.projectName_ = found?.label || '';

    this.clearFieldError('projectName');
    this.clearDependentData();

    if (value) {
      this.loadSites(value);
    }
  }

  private clearDependentData(): void {
    // Clear Site related data
    this.siteId = '';
    this.siteName_ = '';
    this.siteOptions = [];

    // Clear Head Item related data
    this.headItemId = '';
    this.headItemName_ = '';
    this.headItemOptions = [];

    // Clear table rows (most important - old project's data)
    this.tableRows = [];

    // Clear any modal data if open
    if (this.showItemModal) {
      this.closeItemModal();
    }

    this.clearFieldError('siteName');
    this.clearFieldError('headItemId');
  }

  onSiteChange(value: string): void {
    if (this.isEditMode || this.isViewMode || this.isApproveMode) return; // ← Prevent change

    this.siteId = value;
    const found = this.siteOptions.find((s) => s.value === value);
    this.siteName_ = found?.label || '';

    this.clearFieldError('siteName');

    if (value) {
      this.loadHeadItems(value);
    } else {
      this.headItemOptions = [];
      this.headItemId = '';
      this.headItemName_ = '';
      this.tableRows = [];
    }
  }

  onHeadItemChange(value: string): void {
    if (this.isEditMode || this.isViewMode || this.isApproveMode) return;

    this.headItemId = value;
    const found = this.headItemOptions.find((h) => h.value === value);
    this.headItemName_ = found?.label || '';

    this.clearFieldError('headItemId');
    if (value) this.openItemModal();
  }

  onShowClick(): void {
    if (!this.headItemId) {
      this.showAlert('Please select a Head Name first.');
      return;
    }
    this.openItemModal();
  }

  // ── Modal ──────────────────────────────────────────────────────────────────
  openItemModal(): void {
    this.showItemModal = true;
    this.modalSearchText = '';
    this.selectAllChecked = false;
    this.modalItems = [];
    this.loadModalItems();
  }


  loadModalItems(): void {
    this.modalLoading = true;
    const revisedId = this.isEditMode && this.updateId ? this.updateId : 0;
    this.service.getBOQItemDescription(revisedId, this.projectId, this.siteId, this.headItemId).subscribe({
      next: (res) => {
        if (res?.result) {
          const flat: BoqModalItem[] = [];
          const headItems = Array.isArray(res.result) ? res.result : [res.result];
          headItems.forEach((head: any) => {
            const subItems: any[] = head.subItems || [];
            subItems.forEach((sub: any) => {
              flat.push({
                measureHeadItemId: head.measureHeadItemId,
                headItemName: head.headItemName,
                measureSubItemId: sub.measureSubItemId,
                subItem: sub.subItem,
                seqno: sub.seqno,
                level3ItemId: 0,
                level3Name: '',
                qty: 0,
                unit: 0,
                scaleName: null,
                rate: 0,
                boqQty: 0,
                isLevel2: true,
                selected: false,
                alreadyAdded: false,  // ← add this
              });
              const level3Items: any[] = sub.level3Items || [];
              level3Items.forEach((l3: any) => {
                // Check if this item is already in tableRows
                const alreadyAdded = this.tableRows.some(
                  (r) => r.measureLevel3ItemId === l3.level3ItemId && r.measureSubItemId === sub.measureSubItemId
                );
                flat.push({
                  measureHeadItemId: head.measureHeadItemId,
                  headItemName: head.headItemName,
                  measureSubItemId: sub.measureSubItemId,
                  subItem: sub.subItem,
                  seqno: l3.seqno,
                  level3ItemId: l3.level3ItemId,
                  level3Name: l3.name,
                  qty: l3.qty,
                  unit: l3.unit,
                  scaleName: l3.scaleName,
                  rate: l3.rate,
                  boqQty: l3.qty,
                  isLevel2: false,
                  selected: false,
                  alreadyAdded,  // ← add this
                });
              });
            });
          });
          this.modalItems = flat;
        }
        this.modalLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.modalLoading = false; this.cdr.detectChanges(); },
    });
  }

  closeItemModal(): void {
    this.showItemModal = false;
    this.modalItems = [];
    this.modalSearchText = '';
    this.selectAllChecked = false;
  }

  isLevel2Row(item: BoqModalItem): boolean {
    return item.isLevel2;
  }

  get filteredModalItems(): BoqModalItem[] {
    if (!this.modalSearchText.trim()) return this.modalItems;
    const s = this.modalSearchText.toLowerCase();
    return this.modalItems.filter((i) =>
      i.isLevel2
        ? (i.subItem + ' ' + i.seqno).toLowerCase().includes(s)
        : (i.level3Name + ' ' + i.seqno).toLowerCase().includes(s),
    );
  }

  get selectableModalItems(): BoqModalItem[] {
    return this.filteredModalItems.filter((i) => !i.isLevel2);
  }

  onSelectAllChange(): void {
    this.selectableModalItems.forEach((i) => (i.selected = this.selectAllChecked));
  }

  onItemCheckChange(): void {
    this.selectAllChecked = this.selectableModalItems.length > 0 && this.selectableModalItems.every((i) => i.selected);
  }


  addSelectedItems(): void {
    const selected = this.modalItems.filter((i) => !i.isLevel2 && i.selected);
    if (selected.length === 0) {
      this.showAlert('Please select at least one item.');
      return;
    }

    selected.forEach((item) => {
      const alreadyExists = this.tableRows.some(
        (r) => r.measureLevel3ItemId === item.level3ItemId && r.measureSubItemId === item.measureSubItemId,
      );
      if (!alreadyExists) {
        this.tableRows.push({
          id: 0,
          boqReviseMasId: 0,
          measureHeadItemId: item.measureHeadItemId,
          measureSubItemId: item.measureSubItemId,
          measureLevel3ItemId: item.level3ItemId,
          scaleId: item.unit,
          boqCode: item.seqno,
          headName: item.headItemName,
          itemDescription: item.level3Name,
          scaleName: (item.scaleName || '').trim(),
          rate: item.rate,
          boqQty: item.boqQty,
          qty: item.boqQty,
          reviseQty: 0,
          approvedQty: 0,
          approve: false,
          approveQtyError: false,
          reviseQtyError: false,
          remarks: '',
        });
      }
    });

    // Refresh alreadyAdded flags for remaining modal items
    this.modalItems = this.modalItems.map((item) => ({
      ...item,
      alreadyAdded: !item.isLevel2 && this.tableRows.some(
        (r) => r.measureLevel3ItemId === item.level3ItemId && r.measureSubItemId === item.measureSubItemId
      ),
      selected: false,
    }));

    this.closeItemModal();
    this.cdr.detectChanges();
  }

  removeRow(index: number): void {
    this.tableRows.splice(index, 1);
  }

  // ── Inline input handlers ──────────────────────────────────────────────────
  onRateFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '0' || input.value === '0.00') input.value = '';
  }

  onRateBlur(event: FocusEvent, row: BoqRevisedTableRow): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val) { row.rate = 0; input.value = '0.00'; }
    else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      row.rate = isNaN(num) ? 0 : num;
      input.value = isNaN(num) ? '0.00' : num.toFixed(2);
    }
  }

  onRateInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let v = input.value.replace(/[^\d.]/g, '');
    const parts = v.split('.');
    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) v = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = v;
  }

  onReviseQtyFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '0' || input.value === '0.00') input.value = '';
  }

  onReviseQtyBlur(event: FocusEvent, row: BoqRevisedTableRow): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val) { row.reviseQty = 0; input.value = '0.00'; }
    else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      row.reviseQty = isNaN(num) ? 0 : num;
      input.value = isNaN(num) ? '0.00' : num.toFixed(2);
    }
    if (row.reviseQty > 0) row.reviseQtyError = false;
  }

  onReviseQtyInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let v = input.value.replace(/[^\d.]/g, '');
    const parts = v.split('.');
    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) v = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = v;
  }

  onApprovedQtyFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '0' || input.value === '0.00') input.value = '';
  }

  onApprovedQtyBlur(event: FocusEvent, row: BoqRevisedTableRow): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val) { row.approvedQty = 0; input.value = '0.00'; }
    else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      row.approvedQty = isNaN(num) ? 0 : num;
      input.value = isNaN(num) ? '0.00' : num.toFixed(2);
    }
    if (row.approvedQty > 0) row.approveQtyError = false;
  }

  onApprovedQtyInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let v = input.value.replace(/[^\d.]/g, '');
    const parts = v.split('.');
    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) v = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = v;
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const allowed = ['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', '.'];
    if (allowed.includes(event.key)) return;
    if (!/[0-9]/.test(event.key)) event.preventDefault();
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
    if (!this.entryDate) {
      this.fieldValidationErrors['entryDate'] = true;
      this.validationErrors['entryDate'] = 'Required';
      valid = false;
    }
    if (!this.isEditMode && !this.headItemId) {
      this.fieldValidationErrors['headItemId'] = true;
      this.validationErrors['headItemId'] = 'Required';
      valid = false;
    }
    if (this.tableRows.length === 0) {
      this.showAlert('Please add at least one BOQ item.');
      valid = false;
    }
    if (this.tableRows.length > 0) {
      this.tableRows.forEach(row => row.reviseQtyError = false);
      const zeroQtyRows = this.tableRows.filter(row => !row.reviseQty || row.reviseQty <= 0);
      if (zeroQtyRows.length > 0) {
        zeroQtyRows.forEach(row => row.reviseQtyError = true);
        this.showAlert('BOQ Revised Quantity Should Not be Zero');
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
    this.service.addBoqRevised(payload).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.successModalService.show({
          message: res?.message || 'BOQ Revised saved successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/boq-revised-list',
        });
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSaving = false;
        this.showAlert('Failed to save BOQ Revised. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.validate() || !this.updateId) return;
    this.isUpdating = true;
    const payload = this.buildPayload(this.updateId);
    this.service.updateBoqRevised(this.updateId, payload).subscribe({
      next: (res) => {
        this.isUpdating = false;
        this.successModalService.show({
          message: res?.message || 'BOQ Revised updated successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/boq-revised-list',
        });
        this.cdr.detectChanges();
      },
      error: () => {
        this.isUpdating = false;
        this.showAlert('Failed to update BOQ Revised. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  buildPayload(id: number): any {
    const now = new Date().toISOString();
    return {
      id,
      reviseNo: this.entryNo || '',
      reviseDate: this.entryDate,
      projectId: parseInt(this.projectId) || 0,
      siteId: parseInt(this.siteId) || 0,
      remarks: this.remarks,
      createdByName: this.preparedBy,
      createdBy: 0,
      approvedBy: 0,
      approvedByName: '',
      approveStatus: 'N',
      createdDt: now,
      projectName: this.projectName_,
      siteName: this.siteName_,
      boqReviseDets: this.tableRows.map((row) => ({
        id: row.id,
        boqReviseMasId: row.boqReviseMasId,
        measureHeadItemId: row.measureHeadItemId,
        measureSubItemId: row.measureSubItemId,
        measureLevel3ItemId: row.measureLevel3ItemId,
        scaleId: row.scaleId,
        reviseQty: row.reviseQty,
        approvedBy: 0,
        approvedByName: '',
        approveStatus: 'N',
        approveDt: now,
        boQcode: row.boqCode,
        measureHeadItemName: row.headName,
        itemDescription: row.itemDescription,
        scaleName: row.scaleName,
        rate: row.rate,
        qty: row.qty,
        remarks: row.remarks,
      })),
    };
  }

  // ── Edit mode ──────────────────────────────────────────────────────────────
  loadEditData(id: number): void {
    this.service.getBoqRevisedById(id, true).subscribe({
      next: (res) => {
        if (res?.result) {
          const m = res.result;
          this.entryNo = m.reviseNo || '';
          this.entryDate = m.reviseDate ? m.reviseDate.substring(0, 10) : this.getCurrentDate();
          this.projectId = m.projectId?.toString() || '';
          this.projectName_ = m.projectName || '';
          this.siteId = m.siteId?.toString() || '';
          this.siteName_ = m.siteName || '';
          this.remarks = m.remarks || '';
          this.preparedBy = m.createdByName || this.preparedBy;

          const restoreHeadItemId = m.measureHeadItemId?.toString() || '';

          if (this.projectId) {
            this.loadSites(this.projectId, this.siteId || undefined);
          }
          if (this.siteId) {
            this.loadHeadItems(this.siteId, restoreHeadItemId);
          }

          const dets = Array.isArray(m.boqReviseDets) ? m.boqReviseDets : [];
          this.tableRows = dets.map((d: any) => ({
            id: d.id || 0,
            boqReviseMasId: d.boqReviseMasId || 0,
            measureHeadItemId: d.measureHeadItemId || 0,
            measureSubItemId: d.measureSubItemId || 0,
            measureLevel3ItemId: d.measureLevel3ItemId || 0,
            scaleId: d.scaleId || 0,
            boqCode: d.boQcode || '',
            headName: d.measureHeadItemName || '',
            itemDescription: d.itemDescription || '',
            scaleName: d.scaleName || '',
            rate: d.rate || 0,
            boqQty: d.qty || 0,
            qty: d.qty || 0,
            reviseQty: d.reviseQty || 0,
            approvedQty: 0,
            approve: false,
            remarks: d.remarks || '',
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


  loadApproveData(id: number): void {
    this.service.getBoqRevisedByIdApprove(id).subscribe({
      next: (res) => {
        if (res?.result) {
          const m = res.result;
          this.entryNo = m.reviseNo || '';
          this.entryDate = m.reviseDate ? m.reviseDate.substring(0, 10) : this.getCurrentDate();
          this.projectId = m.projectId?.toString() || '';
          this.projectName_ = (m.projectName || '').trim();
          this.siteId = m.siteId?.toString() || '';
          this.siteName_ = (m.siteName || '').trim();
          this.remarks = m.remarks || '';
          this.preparedBy = (m.createdByName || this.preparedBy).trim();

          if (this.projectId) this.loadSites(this.projectId, this.siteId || undefined);

          const dets = Array.isArray(m.boqReviseDets) ? m.boqReviseDets : [];
          this.tableRows = dets.map((d: any) => ({
            id: d.id || 0,
            boqReviseMasId: d.boqReviseMasId || 0,
            measureHeadItemId: d.measureHeadItemId || 0,
            measureSubItemId: d.measureSubItemId || 0,
            measureLevel3ItemId: d.measureLevel3ItemId || 0,
            scaleId: d.scaleId || 0,
            boqCode: d.boQcode || '',
            headName: d.measureHeadItemName || '',
            itemDescription: d.itemDescription || '',
            scaleName: d.scaleName || '',
            rate: d.rate || 0,
            boqQty: d.qty || 0,
            qty: d.qty || 0,
            reviseQty: d.reviseQty || 0,
            approvedQty: d.reviseQty || 0,
            approve: true,
            approveQtyError: false,
            reviseQtyError: false,
            remarks: d.remarks || '',
          }));
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.showAlert('Failed to load approval data.');
        this.cdr.detectChanges();
      },
    });
  }


  onApprove(): void {
    if (!this.updateId) return;

    // Clear previous errors
    this.tableRows.forEach((row) => (row.approveQtyError = false));

    // At least one row must be checked
    const checkedRows = this.tableRows.filter((row) => row.approve);
    if (checkedRows.length === 0) {
      this.showAlert('Please check at least one row in the Approve column to proceed.');
      return;
    }

    // Every checked row must have Approved Qty > 0
    let hasQtyError = false;
    checkedRows.forEach((row) => {
      if (!row.approvedQty || row.approvedQty <= 0) {
        row.approveQtyError = true;
        hasQtyError = true;
      }
    });
    if (hasQtyError) {
      this.showAlert('Approved Qty is required for all checked rows.');
      this.cdr.detectChanges();
      return;
    }

    this.isApproving = true;
    const now = new Date().toISOString();
    const payload = {
      id: this.updateId,
      reviseNo: this.entryNo || '',
      reviseDate: this.entryDate,
      projectId: parseInt(this.projectId) || 0,
      siteId: parseInt(this.siteId) || 0,
      remarks: this.remarks,
      createdByName: this.preparedBy,
      createdBy: 0,
      approvedBy: 0,
      approvedByName: '',
      approveStatus: 'N',
      createdDt: now,
      projectName: this.projectName_,
      siteName: this.siteName_,
      boqReviseDets: checkedRows.map((row) => ({
        id: row.id,
        boqReviseMasId: row.boqReviseMasId,
        measureHeadItemId: row.measureHeadItemId,
        measureSubItemId: row.measureSubItemId,
        measureLevel3ItemId: row.measureLevel3ItemId,
        scaleId: row.scaleId,
        reviseQty: row.reviseQty,
        approvedQty: row.approvedQty,
        approvedBy: 0,
        approvedByName: '',
        approveStatus: 'Y',
        approveDt: now,
        boQcode: row.boqCode,
        measureHeadItemName: row.headName,
        itemDescription: row.itemDescription,
        scaleName: row.scaleName,
        rate: row.rate,
        qty: row.qty,
        remarks: row.remarks,
      })),
    };
    this.service.approveBoqRevised(this.updateId, payload).subscribe({
      next: (res) => {
        this.isApproving = false;
        this.successModalService.show({
          message: res?.message || 'BOQ Revised approved successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: `/${this.fromPage}`,
        });
        this.cdr.detectChanges();
      },
      error: () => {
        this.isApproving = false;
        this.showAlert('Failed to approve. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // ── Clear ──────────────────────────────────────────────────────────────────
  onClearClick(): void { this.showClearConfirm = true; }
  onClearCancelled(): void { this.showClearConfirm = false; }
  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.entryNo = '';
    this.entryDate = this.getCurrentDate();
    this.projectId = '';
    this.projectName_ = '';
    this.siteId = '';
    this.siteName_ = '';
    this.headItemId = '';
    this.headItemName_ = '';
    this.remarks = '';
    this.tableRows = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.siteOptions = [];
    this.headItemOptions = [];
  }

  onCancel(): void {
    this.router.navigate([`/${this.fromPage}`]);
  }

  // ── Alert ──────────────────────────────────────────────────────────────────
  showAlert(msg: string): void {
    this.alertModalMessage = msg;
    this.showAlertModal = true;
  }
  hideAlert(): void { this.showAlertModal = false; }
}
