import {
  ChangeDetectorRef,
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  OnDestroy,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
  OpeningStockMaterial,
} from './opening-stock.interfaces';
import { OpeningStockService } from './opening-stock.service';
import {
  OpeningStockValidatorService,
  ValidationResult,
} from '../../../../services/validation/opening-stock.validator.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { OpeningStockState } from './opening-stock.state';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

export interface MaterialHeadData {
  id: number;
  materialHeadName: string;
  mainCategoryID: number;
  isAsset: number;
  createdBy: number;
  active: boolean;
  createdDt: string;
  mainCategoryName: string | null;
}

@Component({
  selector: 'app-opening-stock',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    PaginationComponent,
    AlertModalComponent,
    ClearConfirmModalComponent
  ],
  templateUrl: './opening-stock.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class OpeningStockComponent extends OpeningStockState implements OnInit, OnDestroy {
  @ViewChild('dateInput', { static: false }) dateInput?: ElementRef<HTMLInputElement>;


  private destroy$ = new Subject<void>();
  private cancelMaterialFetch$ = new Subject<void>();


  get filteredModalMaterials() {
    if (!this.materialSearchText.trim()) {
      return this.modalMaterials;
    }
    const search = this.materialSearchText.toLowerCase().trim();
    return this.modalMaterials.filter((m) => m.materialName.toLowerCase().includes(search));
  }

  constructor(
    private fb: FormBuilder,
    private openingStockService: OpeningStockService,
    private openingStockValidator: OpeningStockValidatorService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private paginationService: PaginationService,
    private authService: AuthService,
  ) {
    super()
  }

  // Add this helper method
  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  ngOnInit(): void {
    this.initializeForm();

    // Only clear materials when user manually changes (not during programmatic load)
    this.openingStockForm
      .get('projectName')
      ?.valueChanges.pipe(distinctUntilChanged())
      .subscribe((newProject) => {
        // This will NOT fire when we use { emitEvent: false }
        if (newProject) {
          // this.materials = [];
          // this.invalidMaterialNames.clear();
          // this.updatePagination();
          // this.clearMaterialFields();
        }
      });

    this.openingStockForm
      .get('siteName')
      ?.valueChanges.pipe(distinctUntilChanged())
      .subscribe((newSite) => {
        // This will NOT fire when we use { emitEvent: false }
        if (newSite) {
          // this.materials = [];
          // this.invalidMaterialNames.clear();
          // this.updatePagination();
          // this.clearMaterialFields();
        }
      });

    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;

      if (this.isEditMode) {
        this.scrollToFirstInvalidField();
        this.fetchProjectsThenOpeningStock(Number(id));
      } else {
        this.generateNextOpStockNo();
        setTimeout(() => {
          this.paginationService.initialize(0, 5);
          this.paginatedMaterials = [];
        });
      }
    });

    if (!this.isEditMode) {
      this.fetchProjects();
    }

    this.fetchMaterialHeads();
    this.fetchSubHeads();
    this.fetchAllMaterials();
    this.fetchModalMaterials();
  }

  private fetchProjectsThenOpeningStock(id: number): void {
    this.projectsLoading = true;
    this.openingStockService.getProjectsList().subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));

          this.fetchOpeningStockById(id);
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


  // Add these new methods for table input handling
  onTableStockQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    // Clear if it's 0, 0.0, 0.00, etc.
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  onTableStockQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // If empty or just 0, set to 0.00
    if (!val || val === '' || val === '0') {
      input.value = '0.00';

      // Update the material in the array
      const material = this.materials.find((m) => m.materialName === materialName);
      if (material) {
        material.materialStockQty = 0;
      }
    } else {
      // Format to 2 decimals
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);

        // Update the material in the array
        const material = this.materials.find((m) => m.materialName === materialName);
        if (material) {
          material.materialStockQty = parseFloat(num.toFixed(2));
        }
      } else {
        input.value = '0.00';

        const material = this.materials.find((m) => m.materialName === materialName);
        if (material) {
          material.materialStockQty = 0;
        }
      }
    }

    // Clear validation error after blur
    this.onTableStockQtyChange(materialName);
  }

  onTableRateQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    // Clear if it's 0, 0.0, 0.00, etc.
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  onTableRateQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // If empty or just 0, set to 0.00
    if (!val || val === '' || val === '0') {
      input.value = '0.00';

      // Update the material in the array
      const material = this.materials.find((m) => m.materialName === materialName);
      if (material) {
        material.materialRateQty = 0;
      }
    } else {
      // Format to 2 decimals
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);

        // Update the material in the array
        const material = this.materials.find((m) => m.materialName === materialName);
        if (material) {
          material.materialRateQty = parseFloat(num.toFixed(2));
        }
      } else {
        input.value = '0.00';

        const material = this.materials.find((m) => m.materialName === materialName);
        if (material) {
          material.materialRateQty = 0;
        }
      }
    }
  }

  initializeForm(): void {
    this.openingStockForm = this.fb.group({
      openingStockNo: [{ value: '', disabled: true }],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      materialHeadName: ['---All---'],
      materialSubHead: ['---All---'],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    this.openingStockForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('projectName');
      this.onProjectChange(value);
    });

    this.openingStockForm.get('siteName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('siteName');
    });

    this.openingStockForm.get('date')?.valueChanges.subscribe((value) => {
      this.clearFieldError('date');
    });

    this.openingStockForm.get('materialHeadName')?.valueChanges.subscribe((value) => {
      if (this.validationTimeout) {
        clearTimeout(this.validationTimeout);
      }
      this.validationTimeout = setTimeout(() => {
        this.onMaterialHeadChange(value);
      }, 50);
    });

    this.openingStockForm.get('materialSubHead')?.valueChanges.subscribe((value) => {
      this.onSubHeadChange(value);
    });
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.openingStockService.getMaterialHeadName().subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterialHeads = response.result;

          this.materialHeadOptions = [
            ...response.result.map((head: any) => ({
              value: head.materialHeadName.trim(),
              label: head.materialHeadName.trim(),
            })),
          ];
        }
      },
      error: (error) => console.error('Error fetching material heads:', error),
      complete: () => {
        this.materialHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialsByHead(headId: number): void {
    this.materialsLoading = true;
    this.openingStockService.getMaterialByHead(headId.toString()).subscribe({
      next: (response) => {
        if (response?.success) {
          let materialsArray: any[] = [];

          if (response.result?.value?.response) {
            materialsArray = response.result.value.response;
          } else if (response.result) {
            materialsArray = response.result;
          }

          this.originalMaterials = materialsArray;
          this.materialOptions = this.originalMaterials.map((material: any) => ({
            value: material.materialName,
            label: material.materialName,
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching materials by head:', error);
        this.originalMaterials = [];
        this.materialOptions = [];
      },
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onMaterialHeadChange(selectedHeadName: string): void {
    this.ngZone.run(() => {
      this.openingStockForm.patchValue({ materialSubHead: '---All---' }, { emitEvent: false });

      this.materialName = '';
      this.materialUnit = '';
      this.materialStockQty = '';
      this.materialRateQty = '';
      this.displayStockQty = '';
      this.displayRateQty = '';

      if (!selectedHeadName || selectedHeadName === '---All---') {
        // When "All" is selected, fetch all materials and all subheads
        this.fetchSubHeads();
        this.fetchAllMaterials();
        return;
      }

      const head = this.originalMaterialHeads.find(
        (h) => h.materialHeadName.trim() === selectedHeadName.trim(),
      );

      if (head) {
        // Fetch subheads filtered by this head
        this.fetchSubHeadsByHead(head.id);

        // NEW: Fetch materials filtered by this head
        this.fetchMaterialsByHead(head.id);
      }
    });
  }

  fetchSubHeadsByHead(headId: number): void {
    this.subHeadsLoading = true;

    this.cdr.detectChanges();

    this.openingStockService.getMaterialSubHeadName(headId).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response?.success && response.result) {
            this.originalSubHeads = response.result;

            this.subHeadOptions = [
              ...response.result.map((subHead: any) => ({
                value: subHead.materialSubName.trim(),
                label: subHead.materialSubName.trim(),
              })),
            ];

            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        console.error('Error fetching filtered subheads:', error);
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onPaginationChange(state: PaginationState): void {
    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();
  }

  private updatePagination(): void {
    this.paginationService.updateTotalItems(this.materials.length);
    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    if (this.validationTimeout) {
      clearTimeout(this.validationTimeout);
    }

    this.destroy$.next();
    this.destroy$.complete();
    this.cancelMaterialFetch$.complete();
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.openingStockForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      const fieldLabels: { [key: string]: string } = {
        projectName: 'Project Name',
        siteName: 'Site Name',
        date: 'Date',
      };
      return `Required`;
    }

    return '';
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  generateNextOpStockNo(): void {
    this.openingStockService.generateNextOpStockNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.openingStockForm.patchValue({
              openingStockNo: response.entryAutoNo,
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => console.error('Error generating stock number:', error),
    });
  }

  // Fetch Projects
  fetchProjects(): void {
    this.projectsLoading = true;
    this.openingStockService.getProjectsList().subscribe({
      next: (response) => {
        if (response) {
          console.log('Projects fetched:', response.result);
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
          this.cdr.detectChanges(); // Add here
        }
      },
      error: (error) => console.error('Error fetching projects:', error),
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    console.log('getSitesByProject :', projectId);

    this.openingStockService.getSitesByProject(projectId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSites = response.result;
          this.siteOptions = response.result.map((site) => ({
            value: site.siteName.trim(),
            label: site.siteName.trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching sites:', error),
      complete: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubHeads(): void {
    this.subHeadsLoading = true;

    this.cdr.detectChanges();

    this.openingStockService.getMaterialSubHeads().subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success) {
            this.originalSubHeads = response.result;

            this.subHeadOptions = [
              ...response.result.map((subHead) => ({
                value: subHead.materialSubName,
                label: subHead.materialSubName,
              })),
            ];

            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        console.error('Error fetching subheads:', error);
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchAllMaterials(): void {
    this.materialsLoading = true;
    this.openingStockService.getAllMaterials().subscribe({
      next: (response) => {
        if (response.success) {
          let materialsArray: any[] = [];

          if (response.result?.value?.response) {
            materialsArray = response.result.value.response;
          } else if (response.result) {
            materialsArray = response.result;
          }

          this.originalMaterials = materialsArray;
          this.materialOptions = this.originalMaterials.map((material: any) => ({
            value: material.materialName,
            label: material.materialName,
          }));
        }
      },
      error: (error) => console.error('Error fetching materials:', error),
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterials(subHeadId: number): void {
    this.materialsLoading = true;
    this.openingStockService.getMaterialsBySubHead(subHeadId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalMaterials = response.result;
          this.materialOptions = response.result.map((material: any) => ({
            value: material.materialName,
            label: material.materialName,
          }));
        }
      },
      error: (error) => console.error('Error fetching materials:', error),
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(selectedProjectName: string): void {
    const name = selectedProjectName?.trim();

    this.openingStockForm.patchValue({ siteName: '' });
    this.siteOptions = [];

    if (name) {
      console.log('selectedProjectName ', name);
      console.log('this.originalProjects ', this.originalProjects);
      const project = this.originalProjects.find(
        (p) => p.projectName.trim().toLowerCase() === name.toLowerCase(),
      );

      console.log('projecthere ---- :', project);

      if (project) {
        this.fetchSites(project.id);
      }
    }

    this.clearFieldError('projectName');
  }

  onSubHeadChange(selectedSubHeadName: string): void {
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.materialRateQty = '';
    this.displayStockQty = '';
    this.displayRateQty = '';

    if (!selectedSubHeadName || selectedSubHeadName === '---All---') {
      const selectedHeadName = this.openingStockForm.get('materialHeadName')?.value;

      if (!selectedHeadName || selectedHeadName === '---All---') {
        this.fetchAllMaterials();
      } else {
        const head = this.originalMaterialHeads.find(
          (h) => h.materialHeadName.trim() === selectedHeadName.trim(),
        );
        if (head) {
          this.fetchMaterialsByHead(head.id);
        }
      }
      return;
    }

    const subHead = this.originalSubHeads.find((sh) => sh.materialSubName === selectedSubHeadName);

    if (subHead) {
      this.fetchMaterials(subHead.id);
    }
  }

  onMaterialNameChange(selectedMaterialName: string): void {
    // Validate project and site selection first
    const projectName = this.openingStockForm.get('projectName')?.value;
    const siteName = this.openingStockForm.get('siteName')?.value;

    if (!projectName || projectName.trim() === '' || !siteName || siteName.trim() === '') {
      this.showAlert('Please select Project and Site before selecting the material');

      // Mark fields as touched to show validation
      if (!projectName || projectName.trim() === '') {
        this.openingStockForm.get('projectName')?.markAsTouched();
        this.fieldValidationErrors['projectName'] = true;
      }
      if (!siteName || siteName.trim() === '') {
        this.openingStockForm.get('siteName')?.markAsTouched();
        this.fieldValidationErrors['siteName'] = true;
      }

      // Clear material selection
      setTimeout(() => {
        this.materialName = '';
        this.cdr.detectChanges();
      });

      return;
    }

    // Check for duplicate material with normalized comparison
    const normalized = (selectedMaterialName || '').trim().toLowerCase();
    const exists = this.materials.some(
      (m) => (m.materialName || '').trim().toLowerCase() === normalized,
    );

    if (exists) {
      this.showAlert(`${selectedMaterialName.trim()} is already added in the table.`);
      this.clearMaterialFields();
      this.materialName = '';
      this.cdr.detectChanges();
      return;
    }

    // Clear material fields
    this.materialUnit = '';
    this.materialStockQty = '';
    this.materialRateQty = '';
    this.displayStockQty = '';
    this.displayRateQty = '';
    this.currentMaterialId = 0;

    const name = selectedMaterialName?.trim();
    if (!name) return;

    // Find material
    const material = this.originalMaterials.find((m) => m.materialName.trim() === name);

    console.log('material material :', material);

    if (!material) return;

    this.currentMaterialId = material.id;

    // Fetch scale/unit name
    this.openingStockService.getScaleName(material.id).subscribe({
      next: (resp) => {
        if (resp?.success) {
          this.materialUnit = resp.unitName || '';
          this.currentMaterialUnitId = resp.unitId || 0;
        }
      },
      complete: () => this.cdr.detectChanges(),
    });
  }

  blockNonNumeric(event: KeyboardEvent): void {
    this.openingStockValidator.blockNonNumeric(event);
  }

  sanitizeDecimalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;
  }

  onStockQtyFocus(): void {
    if (this.displayStockQty === '0.00' || this.displayStockQty === '0') {
      this.displayStockQty = '';
    }
  }

  onStockQtyBlur(): void {
    let val = this.displayStockQty.trim();

    if (!val || val === '' || val === '0') {
      this.displayStockQty = '';
      this.materialStockQty = '';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        this.displayStockQty = num.toFixed(2);
        this.materialStockQty = num.toFixed(2);
      } else {
        this.displayStockQty = '';
        this.materialStockQty = '';
      }
    }
    this.stockQtyValidated = false;
  }

  onStockQtyInput(event: any): void {
    this.displayStockQty = event.target.value;
    this.materialStockQty = event.target.value;
  }

  onRateQtyFocus(): void {
    if (this.displayRateQty === '0.00' || this.displayRateQty === '0') {
      this.displayRateQty = '';
    }
  }

  onRateQtyBlur(): void {
    let val = this.displayRateQty.trim();

    if (!val || val === '' || val === '0') {
      this.displayRateQty = '';
      this.materialRateQty = '';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        this.displayRateQty = num.toFixed(2);
        this.materialRateQty = num.toFixed(2);
      } else {
        this.displayRateQty = '';
        this.materialRateQty = '';
      }
    }
  }

  onRateQtyInput(event: any): void {
    this.displayRateQty = event.target.value;
    this.materialRateQty = event.target.value;
  }

  addMaterialToTable(): void {
    const stockQtyValue = (this.materialStockQty || '').trim();

    if (!stockQtyValue || stockQtyValue === '0' || stockQtyValue === '0.00') {
      this.stockQtyValidated = true;
      this.showAlert('Please enter a valid Stock Quantity greater than 0');
      this.cdr.detectChanges();
      return;
    }

    this.stockQtyValidated = false;

    const tempOpeningStock = {
      materialName: this.materialName,
      materialStockQty: this.materialStockQty ? parseFloat(this.materialStockQty) : 0,
      materials: this.materials,
    } as any;

    const validation = this.openingStockValidator.validateMaterialBeforeAdd(tempOpeningStock);

    if (!validation.isValid) {
      this.showAlert(validation.error!);
      if (validation.error?.includes('stock qty')) {
        this.stockQtyValidated = true;
        this.cdr.detectChanges();
      }
      return;
    }

    const newMaterial: OpeningStockMaterial = {
      sno: this.materials.length + 1,
      materialName: this.materialName?.trim() || '',
      materialUnit: this.materialUnit || '',
      materialUnitId: this.currentMaterialUnitId,
      materialStockQty: Number((Number(this.materialStockQty) || 0).toFixed(2)),
      materialRateQty: Number((Number(this.materialRateQty) || 0).toFixed(2)),
      materialId: this.currentMaterialId,
    };

    this.materials.push(newMaterial);
    this.invalidMaterialNames.delete(newMaterial.materialName);

    this.reindexMaterials();
    this.updatePagination();
    this.clearMaterialFields();
  }

  removeMaterial(index: number): void {
    const state = this.paginationService.getCurrentState();
    const actualIndex = (state.currentPage - 1) * state.entriesPerPage + index;

    const material = this.materials[actualIndex];
    if (material?.materialName) {
      this.invalidMaterialNames.delete(material.materialName);
    }

    this.materials.splice(actualIndex, 1);
    this.reindexMaterials();

    this.updatePagination();
  }

  private reindexMaterials(): void {
    this.materials.forEach((m, idx) => (m.sno = idx + 1));
  }

  clearMaterialFields(): void {
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.materialRateQty = '';
    this.displayStockQty = '';
    this.displayRateQty = '';
    this.currentMaterialUnitId = 0;
    this.currentMaterialId = 0;
    this.stockQtyValidated = false;
  }

  isInvalidMaterial(materialName: string): boolean {
    return this.invalidMaterialNames.has(materialName);
  }

  onTableStockQtyChange(materialName: string): void {
    this.invalidMaterialNames.delete(materialName);
  }

  openMaterialModal(): void {
    // Validate project and site selection
    const projectName = this.openingStockForm.get('projectName')?.value;
    const siteName = this.openingStockForm.get('siteName')?.value;

    let hasError = false;

    // Check project
    if (!projectName || projectName.trim() === '') {
      this.openingStockForm.get('projectName')?.markAsTouched();
      this.fieldValidationErrors['projectName'] = true;
      hasError = true;
    }

    // Check site
    if (!siteName || siteName.trim() === '') {
      this.openingStockForm.get('siteName')?.markAsTouched();
      this.fieldValidationErrors['siteName'] = true;
      hasError = true;
    }

    // If any error exists, trigger change detection and return
    if (hasError) {
      this.cdr.detectChanges();
      return;
    }

    // If validation passes, open modal
    this.showMaterialModal = true;
    this.materialSearchText = '';
    this.selectAllChecked = false;

    // Always reload fresh data when opening modal
    this.fetchModalMaterials();
  }

  closeMaterialModal(): void {
    this.showMaterialModal = false;
    this.materialSearchText = '';
    this.selectAllChecked = false;
    this.modalMaterials.forEach((m) => (m.selected = false));
  }


  fetchModalMaterials(): void {
    this.cancelMaterialFetch$.next();
    this.modalMaterialsLoading = true;
    this.modalMaterialsError = '';

    // Get selected head and subhead IDs
    const headValue = this.openingStockForm.get('materialHeadName')?.value;
    const subHeadValue = this.openingStockForm.get('materialSubHead')?.value;

    let headId = 0;
    let subId = 0;

    if (headValue && headValue !== '---All---') {
      const head = this.originalMaterialHeads.find(
        h => h.materialHeadName.trim() === headValue.trim()
      );
      if (head) headId = head.id;
    }

    if (subHeadValue && subHeadValue !== '---All---') {
      const subHead = this.originalSubHeads.find(
        sh => sh.materialSubName.trim() === subHeadValue.trim()
      );
      if (subHead) subId = subHead.id;
    }

    this.openingStockService.getMatByHeadSubProNdSite(headId, subId, 0, 0)
      .pipe(takeUntil(this.cancelMaterialFetch$))
      .subscribe({
        next: (response) => {
          if (response?.success && response.result?.length) {
            this.modalMaterials = response.result.map((item: any) => ({
              id: item.id || 0,
              materialName: item.materialName?.trim() || '',
              scaleName: (item.scaleName || '').trim(),
              scaleId: item.scaleID || 0,
              rate: item.rate,
              selected: false,
              unitId: item.scaleID || 0,
            }));
          } else {
            this.modalMaterials = [];
            this.modalMaterialsError = 'No materials available';
          }
          this.modalMaterialsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.modalMaterials = [];
          this.modalMaterialsError = 'Failed to load materials. Please try again.';
          this.modalMaterialsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  toggleSelectAll(): void {
    this.filteredModalMaterials.forEach((material) => {
      material.selected = this.selectAllChecked;
    });
  }

  onMaterialCheckChange(): void {
    const allSelected = this.filteredModalMaterials.every((m) => m.selected);
    const noneSelected = this.filteredModalMaterials.every((m) => !m.selected);

    if (allSelected) {
      this.selectAllChecked = true;
    } else if (noneSelected) {
      this.selectAllChecked = false;
    } else {
      this.selectAllChecked = false;
    }
  }


  onShowAllMaterials(event: Event): void {
    event.preventDefault();

    const projectName = this.openingStockForm.get('projectName')?.value;
    const siteName = this.openingStockForm.get('siteName')?.value;
    let hasError = false;

    if (!projectName || projectName.trim() === '') {
      this.openingStockForm.get('projectName')?.markAsTouched();
      this.fieldValidationErrors['projectName'] = true;
      hasError = true;
    }
    if (!siteName || siteName.trim() === '') {
      this.openingStockForm.get('siteName')?.markAsTouched();
      this.fieldValidationErrors['siteName'] = true;
      hasError = true;
    }
    if (hasError) {
      this.cdr.detectChanges();
      return;
    }

    // Get headId and subId from form selections
    let headId = 0;
    let subId = 0;

    const headValue = this.openingStockForm.get('materialHeadName')?.value;
    if (headValue && headValue !== '---All---') {
      const head = this.originalMaterialHeads.find(
        h => h.materialHeadName.trim() === headValue.trim()
      );
      if (head) headId = head.id;
    }

    const subHeadValue = this.openingStockForm.get('materialSubHead')?.value;
    if (subHeadValue && subHeadValue !== '---All---') {
      const subHead = this.originalSubHeads.find(
        sh => sh.materialSubName.trim() === subHeadValue.trim()
      );
      if (subHead) subId = subHead.id;
    }

    this.modalMaterialsLoading = true;

    // project and site always 0 as per requirement
    this.openingStockService.getMatByHeadSubProNdSite(headId, subId, 0, 0).subscribe({
      next: (response) => {
        if (!response?.success || !response.result?.length) {
          this.showAlert('No materials found');
          this.modalMaterialsLoading = false;
          return;
        }

        const existingNames = new Set(
          this.materials.map(m => m.materialName.trim().toLowerCase())
        );
        let addedCount = 0;

        response.result.forEach((item: any) => {
          const name = item.materialName?.trim() || '';
          if (!existingNames.has(name.toLowerCase())) {
            this.materials.push({
              sno: this.materials.length + 1,
              materialName: name,
              materialUnit: (item.scaleName || '').trim(),
              materialUnitId: item.scaleID || 0,
              materialStockQty: 0,
              materialRateQty: 0,
              materialId: item.id || 0,
            });
            addedCount++;
          }
        });

        this.reindexMaterials();
        this.updatePagination();

        if (addedCount === 0) {
          this.showAlert('All displayed materials are already added');
        }
      },
      error: () => {
        this.showAlert('Error loading materials');
      },
      complete: () => {
        this.modalMaterialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private navigateToFirstInvalidMaterial(): void {
    if (this.invalidMaterialNames.size === 0) return;

    const firstInvalidIndex = this.materials.findIndex((m) =>
      this.invalidMaterialNames.has(m.materialName),
    );

    if (firstInvalidIndex === -1) return;

    const state = this.paginationService.getCurrentState();
    const entriesPerPage = state.entriesPerPage;
    const pageNumber = Math.floor(firstInvalidIndex / entriesPerPage) + 1;

    this.paginationService.goToPage(pageNumber);

    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();

    this.scrollToTable();
  }

  private scrollToTable(): void {
    if (typeof window !== 'undefined') {
      const tableElement = document.querySelector('table');
      if (tableElement) {
        tableElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  addSelectedMaterials(): void {
    const selectedMaterials = this.modalMaterials.filter((m) => m.selected);

    if (selectedMaterials.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const existingNames = new Set(this.materials.map((m) => m.materialName.trim().toLowerCase()));
    let addedCount = 0;

    selectedMaterials.forEach((material) => {
      if (!existingNames.has(material.materialName.toLowerCase())) {
        const materialUnitId = (material as any).unitId || (material as any).scaleId || 0;

        this.materials.push({
          sno: this.materials.length + 1,
          materialName: material.materialName,
          materialUnit: material.scaleName,
          materialUnitId: materialUnitId,
          materialStockQty: 0,
          materialRateQty: material.rate,
          materialId: material.id,
        });
        addedCount++;
      }
    });

    this.reindexMaterials();

    this.modalMaterials.forEach((m) => (m.selected = false));
    this.selectAllChecked = false;
    this.materialSearchText = '';
    this.closeMaterialModal();

    this.updatePagination();

    if (addedCount > 0) {
      setTimeout(() => this.hideAlert(), 2000);
    } else {
      this.showAlert('Item Already Exists..!');
    }
  }

  private scrollToFirstInvalidField(): void {
    setTimeout(() => {
      const firstInvalidControl = document.querySelector(
        'form .ng-invalid'
      ) as HTMLElement;

      if (firstInvalidControl) {
        firstInvalidControl.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });

        firstInvalidControl.focus();
      }
    }, 100);
  }

  onSave(): void {
    this.openingStockForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.openingStockForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToFirstInvalidField();
      return;
    }

    // ────────────────────────────────────────────────────────────────
    // CRITICAL SYNC: Ensure latest UI values are in the model variables
    // This fixes the main reason previous checks failed
    this.materialStockQty = (this.displayStockQty || '').trim();
    this.materialRateQty = (this.displayRateQty || '').trim();

    // Clean values for checking
    const pendingName = (this.materialName || '').trim();
    const pendingStockQtyStr = this.materialStockQty.trim();
    const pendingRateQtyStr = this.materialRateQty.trim();

    const stockQtyNum = Number(pendingStockQtyStr);
    const rateQtyNum = Number(pendingRateQtyStr);

    // Final reliable check for unsaved material inputs
    const hasPendingMaterialInputs =
      // Material name is selected/filled
      pendingName !== '' ||
      // Stock Qty has meaningful value (non-empty, not zero variants, positive number)
      (
        pendingStockQtyStr !== '' &&
        pendingStockQtyStr !== '0' &&
        pendingStockQtyStr !== '0.00' &&
        !isNaN(stockQtyNum) &&
        stockQtyNum > 0
      ) ||
      // Rate/Qty has meaningful value (same logic)
      (
        pendingRateQtyStr !== '' &&
        pendingRateQtyStr !== '0' &&
        pendingRateQtyStr !== '0.00' &&
        !isNaN(rateQtyNum) &&
        rateQtyNum > 0
      );

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }
    // ────────────────────────────────────────────────────────────────

    if (this.materials.length === 0) {
      this.showAlert('Save not done without material');
      return;
    }

    // Validate materials using validator service
    const tempOpeningStock = {
      materials: this.materials,
    } as any;

    const validation = this.openingStockValidator.validateForm(tempOpeningStock);
    if (!validation.isValid) {
      this.showValidationErrors(validation);
      return;
    }

    const formValue = this.openingStockForm.getRawValue();

    console.log('formValue :', formValue);
    console.log('111 originalProjects :', this.originalProjects);

    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );

    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    if (!project || !site) {
      this.showAlert(!project ? 'Invalid Project selected' : 'Invalid Site selected');
      this.scrollToFirstInvalidField();
      return;
    }

    const payload = this.buildSavePayload(project.id, site.id, formValue);

    console.log('payload :', payload);

    this.openingStockService.createOpeningStock(payload).subscribe({
      next: (response: any) => {
        console.log('API Response:', response);

        if (response?.success === true) {
          this.invalidMaterialNames.clear();

          this.ngZone.run(() => {
            this.successModalService.show({
              message: response.result,
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/opening-stock-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/opening-stock-list',
            });
          });
        } else {
          const errorMsg = response?.result || response?.message || 'Failed to save opening stock';
          this.showAlert(errorMsg);
        }
      },
      error: (httpError) => {
        console.error('HTTP Error:', httpError);
        const errorMsg =
          httpError?.error?.message ||
          httpError?.error?.result ||
          httpError?.message ||
          'Failed to connect to server. Please try again.';
        this.showAlert(errorMsg);
      },
      complete: () => {
        console.log('Save request completed');
      },
    });
  }

  private buildSavePayload(projectId: number, siteId: number, formValue: any): any {
    const currentDateTime = new Date().toISOString();

    return {
      id: 0,
      opStockNo: formValue.openingStockNo,
      projectID: projectId,
      siteID: siteId,
      entryDt: formValue.date,
      remarks: formValue.remarks || '',
      createdBy: this.authService.getEmployeeId(),
      createdDt: currentDateTime,
      updatedBy: this.authService.getEmployeeId(),
      updatedDt: currentDateTime,
      projectName: formValue.projectName,
      siteName: formValue.siteName,
      createdName: this.authService.getEmployeeName(),
      materialOpenLink: this.buildMaterialLinks(currentDateTime),
    };
  }

  // Update
  onUpdate(): void {
    if (!this.isEditMode || !this.updateId) {
      return;
    }

    this.openingStockForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.openingStockForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToFirstInvalidField();
      return;
    }

    // Validate materials
    const tempOpeningStock = {
      materials: this.materials,
    } as any;

    const validation = this.openingStockValidator.validateForm(tempOpeningStock);
    if (!validation.isValid) {
      this.showValidationErrors(validation);
      return;
    }

    const payload = this.buildUpdatePayload();
    // console.log("payload :",payload)
    this.openingStockService.updateOpeningStock(this.updateId, payload).subscribe({
      next: (response) => {
        console.log('API Response OP:', response);
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            message: response?.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/opening-stock-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/opening-stock-list',
          });
        });
      },
      error: (error) => {
        const errorMsg = error?.error?.message || 'Failed to update opening stock';
        this.showAlert(errorMsg);
      },
    });
  }

  private buildUpdatePayload(): any {
    const currentDateTime = new Date().toISOString();
    const formValue = this.openingStockForm.getRawValue();

    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );

    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    return {
      Id: this.updateId,
      OpStockNo: formValue.openingStockNo,
      ProjectID: project?.id || 0,
      SiteID: site?.id || 0,
      EntryDt: formValue.date,
      Remarks: formValue.remarks || '',
      UpdatedBy: this.authService.getEmployeeId(),
      UpdatedDt: currentDateTime,
      projectName: formValue.projectName,
      SiteName: formValue.siteName,
      MaterialOpenLink: this.buildMaterialLinks(currentDateTime, true),
    };
  }

  private buildMaterialLinks(currentDateTime: string, isUpdate: boolean = false): any[] {
    return this.materials.map((m, idx) => {
      const materialID = this.getMaterialId(m, idx);

      const stockQty =
        typeof m.materialStockQty === 'string'
          ? parseFloat(m.materialStockQty) || 0
          : m.materialStockQty || 0;

      const rateQty =
        typeof m.materialRateQty === 'string'
          ? parseFloat(m.materialRateQty) || 0
          : m.materialRateQty || 0;

      if (isUpdate) {
        return {
          Id: m.originalId || 0,
          MaterialID: materialID,
          MaterialName: m.materialName || '',
          UnitID: m.materialUnitId || 0,
          UnitName: m.materialUnit || '',
          OpStockQty: Number(stockQty.toFixed(2)),
          Rate: Number(rateQty.toFixed(2)),
          UpdatedBy: this.authService.getEmployeeId(),
          UpdatedDt: currentDateTime,
        };
      } else {
        return {
          id: 0,
          materialOpenStockMasid: 0,
          materialID: materialID,
          materialName: m.materialName || '',
          unitID: m.materialUnitId || 0,
          unitName: m.materialUnit || '',
          opStockQty: Number(stockQty.toFixed(2)),
          rate: Number(rateQty.toFixed(2)),
          updatedBy: 0,
          updatedDt: currentDateTime,
        };
      }
    });
  }

  private getMaterialId(material: OpeningStockMaterial, rowIndex: number): number {
    if (material.materialId) {
      return material.materialId;
    }

    const found = this.originalMaterials.find((m) => m.materialName === material.materialName);
    if (found) {
      return found.id;
    }

    console.warn(
      `Material not found for row ${rowIndex + 1}: ${material.materialName}. Using materialID=0.`,
    );
    return 0;
  }

  private showFieldValidationErrors(): void {
    const controls = this.openingStockForm.controls;

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });

    this.cdr.detectChanges();
  }

  private showValidationErrors(validation: ValidationResult): void {
    this.showAlert(validation.errors[0]);

    if (validation.invalidMaterialNames?.length) {
      this.invalidMaterialNames.clear();
      validation.invalidMaterialNames.forEach((name) => this.invalidMaterialNames.add(name));

      this.navigateToFirstInvalidMaterial();

      this.cdr.detectChanges();

      return;
    }

    this.scrollToFirstInvalidField();
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  onCancel(): void {
    this.router.navigate(['/opening-stock-list']);
  }



  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.clearForm();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  clearForm(): void {
    this.generateNextOpStockNo();

    // Reset ALL form fields — including the two dropdowns
    this.openingStockForm.patchValue({
      projectName: '',
      siteName: '',
      date: this.getCurrentDate(),
      materialHeadName: '---All---',     // ← Add this
      materialSubHead: '---All---',      // ← Add this (very important)
      remarks: '',
      preparedBy: this.authService.getEmployeeName(),
    });

    // Reset component-level variables
    this.clearMaterialFields();
    this.materials = [];
    this.invalidMaterialNames.clear();
    this.siteOptions = [];
    this.materialOptions = [];

    // Also reset any dependent UI state
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.materialRateQty = '';
    this.displayStockQty = '';
    this.displayRateQty = '';

    // Reset pagination
    this.paginationService.initialize(0, 10);
    this.paginatedMaterials = [];

    // Optional: force reload of full material/subhead lists
    // (since we set back to '---All---')
    this.fetchAllMaterials();
    this.fetchSubHeads();

    this.scrollToFirstInvalidField();
    this.cdr.detectChanges();
  }

  private fetchSitesAndSetValue(projectId: number, siteName: string): void {
    this.sitesLoading = true;
    this.openingStockService.getSitesByProject(projectId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSites = response.result;
          this.siteOptions = response.result.map((site) => ({
            value: site.siteName.trim(),
            label: site.siteName.trim(),
          }));

          // ✅ USE { emitEvent: false } here too
          this.openingStockForm.patchValue(
            {
              siteName: (siteName || '').trim(),
            },
            { emitEvent: false },
          ); // ← THIS PREVENTS siteName valueChanges from firing
        }
      },
      error: (error) => console.error('Error fetching sites:', error),
      complete: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private fetchOpeningStockById(id: number): void {
    console.log('fetch openingstock stock startede....');
    this.openingStockService.getOpeningStockById(id).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          const item = response.result;

          this.updateId = item.id;

          // ✅ USE { emitEvent: false } to prevent valueChanges from firing
          this.openingStockForm.patchValue(
            {
              openingStockNo: (item.opStockNo || '').trim(),
              projectName: (item.projectName || '').trim(),
              date: item.entryDt ? item.entryDt.split('T')[0] : this.getCurrentDate(),
              remarks: item.remarks || '',
              preparedBy: item.createdName || '',
            },
            { emitEvent: false },
          ); // ← THIS IS THE KEY!

          const project = this.originalProjects.find(
            (p) => p.projectName.trim().toLowerCase() === item.projectName?.trim().toLowerCase(),
          );

          if (project) {
            this.fetchSitesAndSetValue(project.id, item.siteName);
          }

          this.materials = [];
          if (item.materialOpenLink?.length) {
            item.materialOpenLink.forEach((link: any, index: number) => {
              const materialEntry: OpeningStockMaterial = {
                sno: index + 1,
                materialName: link.materialName || `Material ID: ${link.materialID}`,
                materialUnit: link.unitName || '',
                materialUnitId: link.unitID || 0,
                materialStockQty: link.opStockQty || 0,
                materialRateQty: link.rate || 0,
                materialId: link.materialID,
                originalId: link.id,
              };

              this.materials.push(materialEntry);
            });
          }

          setTimeout(() => {
            this.updatePagination();
          }, 100);
        }
      },
      error: (error) => {
        console.error('Error fetching opening stock:', error);
        this.showAlert('Failed to load opening stock data. Please try again.');
      },
    });
  }

  openDatePicker(): void {
    if (!this.dateInput?.nativeElement) {
      return;
    }
    const inputElement = this.dateInput.nativeElement;
    if (typeof (inputElement as any).showPicker === 'function') {
      try {
        (inputElement as any).showPicker();
      } catch (error) {
        inputElement.focus();
      }
    } else {
      inputElement.focus();
    }
  }

  handleRedirect(): void {
    this.router.navigate(['/opening-stock-list']);
  }
}
