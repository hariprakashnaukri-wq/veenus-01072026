import { Component, OnInit, ChangeDetectorRef, NgZone, ViewChild, ElementRef, AfterViewInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faEdit, faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { QtyRateFixingService } from './qty-rate-fixing.service';
import { ProjectData, SiteData, MaterialData, QtyRateFixingMaterial, SubWiseMaterialResult } from './qty-rate-fixing.interfaces';
import { QtyRateFixingValidatorService, ValidationResult } from '../../../../services/validation/qty-rate-fixing.validator.service';
import { SmartContainerConfig, SmartContainerComponent } from '../../../../wrappers/container/container';
import { EntryTableComponent, TableColumn, TableAction } from '../../../../shared/form/entry-table/entry-table';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-qty-rate-fixing',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FontAwesomeModule,
    SmartContainerComponent,
    FormInputComponent,
    EntryTableComponent,
    AlertModalComponent,
    ClearConfirmModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './qty-rate-fixing.component.html',
})
export class QtyRateFixingComponent implements OnInit {
  @ViewChild(EntryTableComponent) entryTable!: EntryTableComponent<QtyRateFixingMaterial>;

  // Icons
  icons = {
    plus: faPlus,
    edit: faEdit,
    trash: faTrashAlt,
  };

  // Form
  qtyRateForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // State
  isEditMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();

  // Validation
  formValidated: boolean = false;
  estimatedQtyValidated: boolean = false;
  invalidMaterialNames: Set<string> = new Set();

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

