import {
  ChangeDetectorRef,
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  OnDestroy,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  ProjectData,
  SiteData,
  MaterialHeadData,
  MaterialSubItemData,
  FromMaterialData,
  ToMaterialData,
  AdjustmentMaterial,
} from './material-transfer-adjustment.interfaces';
import { MaterialTransferAdjustmentService } from './material-transfer-adjustment.service';
import {
  MaterialTransferAdjustmentValidatorService,
  ValidationResult,
} from '../../../../services/validation/material-transfer-adjustment.validator.service';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';

@Component({
  selector: 'app-material-transfer-adjustment',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    PaginationComponent,
  ],
  templateUrl: './material-transfer-adjustment.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MaterialTransferAdjustmentComponent implements OnInit, OnDestroy {
  icons = { trash: faTrashAlt };
  private validationTimeout: any = null;

  // Form
  adjustmentForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // State
  isEditMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();
  invalidMaterialNames: Set<string> = new Set();

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Dropdown Data - Projects
  projectsLoading: boolean = false;
  originalProjects: ProjectData[] = [];
  projectOptions: SelectOption[] = [];

  // Dropdown Data - Sites
  sitesLoading: boolean = false;
  originalSites: SiteData[] = [];
  siteOptions: SelectOption[] = [];

  // Dropdown Data - Material Head
  materialHeadsLoading: boolean = false;
  originalMaterialHeads: MaterialHeadData[] = [];
  materialHeadOptions: SelectOption[] = [];

  // Dropdown Data - Material SubItem
  materialSubItemsLoading: boolean = false;
  originalMaterialSubItems: MaterialSubItemData[] = [];
  materialSubItemOptions: SelectOption[] = [];

  // Dropdown Data - From Material
  fromMaterialsLoading: boolean = false;
  originalFromMaterials: FromMaterialData[] = [];
  fromMaterialOptions: SelectOption[] = [];

  // Dropdown Data - To Material
  toMaterialsLoading: boolean = false;
  originalToMaterials: ToMaterialData[] = [];
  toMaterialOptions: SelectOption[] = [];

  // Type options
  typeOptions: SelectOption[] = [
    { value: 'CON', label: 'CONVERSION' },
  ];

  // Material Entry Fields (standalone)
  fromMaterialName: string = '';
  toMaterialName: string = '';
  fromMaterialUnit: string = '';
  toMaterialUnit: string = '';
  materialStockQty: string = '';
  qty: string = '';
  materialRemarks: string = '';
  qtyValidated: boolean = false;

  // Material tracking
  private currentFromMaterialId: number = 0;
  private currentFromMaterialUnitId: number = 0;
  private currentToMaterialId: number = 0;
  private currentToMaterialUnitId: number = 0;

  // Display values for focus/blur
  displayStockQty: string = '';
  displayQty: string = '';

  // Materials Table
  materials: AdjustmentMaterial[] = [];
  paginatedMaterials: AdjustmentMaterial[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Transfer Adjustment',
    redirectURL: '/material-transfer-adjustment-list',
    rightButtonText: 'List',
    skipValidation: true,
  };

  constructor(
    private fb: FormBuilder,
    private adjustmentService: MaterialTransferAdjustmentService,
    private adjustmentValidator: MaterialTransferAdjustmentValidatorService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private paginationService: PaginationService
  ) {}

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  ngOnInit(): void {
    this.initializeForm();
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode) {
        this.scrollToTop();
        this.fetchProjectsThenAdjustment(Number(id));
      } else {
        this.generateNextAdjustmentNo();
        setTimeout(() => {
          this.paginationService.initialize(0, 5);
          this.paginatedMaterials = [];
        });
      }
    });
    if (!this.isEditMode) {
      this.fetchProjects();
      this.fetchMaterialHeads();
    }
  }

  ngOnDestroy(): void {
    if (this.validationTimeout) {
      clearTimeout(this.validationTimeout);
    }
  }

  initializeForm(): void {
    this.adjustmentForm = this.fb.group({
      adjustmentNo: [''],
      date: [this.getCurrentDate(), Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      materialHeadName: [''],
      materialSubItemName: [''],
      typeName: ['CONVERSION'],
      remarks: [''],
      preparedBy: ['VEENUS'],
    });

    this.adjustmentForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('projectName');
      this.onProjectChange(value);
    });

    this.adjustmentForm.get('siteName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('siteName');
      this.onSiteChange(value);
    });

    this.adjustmentForm.get('materialHeadName')?.valueChanges.subscribe((value) => {
      this.onMaterialHeadChange(value);
    });

    this.adjustmentForm.get('materialSubItemName')?.valueChanges.subscribe((value) => {
      this.onMaterialSubItemChange(value);
    });

    this.adjustmentForm.get('date')?.valueChanges.subscribe(() => {
      this.clearFieldError('date');
    });
  }

  // -------------------------------------------------------------------------
  // Auto Number
  // -------------------------------------------------------------------------
  generateNextAdjustmentNo(): void {
    this.adjustmentService.generateNextAdjustmentNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.adjustmentForm.patchValue({
              adjustmentNo: response.entryAutoNo,
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => console.error('Error generating adjustment number:', error),
    });
  }

  // -------------------------------------------------------------------------
  // Fetch Projects
  // -------------------------------------------------------------------------
  fetchProjects(): void {
    this.projectsLoading = true;
    this.adjustmentService.getProjectsList(1, 'A').subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error fetching projects:', error),
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private fetchProjectsThenAdjustment(id: number): void {
    this.projectsLoading = true;
    this.adjustmentService.getProjectsList(1, 'A').subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
          this.fetchMaterialHeads();
          this.fetchAdjustmentById(id);
        }
      },
      error: (error) => {
        console.error('Error fetching projects:', error);
        this.showAlert('Failed to load projects');
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Fetch Sites
  // -------------------------------------------------------------------------
  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.adjustmentService.getSitesByProject(projectId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalSites = response.result;
          this.siteOptions = this.originalSites.map((s) => ({
            value: s.siteName.trim(),
            label: s.siteName.trim(),
          }));
        } else {
          this.originalSites = [];
          this.siteOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching sites:', error);
        this.showAlert('Failed to load sites');
        this.originalSites = [];
        this.siteOptions = [];
      },
      complete: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Fetch Material Heads
  // -------------------------------------------------------------------------
  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.adjustmentService.getMaterialHeadItems().subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterialHeads = response.result;
          this.materialHeadOptions = response.result.map((h: any) => ({
            value: h.materialHeadName?.trim() || h.name?.trim(),
            label: h.materialHeadName?.trim() || h.name?.trim(),
          }));
        } else {
          this.originalMaterialHeads = [];
          this.materialHeadOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching material heads:', error);
        this.originalMaterialHeads = [];
        this.materialHeadOptions = [];
      },
      complete: () => {
        this.materialHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Fetch Material Sub Items
  // -------------------------------------------------------------------------
  fetchMaterialSubItems(headId: number): void {
    this.materialSubItemsLoading = true;
    this.adjustmentService.getMaterialSubByHead(headId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterialSubItems = response.result;
          this.materialSubItemOptions = response.result.map((s: any) => ({
            value: s.materialSubName?.trim() || s.name?.trim(),
            label: s.materialSubName?.trim() || s.name?.trim(),
          }));
        } else {
          this.originalMaterialSubItems = [];
          this.materialSubItemOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching material sub items:', error);
        this.originalMaterialSubItems = [];
        this.materialSubItemOptions = [];
      },
      complete: () => {
        this.materialSubItemsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Fetch From Materials
  // -------------------------------------------------------------------------
  fetchFromMaterials(projectId: number, siteId: number, materialSubId: number): void {
    this.fromMaterialsLoading = true;
    this.adjustmentService.getFromMaterialName(projectId, siteId, materialSubId).subscribe({
      next: (response) => {
        if (response?.success && response.response) {
          this.originalFromMaterials = response.response;
          this.fromMaterialOptions = response.response.map((m: any) => ({
            value: m.materialName?.trim(),
            label: m.materialName?.trim(),
          }));
        } else {
          this.originalFromMaterials = [];
          this.fromMaterialOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching from materials:', error);
        this.originalFromMaterials = [];
        this.fromMaterialOptions = [];
      },
      complete: () => {
        this.fromMaterialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Fetch To Materials
  // -------------------------------------------------------------------------
  fetchToMaterials(materialHeadId: number, materialSubItemId: number): void {
    this.toMaterialsLoading = true;
    this.adjustmentService.getToMaterialName(materialHeadId, materialSubItemId).subscribe({
      next: (response) => {
        if (response?.success && response.response) {
          this.originalToMaterials = response.response;
          this.toMaterialOptions = response.response.map((m: any) => ({
            value: m.materialName?.trim(),
            label: m.materialName?.trim(),
          }));
        } else {
          this.originalToMaterials = [];
          this.toMaterialOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching to materials:', error);
        this.originalToMaterials = [];
        this.toMaterialOptions = [];
      },
      complete: () => {
        this.toMaterialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Cascading Change Handlers
  // -------------------------------------------------------------------------
  onProjectChange(projectName: string): void {
    const selectedProject = this.originalProjects.find(
      (p) => p.projectName === projectName
    );

    this.sitesLoading = true;

    // Reset dependent fields
    this.adjustmentForm.patchValue({
      siteName: '',
    });
    this.siteOptions = [];
    this.resetMaterialEntryFields();

    if (selectedProject) {
      this.fetchSites(selectedProject.id);
    } else {
      this.sitesLoading = false;
      this.siteOptions = [];
    }
  }

  onSiteChange(siteName: string): void {
    this.resetMaterialEntryFields();
    // fromMaterials depend on project + site + subItem, will be fetched when subItem changes
  }

  onMaterialHeadChange(headName: string): void {
    const selectedHead = this.originalMaterialHeads.find(
      (h) => (h.materialHeadName || (h as any).name) === headName
    );

    // Reset dependent fields
    this.adjustmentForm.patchValue({ materialSubItemName: '' });
    this.materialSubItemOptions = [];
    this.originalMaterialSubItems = [];
    this.fromMaterialOptions = [];
    this.originalFromMaterials = [];
    this.toMaterialOptions = [];
    this.originalToMaterials = [];
    this.resetMaterialEntryFields();

    if (selectedHead) {
      this.fetchMaterialSubItems(selectedHead.id);
    }
  }

  onMaterialSubItemChange(subItemName: string): void {
    const selectedSubItem = this.originalMaterialSubItems.find(
      (s) => (s.materialSubName || (s as any).name) === subItemName
    );

    // Reset from/to materials
    this.fromMaterialOptions = [];
    this.originalFromMaterials = [];
    this.toMaterialOptions = [];
    this.originalToMaterials = [];
    this.resetMaterialEntryFields();

    if (!selectedSubItem) return;

    // Fetch To Materials (needs headId + subItemId)
    const headName = this.adjustmentForm.get('materialHeadName')?.value;
    const selectedHead = this.originalMaterialHeads.find(
      (h) => (h.materialHeadName || (h as any).name) === headName
    );
    if (selectedHead) {
      this.fetchToMaterials(selectedHead.id, selectedSubItem.id);
    }

    // Fetch From Materials (needs projectId + siteId + subItemId)
    const projectName = this.adjustmentForm.get('projectName')?.value;
    const siteName = this.adjustmentForm.get('siteName')?.value;
    const project = this.originalProjects.find((p) => p.projectName === projectName);
    const site = this.originalSites.find((s) => s.siteName === siteName);

    if (project && site) {
      this.fetchFromMaterials(project.id, site.id, selectedSubItem.id);
    }
  }

  onFromMaterialNameChange(selectedName: string): void {
    this.qtyValidated = false;

    if (this.adjustmentValidator.isMaterialDuplicate(selectedName, this.materials)) {
      this.showAlert('Material Already Exists');
      setTimeout(() => {
        this.fromMaterialName = '';
        this.cdr.detectChanges();
      });
      return;
    }

    this.fromMaterialUnit = '';
    this.materialStockQty = '';
    this.qty = '';
    this.displayStockQty = '';
    this.displayQty = '';
    this.currentFromMaterialId = 0;
    this.currentFromMaterialUnitId = 0;

    const name = selectedName?.trim();
    if (!name) return;

    const material = this.originalFromMaterials.find((m) => m.materialName?.trim() === name);
    if (!material) return;

    this.currentFromMaterialId = material.id;

    // Use scaleName/scaleId from the FromMaterialName API response directly
    this.fromMaterialUnit = (material as any).scaleName?.trim() || '';
    this.currentFromMaterialUnitId = (material as any).scaleId || 0;

    // Fetch Stock Qty
    const projectName = this.adjustmentForm.get('projectName')?.value;
    const siteName = this.adjustmentForm.get('siteName')?.value;
    const project = this.originalProjects.find((p) => p.projectName === projectName);
    const site = this.originalSites.find((s) => s.siteName === siteName);

    if (project && site) {
      this.adjustmentService.getStockAndBalQty(project.id, site.id, material.id).subscribe({
        next: (res) => {
          this.ngZone.run(() => {
            if (res?.success && res.result) {
              const stk = res.result.stockQty || 0;
              this.materialStockQty = stk.toString();
              this.displayStockQty = stk.toFixed(2);
            } else {
              this.materialStockQty = '0';
              this.displayStockQty = '0.00';
            }
            this.cdr.detectChanges();
          });
        },
        error: () => {
          this.materialStockQty = '0';
          this.displayStockQty = '0.00';
        },
      });
    } else {
      this.materialStockQty = '0';
      this.displayStockQty = '0.00';
    }
  }

  onToMaterialNameChange(selectedName: string): void {
    this.toMaterialUnit = '';
    this.currentToMaterialId = 0;
    this.currentToMaterialUnitId = 0;

    const name = selectedName?.trim();
    if (!name) return;

    const material = this.originalToMaterials.find((m) => m.materialName?.trim() === name);
    if (!material) return;

    this.currentToMaterialId = material.id;

    // Use scaleName/scaleId from the ToMaterialName API response directly
    this.toMaterialUnit = (material as any).scaleName?.trim() || '';
    this.currentToMaterialUnitId = (material as any).scaleId || 0;
    this.cdr.detectChanges();
  }

  // -------------------------------------------------------------------------
  // Numeric Input Handlers
  // -------------------------------------------------------------------------
  blockNonNumeric(event: KeyboardEvent): void {
    this.adjustmentValidator.blockNonNumeric(event);
  }

  onQtyInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = this.adjustmentValidator.sanitizeDecimalInput(event);
    const stock = parseFloat(this.materialStockQty) || 0;
    const currentQty = parseFloat(val) || 0;

    this.qtyValidated = false;

    if (currentQty > stock && stock > 0) {
      this.showAlert('Qty cannot be greater than Stock Qty');
      this.qty = stock.toFixed(2);
      this.displayQty = stock.toFixed(2);
      input.value = stock.toFixed(2);
    } else {
      this.qty = val;
      this.displayQty = val;
    }
  }

  onQtyFocus(): void {
    if (this.displayQty === '0.00' || this.displayQty === '0') {
      this.displayQty = '';
    }
    this.qtyValidated = false;
  }

  onQtyBlur(): void {
    const val = this.displayQty;
    if (!val || val === '' || isNaN(parseFloat(val))) {
      this.displayQty = '';
      this.qty = '';
    } else {
      const num = parseFloat(val);
      this.displayQty = num.toFixed(2);
      this.qty = num.toFixed(2);
    }
  }

  // Table inline qty handlers
  onTableQtyFocus(event: any, item: AdjustmentMaterial): void {
    if (item.displayQty === '0.00' || item.displayQty === '0') {
      item.displayQty = '';
    }
  }

  onTableQtyInput(item: AdjustmentMaterial): void {
    const val = item.displayQty || '';
    const stock = item.stockQty || 0;

    this.invalidMaterialNames.clear();

    if (val && val !== '') {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (num > stock && stock > 0) {
          this.showAlert('Qty cannot be greater than Stock Qty');
          item.qty = stock;
          item.displayQty = stock.toFixed(2);
        } else {
          item.qty = num;
        }
      }
    } else {
      item.qty = 0;
    }
  }

  onTableQtyBlur(event: any, item: AdjustmentMaterial): void {
    let val = (item.displayQty || '').trim();
    const stock = item.stockQty || 0;

    if (!val || val === '') {
      item.qty = 0;
      item.displayQty = '0.00';
    } else {
      let num = parseFloat(val);
      if (isNaN(num)) num = 0;

      if (num > stock && stock > 0) {
        this.showAlert('Qty cannot be greater than Stock Qty');
        num = stock;
      }

      item.qty = num;
      item.displayQty = num.toFixed(2);
    }
  }

  // -------------------------------------------------------------------------
  // Add / Remove Material
  // -------------------------------------------------------------------------
  addMaterialToTable(): void {
    const headName = this.adjustmentForm.get('materialHeadName')?.value;
    const subItemName = this.adjustmentForm.get('materialSubItemName')?.value;

    const selectedHead = this.originalMaterialHeads.find(
      (h) => (h.materialHeadName || (h as any).name) === headName
    );
    const selectedSubItem = this.originalMaterialSubItems.find(
      (s) => (s.materialSubName || (s as any).name) === subItemName
    );

    const validation = this.adjustmentValidator.validateMaterialBeforeAdd({
      fromMaterialName: this.fromMaterialName,
      toMaterialName: this.toMaterialName,
      materialStockQty: this.parseNumber(this.displayStockQty),
      materialQty: this.parseNumber(this.displayQty),
      materials: this.materials,
    });

    if (!validation.isValid) {
      if (validation.errorField === 'qty') {
        this.qtyValidated = true;
      }
      this.showAlert(validation.error || 'Invalid material');
      return;
    }

    this.qtyValidated = false;

    const qtyValue = this.parseNumber(this.displayQty);
    const newMaterial: AdjustmentMaterial = {
      sno: this.materials.length + 1,
      fromMaterialId: this.currentFromMaterialId,
      fromMaterialName: this.fromMaterialName,
      fromMaterialUnit: this.fromMaterialUnit,
      fromMaterialUnitId: this.currentFromMaterialUnitId,
      toMaterialId: this.currentToMaterialId,
      toMaterialName: this.toMaterialName,
      toMaterialUnit: this.toMaterialUnit,
      toMaterialUnitId: this.currentToMaterialUnitId,
      materialHeadId: selectedHead?.id || 0,
      materialHeadName: headName || '',
      materialSubItemId: selectedSubItem?.id || 0,
      materialSubItemName: subItemName || '',
      stockQty: this.parseNumber(this.displayStockQty),
      qty: qtyValue,
      displayQty: qtyValue.toFixed(2),
      remarks: this.materialRemarks,
    };

    this.materials = [...this.materials, newMaterial];
    this.updatePagination();

    // Reset entry fields
    this.fromMaterialName = '';
    this.toMaterialName = '';
    this.fromMaterialUnit = '';
    this.toMaterialUnit = '';
    this.displayStockQty = '';
    this.displayQty = '';
    this.materialStockQty = '';
    this.qty = '';
    this.materialRemarks = '';
    this.currentFromMaterialId = 0;
    this.currentFromMaterialUnitId = 0;
    this.currentToMaterialId = 0;
    this.currentToMaterialUnitId = 0;
    this.qtyValidated = false;
  }

  removeMaterial(index: number): void {
    const state = this.paginationService.getCurrentState();
    const actualIndex = (state.currentPage - 1) * state.entriesPerPage + index;
    this.materials.splice(actualIndex, 1);
    this.updatePagination();
  }

  // -------------------------------------------------------------------------
  // Pagination
  // -------------------------------------------------------------------------
  onPaginationChange(state: PaginationState): void {
    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();
  }

  private updatePagination(): void {
    this.paginationService.updateTotalItems(this.materials.length);
    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();
  }

  // -------------------------------------------------------------------------
  // Validation & Save
  // -------------------------------------------------------------------------
  validate(): boolean {
    let isValid = true;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidMaterialNames.clear();

    const formControls = ['projectName', 'siteName', 'date'];
    formControls.forEach((control) => {
      if (!this.adjustmentForm.get(control)?.value) {
        this.fieldValidationErrors[control] = true;
        this.validationErrors[control] = 'Required';
        isValid = false;
      }
    });

    if (!isValid) return false;

    const projectName = this.adjustmentForm.get('projectName')?.value;
    const siteName = this.adjustmentForm.get('siteName')?.value;

    const psValidation = this.adjustmentValidator.validateProjectAndSite(
      projectName,
      siteName,
      this.originalProjects,
      this.originalSites
    );

    if (!psValidation.isValid) {
      this.showAlert(psValidation.error || 'Validation Failed');
      return false;
    }

    const formData = {
      ...this.adjustmentForm.getRawValue(),
      materials: this.materials,
      fromMaterialName: this.fromMaterialName,
      materialStockQty: parseFloat(this.materialStockQty) || 0,
      materialQty: parseFloat(this.qty) || 0,
    };

    const logicValidation = this.adjustmentValidator.validateForm(formData);

    if (!logicValidation.isValid) {
      if (logicValidation.errors.length > 0) {
        this.showAlert(logicValidation.errors[0]);
      }
      if (logicValidation.invalidMaterialNames) {
        logicValidation.invalidMaterialNames.forEach((name) =>
          this.invalidMaterialNames.add(name)
        );
      }
      return false;
    }

    return true;
  }

  onSave(): void {
    if (!this.validate()) return;

    const formValues = this.adjustmentForm.getRawValue();
    const psValidation = this.adjustmentValidator.validateProjectAndSite(
      formValues.projectName,
      formValues.siteName,
      this.originalProjects,
      this.originalSites
    );
    if (!psValidation.isValid) {
      this.showAlert(psValidation.error || 'Invalid Project or Site');
      return;
    }

    const payload = {
      id: 0,
      projectId: psValidation.project.id,
      siteId: psValidation.site.id,
      remarks: formValues.remarks || '',
      expenseType: formValues.typeName || 'CONVERSION',
      adjustmentNo: formValues.adjustmentNo,
      adjustmentDate: formValues.date,
      approvedBy: 0,
      approveStatus: 'Y',
      approvDate: new Date().toISOString(),
      createdBy: 1,
      createdDate: new Date().toISOString(),
      materialTransferAdjustmentDets: this.materials.map((m) => ({
        id: 0,
        materialTransferAdjustmentMasId: 0,
        fromMaterialId: m.fromMaterialId,
        qty: m.qty,
        rate: 0,
        amt: 0,
        toMaterialId: m.toMaterialId,
        remarks: m.remarks || '',
      })),
    };

    this.adjustmentService.addOrUpdateAdjustment(payload).subscribe({
      next: (response) => {
        this.hideAlert();
        if (response?.success) {
          this.successModalService.show({
            message: response.message || 'Transfer Adjustment Created Successfully',
            autoRedirectUrl: '/material-transfer-adjustment-list',
            ctaText: 'Go to List Page',
            autoHideDuration: 2000,
          });
        } else {
          this.showAlert(response?.message || 'Failed to save adjustment');
        }
      },
      error: () => {
        this.hideAlert();
        this.showAlert('An error occurred while saving');
      },
    });
  }

  onUpdate(): void {
    if (!this.validate()) return;

    const formValues = this.adjustmentForm.getRawValue();
    const psValidation = this.adjustmentValidator.validateProjectAndSite(
      formValues.projectName,
      formValues.siteName,
      this.originalProjects,
      this.originalSites
    );
    if (!psValidation.isValid) return;

    const payload = {
      id: this.updateId,
      adjustmentNo: formValues.adjustmentNo,
      entryDt: formValues.date,
      projectId: psValidation.project.id,
      siteId: psValidation.site.id,
      remarks: formValues.remarks || '',
      type: formValues.typeName || 'CONVERSION',
      createdBy: 1,
      createdDt: new Date().toISOString(),
      updatedBy: 1,
      updatedDt: new Date().toISOString(),
      projectName: psValidation.project.projectName,
      siteName: psValidation.site.siteName,
      createdName: 'VEENUS',
      materialTransferAdjustmentLink: this.materials.map((m) => ({
        id: m.originalId || 0,
        transferAdjustId: this.updateId,
        fromMaterialId: m.fromMaterialId,
        toMaterialId: m.toMaterialId,
        materialHeadId: m.materialHeadId,
        materialSubItemId: m.materialSubItemId,
        qty: m.qty,
        stockQty: m.stockQty,
        fromMaterialName: m.fromMaterialName,
        toMaterialName: m.toMaterialName,
        fromUnitId: m.fromMaterialUnitId,
        fromUnitName: m.fromMaterialUnit,
        toUnitId: m.toMaterialUnitId,
        toUnitName: m.toMaterialUnit,
        remarks: m.remarks || '',
        createdBy: 1,
        createdDt: new Date().toISOString(),
        updatedBy: 1,
        updatedDt: new Date().toISOString(),
      })),
    };

    this.adjustmentService.addOrUpdateAdjustment(payload).subscribe({
      next: (response) => {
        this.hideAlert();
        if (response?.success) {
          this.successModalService.show({
            message: response.message || 'Transfer Adjustment Updated Successfully',
            autoRedirectUrl: '/material-transfer-adjustment-list',
            ctaText: 'Go to List Page',
            autoHideDuration: 2000,
          });
        } else {
          this.showAlert(response?.message || 'Failed to update adjustment');
        }
      },
      error: () => {
        this.hideAlert();
        this.showAlert('An error occurred while updating');
      },
    });
  }

fetchAdjustmentById(id: number): void {
  this.updateId = id;
  this.adjustmentService.getAdjustmentById(id).subscribe({
    next: (response: any) => {
      if (response?.success && response.response && response.response.length > 0) {
        const data = response.response[0]; // API returns array with single item

        // Find project to get its ID for site fetch
        const project = this.originalProjects.find(
          (p) => p.id === data.projectId
        );

        this.adjustmentForm.patchValue({
          adjustmentNo: (data.adjustmentNo || '').trim(),
          projectName: project?.projectName || '',
          date: data.adjustmentDate ? data.adjustmentDate.split('T')[0] : '',
          typeName: data.expenseType === 'CON' ? 'CONVERSION' : data.expenseType || 'CONVERSION',
          remarks: data.remarks || '',
        });

        if (data.projectId) {
          this.fetchSites(data.projectId);

          // After sites load, patch siteName
          setTimeout(() => {
            const site = this.originalSites.find((s) => s.id === data.siteId);
            this.adjustmentForm.patchValue({
              siteName: site?.siteName || '',
            });
          }, 500);
        }

        // Create material entry from the single item
        const materialItem: AdjustmentMaterial = {
          sno: 1,
          fromMaterialId: data.fromProjectId,
          fromMaterialName: 'Material ' + data.fromProjectId,
          fromMaterialUnit: '',
          fromMaterialUnitId: 0,
          toMaterialId: data.toProjectId,
          toMaterialName: 'Material ' + data.toProjectId,
          toMaterialUnit: '',
          toMaterialUnitId: 0,
          materialHeadId: 0,
          materialHeadName: '',
          materialSubItemId: 0,
          materialSubItemName: '',
          stockQty: 0,
          qty: data.qty || 0,
          displayQty: (data.qty || 0).toFixed(2),
          remarks: data.detRemarks || '',
          originalId: data.id,
          rate: data.rate || 0,
          amt: data.amt || 0
        };

        this.materials = [materialItem];
        this.updatePagination();
        this.cdr.detectChanges();

        // Fetch additional details for the material using existing service methods
        this.fetchAdditionalMaterialDetails(data);
      }
    },
    error: (error: any) => {
      console.error('Error fetching adjustment details:', error);
      this.showAlert('Failed to load adjustment details');
    },
  });
}

// Add this helper method to fetch additional material details using existing methods
private fetchAdditionalMaterialDetails(data: any): void {
  const projectName = this.adjustmentForm.get('projectName')?.value;
  const siteName = this.adjustmentForm.get('siteName')?.value;
  const project = this.originalProjects.find((p) => p.projectName === projectName);
  const site = this.originalSites.find((s) => s.siteName === siteName);

  if (!project || !site || this.materials.length === 0) return;
  if (data.fromProjectId) {
    this.adjustmentService.getStockAndBalQty(project.id, site.id, data.fromProjectId).subscribe({
      next: (res: any) => {
        if (res?.success && res.result && this.materials.length > 0) {
          this.materials[0].stockQty = res.result.stockQty || 0;
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => console.error('Error fetching stock qty:', err)
    });
  }

  // You can also try to get material names from the existing dropdown data
  // For from material
  if (this.originalFromMaterials.length > 0) {
    const fromMaterial = this.originalFromMaterials.find(m => m.id === data.fromProjectId);
    if (fromMaterial && this.materials.length > 0) {
      this.materials[0].fromMaterialName = (fromMaterial as any).materialName || 'Material ' + data.fromProjectId;
      this.materials[0].fromMaterialUnit = (fromMaterial as any).scaleName || '';
      this.materials[0].fromMaterialUnitId = (fromMaterial as any).scaleId || 0;
    }
  }

  // For to material
  if (this.originalToMaterials.length > 0) {
    const toMaterial = this.originalToMaterials.find(m => m.id === data.toProjectId);
    if (toMaterial && this.materials.length > 0) {
      this.materials[0].toMaterialName = (toMaterial as any).materialName || 'Material ' + data.toProjectId;
      this.materials[0].toMaterialUnit = (toMaterial as any).scaleName || '';
      this.materials[0].toMaterialUnitId = (toMaterial as any).scaleId || 0;
    }
  }

  this.cdr.detectChanges();
}

  // -------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------
  clearForm(): void {
    this.adjustmentForm.reset();
    this.adjustmentForm.patchValue({
      date: this.getCurrentDate(),
      preparedBy: 'VEENUS',
      typeName: 'CONVERSION',
    });
    this.materials = [];
    this.paginatedMaterials = [];
    this.fromMaterialOptions = [];
    this.originalFromMaterials = [];
    this.toMaterialOptions = [];
    this.originalToMaterials = [];
    this.materialSubItemOptions = [];
    this.originalMaterialSubItems = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidMaterialNames.clear();
    this.resetMaterialEntryFields();
    this.generateNextAdjustmentNo();
    this.updatePagination();
  }

  onCancel(): void {
    this.router.navigate(['/material-transfer-adjustment-list']);
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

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

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  isInvalidMaterial(materialName: string): boolean {
    return this.invalidMaterialNames.has(materialName);
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private parseNumber(value: string): number {
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
  }

  private resetMaterialEntryFields(): void {
    this.fromMaterialName = '';
    this.toMaterialName = '';
    this.fromMaterialUnit = '';
    this.toMaterialUnit = '';
    this.materialStockQty = '';
    this.qty = '';
    this.displayStockQty = '';
    this.displayQty = '';
    this.materialRemarks = '';
    this.currentFromMaterialId = 0;
    this.currentFromMaterialUnitId = 0;
    this.currentToMaterialId = 0;
    this.currentToMaterialUnitId = 0;
    this.qtyValidated = false;
  }
}
