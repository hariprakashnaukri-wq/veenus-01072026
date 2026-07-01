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
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { PaginationService, PaginationState } from '../../../../services/ui/form/pagination.service';
import { ProjectBoqEstimationService } from './project-boq-estimation.service';
import {
  BoqTableRow,
  Level3Item,
  DataWorkRateRow,
} from './project-boq-estimation.interfaces';

export type { BoqTableRow, Level3Item, DataWorkRateRow };
@Component({
  selector: 'app-project-boq-estimation',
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
  templateUrl: './project-boq-estimation.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class ProjectBoqEstimationComponent implements OnInit {
  isEditMode = false;
  isViewMode = false;
  updateId: number | null = null;

  // Tracks whether Level 2 has been saved (required before Level 3)
  level2Saved = false;

  // SeqNo prefix from GetHeadItemSqNO API
  headSeqNo: number = 0;

  // Alert modal
  showAlertModal = false;
  alertModalMessage = '';

  // Clear confirm
  showClearConfirm = false;

  // Field validation errors
  fieldValidationErrors: { [key: string]: boolean } = {};

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Project Planning',
    breadcrumbSuffix: 'BOQ Estimation',
    redirectURL: '/project-boq-estimation-list',
    rightButtonText: 'List',
   width: 'md',
    listRoute: '/project-boq-estimation-list',
    hideCTA: true,
  };

  // Form fields
  entryDate: string = this.getCurrentDate();
  preparedBy: string = '';
  boqMainHeadId: string = '';
  boqMainHeadName: string = '';
  projectId: string = '';
  projectName: string = '';
  siteId: string = '';
  siteName_: string = '';
  headItemId: string = '';
  headItemName: string = '';

  // Loading/saving states
  projectsLoading = false;
  sitesLoading = false;
  boqHeadsLoading = false;
  typesLoading = false;
  unitsLoading = false;
  categoriesLoading = false;
  isSaving = false;
  isUpdating = false;

  // Dropdown options
  boqMainHeadOptions: SelectOption[] = [];
  projectOptions: SelectOption[] = [];
  siteOptions: SelectOption[] = [];
  headItemOptions: SelectOption[] = [];
  unitOptions: SelectOption[] = [];
  categoryOptions: SelectOption[] = [];
  typeOptions: SelectOption[] = [];

  // Table rows
  tableRows: BoqTableRow[] = [];
  paginatedTableRows: BoqTableRow[] = [];
  tablePageOffset = 0;

  // + button modal state
  showAddHeadItemModal = false;
  addHeadItemModalName = '';
  addHeadItemModalType = '';
  addModalNameError = false;
  addModalTypeError = false;
  addModalSaving = false;

  // Edit Head Item modal state
  showEditHeadItemModal = false;
  editHeadItemModalName = '';
  editHeadItemModalType = '';
  editHeadItemOriginalCreatedBy = 0;
  editHeadItemOriginalHeadSeqNo = 0;
  editHeadItemOriginalWorkStatus = 'N';
  editHeadItemOriginalApproveStatus = 'N';
  editModalNameError = false;
  editModalTypeError = false;
  editModalSaving = false;
  editModalLoading = false;

  // Level 3 popup state
  showLevel3Modal = false;
  level3RowIndex = -1;
  level3HeadItemDisplay = '';
  level3Items: Level3Item[] = [];
  paginatedLevel3Items: Level3Item[] = [];
  level3CurrentPage = 1;
  level3EntriesPerPage = 10;
  level3PageOffset = 0;
  level3Saving = false;

  // Data Work Rate Details modal state
  showDataWorkRateModal = false;
  dataWorkRateTargetItem: Level3Item | null = null;
  dataWorkRateShowAll = false;
  dataWorkRateSubmitted = false;
  dataWorkRateSearch = '';
  dataWorkRateData: DataWorkRateRow[] = [
    { workcode: '1.01.1', workName: '1 DEPTH TO 1/05 M25 GRADE', uom: 'CUM', rate: 250, matRate: 250, labRate: 0, othRate: 0, macRate: 0, ohRate: 0 },
    { workcode: '1.01.2', workName: '2 DEPTH TO 2/05 M30 GRADE', uom: 'CUM', rate: 300, matRate: 300, labRate: 0, othRate: 0, macRate: 0, ohRate: 0 },
    { workcode: '1.02.1', workName: 'BRICK WORK IN CM 1:6', uom: 'Sqm', rate: 450, matRate: 300, labRate: 150, othRate: 0, macRate: 0, ohRate: 0 },
    { workcode: '2.01.1', workName: 'RCC M20 GRADE FOOTING', uom: 'Cum', rate: 5500, matRate: 4000, labRate: 1000, othRate: 200, macRate: 200, ohRate: 100 },
    { workcode: '2.02.1', workName: 'FORMWORK FOR FOOTING', uom: 'Sqm', rate: 120, matRate: 60, labRate: 50, othRate: 5, macRate: 5, ohRate: 0 },
    { workcode: '3.01.1', workName: 'PLASTERING 12MM THICK CM 1:4', uom: 'Sqm', rate: 85, matRate: 40, labRate: 40, othRate: 3, macRate: 2, ohRate: 0 },
    { workcode: '3.02.1', workName: 'CERAMIC TILE FLOORING', uom: 'Sqm', rate: 650, matRate: 450, labRate: 180, othRate: 10, macRate: 10, ohRate: 0 },
  ];

  private rawProjects: any[] = [];
  private rawSites: any[] = [];

  maxDate = this.getCurrentDate();

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private paginationService: PaginationService,
    private boqService: ProjectBoqEstimationService,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.preparedBy = this.authService.getEmployeeName() || '';
      this.loadBoqMainHeads();
      this.loadProjects();
      this.loadBoqTypes();
      this.loadUnits();
      this.loadCategories();
      this.checkEditMode();
      this.paginationService.initialize(0, 10);
    }
  }

  getCurrentDate(): string {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  loadBoqTypes(): void {
    this.typesLoading = true;
    this.boqService.getBoqTypes().subscribe({
      next: (res) => {
        if (res?.result) {
          this.typeOptions = res.result.map((t) => ({
            value: t.id.toString(),
            label: t.boqTypeName,
          }));
        }
        this.typesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.typesLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadBoqMainHeads(): void {
    this.boqHeadsLoading = true;
    this.boqService.getBoqMainHeads().subscribe({
      next: (res) => {
        if (res?.result) {
          this.boqMainHeadOptions = res.result.map((h) => ({
            value: h.id.toString(),
            label: h.boqMainHeadName.trim(),
          }));
        }
        this.boqHeadsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.boqHeadsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadProjects(): void {
    this.projectsLoading = true;
    this.boqService.getProjects().subscribe({
      next: (res) => {
        if (res?.result) {
          this.rawProjects = res.result;
          this.projectOptions = res.result.map((p) => ({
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

  loadUnits(): void {
    this.unitsLoading = true;
    this.boqService.getUnits().subscribe({
      next: (res) => {
        if (res?.result) {
          this.unitOptions = res.result.map((u) => ({
            value: u.id.toString(),
            label: u.scaleName.trim(),
          }));
        }
        this.unitsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.unitsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadCategories(): void {
    this.categoriesLoading = true;
    this.boqService.getCategories().subscribe({
      next: (res) => {
        if (res?.result) {
          this.categoryOptions = res.result.map((c) => ({
            value: c.id.toString(),
            label: c.categoryName,
          }));
        }
        this.categoriesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.categoriesLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadHeadItemNames(): void {
    this.boqService.getHeadItemNames(this.projectId, this.siteId).subscribe({
      next: (res) => {
        if (res?.result) {
          this.headItemOptions = res.result.map((h) => ({
            value: h.headId.toString(),
            label: h.headItemName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => { this.cdr.detectChanges(); },
    });
  }

  onBoqMainHeadChange(value: string): void {
    this.boqMainHeadId = value;
    const found = this.boqMainHeadOptions.find((b) => b.value === value);
    this.boqMainHeadName = found?.label || '';
    this.clearFieldError('boqMainHead');
  }

  onProjectChange(value: string): void {
    this.projectId = value;
    const found = this.rawProjects.find((p: any) => p.id.toString() === value);
    this.projectName = found?.projectName || '';
    this.siteId = '';
    this.siteName_ = '';
    this.siteOptions = [];
    this.headItemId = '';
    this.headItemName = '';
    this.headItemOptions = [];
    this.clearFieldError('projectName');
    if (value) this.loadSites(value);
  }

  loadSites(projectId: string): void {
    this.sitesLoading = true;
    this.boqService.getSitesByProject(projectId).subscribe({
      next: (res) => {
        if (res?.result) {
          this.rawSites = res.result;
          this.siteOptions = res.result.map((s) => ({
            value: s.id.toString(),
            label: s.siteName,
          }));
        }
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
    });
  }

  onSiteChange(value: string): void {
    this.siteId = value;
    const found = this.rawSites.find((s: any) => s.id.toString() === value);
    this.siteName_ = found?.siteName || '';
    this.headItemId = '';
    this.headItemName = '';
    this.headItemOptions = [];
    this.clearFieldError('siteName');
    if (value) this.loadHeadItemNames();
  }

  onHeadItemChange(value: string): void {
    this.headItemId = value;
    const found = this.headItemOptions.find((h) => h.value === value);
    this.headItemName = found?.label || '';
    this.clearFieldError('headItemName');
    // Always clear the table
    this.tableRows = [];
    this.headSeqNo = 0;
    this.level2Saved = false;
    this.paginationService.initialize(0, 10);
    if (value) {
      this.boqService.getHeadItemSeqNo(value).subscribe({
        next: (res) => {
          if (res?.success === true) {
            this.headSeqNo = res.seqNo ?? 0;
            this.addRow();
          } else {
            this.headItemId = '';
            this.headItemName = '';
            this.showAlert(res?.message || 'Head Item already exists.');
          }
          this.refreshTablePagination();
        },
        error: () => {
          this.showAlert('Failed to fetch sequence number. Please try again.');
          this.refreshTablePagination();
        },
      });
    } else {
      this.refreshTablePagination();
    }
  }

  // ── + Button modal ──────────────────────────────────────────────────────
  openAddHeadItemModal(): void {
    if (!this.boqMainHeadId) {
      this.showAlert('Please select BOQ Main Head first.');
      return;
    }
    if (!this.projectId) {
      this.showAlert('Please select Project Name first.');
      return;
    }
    if (!this.siteId) {
      this.showAlert('Please select Site Name first.');
      return;
    }
    this.addHeadItemModalName = '';
    this.addHeadItemModalType = '';
    this.addModalNameError = false;
    this.showAddHeadItemModal = true;
  }

  saveAddHeadItemModal(): void {
    let hasError = false;
    if (!this.addHeadItemModalName.trim()) { this.addModalNameError = true; hasError = true; }
    if (!this.addHeadItemModalType) { this.addModalTypeError = true; hasError = true; }
    if (hasError) return;
    this.addModalSaving = true;
    const payload = {
      id: 0,
      headItemName: this.addHeadItemModalName.trim(),
      boqTypeId: this.addHeadItemModalType ? parseInt(this.addHeadItemModalType) : 0,
      entryDate: new Date(this.entryDate).toISOString(),
      projectid: parseInt(this.projectId),
      siteId: parseInt(this.siteId),
      mainHeadId: parseInt(this.boqMainHeadId),
      boqMasterHeaditemId: 0,
      approveStatus: 'N',
      workstatus: 'N',
      createdBy: this.authService.getEmployeeId() || 0,
      createdName: this.preparedBy,
      createdDt: new Date().toISOString(),
      projectName: '',
      siteName: '',
      reamrks: '',
      boqMasterHeaditemName: '',
      subSeqNo: 0,
      headSeqNo: 0,
    };

    this.boqService.addBoqEstimation(payload).subscribe({
      next: (res) => {
        this.addModalSaving = false;
        if (res?.success === false) {
          this.addHeadItemModalName = '';
          this.showAlert(res.message || 'Failed to save Head Item.');
          this.cdr.detectChanges();
          return;
        }
        this.showAddHeadItemModal = false;
        this.addHeadItemModalName = '';
        this.addHeadItemModalType = '';
        this.addModalNameError = false;
        this.addModalTypeError = false;
        // Refresh head item dropdown and auto-select new item
        this.boqService.getHeadItemNames(this.projectId, this.siteId).subscribe({
          next: (nameRes) => {
            if (nameRes?.result) {
              this.headItemOptions = nameRes.result.map((h) => ({
                value: h.headId.toString(),
                label: h.headItemName,
              }));
              // Auto-select if API returns the new id
              if (res?.result?.id) {
                const newId = res.result.id.toString();
                const found = this.headItemOptions.find((h) => h.value === newId);
                if (found) {
                  this.headItemId = newId;
                  this.headItemName = found.label;
                }
              }
            }
            this.cdr.detectChanges();
          },
        });
      },
      error: () => {
        this.addModalSaving = false;
        this.showAlert('Failed to save Head Item. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  cancelAddHeadItemModal(): void {
    this.showAddHeadItemModal = false;
    this.addHeadItemModalName = '';
    this.addHeadItemModalType = '';
    this.addModalNameError = false;
    this.addModalTypeError = false;
  }

  // ── Edit Head Item modal ────────────────────────────────────────────────
  openEditHeadItemModal(): void {
    if (!this.headItemId) {
      this.showAlert('Please select a Head Item to edit.');
      return;
    }
    this.editHeadItemModalName = '';
    this.editHeadItemModalType = '';
    this.editModalNameError = false;
    this.editModalTypeError = false;
    this.editModalLoading = true;
    this.showEditHeadItemModal = true;
    this.boqService.getHeadItemById(parseInt(this.headItemId)).subscribe({
      next: (res) => {
        this.editModalLoading = false;
        if (res?.result) {
          this.editHeadItemModalName = res.result.headItemName || '';
          this.editHeadItemModalType = res.result.boqTypeId?.toString() || '';
          this.editHeadItemOriginalCreatedBy = res.result.createdBy || 0;
          this.editHeadItemOriginalHeadSeqNo = res.result.headSeqNo || 0;
          this.editHeadItemOriginalWorkStatus = res.result.workstatus || 'N';
          this.editHeadItemOriginalApproveStatus = res.result.approveStatus || 'N';
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.editModalLoading = false;
        this.showEditHeadItemModal = false;
        this.showAlert('Failed to load Head Item. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

onExit(): void {
  this.router.navigate(['/project-boq-estimation-list']);
}
  saveEditHeadItemModal(): void {
    let hasError = false;
    if (!this.editHeadItemModalName.trim()) { this.editModalNameError = true; hasError = true; }
    if (!this.editHeadItemModalType) { this.editModalTypeError = true; hasError = true; }
    if (hasError) return;

    this.editModalSaving = true;
    const payload = {
      id: parseInt(this.headItemId),
      entryDate: new Date(this.entryDate).toISOString(),
      headItemName: this.editHeadItemModalName.trim(),
      projectid: parseInt(this.projectId),
      siteId: parseInt(this.siteId),
      headSeqNo: this.editHeadItemOriginalHeadSeqNo,
      mainHeadId: parseInt(this.boqMainHeadId),
      boqMasterHeaditemId: 0,
      workstatus: 'P',
      boqTypeId: parseInt(this.editHeadItemModalType),
      approveStatus: 'Y',
      createdBy: this.editHeadItemOriginalCreatedBy,
      createdDt: new Date().toISOString(),
      projectName: '',
      siteName: '',
      createdName: this.preparedBy,
      boqMasterHeaditemName: '',
      subSeqNo: 0,
    };

    this.boqService.updateHeadItem(payload).subscribe({
      next: () => {
        this.editModalSaving = false;
        this.showEditHeadItemModal = false;
        // Refresh dropdown with updated name
        this.boqService.getHeadItemNames(this.projectId, this.siteId).subscribe({
          next: (nameRes) => {
            if (nameRes?.result) {
              this.headItemOptions = nameRes.result.map((h) => ({
                value: h.headId.toString(),
                label: h.headItemName,
              }));
              const found = this.headItemOptions.find((h) => h.value === this.headItemId);
              if (found) this.headItemName = found.label;
            }
            this.cdr.detectChanges();
          },
        });
      },
      error: () => {
        this.editModalSaving = false;
        this.showAlert('Failed to update Head Item. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  cancelEditHeadItemModal(): void {
    this.showEditHeadItemModal = false;
    this.editHeadItemModalName = '';
    this.editHeadItemModalType = '';
    this.editModalNameError = false;
    this.editModalTypeError = false;
  }

  // ── Table row operations ────────────────────────────────────────────────
  addRow(): void {
    if (!this.headItemId) {
      this.showAlert('Please select Head Item Name before adding rows.');
      return;
    }
    if (this.tableRows.length > 0 && !this.tableRows[this.tableRows.length - 1].subItemName.trim()) {
      this.showAlert('Please fill the Sub-Item Name for the current row before adding a new one.');
      return;
    }
    // headSeqNo is unknown (no existing rows to derive from) — fetch it first
    if (this.headSeqNo === 0 && this.tableRows.length === 0) {
      this.boqService.getHeadItemSeqNo(this.headItemId).subscribe({
        next: (res) => {
          this.headSeqNo = res?.seqNo ?? 0;
          this.pushNewRow();
          this.cdr.detectChanges();
        },
        error: () => { this.pushNewRow(); this.cdr.detectChanges(); },
      });
      return;
    }
    this.pushNewRow();
  }

  private pushNewRow(): void {
    const rowCount = this.tableRows.length + 1;
    const paddedCount = String(rowCount).padStart(2, '0');
    // Derive prefix from existing rows when available (avoids stale headSeqNo)
    const seqPrefix = this.tableRows.length > 0
      ? this.tableRows[0].seqNo.split('.')[0]
      : this.headSeqNo.toString();
    const newRow: BoqTableRow = {
      seqNo: `${seqPrefix}.${paddedCount}`,
      subItemName: '',
      qty: 0,
      displayQty: '0.00',
      unit: '',
      unitId: 0,
      rate: 0,
      displayRate: '0.00',
      category: '',
      categoryId: 0,
      hasLevel3Data: false,
      level3Items: [],
      showSubItemError: false,
      isSaved: false,
    };
    this.tableRows.push(newRow);
    this.level2Saved = false;
    this.refreshTablePagination();
  }

  onDeleteRowClick(row: BoqTableRow): void {
    if (!this.isEditMode || !row.id) { this.removeRow(row); return; }
    // If already checked, use cached result
    if (row.level3Fetched) {
      row.hasLevel3Data ? this.showAlert('Cannot delete: row has Level 3 data') : this.removeRow(row);
      this.cdr.detectChanges();
      return;
    }
    // On-demand check — one API call populates all rows
    this.boqService.getLevel3ItemById(this.updateId!).subscribe({
      next: (l3Res) => {
        const l3Items = l3Res?.result && Array.isArray(l3Res.result) ? l3Res.result : [];
        l3Items.forEach((l3Item: any) => {
          const parentRow = this.tableRows.find((r) => r.id === l3Item.subItemid);
          if (parentRow) { parentRow.hasLevel3Data = true; }
        });
        this.tableRows.forEach((r) => { r.level3Fetched = true; });
        row.hasLevel3Data ? this.showAlert('Cannot delete: row has Level 3 data') : this.removeRow(row);
        this.cdr.detectChanges();
      },
      error: () => { this.removeRow(row); this.cdr.detectChanges(); },
    });
  }

  removeRow(row: BoqTableRow): void {
    const index = this.tableRows.indexOf(row);
    if (index > -1) this.tableRows.splice(index, 1);
    this.renumberRows();
    this.refreshTablePagination();
  }

  renumberRows(): void {
    if (this.tableRows.length === 0) return;
    const prefix = this.tableRows[0].seqNo.split('.')[0];
    this.tableRows.forEach((row, i) => {
      row.seqNo = `${prefix}.${String(i + 1).padStart(2, '0')}`;
    });
  }

  onUnitChange(row: BoqTableRow, value: string): void {
    // row.unit already updated by [(ngModel)]; just sync the numeric id
    row.unitId = value ? parseInt(value) : 0;
  }

  onCategoryChange(row: BoqTableRow, value: string): void {
    row.categoryId = value ? parseInt(value) : 0;
  }

  onL3UnitChange(item: Level3Item, value: string): void {
    item.unitId = value ? parseInt(value) : 0;
  }

  refreshTablePagination(): void {
    this.paginationService.updateTotalItems(this.tableRows.length);
    this.paginatedTableRows = this.paginationService.getPaginatedData(this.tableRows);
    this.cdr.detectChanges();
  }

  onTablePaginationChange(state: PaginationState): void {
    this.tablePageOffset = (state.currentPage - 1) * state.entriesPerPage;
    this.paginatedTableRows = this.paginationService.getPaginatedData(this.tableRows);
  }

  // ── Level 3 popup ───────────────────────────────────────────────────────
  openLevel3(row: BoqTableRow): void {
    // Block only rows that have never been persisted to the DB (no id assigned yet)
    const rowIsSaved = !!row.id;
    if (!rowIsSaved && !this.level2Saved) {
      this.showAlert('Please save the BOQ Sub-Items (Level 2) before adding Level 3 details.');
      return;
    }
    const index = this.tableRows.indexOf(row);
    this.level3RowIndex = index;
    const l1 = this.headItemName?.trim() || '';
    const l2 = row.subItemName?.trim() || '';
    this.level3HeadItemDisplay = l1 && l2 ? `${l1} - ${l2}` : l2 || l1 || this.boqMainHeadName || '';

    // Always fetch fresh Level 3 data from API when row has been saved
    if (row.id && this.updateId) {
      this.boqService.getLevel3ItemById(this.updateId).subscribe({
        next: (l3Res) => {
          if (l3Res?.result) {
            const l3Items = Array.isArray(l3Res.result) ? l3Res.result : [l3Res.result];
            // Use headandSubName from first item matching this row
            const matchingItem = l3Items.find((i: any) => i.subItemid === row.id);
            if (matchingItem?.headandSubName) {
              this.level3HeadItemDisplay = matchingItem.headandSubName;
            }
            // Mark hasLevel3Data for each parent row (used by delete check)
            l3Items.forEach((l3Item: any) => {
              const parentRow = this.tableRows.find((r) => r.id === l3Item.subItemid);
              if (parentRow) {
                parentRow.hasLevel3Data = true;
                parentRow.level3Fetched = true;
              }
            });
            this.tableRows.forEach((r) => { r.level3Fetched = true; });
            // Build level3Items directly from API — no cache, no accumulation
            this.level3Items = l3Items
              .filter((l3Item: any) => l3Item.subItemid === row.id)
              .map((l3Item: any) => ({
                id: l3Item.id,
                dFactor: l3Item.decideFactor === 1,
                seqNo: l3Item.seqNo || '',
                level3ItemName: l3Item.level3Item || '',
                qty: l3Item.qty || 0,
                displayQty: (l3Item.qty || 0).toFixed(2),
                unit: l3Item.scaleId?.toString() || '',
                unitId: l3Item.scaleId || 0,
                rate: l3Item.rate || 0,
                matRate: (l3Item.materialrate || 0).toFixed(2),
                labRate: (l3Item.labourrate || 0).toFixed(2),
                ohersRate: (l3Item.othersrate || 0).toFixed(2),
                ohRate: (l3Item.overheadsrate || 0).toFixed(2),
                macRate: (l3Item.machineryrate || 0).toFixed(2),
                dataId: l3Item.workid || 0,
                workCode: l3Item.workcode || '',
                startDate: l3Item.startDate ? l3Item.startDate.split('T')[0] : '',
                endDate: l3Item.endDate ? l3Item.endDate.split('T')[0] : '',
                totalWorkingDays: l3Item.totalDurationDays || 0,
                subItemid: l3Item.subItemid || 0,
                createdBy: l3Item.createdBy || 0,
                createdName: l3Item.createdName || '',
              }));
          } else {
            row.level3Fetched = true;
            this.level3Items = [];
          }
          if (this.level3Items.length === 0) this.addLevel3Row();
          this.level3CurrentPage = 1;
          this.level3PageOffset = 0;
          this.refreshLevel3Pagination();
          this.showLevel3Modal = true;
          this.cdr.detectChanges();
        },
        error: () => {
          row.level3Fetched = true;
          this.level3Items = [];
          this.addLevel3Row();
          this.level3CurrentPage = 1;
          this.level3PageOffset = 0;
          this.refreshLevel3Pagination();
          this.showLevel3Modal = true;
          this.cdr.detectChanges();
        },
      });
      return;
    }

    this.level3Items = (row.level3Items || []).map((item) => ({ ...item }));
    if (this.level3Items.length === 0) {
      this.addLevel3Row();
    }
    this.level3CurrentPage = 1;
    this.level3PageOffset = 0;
    this.refreshLevel3Pagination();
    this.showLevel3Modal = true;
  }

  addLevel3Row(): void {
    const parentSeq =
      this.level3RowIndex >= 0 && this.tableRows[this.level3RowIndex]
        ? this.tableRows[this.level3RowIndex].seqNo
        : '1';
    // Derive next suffix from max existing suffix so deleted seq nos are never reused
    const maxSuffix = this.level3Items.reduce((max, item) => {
      const suffix = parseInt(item.seqNo.split('.').pop() || '0', 10);
      return suffix > max ? suffix : max;
    }, 0);
    this.level3Items.push({
      dFactor: false,
      seqNo: `${parentSeq}.${maxSuffix + 1}`,
      level3ItemName: '',
      qty: 0,
      displayQty: '0.00',
      unit: '',
      unitId: 0,
      rate: '0.00' as any,
      matRate: '0.00' as any,
      labRate: '0.00' as any,
      ohersRate: '0.00' as any,
      ohRate: '0.00' as any,
      macRate: '0.00' as any,
      dataId: 0,
      workCode: '',
      startDate: '',
      endDate: '',
      totalWorkingDays: 0,
    });
    this.refreshLevel3Pagination();
  }

  removeLevel3Row(item: Level3Item): void {
    const hasDataId = item.dataId && item.dataId !== 0;
    const hasWorkCode = item.workCode && item.workCode.trim() !== '';
    if (hasDataId && hasWorkCode) {
      this.showAlert('Cannot delete this row — Data ID and Work Code are associated with it.');
      return;
    }
    const index = this.level3Items.indexOf(item);
    if (index > -1) this.level3Items.splice(index, 1);
    const maxPage = Math.ceil(this.level3Items.length / this.level3EntriesPerPage) || 1;
    if (this.level3CurrentPage > maxPage) this.level3CurrentPage = maxPage;
    this.level3PageOffset = (this.level3CurrentPage - 1) * this.level3EntriesPerPage;
    this.refreshLevel3Pagination();
  }

  refreshLevel3Pagination(): void {
    const start = (this.level3CurrentPage - 1) * this.level3EntriesPerPage;
    this.paginatedLevel3Items = this.level3Items.slice(start, start + this.level3EntriesPerPage);
  }

  get level3TotalPages(): number {
    return Math.ceil(this.level3Items.length / this.level3EntriesPerPage) || 1;
  }

  level3GoToPage(page: number): void {
    if (page < 1 || page > this.level3TotalPages) return;
    this.level3CurrentPage = page;
    this.level3PageOffset = (page - 1) * this.level3EntriesPerPage;
    this.refreshLevel3Pagination();
  }

  level3GetPageNumbers(): (number | string)[] {
    const total = this.level3TotalPages;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | string)[] = [1];
    if (this.level3CurrentPage > 3) pages.push('...');
    for (let i = Math.max(2, this.level3CurrentPage - 1); i <= Math.min(total - 1, this.level3CurrentPage + 1); i++) {
      pages.push(i);
    }
    if (this.level3CurrentPage < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  }

  level3GetStartIndex(): number {
    return this.level3Items.length === 0 ? 0 : this.level3PageOffset + 1;
  }

  level3GetEndIndex(): number {
    return Math.min(this.level3PageOffset + this.level3EntriesPerPage, this.level3Items.length);
  }

  onLevel3EntriesChange(value: number): void {
    this.level3EntriesPerPage = Number(value);
    this.level3CurrentPage = 1;
    this.level3PageOffset = 0;
    this.refreshLevel3Pagination();
  }

  get level3HasExistingData(): boolean {
    if (this.level3RowIndex < 0 || this.level3RowIndex >= this.tableRows.length) return false;
    return this.tableRows[this.level3RowIndex].hasLevel3Data;
  }

  saveLevel3(): void {
    const currentRow = this.tableRows[this.level3RowIndex];
    if (!currentRow) { this.closeLevel3Modal(); return; }

    let hasL3Error = false;
    this.level3Items.forEach((i) => {
      i.showItemError = !i.level3ItemName.trim();
      i.showUnitError = !i.unitId;
      if (i.showItemError || i.showUnitError) hasL3Error = true;
    });
    this.refreshLevel3Pagination();
    if (hasL3Error) { this.showAlert('Please fill Level 3 Item Name and Unit for all rows.'); return; }

    this.level3Saving = true;
    const now = new Date().toISOString();
    const createdBy = this.authService.getEmployeeId() || 0;
    const subItemid = currentRow?.id || 0;

    const buildPayload = (item: Level3Item, id: number) => ({
      id,
      decideFactor: item.dFactor ? 1 : 0,
      seqNo: item.seqNo,
      level3Item: item.level3ItemName,
      qty: item.qty,
      scaleId: item.unitId || 0,
      rate: parseFloat(item.rate?.toString() || '0') || 0,
      materialrate: parseFloat(item.matRate?.toString() || '0') || 0,
      labourrate: parseFloat(item.labRate?.toString() || '0') || 0,
      othersrate: parseFloat(item.ohersRate?.toString() || '0') || 0,
      overheadsrate: parseFloat(item.ohRate?.toString() || '0') || 0,
      machineryrate: parseFloat(item.macRate?.toString() || '0') || 0,
      workcode: item.workCode || '0',
      startDate: item.startDate || null,
      endDate: item.endDate || null,
      totalDurationDays: item.totalWorkingDays || 0,
      projectid: parseInt(this.projectId),
      siteId: parseInt(this.siteId),
      headItemid: parseInt(this.headItemId),
      subItemid: item.subItemid || subItemid,
         headSeqno: parseInt(currentRow.seqNo.split('.')[0]) || 0,
      subSeqno: this.parseSubSeqNo(currentRow.seqNo),
      workid: item.dataId || 0,
      itemid: 0,
      workstatus: 'N',
      approveStatus: 'N',
      createdBy: item.createdBy || createdBy,
      createdDt: now,
      projectName: '',
      siteName: '',
      scaleName: '',
      createdName: item.createdName || this.preparedBy,
    });

    const call$ = this.level3HasExistingData
      ? this.boqService.updateLevel3Item(this.level3Items.map((i) => buildPayload(i, i.id || 0)), parseInt(this.headItemId) || 0)
      : this.boqService.addLevel3Item(this.level3Items.map((i) => buildPayload(i, 0)));

    const isUpdate = this.level3HasExistingData;
    call$.subscribe({
      next: (res) => {
        this.level3Saving = false;
        if (res?.success === false) {
          this.showAlert(res.message || 'Failed to save Level 3 items.');
          this.cdr.detectChanges();
          return;
        }
        currentRow.level3Items = [...this.level3Items];
        currentRow.hasLevel3Data = this.level3Items.some((i) => i.level3ItemName.trim() !== '');
        this.closeLevel3Modal();
        this.successModalService.show({
          message: res?.message || (isUpdate ? 'Level 3 items updated successfully.' : 'Level 3 items saved successfully.'),
          autoHideDuration: 2000,
        });
      },
      error: () => {
        this.level3Saving = false;
        this.showAlert('Failed to save Level 3 items. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  closeLevel3Modal(): void {
    this.showLevel3Modal = false;
    this.level3RowIndex = -1;
    this.level3Items = [];
    this.paginatedLevel3Items = [];
    this.level3HeadItemDisplay = '';
    this.level3CurrentPage = 1;
    this.level3PageOffset = 0;
    this.refreshTablePagination();
  }

  // ── Data Work Rate Details modal ────────────────────────────────────────
  openDataWorkRateModal(item: Level3Item): void {
    this.dataWorkRateTargetItem = item;
    this.dataWorkRateShowAll = false;
    this.dataWorkRateSubmitted = false;
    this.dataWorkRateSearch = '';
    this.showDataWorkRateModal = true;
  }

  closeDataWorkRateModal(): void {
    this.showDataWorkRateModal = false;
    this.dataWorkRateTargetItem = null;
    this.dataWorkRateSearch = '';
    this.dataWorkRateShowAll = false;
    this.dataWorkRateSubmitted = false;
  }

  onDataWorkRateSubmit(): void {
    this.dataWorkRateSubmitted = true;
  }

  onDataWorkRateCancelSearch(): void {
    this.dataWorkRateSearch = '';
  }

  selectDataWorkRate(row: DataWorkRateRow): void {
    if (this.dataWorkRateTargetItem) {
      const item = this.dataWorkRateTargetItem as any;
      item.rate = row.rate.toFixed(2);
      item.matRate = row.matRate.toFixed(2);
      item.labRate = row.labRate.toFixed(2);
      item.ohersRate = row.othRate.toFixed(2);
      item.ohRate = row.ohRate.toFixed(2);
      item.macRate = row.macRate.toFixed(2);
      this.dataWorkRateTargetItem.workCode = row.workcode;
    }
    this.closeDataWorkRateModal();
  }

  get filteredDataWorkRateRows(): DataWorkRateRow[] {
    if (!this.dataWorkRateSearch.trim()) return this.dataWorkRateData;
    const s = this.dataWorkRateSearch.toLowerCase();
    return this.dataWorkRateData.filter(
      (r) => r.workcode.toLowerCase().includes(s) || r.workName.toLowerCase().includes(s),
    );
  }

  get showDataWorkRateTable(): boolean {
    return this.dataWorkRateShowAll && this.dataWorkRateSubmitted;
  }

  // ── Title case helper ───────────────────────────────────────────────────
  private toTitleCase(value: string): string {
    return value.replace(/\b\w/g, (char) => char.toUpperCase());
  }

  onAddHeadItemNameInput(value: string): void {
    this.addHeadItemModalName = this.toTitleCase(value);
    this.addModalNameError = false;
  }

  onEditHeadItemNameInput(value: string): void {
    this.editHeadItemModalName = this.toTitleCase(value);
    this.editModalNameError = false;
  }

  onSubItemNameInput(event: Event, row: BoqTableRow): void {
    const input = event.target as HTMLInputElement;
    const pos = input.selectionStart ?? 0;
    const val = this.toTitleCase(input.value);
    input.value = val;
    row.subItemName = val;
    input.setSelectionRange(pos, pos);
    row.showSubItemError = false;
  }

  onLevel3ItemNameInput(event: Event, item: Level3Item): void {
    const input = event.target as HTMLInputElement;
    const pos = input.selectionStart ?? 0;
    const val = this.toTitleCase(input.value);
    input.value = val;
    item.level3ItemName = val;
    input.setSelectionRange(pos, pos);
    item.showItemError = false;
  }

  // ── Inline numeric inputs ───────────────────────────────────────────────
  onQtyInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) value = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = value;
  }

  onRateInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) value = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = value;
  }

  onLevel3NumericInput(event: Event, obj: any, key: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    if (key === 'displayQty') {
      obj.displayQty = val;
      obj.qty = parseFloat(val) || 0;
    } else {
      obj[key] = parseFloat(val) || 0;
    }
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const allowed = ['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '.'];
    if (allowed.includes(event.key)) return;
    if (!/[0-9]/.test(event.key)) event.preventDefault();
  }

  onQtyFocus(event: FocusEvent, row: BoqTableRow): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;
    if (currentValue === '0' || currentValue === '0.0' || currentValue === '0.00' || parseFloat(currentValue) === 0) {
      input.value = '';
    }
  }

  onQtyBlur(event: FocusEvent, row: BoqTableRow): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      row.qty = 0;
      row.displayQty = '0.00';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        row.qty = num;
        row.displayQty = num.toFixed(2);
      } else {
        input.value = '0.00';
        row.qty = 0;
        row.displayQty = '0.00';
      }
    }
  }

  onRowRateFocus(event: FocusEvent, row: BoqTableRow): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;
    if (currentValue === '0' || currentValue === '0.0' || currentValue === '0.00' || parseFloat(currentValue) === 0) {
      input.value = '';
    }
  }

  onRowRateBlur(event: FocusEvent, row: BoqTableRow): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      row.rate = 0;
      row.displayRate = '0.00';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        row.rate = num;
        row.displayRate = num.toFixed(2);
      } else {
        input.value = '0.00';
        row.rate = 0;
        row.displayRate = '0.00';
      }
    }
  }

  onL3QtyFocus(event: FocusEvent, item: Level3Item): void {
    if (item.qty === 0) { (event.target as HTMLInputElement).value = ''; item.displayQty = ''; }
  }

  onL3QtyBlur(event: FocusEvent, item: Level3Item): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    if (!val) { item.qty = 0; item.displayQty = '0.00'; input.value = '0.00'; }
    else {
      const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
      item.qty = num;
      item.displayQty = num.toFixed(2);
      input.value = item.displayQty;
    }
  }

  onL3FieldFocus(event: FocusEvent, item: any, fieldName: string): void {
    const val = item[fieldName];
    if (val === 0 || val === '0' || val === '0.0' || val === '0.00') {
      (event.target as HTMLInputElement).value = '';
      item[fieldName] = '';
    }
  }

  onL3FieldBlur(event: FocusEvent, item: any, fieldName: string): void {
    const val = (event.target as HTMLInputElement).value.trim();
    if (!val) {
      item[fieldName] = '0.00';
      (event.target as HTMLInputElement).value = '0.00';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      item[fieldName] = isNaN(num) ? '0.00' : num.toFixed(2);
      (event.target as HTMLInputElement).value = item[fieldName];
    }
  }

  onL3DecimalInput(event: Event, item: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) val = parts[0] + '.' + parts[1].slice(0, 2);
    input.value = val;
    item[fieldName] = val;
  }

  onL3DataIdInput(event: Event, item: any): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.replace(/[^0-9]/g, '');
    input.value = val;
    item.dataId = val === '' ? '' : parseInt(val, 10);
  }

  onL3WorkCodeFocus(event: FocusEvent, item: any): void {
    const val = (item.workCode || '').trim();
    if (!val || val === '-') item.workCode = '';
  }

  onL3WorkCodeBlur(event: FocusEvent, item: any): void {
    item.workCode = ((event.target as HTMLInputElement).value || '').trim();
  }

  onL3DateChange(item: Level3Item): void {
    if (item.startDate && item.endDate) {
      const start = new Date(item.startDate);
      const end = new Date(item.endDate);
      const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      item.totalWorkingDays = diff >= 0 ? diff + 1 : 0;
    } else {
      item.totalWorkingDays = 0;
    }
  }

  onL3DataIdFocus(event: FocusEvent, item: any): void {
    if (item.dataId === 0 || item.dataId === '0' || item.dataId === '') {
      (event.target as HTMLInputElement).value = '';
      item.dataId = '';
    }
  }

  onL3DataIdBlur(event: FocusEvent, item: any): void {
    const val = ((event.target as HTMLInputElement).value || '').trim();
    if (!val) {
      item.dataId = 0;
      (event.target as HTMLInputElement).value = '0';
    } else {
      const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
      item.dataId = isNaN(num) ? 0 : num;
      (event.target as HTMLInputElement).value = item.dataId.toString();
    }
  }

  // Converts seqNo like "4.1" → 4.01, "4.12" → 4.12 (float for API)
  parseSubSeqNo(seqNo: string): number {
    if (!seqNo) return 0;
    const parts = seqNo.split('.');
    if (parts.length < 2) return parseFloat(seqNo) || 0;
    const major = parts[0];
    const minor = parts[1].padStart(2, '0');
    return parseFloat(`${major}.${minor}`) || 0;
  }

  // ── Validation ──────────────────────────────────────────────────────────
  clearFieldError(field: string): void {
    this.fieldValidationErrors[field] = false;
  }

  validate(): boolean {
    this.fieldValidationErrors = {};
    this.tableRows.forEach((r) => (r.showSubItemError = false));
    let valid = true;

    if (!this.boqMainHeadId) { this.fieldValidationErrors['boqMainHead'] = true; valid = false; }
    if (!this.projectId) { this.fieldValidationErrors['projectName'] = true; valid = false; }
    if (!this.siteId) { this.fieldValidationErrors['siteName'] = true; valid = false; }
    if (!this.headItemId) { this.fieldValidationErrors['headItemName'] = true; valid = false; }

    let hasEmptySubItem = false;
    this.tableRows.forEach((row) => {
      if (!row.subItemName.trim()) { row.showSubItemError = true; hasEmptySubItem = true; valid = false; }
    });
    if (hasEmptySubItem) { this.showAlert('Please enter all Sub-Item Names in the table.'); }

    return valid;
  }

  // ── Save (Level 2 sub-items) ─────────────────────────────────────────────
  onSave(): void {
    if (!this.validate()) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (this.tableRows.length === 0) { this.showAlert('Please add at least one BOQ Sub-Item before saving.'); return; }

    this.isSaving = true;
    const now = new Date().toISOString();
    const createdBy = this.authService.getEmployeeId() || 0;

    const payload = this.tableRows.map((row) => ({
      id: 0,
      subSeqNo: this.parseSubSeqNo(row.seqNo),
      subItem: row.subItemName.trim(),
      qty: row.qty,
      scaleID: row.unitId || 0,
      rate: row.rate,
      categoryId: row.categoryId || 0,
      materialrate: 0,
      labourrate: 0,
      workcode: '0',
      subWorkid: 0,
      subItemid: 0,
      workstatus: 'N',
      approveStatus: 'N',
      projectid: parseInt(this.projectId),
      siteid: parseInt(this.siteId),
      headItemid: parseInt(this.headItemId),
      createdBy,
      createdName: this.preparedBy,
      createdDt: now,
      projectName: '',
      siteName: '',
      scaleName: '',
    }));

    this.boqService.addSubItem(payload).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.level2Saved = true;
        this.successModalService.show({
          message: res?.message || 'BOQ Sub-Items saved successfully.',
          autoHideDuration: 2000,
          autoRedirectUrl: '/project-boq-estimation-list',
        });
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSaving = false;
        this.showAlert('Failed to save BOQ Sub-Items. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // ── Update (Level 2 only) ────────────────────────────────────────────────
  onUpdate(): void {
    if (!this.validate()) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (this.tableRows.length === 0) { this.showAlert('Please add at least one BOQ Sub-Item before updating'); return; }
    this.isUpdating = true;
    const now = new Date().toISOString();

    const level2Payload = this.tableRows.map((row) => ({
      id: row.id || 0,
      subItem: row.subItemName.trim(),
      headItemid: parseInt(this.headItemId),
      projectid: parseInt(this.projectId),
      siteid: parseInt(this.siteId),
      subSeqNo: this.parseSubSeqNo(row.seqNo),
      qty: row.qty,
      rate: row.rate,
      scaleID: row.unitId || 0,
      materialrate: 0,
      labourrate: 0,
      categoryId: row.categoryId || 0,
      subWorkid: 0,
      subItemid: 0,
      workstatus: 'N',
      workcode: '0',
      createdBy: row.createdBy || this.authService.getEmployeeId() || 0,
      createdDt: now,
      approveStatus: 'N',
      projectName: '',
      siteName: '',
      scaleName: '',
      createdName: this.preparedBy,
    }));

this.boqService.updateSubItem(level2Payload).subscribe({
  next: (res) => {
    this.isUpdating = false;

    if (res?.success === false) {
      this.showAlert(
        res?.message || 'Failed to update BOQ Sub-Items.'
      );
      this.cdr.detectChanges();
      return;
    }

    this.level2Saved = true;

    this.successModalService.show({
      message: res?.message || 'BOQ Sub-Items updated successfully.',
      autoHideDuration: 2000,
      autoRedirectUrl: '/project-boq-estimation-list',
    });

    this.cdr.detectChanges();
  },
    });
  }

  onClearClick(): void { this.showClearConfirm = true; }
  onClearConfirmed(): void { this.showClearConfirm = false; this.clearForm(); }
  onClearCancelled(): void { this.showClearConfirm = false; }

  clearForm(): void {
    this.entryDate = this.getCurrentDate();
    this.boqMainHeadId = '';
    this.boqMainHeadName = '';
    this.projectId = '';
    this.projectName = '';
    this.siteId = '';
    this.siteName_ = '';
    this.headItemId = '';
    this.headItemName = '';
    this.tableRows = [];
    this.paginatedTableRows = [];
    this.tablePageOffset = 0;
    this.level2Saved = false;
    this.paginationService.initialize(0, 10);
    this.fieldValidationErrors = {};
  }

  onCancel(): void { this.router.navigate(['/project-boq-estimation-list']); }

  showAlert(msg: string): void { this.alertModalMessage = msg; this.showAlertModal = true; }
  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; }

  // ── Edit mode ───────────────────────────────────────────────────────────
  checkEditMode(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['id'] && params['edit'] === '1') {
        this.isEditMode = true;
        this.updateId = +params['id'];
        this.level2Saved = true;
        this.loadForEdit(this.updateId);
      } else if (params['id'] && params['view'] === '1') {
        this.isViewMode = true;
        this.updateId = +params['id'];
        this.level2Saved = true;
        this.loadForEdit(this.updateId);
      }
    });
  }

  loadForEdit(id: number): void {
    this.boqService.getHeadItemById(id).subscribe({
      next: (res) => {
        if (res?.result) {
          const r = res.result;
          this.entryDate = r.entryDate ? r.entryDate.split('T')[0] : this.getCurrentDate();
          this.boqMainHeadId = r.mainHeadId?.toString() || '';
          this.boqMainHeadName = r.boqMasterHeaditemName || '';
          this.projectId = r.projectid?.toString() || '';
          this.projectName = r.projectName || '';
          this.siteId = r.siteId?.toString() || '';
          this.siteName_ = r.siteName || '';
          this.headItemId = r.id?.toString() || '';
          this.headItemName = r.headItemName || '';
          this.preparedBy = r.createdName || this.authService.getEmployeeName() || '';

          if (this.projectId) this.loadSites(this.projectId);
          // loadHeadItemNames needs projectId + siteId set above before calling
          this.loadHeadItemNames();
          this.cdr.detectChanges();
        }
      },
      error: () => { this.showAlert('Failed to load BOQ Estimation data.'); this.cdr.detectChanges(); },
    });

    this.boqService.getSubItemById(id).subscribe({
      next: (res) => {
        if (res?.result) {
          const items = Array.isArray(res.result) ? res.result : [res.result];
          this.tableRows = items.map((item: any) => ({
            id: item.id,
              seqNo: item.subSeqNo != null ? parseFloat(item.subSeqNo).toFixed(2) : '',
            subItemName: item.subItem || '',
            qty: item.qty || 0,
            displayQty: (item.qty || 0).toFixed(2),
            unit: item.scaleID ? item.scaleID.toString() : '',
            unitId: item.scaleID || 0,
            rate: item.rate || 0,
            displayRate: (item.rate || 0).toFixed(2),
            category: item.categoryId ? item.categoryId.toString() : '',
            categoryId: item.categoryId || 0,
            hasLevel3Data: false,
            level3Fetched: false,
            level3Items: [],
            createdBy: item.createdBy || 0,
            showSubItemError: false,
            isSaved: true,
          }));
          // Persist the seq prefix so addRow() stays correct even after all rows are deleted
          if (this.tableRows.length > 0) {
            this.headSeqNo = parseInt(this.tableRows[0].seqNo.split('.')[0]) || 0;
          }
          this.refreshTablePagination();
          this.cdr.detectChanges();
        }
      },
      error: () => { this.cdr.detectChanges(); },
    });
  }
}
