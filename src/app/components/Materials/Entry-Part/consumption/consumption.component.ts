import {
  ChangeDetectorRef,
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  LOCALE_ID,
  Inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule, DecimalPipe } from '@angular/common';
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
  MaterialData,
  ConsumptionMaterial,
  SubContractorMas,
} from './consumption.interfaces';
import { ConsumptionService } from './consumption.service';
import { ConsumptionValidatorService } from '../../../../services/validation/consumption.validator.service';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-consumption',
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
    ClearConfirmModalComponent,
  ],
  providers: [DecimalPipe],
  templateUrl: './consumption.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ConsumptionComponent implements OnInit {
  @ViewChild('dateInput', { static: false }) dateInput?: ElementRef<HTMLInputElement>;

  // Icons
  icons = { trash: faTrashAlt };

  // Form
  consumptionForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  private expandedMaterials = new Set<any>();

  // State
  isEditMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();
  invalidMaterialNames: Set<string> = new Set();
  originalConsumptionData: any = null;
  isLoadingEditData: boolean = false; 

  // Material tracking
  private currentMaterialUnitId: number = 0;
  private currentMaterialId: number = 0;

  // Alert & Notification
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

  // Dropdown Data - SubContractors
  subContractorsLoading: boolean = false;
  originalSubContractors: SubContractorMas[] = [];
  subContractorOptions: SelectOption[] = [];

  // Dropdown Data - Types
  typeOptions: SelectOption[] = [
    { value: 'EXP', label: 'Usage' },
    { value: 'NOU', label: 'No-Usage' },
    { value: 'REP', label: 'Sale' },
    { value: 'SCR', label: 'Scrap' },
    { value: 'WAS', label: 'Theft' },
  ];

  // Dropdown Data - Materials
  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  // Material Entry Fields (not in form)
  materialName: string = '';
  materialUnit: string = '';
  materialStockQty: string = '';
  consumptionQty: string = ''; // Replaces materialRateQty
  materialRemarks: string = '';
  stockQtyValidated: boolean = false;
  consumptionQtyValidated: boolean = false;
  isNoUsageSelected: boolean = false;

  // Materials Table
  materials: ConsumptionMaterial[] = [];
  paginatedMaterials: ConsumptionMaterial[] = [];

  // Display values for focus/blur
  displayStockQty: string = '';
  displayConsumptionQty: string = '';

  constructor(
    private fb: FormBuilder,
    private consumptionService: ConsumptionService,
    private consumptionValidator: ConsumptionValidatorService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private paginationService: PaginationService,
    private decimalPipe: DecimalPipe,
    private successModalService: SuccessModalService,
    private authService: AuthService,
    @Inject(LOCALE_ID) private locale: string,
  ) { }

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
        this.fetchProjectsThenConsumption(Number(id));
      } else {
        this.generateNextUsageNo();
        setTimeout(() => {
          this.paginationService.initialize(0, 5);
          this.paginatedMaterials = [];
        });
      }
    });

    if (!this.isEditMode) {
      this.fetchProjects();
    }
  }

  private fetchProjectsThenConsumption(id: number): void {
    this.projectsLoading = true;
    this.consumptionService.getProjects().subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
          this.fetchConsumptionById(id);
        }
      },
      error: (error) => {
        console.error('Error fetching projects:', error);
        this.showAlert('Failed to load projects');
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchConsumptionById(id: number): void {
    this.isLoadingEditData = true; // Set flag to prevent clearing during load
    this.consumptionService.getConsumptionById(id).subscribe({
      next: (response) => {
        if (response.success && response.result) {
          const data = response.result;
          this.updateId = data.id;
          this.originalConsumptionData = data;

          this.consumptionForm.patchValue({
            usageNo: data.expenseNo,
            projectName: data.projectName,
            siteName: data.siteName,
            date: data.entryDt ? data.entryDt.split('T')[0] : '', // Assuming ISO string
            subContractorName: data.subContractName,
            typeName: data.expenseType,
            remarks: data.remarks,
          });

          // Trigger dependent loads
          this.onProjectChange(data.projectName);
          // Wait for project change to trigger site load, then set site
          setTimeout(() => {
            this.consumptionForm.patchValue({ siteName: data.siteName });
            this.onSiteChange(data.siteName);
            this.consumptionForm.patchValue({ subContractorName: data.subContractName }); // Ensure subContractor is set after options load
            // Reset flag after all data is loaded
            setTimeout(() => {
              this.isLoadingEditData = false;
            }, 100);
          }, 500);

          // Map materials
          if (data.materialExpensesLink && Array.isArray(data.materialExpensesLink)) {
            this.materials = data.materialExpensesLink.map((item: any, index: number) => ({
              sno: index + 1,
              id: item.id, // Keep ID for update
              materialId: item.materialId,
              materialName: item.materialName || '',
              materialUnit: item.unitName || '',
              materialUnitId: item.unitID || 0,
              materialStockQty: item.stockQty || 0,
              consumptionQty: (item.qty || 0).toFixed(2), // Format as string for display
              rate: item.rate,
              remarks: item.remarks,
            }));
            // Initialize pagination and table input values
            setTimeout(() => this.updatePagination(), 600);
          }
        }
      },
      error: (err) => {
        console.error(err);
        this.isLoadingEditData = false; // Reset flag on error
      },
    });
  }

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Consumption',
    redirectURL: '/consumption-list',
    rightButtonText: 'List',
    skipValidation: true,
  };

  // Table input handling methods (following EntryTableComponent pattern)
  onTableConsumptionQtyInput(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Sanitize: allow only digits and decimal point
    value = value.replace(/[^\d.]/g, '');

    // Ensure only one decimal point
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // Update input value with sanitized value
    input.value = value;

    // Update the model - keep as string during typing to preserve user input
    const material = this.materials.find((m) => m.materialName === materialName);
    if (material) {
      material.consumptionQty = value;

      // Clear validation error when user starts typing
      if (this.invalidMaterialNames.has(materialName)) {
        this.invalidMaterialNames.delete(materialName);
      }
    }
  }

  onTableConsumptionQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    // Clear zero values on focus
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  onTableConsumptionQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const material = this.materials.find((m) => m.materialName === materialName);

    // Format number on blur
    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      if (material) {
        material.consumptionQty = '0.00';
      }
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (material) {
          const stock = material.materialStockQty || 0;

          // Validate against stock qty on blur
          if (num > stock) {
            this.showAlert('Consumption Qty cannot be greater than Stock Qty');
            input.value = '0.00';
            material.consumptionQty = '0.00';
          } else {
            // Format to 2 decimal places only on blur - store as string
            input.value = num.toFixed(2);
            material.consumptionQty = num.toFixed(2);
          }

          // Clear validation error when qty > 0
          if (
            parseFloat(String(material.consumptionQty)) > 0 &&
            this.invalidMaterialNames.has(materialName)
          ) {
            this.invalidMaterialNames.delete(materialName);
          }
        }
      } else {
        input.value = '0.00';
        if (material) {
          material.consumptionQty = '0.00';
        }
      }
    }

    // Trigger change detection to update the view
    this.cdr.detectChanges();
  }

  initializeForm(): void {
    this.consumptionForm = this.fb.group({
      usageNo: [{ value: '', disabled: true }],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      subContractorName: [''],
      typeName: ['', Validators.required],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    this.consumptionForm.get('projectName')?.valueChanges.subscribe((value) => {
      // Only clear error when a valid value is selected (not --Select--)
      if (value && value.trim() !== '') {
        this.clearFieldError('projectName');
      }
      this.onProjectChange(value);
    });

    this.consumptionForm.get('siteName')?.valueChanges.subscribe((value) => {
      // Only clear error when a valid value is selected (not --Select--)
      if (value && value.trim() !== '') {
        this.clearFieldError('siteName');
      }
      this.onSiteChange(value);
    });

    this.consumptionForm.get('subContractorName')?.valueChanges.subscribe((value) => {
      // Only clear error when a valid value is selected (not --Select--)
      if (value && value.trim() !== '') {
        this.clearFieldError('subContractorName');
      }
    });

    this.consumptionForm.get('typeName')?.valueChanges.subscribe((value) => {
      // Only clear error when a valid value is selected (not --Select--)
      if (value && value.trim() !== '') {
        this.clearFieldError('typeName');
      }
      this.isNoUsageSelected = value === 'NOU';
      if (this.isNoUsageSelected) {
        this.materialName = '';
        this.materialUnit = '';
        this.materialStockQty = '';
        this.consumptionQty = '';
        this.displayStockQty = '';
        this.displayConsumptionQty = '';
        this.materialRemarks = '';
        this.currentMaterialId = 0;
        this.currentMaterialUnitId = 0;
        this.materials = [];
        this.paginatedMaterials = [];
        this.invalidMaterialNames.clear();
        this.cdr.detectChanges();
      }
    });

    this.consumptionForm.get('date')?.valueChanges.subscribe((value) => {
      // Only clear error when a valid value is selected
      if (value && value.trim() !== '') {
        this.clearFieldError('date');
      }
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

  toggleMaterialExpand(item: any): void {
    if (this.expandedMaterials.has(item)) {
      this.expandedMaterials.delete(item);
    } else {
      this.expandedMaterials.add(item);
    }
  }

  isMaterialExpanded(item: any): boolean {
    return this.expandedMaterials.has(item);
  }

  generateNextUsageNo(): void {
    this.consumptionService.generateNextUsageNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.consumptionForm.patchValue({
              usageNo: response.entryAutoNo,
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => console.error('Error generating usage number:', error),
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.consumptionService.getProjects().subscribe({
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

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.consumptionService.getSitesByProject(projectId).subscribe({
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

  fetchSubContractors(projectId?: number): void {
    if (!projectId) return;

    this.subContractorsLoading = true;
    this.consumptionService.getSubContractors(projectId).subscribe({
      next: (response) => {
        if (response.success) {
          // Fix: Map API response to match interface property names
          this.originalSubContractors = response.result.map((sub: any) => ({
            ...sub,
            id: sub.subcontractorId || sub.subContractorId || sub.id, // Map ID field from API response
            subContractorName: sub.subcontractorName || sub.subContractorName, // Map lowercase to camelCase if needed
          }));

          this.subContractorOptions = this.originalSubContractors.map((sub: any) => ({
            value: sub.subContractorName.trim(),
            label: sub.subContractorName.trim(),
          }));
        } else {
          this.subContractorOptions = [];
        }
      },
      error: (error) => console.error('Error fetching subcontractors:', error),
      complete: () => {
        this.subContractorsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialsForExpense(projectId: number, siteId: number): void {
    this.materialsLoading = true;
    this.consumptionService.getMaterialsForExpense(projectId, siteId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalMaterials = response.result;
          this.materialOptions = response.result.map((item: any) => ({
            value: item.materialName,
            label: item.materialName,
          }));
        } else {
          this.materialOptions = [];
        }
      },
      error: (err) => {
        console.error('Error fetching materials', err);
        this.materialsLoading = false;
      },
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(selectedProjectName: string): void {
    const name = selectedProjectName?.trim();

    this.consumptionForm.patchValue({ siteName: '', subContractorName: '' });
    this.siteOptions = [];

    // Clear material entry fields and table when project changes (skip during edit mode initial load)
    if (!this.isLoadingEditData) {
      this.clearMaterialFieldsAndTable();
    }

    // Only fetch data when a valid project is selected (not --Select--)
    if (name && name !== '') {
      const project = this.originalProjects.find(
        (p) => p.projectName.trim().toLowerCase() === name.toLowerCase(),
      );

      if (project) {
        this.fetchSites(project.id);
        this.fetchSubContractors(project.id);
      }
    } else {
      // Clear subContractor options when --Select-- is chosen
      this.subContractorOptions = [];
      this.originalSubContractors = [];
    }

    this.clearFieldError('projectName');
  }

  onSiteChange(selectedSite: string): void {
    // Clear material entry fields and table when site changes (skip during edit mode initial load)
    if (!this.isLoadingEditData) {
      this.clearMaterialFieldsAndTable();
    }

    const siteName = selectedSite?.trim();

    // Only fetch materials when a valid site is selected (not --Select--)
    if (siteName && siteName !== '') {
      const projectId = this.originalProjects.find(
        (p) => p.projectName === this.consumptionForm.get('projectName')?.value,
      )?.id;
      const siteId = this.originalSites.find((s) => s.siteName === selectedSite)?.id;

      if (projectId && siteId) {
        this.fetchMaterialsForExpense(projectId, siteId);
      }
    }
  }

  clearMaterialFields(): void {
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.consumptionQty = '';
    this.displayStockQty = '';
    this.displayConsumptionQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.stockQtyValidated = false;
    this.consumptionQtyValidated = false;
    delete this.fieldValidationErrors['materialName'];
    delete this.validationErrors['materialName'];
    this.cdr.detectChanges();
  }

  private clearMaterialFieldsAndTable(): void {
    // Clear material entry fields
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.consumptionQty = '';
    this.displayStockQty = '';
    this.displayConsumptionQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;

    // Clear materials table
    this.materials = [];
    this.paginatedMaterials = [];

    // Clear validation states
    this.invalidMaterialNames.clear();
    this.stockQtyValidated = false;
    this.consumptionQtyValidated = false;

    // Clear material options (will be refetched based on new selection)
    this.materialOptions = [];
    this.originalMaterials = [];

    this.cdr.detectChanges();
  }

  onMaterialNameChange(selectedMaterialName: string): void {
    // Clear validation errors when material is selected
    this.clearFieldError('materialName');
    this.consumptionQtyValidated = false;

    if (this.consumptionValidator.isMaterialDuplicate(selectedMaterialName, this.materials)) {
      this.showAlert('Material Already Exists');

      setTimeout(() => {
        this.materialName = '';
        this.cdr.detectChanges();
      });

      return;
    }

    this.materialUnit = '';
    this.materialStockQty = '';
    this.consumptionQty = '';
    this.displayStockQty = '';
    this.displayConsumptionQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;

    const name = selectedMaterialName?.trim();
    if (!name) return;

    const material = this.originalMaterials.find((m) => m.materialName.trim() === name);
    if (!material) return;

    this.currentMaterialId = material.id;
    this.currentMaterialId = material.id;

    // Fetch Stock Qty
    const projectId = this.originalProjects.find(
      (p) => p.projectName === this.consumptionForm.get('projectName')?.value,
    )?.id;
    const siteId = this.originalSites.find(
      (s) => s.siteName === this.consumptionForm.get('siteName')?.value,
    )?.id;

    if (projectId && siteId && this.currentMaterialId) {
      this.consumptionService
        .getMaterialBalStockQty(projectId, siteId, this.currentMaterialId)
        .subscribe({
          next: (res) => {
            this.ngZone.run(() => {
              if (res.success && res.result) {
                this.materialStockQty = (res.result.stockQty || 0).toFixed(2);
                this.displayStockQty = (res.result.stockQty || 0).toFixed(2);
              } else {
                this.materialStockQty = '0.00';
                this.displayStockQty = '0.00';
              }
              this.cdr.detectChanges();
            });
          },
          error: (err) => console.error(err),
        });
    }

    this.consumptionService.getScaleName(material.id).subscribe({
      next: (resp) => {
        this.ngZone.run(() => {
          if (resp?.success) {
            this.materialUnit = resp.unitName || '';
            this.currentMaterialUnitId = resp.unitId || 0;
          }
          this.cdr.detectChanges();
        });
      },
      error: (err) => console.error(err),
    });
  }

  blockNonNumeric(event: KeyboardEvent): void {
    this.consumptionValidator.blockNonNumeric(event);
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

  onConsumptionQtyInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (val && val !== '') {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        const stock = parseFloat(this.materialStockQty || '0');

        if (num > stock) {
          this.showAlert('Consumption Qty cannot be greater than Stock Qty');
          this.displayConsumptionQty = '';
          this.consumptionQty = '';
          input.value = '';
        } else {
          this.displayConsumptionQty = val;
          this.consumptionQty = val;
        }
      } else {
        this.displayConsumptionQty = val;
        this.consumptionQty = val;
      }
    } else {
      this.displayConsumptionQty = val;
      this.consumptionQty = val;
    }
    this.consumptionQtyValidated = false;
  }

  onConsumptionQtyFocus(): void {
    if (this.displayConsumptionQty === '0.00' || this.displayConsumptionQty === '0') {
      this.displayConsumptionQty = '';
    }

    this.consumptionQtyValidated = false;
  }

  onConsumptionQtyBlur(): void {
    let val = this.displayConsumptionQty.trim();

    if (!val || val === '' || val === '0') {
      this.displayConsumptionQty = '';
      this.consumptionQty = '';
      this.consumptionQtyValidated = false;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        const stock = parseFloat(this.materialStockQty || '0');

        // If qty is greater than stock, show alert and set qty to stock qty
        if (num > stock) {
          this.showAlert('Consumption Qty cannot be greater than Stock Qty');
          this.displayConsumptionQty = '';
          this.consumptionQty = '';
        } else {
          this.displayConsumptionQty = num.toFixed(2);
          this.consumptionQty = num.toFixed(2);
        }
        this.consumptionQtyValidated = false;
      } else {
        this.displayConsumptionQty = '';
        this.consumptionQty = '';
        this.consumptionQtyValidated = false;
      }
    }
  }

  addMaterialToTable(): void {
    const selectedType = this.consumptionForm.get('typeName')?.value;
    if (selectedType === 'NOU') {
      return;
    }

    const currentMaterial = {
      materialName: this.materialName,
      materialUnit: this.materialUnit,
      materialStockQty: parseFloat(this.materialStockQty || '0'),
      consumptionQty: parseFloat(this.consumptionQty || '0'),
      remarks: this.materialRemarks || '',
      materials: this.materials,
    };

    const validation = this.consumptionValidator.validateMaterialBeforeAdd(currentMaterial as any);

    const stock = parseFloat(this.materialStockQty || '0');
    const consumption = parseFloat(this.consumptionQty || '0');

    if (consumption > stock) {
      this.showAlert('Consumption Qty cannot be greater than Stock Qty');
      return;
    }

    if (!validation.isValid) {
      if (validation.errorField === 'qty') {
        this.consumptionQtyValidated = true;
      }
      this.showAlert(validation.error || 'Invalid material entry');
      return;
    }

    const materialData = this.originalMaterials.find((m) => m.id === this.currentMaterialId);

    // Format consumption qty to 2 decimal places before adding (stored as string for display)
    const formattedConsumptionQty = (Number(this.consumptionQty) || 0).toFixed(2);

    const newItem: ConsumptionMaterial = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.materialName,
      materialUnit: this.materialUnit,
      materialUnitId: this.currentMaterialUnitId,
      materialStockQty: parseFloat(this.materialStockQty || '0'),
      consumptionQty: formattedConsumptionQty,
      rate: materialData?.rate || 0,
      remarks: this.materialRemarks || '',
    };

    this.materials.push(newItem);
    this.updatePagination();

    // Reset fields
    this.materialName = '';
    this.materialUnit = '';
    this.consumptionQty = '';
    this.materialRemarks = '';
    this.materialStockQty = '';
    this.displayConsumptionQty = '';
    this.displayStockQty = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.consumptionQtyValidated = false;
  }

  private validateForm(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let hasErrors = false;

    const requiredFields = [
      { field: 'projectName', label: 'Project Name' },
      { field: 'siteName', label: 'Site Name' },
      { field: 'typeName', label: 'Type' },
      { field: 'date', label: 'Date' },
    ];

    requiredFields.forEach(({ field, label }) => {
      const value = this.consumptionForm.get(field)?.value?.trim?.() || '';
      if (!value) {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        hasErrors = true;
      }
    });

    if (hasErrors) {
      this.scrollToTop();
      this.cdr.detectChanges();
      return false;
    }

    if (this.isNoUsageSelected) {
      this.invalidMaterialNames.clear();
      return true;
    }

    const hasPendingInputs = !!this.materialName?.trim();
    if (hasPendingInputs) {
      this.showAlert('Material details entered but not added to table');
      return false;
    }
    if (this.materials.length === 0) {
      const msg = this.isEditMode
        ? 'Update cannot be done without Material'
        : 'Please add at least one material to the list';
      this.showAlert(msg);
      return false;
    }

    const materialsValidation = this.consumptionValidator.validateMaterials(this.materials);
    if (!materialsValidation.isValid) {
      this.invalidMaterialNames.clear();
      materialsValidation.invalidMaterialNames?.forEach((name) =>
        this.invalidMaterialNames.add(name),
      );
      this.cdr.detectChanges();
      this.showAlert(materialsValidation.errors[0] || 'Invalid material data');
      return false;
    }

    this.invalidMaterialNames.clear();
    return true;
  }

  onSave(): void {
    if (!this.validateForm()) return;

    const formVal = this.consumptionForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === formVal.projectName);
    const site = this.originalSites.find((s) => s.siteName?.trim() === formVal.siteName?.trim());
    const subContractor = this.originalSubContractors.find(
      (s) => s.subContractorName?.trim() === formVal.subContractorName?.trim(),
    );

    const payload: any = {
      id: 0,
      entryDt: formVal.date,
      expenseNo: formVal.usageNo,
      projectid: project?.id || 0,
      siteid: site?.id || 0,
      remarks: formVal.remarks || '',
      subContractId: subContractor?.id || 0,
      expenseType: formVal.typeName,
      createdBy: 1,
      createdDt: new Date().toISOString(),
      updatedBy: 0,
      updatedDt: new Date().toISOString(),
      projectName: formVal.projectName,
      siteName: formVal.siteName,
      subContractName: formVal.subContractorName,
      createdName: this.authService.getEmployeeName(),
    };

    // Only include materialExpensesLink if not No-Usage
    if (!this.isNoUsageSelected) {
      payload.materialExpensesLink = this.materials.map((m) => ({
        id: 0,
        expenseId: 0,
        materialId: m.materialId || 0,
        qty: parseFloat(String(m.consumptionQty)) || 0, // Parse string to number for API
        rate: m.rate || 0,
        remarks: m.remarks || '',
        createdBy: 0,
        createdDt: new Date().toISOString(),
        updatedBy: 0,
        updatedDt: new Date().toISOString(),
      }));
    }

    this.consumptionService.createConsumption(payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              title: 'Consumption Added Successfully!',
              message: res.message || 'Consumption Added Successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/consumption-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/consumption-list',
            });
            this.clearForm();
          });
        } else {
          this.showAlert(res.message || 'Failed to save');
        }
      },
      error: (err) => {
        console.error(err);
        if (err.error && err.error.message) {
          this.showAlert(err.error.message);
        } else {
          this.showAlert('Error occurred while saving');
        }
      },
    });
  }

  onUpdate(): void {
    if (!this.validateForm()) return;

    const formVal = this.consumptionForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === formVal.projectName);
    const site = this.originalSites.find((s) => s.siteName?.trim() === formVal.siteName?.trim());
    const subContractor = this.originalSubContractors.find(
      (s) => s.subContractorName?.trim() === formVal.subContractorName?.trim(),
    );

    const payload: any = {
      id: this.updateId,
      entryDt: formVal.date,
      expenseNo: formVal.usageNo,
      projectid: project?.id || 0,
      siteid: site?.id || 0,
      remarks: formVal.remarks || '',
      subContractId: subContractor?.id || 0,
      expenseType: formVal.typeName,
      createdBy: this.originalConsumptionData?.createdBy || 1,
      createdDt: this.originalConsumptionData?.createdDt || new Date().toISOString(),
      updatedBy: 1,
      updatedDt: new Date().toISOString(),
      projectName: formVal.projectName,
      siteName: formVal.siteName,
      subContractName: formVal.subContractorName,
      createdName: this.authService.getEmployeeName(),
    };

    // Only include materialExpensesLink if not No-Usage
    if (!this.isNoUsageSelected) {
      payload.materialExpensesLink = this.materials.map((m) => {
        const originalItem = this.originalConsumptionData?.materialExpensesLink?.find(
          (l: any) => l.id === m.id,
        );
        return {
          id: m.id || 0,
          expenseId: this.updateId,
          materialId: m.materialId || 0,
          qty: parseFloat(String(m.consumptionQty)) || 0, // Parse string to number for API
          rate: m.rate || 0,
          remarks: m.remarks || '',
          createdBy: originalItem?.createdBy || 1,
          createdDt: originalItem?.createdDt || new Date().toISOString(),
          updatedBy: 1,
          updatedDt: new Date().toISOString(),
        };
      });
    }

    this.consumptionService.updateConsumption(this.updateId!, payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              title: 'Consumption Updated Successfully!',
              message: res.message || 'Consumption Updated Successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/consumption-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/consumption-list',
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to update');
        }
      },
      error: (err) => {
        console.error(err);
        if (err.error && err.error.message) {
          this.showAlert(err.error.message);
        } else {
          this.showAlert('Error occurred while updating');
        }
      },
    });
  }

  validateAllFields(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach((field) => {
      const control = formGroup.get(field);
      if (control instanceof FormGroup) {
        this.validateAllFields(control);
      } else {
        control?.markAsTouched({ onlySelf: true });
        if (control?.invalid) {
          this.fieldValidationErrors[field] = true;
          this.validationErrors[field] = 'Required';
        }
      }
    });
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
  clearFieldError(field: string) {
    delete this.fieldValidationErrors[field];
    delete this.validationErrors[field];
    this.cdr.detectChanges();
  }

  onCancel(): void {
    this.router.navigate(['/consumption-list']);
  }

  clearForm(): void {
    this.consumptionForm.reset();
    this.consumptionForm.patchValue({
      date: this.getCurrentDate(),
      preparedBy: this.authService.getEmployeeName(),
    });
    this.materials = [];
    this.paginatedMaterials = [];
    this.invalidMaterialNames.clear();

    // Clear validation errors (red borders and "Required" text)
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.generateNextUsageNo();
    this.cdr.detectChanges();
  }

  removeMaterial(index: number): void {
    const material = this.materials[index];
    if (material && material.materialName) {
      this.invalidMaterialNames.delete(material.materialName);
    }
    this.materials.splice(index, 1);
    this.materials.forEach((m, i) => (m.sno = i + 1));
    this.updatePagination();
  }

  isInvalidMaterial(name: string): boolean {
    return this.invalidMaterialNames.has(name);
  }
}