  // Dropdown Data - Materials
  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];
  materialIdToData: { [key: number]: MaterialData } = {};

  // Fixing Type Options
  fixingTypeOptions: SelectOption[] = [
    // { value: 'AGAINST DATA', label: 'AGAINST DATA' },
    { value: 'AGAINST DIRECT', label: 'AGAINST DIRECT' }
  ];

  // Material Entry Fields (Managed via Form Controls but also some local state for table logic)
  materialName: string = '';
  materialUnit: string = '';

  // Materials Table Data
  materials: QtyRateFixingMaterial[] = [];

  // Entry Table Configuration
  tableColumns: TableColumn<QtyRateFixingMaterial>[] = [
    { header: 'Material', field: 'materialName', width: '45%', type: 'text', disabled: true },

    { header: 'Unit', field: 'unit', width: '10%', type: 'text', disabled: true, textAlign: 'center' },

    {
      header: 'Estimated Qty',
      field: 'estimatedQty',
      width: '15%',
      type: 'number',
      textAlign: 'right',
      required: true,
      editable: true,
      placeholder: '0.00',
      validator: (item, value) => {
        return value > 0 ? { isValid: true } : { isValid: false, message: 'Qty must be > 0' };
      }
    },

    {
      header: 'Rate / Qty',
      field: 'rateQty',
      width: '15%',
      type: 'number',
      textAlign: 'right',
      editable: true,
      placeholder: '0.00',
      validator: (item, value) => {
        return value >= 0 ? { isValid: true } : { isValid: false, message: 'Rate cannot be negative' };
      }
    }
  ];

  tableActions: TableAction[] = [
    { action: 'delete', label: 'Delete', icon: 'trash', color: 'text-red-600' }
  ];

  // Material Modal State
  showMaterialModal: boolean = false;
  materialSearchText: string = '';
  selectAllChecked: boolean = false;
  modalMaterials: SubWiseMaterialResult[] = [];
  modalMaterialsLoading: boolean = false;
  modalMaterialsError: string = '';

  get filteredModalMaterials() {
    if (!this.materialSearchText.trim()) {
      return this.modalMaterials;
    }
    const search = this.materialSearchText.toLowerCase().trim();
    return this.modalMaterials.filter((m) => m.materialName.toLowerCase().includes(search));
  }

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Qty Rate Fixing',
    redirectURL: '/qty-rate-fixing-list',
    rightButtonText: 'List',
    skipValidation: true,

  };

  constructor(
    private fb: FormBuilder,
    private qtyRateFixingService: QtyRateFixingService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private qtyRateFixingValidator: QtyRateFixingValidatorService,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    private authService: AuthService,
  ) { }

  ngOnInit(): void {
    // Ensure modal is hidden on entry (prevents stale state from singleton service)
    this.successModalService.hide();

    this.initializeForm();

    this.route.queryParams.subscribe(params => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode) {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.GetQtyFixById(Number(id));
      } else {
        this.generateNextEntryNo();
      }
    });

    this.fetchProjects();
    this.fetchMaterials();
    this.fetchModalMaterials();
  }



  initializeForm(): void {
    this.qtyRateForm = this.fb.group({
      entryNo: [{ value: '', disabled: true }],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      fixingType: ['AGAINST DIRECT', Validators.required],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
      materialName: [''],
      remarks: [''],
      materialUnit: [{ value: '', disabled: true }],
      estimatedQty: [''],
      rateQty: ['']
    });

    // Subscriptions
    this.qtyRateForm.get('projectName')?.valueChanges.subscribe(value => {
      if (value) this.clearFieldError('projectName');
      this.onProjectChange(value);
    });

    this.qtyRateForm.get('siteName')?.valueChanges.subscribe(value => {
      if (value) this.clearFieldError('siteName');
    });

    this.qtyRateForm.get('date')?.valueChanges.subscribe(() => {
      this.clearFieldError('date');
    });

    this.qtyRateForm.get('fixingType')?.valueChanges.subscribe(value => {
      if (value) this.clearFieldError('fixingType');
    });

    this.qtyRateForm.get('materialName')?.valueChanges.subscribe(value => {
      this.onMaterialNameChange(value);
    });
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.qtyRateFixingService.getProjects().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project) => ({
            value: (project.projectName || '').trim(),
            label: (project.projectName || '').trim(),
          }));

          const currentProject = this.qtyRateForm.get('projectName')?.value;
          if (currentProject) {
            const proj = this.originalProjects.find(p => (p.projectName || '').trim() === currentProject);
            if (proj) {
              this.fetchSites(proj.id);
            }
          }
        }
      },
      error: (error) => console.error('Error fetching projects:', error),
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSites(projectId: number, onComplete?: () => void): void {
    this.sitesLoading = true;
    this.qtyRateFixingService.getSitesByProject(projectId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSites = response.result;
          this.siteOptions = response.result.map((site) => ({
            value: (site.siteName || '').trim(),
            label: (site.siteName || '').trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching sites:', error),
      complete: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
        if (onComplete) onComplete();
      },
    });
  }

  fetchMaterials(): void {
    this.materialsLoading = true;
    this.qtyRateFixingService.getAllMaterials().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalMaterials = response.result;
          this.materialOptions = response.result.map((material) => ({
            value: material.materialName,
            label: material.materialName,
          }));
          // Populate lookup
          response.result.forEach(m => { this.materialIdToData[m.id] = m; });
        }
      },
      error: () => console.error('Error loading materials'),
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(selectedProjectName: string): void {
    const name = (selectedProjectName || '').trim();

    // Clear site options but keep value if matching (handled by edit mode logic mostly)
    this.siteOptions = [];

    if (name) {
      const selectedProject = this.originalProjects.find(
        (project) => (project.projectName || '').trim() === name
      );
      if (selectedProject) {
        this.fetchSites(selectedProject.id);
      }
    }
  }

  onMaterialNameChange(selectedMaterialName: string): void {
    const name = (selectedMaterialName || '').trim();
    if (!name) {
      this.qtyRateForm.patchValue({ materialUnit: '' });
      return;
    }

    if (this.isMaterialDuplicate(name)) {
      this.showAlert('Material Already Exist', 'warning');

      setTimeout(() => {
        this.clearMaterialFields();
        this.cdr.detectChanges();
      });
      return;
    }

    // Find unit
    let mat = this.originalMaterials.find(m => (m.materialName || '').trim() === name);
    if (!mat) {
      mat = Object.values(this.materialIdToData).find(m => (m.materialName || '').trim() === name);
    }

    if (mat) {
      this.qtyRateFixingService.getMaterialScaleAndRate(mat.id).subscribe({
        next: (resp) => {
          if (resp.success && resp.result && resp.result.length > 0) {
            const data = resp.result[0];
            this.qtyRateForm.patchValue({
              materialUnit: data.scaleName || '',
              rateQty: (data.rate || 0).toFixed(2)
            });
          }
        },
        complete: () => this.cdr.detectChanges()
      });
    }
  }

  isMaterialDuplicate(materialName: string): boolean {
    return this.materials.some(m => m.materialName.toLowerCase() === materialName.toLowerCase());
  }

  // Entry Table Handlers
  handleTableValueChange(event: { item: QtyRateFixingMaterial, field: string, value: any }): void {
    const { item, field, value } = event;
    if (field === 'estimatedQty') {
      item.estimatedQty = Number(value);
    } else if (field === 'rateQty') {
      item.rateQty = Number(value);
    }
  }

  handleTableAction(event: { action: string, item: QtyRateFixingMaterial }): void {
    if (event.action === 'delete') {
      const index = this.materials.indexOf(event.item);
      if (index !== -1) {
        this.removeMaterial(index);
      }
    }
  }

  onEntryEstimatedQtyBlur(): void {
    const control = this.qtyRateForm.get('estimatedQty');
    let val = control?.value;
    if (val) {
      if (typeof val === 'string') val = val.trim();
      const num = parseFloat(val);
      if (!isNaN(num)) {
        control?.setValue(num.toFixed(2), { emitEvent: false });
        this.estimatedQtyValidated = false;
      } else {
        control?.setValue('', { emitEvent: false });
      }
    }
  }

  onEntryRateQtyBlur(): void {
    const control = this.qtyRateForm.get('rateQty');
    const raw = control?.value;
    const str = raw !== null && raw !== undefined ? String(raw).trim() : '';
    const num = parseFloat(str);
    control?.setValue(!isNaN(num) ? num.toFixed(2) : '', { emitEvent: false });
  }

  blockNonNumeric(event: KeyboardEvent): void {
    this.qtyRateFixingValidator.blockNonNumeric(event);
  }

  onRateQtyFocus(): void {
    const control = this.qtyRateForm.get('rateQty');
    const currentValue = control?.value;

    // If the value is 0, 0.0, 0.00, or empty → clear it on focus
    if (
      currentValue === 0 ||
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      currentValue === null ||
      currentValue === undefined ||
      String(currentValue).trim() === ''
    ) {
      control?.setValue('', { emitEvent: false });
    }
  }

  sanitizeDecimalInput(event: Event): void {
    this.qtyRateFixingValidator.sanitizeDecimalInput(event);
    const input = event.target as HTMLInputElement;
    if (input.getAttribute('formControlName') === 'estimatedQty') {
      this.estimatedQtyValidated = false;
    }
  }

  // Actions
  addMaterialToTable(): void {
    const formVals = this.qtyRateForm.getRawValue();
    const materialName = formVals.materialName;
    const estimatedQtyStr = formVals.estimatedQty;
    const rateQtyStr = formVals.rateQty;
    const unit = formVals.materialUnit;

    if (!materialName) {
      this.showAlert('Please select a material', 'warning');
      return;
    }

    const estQty = parseFloat(estimatedQtyStr);
    if (!estimatedQtyStr || isNaN(estQty) || estQty <= 0) {
      this.estimatedQtyValidated = true;
      this.showAlert('Please enter valid Estimated Qty', 'warning');
      return;
    }

    if (this.isMaterialDuplicate(materialName)) {
      this.showAlert('Material Already Exists', 'warning');
      return;
    }

    const material = this.originalMaterials.find(x => (x.materialName || '').trim() === materialName.trim());

    const newItem: QtyRateFixingMaterial = {
      sno: this.materials.length + 1,
      materialName: materialName,
      unit: unit,
      estimatedQty: Number(estQty.toFixed(2)),
      rateQty: Number((parseFloat(rateQtyStr) || 0).toFixed(2)),
      materialId: material ? material.id : 0,
      originalId: 0
    };

    this.materials.push(newItem);

    // Force reference update for OnChanges
    this.materials = [...this.materials];

    this.qtyRateForm.patchValue({
      materialName: '',
      materialUnit: '',
      estimatedQty: '',
      rateQty: ''
    });
    this.estimatedQtyValidated = false;
  }

  clearMaterialFields(): void {
    this.qtyRateForm.patchValue({
      materialName: '',
      materialUnit: '',
      estimatedQty: '',
      rateQty: ''
    });
    this.estimatedQtyValidated = false;
  }

  removeMaterial(index: number): void {
    const item = this.materials[index];
    if (item && item.materialName) {
      this.invalidMaterialNames.delete(item.materialName);
    }
    this.materials.splice(index, 1);
    this.materials.forEach((m, idx) => m.sno = idx + 1);
    this.materials = [...this.materials]; // Trigger change detection
  }

  clearForm(): void {
    this.onClear(true);
  }

  onClear(showNotification: boolean = true): void {
    if (!this.isEditMode) {
      this.generateNextEntryNo();
    }
    this.qtyRateForm.patchValue({
      projectName: '',
      siteName: '',
      fixingType: 'AGAINST DIRECT',
      date: this.getCurrentDate(),
      materialName: '',
      materialUnit: '',
      estimatedQty: '',
      rateQty: '',
    });
    this.materials = [];
    this.formValidated = false;
    this.invalidMaterialNames.clear();

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.qtyRateForm.markAsPristine();
    this.qtyRateForm.markAsUntouched();
  }


  generateNextEntryNo(): void {
    this.qtyRateFixingService.getAutoNumber().subscribe({
      next: (response) => {
        if (response && response.success && response.entryAutoNo) {
          // If the control is disabled, patchValue might not update the UI in some custom components
          // So we temporarily enable it, patch, and disable if it was disabled.
          const entryControl = this.qtyRateForm.get('entryNo');
          const wasDisabled = entryControl?.disabled;

          if (wasDisabled) entryControl?.enable();

          this.qtyRateForm.patchValue({ entryNo: response.entryAutoNo });

          if (wasDisabled) entryControl?.disable();
        }
      },
      error: (err) => console.error('Failed to generate Entry No', err)
    });
  }

  onSave(): void {
    this.formValidated = true;

    // Table Validation
    if (this.entryTable) {
      const isTableValid = this.entryTable.validateAndNavigate();
      if (!isTableValid) {
        return;
      }
    }

    // specific validation for header fields, ignoring entry fields
    const ignoredControls = ['materialName', 'estimatedQty', 'rateQty', 'materialUnit', 'entryNo', 'preparedBy', 'fixingType'];
    let isFormValid = true;

    Object.keys(this.qtyRateForm.controls).forEach(key => {
      if (ignoredControls.includes(key)) return;

      const control = this.qtyRateForm.get(key);
      control?.markAsTouched();

      if (control?.invalid) {
        this.fieldValidationErrors[key] = true;
        isFormValid = false;
        if (control.errors?.['required']) this.validationErrors[key] = 'Required';
      }
    });

    if (!isFormValid) {
      return;
    }

    if (this.materials.length === 0) {
      // this.showAlert('Please add at least one material', 'warning');
      // return;
    }

    // Validation: Check if any material has 0 Estimated Qty
    const formValues = this.qtyRateForm.getRawValue();

    const formState: any = { // using any to avoid strict matching if interface slightly differs, or cast strictly
      ...formValues,
      materials: this.materials,
      isEditMode: this.isEditMode
    };

    const validation = this.qtyRateFixingValidator.validateForm(formState);
    if (!validation.isValid) {
      this.showAlert(validation.errors[0], 'warning');
      return;
    }

    // Build Payload
    const formVal = this.qtyRateForm.getRawValue();
    const selectedProject = this.originalProjects.find(p => (p.projectName || '').trim() === (formVal.projectName || '').trim());
    const selectedSite = this.originalSites.find(s => (s.siteName || '').trim() === (formVal.siteName || '').trim());

    if (!selectedProject || !selectedSite) {
      console.error('Project or Site not found in original lists', {
        formProject: formVal.projectName,
        formSite: formVal.siteName,
        availableProjects: this.originalProjects.map(p => p.projectName),
        availableSites: this.originalSites.map(s => s.siteName)
      });
      this.showAlert('Project or Site mismatch. Please re-select.', 'warning');
      return;
    }

    const fixingTypeNumber = formVal.fixingType === 'AGAINST DATA' ? 1 : formVal.fixingType === 'AGAINST DIRECT' ? 2 : 0;

    const payload = {
      id: 0,
      mqFno: formVal.entryNo || 'string',
      entryDt: formVal.date,
      projectID: selectedProject.id,
      siteID: selectedSite.id,
      fixingType: fixingTypeNumber,
      approvedBy: 0,
      createdBy: this.authService.getEmployeeId(),
      createdDt: new Date().toISOString(),
      projectName: selectedProject.projectName,
      siteName: selectedSite.siteName,
      createdName: this.authService.getEmployeeName(),
      remarks: formVal.remarks || '',
      mQtyRateFixLink: this.materials.map(m => ({
        id: 0,
        materialQtyFixingMasid: 0,
        materialID: m.materialId,
        materialName: m.materialName,
        qty: m.estimatedQty,
        rate: m.rateQty
      }))
    };

    if (this.isEditMode && this.updateId) {
      this.onUpdatePayload(payload);
    } else {
      this.qtyRateFixingService.createQtyRateFixing(payload).subscribe({
        next: () => {
          this.successModalService.show({
            title: 'Success!',
            ctaText: 'Go to List Page',
            message: 'Qty Rate Fixing Saved Successfully',
            autoRedirectUrl: '/qty-rate-fixing-list',
            autoHideDuration: 2000
          });
          this.onClear(false);
          if (!this.isEditMode) this.generateNextEntryNo();
        },
        error: (err) => {
          console.error('Save failed', err);
          this.showAlert('Failed to save', 'danger');
        }
      });
    }
  }

  onUpdatePayload(payload: any): void {
    payload.id = this.updateId;
    payload.remarks = this.qtyRateForm.getRawValue().remarks || '';
    payload.mQtyRateFixLink = this.materials.map(m => ({
      id: m.originalId || 0,
      materialQtyFixingMasid: this.updateId,
      materialID: m.materialId,
      materialName: m.materialName,
      qty: m.estimatedQty,
      rate: m.rateQty,
    }));
    payload.createdDt = new Date().toISOString();

    this.qtyRateFixingService.updateQtyRateFixing(this.updateId!, payload).subscribe({
      next: () => {
        this.successModalService.show({
          title: 'Success!',
          ctaText: 'Go to List Page',
          message: 'Qty Rate Fixing Updated Successfully',
          autoRedirectUrl: '/qty-rate-fixing-list',
          autoHideDuration: 2000
        });
      },
      error: () => this.showAlert('Failed to update', 'danger')
    });
  }

  onUpdate(): void {
    this.onSave();
  }

  // Modal Logic
  fetchModalMaterials(): void {
    this.modalMaterialsLoading = true;
    this.modalMaterialsError = '';

    this.qtyRateFixingService.getMatByHeadSubProNdSite(0, 0, 0, 0).subscribe({
      next: (response) => {
        if (response?.success && response.result?.length) {
          this.modalMaterials = response.result.map((item: any) => ({
            id: item.id || 0,
            materialName: (item.materialName || '').trim(),
            scaleName: (item.scaleName || '').trim(),
            scaleId: item.scaleID || 0,
            rate: item.rate || 0,
            selected: false,
            unitId: item.scaleID || 0,
          }));
        } else {
          this.modalMaterials = [];
          this.modalMaterialsError = 'No materials available';
        }
      },
      error: () => {
        this.modalMaterials = [];
        this.modalMaterialsError = 'Failed to load materials. Please try again.';
      },
      complete: () => {
        this.modalMaterialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  openMaterialModal(): void {
    this.showMaterialModal = true;
    this.materialSearchText = '';
    this.selectAllChecked = false;
    this.modalMaterials.forEach(m => m.selected = false);
  }

  closeMaterialModal(): void {
    this.showMaterialModal = false;
  }

  toggleSelectAll(): void {
    this.filteredModalMaterials.forEach(m => m.selected = this.selectAllChecked);
  }

  onMaterialCheckChange(): void {
    this.selectAllChecked = this.filteredModalMaterials.every(m => m.selected);
  }

  addSelectedMaterials(): void {
    const selected = this.modalMaterials.filter(m => m.selected);
    let addedCount = 0;

    selected.forEach(m => {
      if (!this.isMaterialDuplicate(m.materialName)) {
        this.materials.push({
          sno: this.materials.length + 1,
          materialName: m.materialName,
          unit: m.scaleName,
          estimatedQty: 0, // Default to 0, user must enter
          rateQty: m.rate,
          materialId: m.id,
          originalId: 0
        });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      this.closeMaterialModal();
      this.materials = [...this.materials]; // Trigger change detection
    } else {
      this.showAlert('Selected materials already exist or none selected', 'warning');
    }
  }

  onCancel(): void {
    this.router.navigate(['/qty-rate-fixing-list']);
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


  showAlert(message: string, type: string = 'error'): void {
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

  clearFieldError(field: string): void {
    this.fieldValidationErrors[field] = false;
    delete this.validationErrors[field];
  }

  isInvalidMaterial(name: string): boolean {
    return this.invalidMaterialNames.has(name);
  }

  private GetQtyFixById(id: number): void {
    this.qtyRateFixingService.getQtyRateFixingById(id).subscribe({
      next: (response) => {
        const item = response.result ? response.result : response;
        if (!item) return;

        this.updateId = item.id;

        this.qtyRateForm.patchValue({
          entryNo: (item.mqFno || '').trim(),
          date: item.entryDt ? item.entryDt.split('T')[0] : this.getCurrentDate(),
          fixingType: item.fixingType === 1 ? 'AGAINST DATA' : 'AGAINST DIRECT',
          remarks: item.remarks || '',
          preparedBy: this.authService.getEmployeeName()
        });

        const setProjectAndSite = () => {
          if (item.projectID && this.originalProjects.length > 0) {
            const project = this.originalProjects.find(p => p.id === item.projectID);
            if (project) {
              this.qtyRateForm.patchValue({ projectName: (project.projectName || '').trim() });

              this.fetchSites(project.id, () => {
                if (item.siteID) {
                  const site = this.originalSites.find(s => s.id === item.siteID);
                  if (site) {
                    this.qtyRateForm.patchValue({ siteName: (site.siteName || '').trim() });
                  }
                }
              });
            }
          }
        };

        if (this.projectsLoading) {
          const check = setInterval(() => {
            if (!this.projectsLoading) {
              clearInterval(check);
              setProjectAndSite();
            }
          }, 100);
        } else {
          setProjectAndSite();
        }

        this.materials = [];
        if (item.mQtyRateFixLink && Array.isArray(item.mQtyRateFixLink)) {
          item.mQtyRateFixLink.forEach((link: any, index: number) => {
            const matName = link.materialName || `Material ID: ${link.materialID}`;

            this.materials.push({
              sno: index + 1,
              materialName: matName,
              unit: '',
              estimatedQty: link.qty || 0,
              rateQty: link.rate || 0,
              materialId: link.materialID,
              originalId: link.id
            });

            if (link.materialID) {
              this.qtyRateFixingService.getScaleName(link.materialID).subscribe(res => {
                const m = this.materials.find(x => x.originalId === link.id);
                if (m) {
                  m.unit = res?.unitName || '';
                }
              });
            }
          });
        }
        this.materials = [...this.materials];
      }
    });
  }
}
