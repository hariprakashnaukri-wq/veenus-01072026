import {
  ChangeDetectorRef,
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { SiteRequestIssueSlipItem } from './site-request-issue-slip.interfaces';
import { SiteRequestIssueSlipService } from './site-request-issue-slip.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent } from '../../../../wrappers/container/container';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { distinctUntilChanged } from 'rxjs';
import { SiteRequestIssueSlipState } from './site-request-issue-slip.state';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { ChangeMaterialModalComponent } from '../../../../shared/form/modal/change-material-modal/change-material-modal';

@Component({
  selector: 'app-site-request-issue-slip',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    PaginationComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
    ChangeMaterialModalComponent,
  ],
  templateUrl: './site-request-issue-slip.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SiteRequestIssueSlipComponent extends SiteRequestIssueSlipState implements OnInit {

  constructor(
    private fb: FormBuilder,
    public service: SiteRequestIssueSlipService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private entryPartApiServices: EntryPartApiServices,
    private paginationService: PaginationService,
    private authService: AuthService,
  ) {
    super();
  }

  ngOnInit(): void {
    this.initializeForm();

    this.materialRequestForm
      .get('projectName')
      ?.valueChanges.pipe(distinctUntilChanged())
      .subscribe((newProject) => {
        if (newProject) {
          this.materials = [];
          this.invalidMaterialNames.clear();
          this.updatePagination();
          this.clearMaterialFields();
        }
      });

    this.materialRequestForm
      .get('siteName')
      ?.valueChanges.pipe(distinctUntilChanged())
      .subscribe((newSite) => {
        if (newSite) {
          this.materials = [];
          this.invalidMaterialNames.clear();
          this.updatePagination();
          this.clearMaterialFields();
        }
      });

    this.fetchProjects();

    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;

      if (this.isEditMode) {
        this.scrollToTop();

        const mode = params['mode'] || '';
        this.isVerificationMode = mode === 'verify';
        this.isApprovalMode = mode === 'approve';

        const from = params['from'] || '';
        this.verificationReturnUrl = from === 'pending'
          ? '/site-request-verification-pending'
          : '/site-request-verification-list';
        this.approvalReturnUrl = from === 'approval-pending'
          ? '/site-request-approval-pending'
          : '/site-request-approval-list';

        if (this.isVerificationMode) {
          this.containerConfig = {
            ...this.containerConfig,
            breadcrumbSuffix: 'Site Request Verification',
            redirectURL: this.verificationReturnUrl,
          };
        } else if (this.isApprovalMode) {
          this.containerConfig = {
            ...this.containerConfig,
            breadcrumbSuffix: 'Site Request Approval',
            redirectURL: this.approvalReturnUrl,
          };
        }

        const checkProjectsAndLoad = () => {
          if (this.originalProjects.length > 0) {
            this.fetchRequestById(Number(id));
          } else {
            setTimeout(checkProjectsAndLoad, 100);
          }
        };

        if (this.originalProjects.length > 0) {
          this.fetchRequestById(Number(id));
        } else {
          checkProjectsAndLoad();
        }
      } else {
        this.generateNextRequestNo();
        this.fetchSubHeadsByRequestType(false);
        this.fetchMaterialsByRequestType(false);

        setTimeout(() => {
          this.paginationService.initialize(0, 10);
          this.paginatedMaterials = [];
        });
      }
    });

    this.cdr.detectChanges();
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

  onTableRateQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      currentValue === '' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  validateDates(): boolean {
    const requestDate = this.materialRequestForm.get('requestDate')?.value;
    const dueDate = this.materialRequestForm.get('dueDate')?.value;

    if (!requestDate) {
      this.showAlert('Please select a Request Date');
      return false;
    }

    if (!dueDate) {
      this.showAlert('Please select a Due Date');
      return false;
    }

    if (dueDate < requestDate) {
      this.showAlert('Due Date cannot be before Request Date');
      return false;
    }

    return true;
  }

  onRequestDateChange(value: string): void {
    this.clearFieldError('requestDate');

    const dueDate = this.materialRequestForm.get('dueDate')?.value;

    if (dueDate && dueDate <= value) {
      this.materialRequestForm.patchValue({ dueDate: '' });
      this.showAlert('Due Date has been cleared as it was before or on the new Request Date');
    }
  }

  onDueDateChange(value: string): void {
    this.clearFieldError('dueDate');

    const requestDate = this.materialRequestForm.get('requestDate')?.value;

    if (!requestDate) {
      this.materialRequestForm.patchValue({ dueDate: '' });
      this.showAlert('Please select a Request Date first');
      return;
    }

    if (value < requestDate) {
      this.materialRequestForm.patchValue({ dueDate: '' });
      this.showAlert('Due Date must be after Request Date');
      return;
    }
  }

  /** Returns true when request type is General Material (qty must not exceed estBalQty) */
  get isGeneralMaterial(): boolean {
    return this.materialRequestForm.get('requestType')?.value === '0';
  }

  onTableQtyInput(event: Event, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/[^\d.]/g, '');

    const dotIndex = value.indexOf('.');
    if (dotIndex !== -1) {
      const beforeDot = value.substring(0, dotIndex);
      const afterDot = value.substring(dotIndex + 1).replace(/\./g, '').substring(0, 2);
      value = beforeDot + '.' + afterDot;
    }

    input.value = value;

    const num = parseFloat(value) || 0;

    const material = this.materials.find(m => m.materialName === materialName);
    if (!material) return;

    const estBalQty = material.estBalQty || 0;

    if (this.isGeneralMaterial && num > estBalQty && estBalQty > 0) {
      const corrected = estBalQty.toFixed(2);
      input.value = corrected;
      material.qty = 0;
      this.invalidMaterialNames.add(materialName);
      this.liveTableQtyErrors[materialName] = `Max: ${corrected}`;
      this.showAlert(
        `Quantity for "${materialName}" cannot exceed estimated balance quantity (${corrected}). Auto-corrected.`
      );
    } else {
      material.qty = num;
      this.invalidMaterialNames.delete(materialName);
      delete this.liveTableQtyErrors[materialName];
    }

    this.cdr.detectChanges();
  }

  onTableQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    const material = this.materials.find((m) => m.materialName === materialName);
    if (!material) return;

    if (!val || val === '' || val === '0' || val === '.') {
      input.value = '0';
      material.qty = 0;
      this.onTableQtyChange(materialName);
      return;
    }

    val = val.replace(/[^\d.]/g, '');
    const num = parseFloat(val);

    if (!isNaN(num) && num >= 0) {
      if (this.isGeneralMaterial && !isNaN(material.estBalQty) && material.estBalQty > 0 && num > material.estBalQty) {
        this.showAlert(
          `Quantity for ${materialName} (${num}) cannot exceed estimated balance quantity (${material.estBalQty}). Setting to estimated balance quantity.`
        );
        input.value = material.estBalQty.toFixed(2);
        material.qty = material.estBalQty;
      } else {
        input.value = val;
        material.qty = num;
      }
    } else {
      input.value = '0';
      material.qty = 0;
    }

    this.onTableQtyChange(materialName);
  }

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  onRequestTypeChange(requestType: string): void {
    this.materialRequestForm.patchValue({
      subHeadName: '',
      projectName: '',
      siteName: '',
    });

    this.siteOptions = [];
    this.materials = [];
    this.invalidMaterialNames.clear();
    this.updatePagination();

    this.clearMaterialFields();

    this.subHeadOptions = [];
    this.materialOptions = [];

    if (requestType === '0' || requestType === '1') {
      const asset = requestType === '1';
      this.fetchSubHeadsByRequestType(asset);
      this.fetchMaterialsByRequestType(asset);
    }

    this.clearFieldError('requestType');
  }

  initializeForm(): void {
    this.materialRequestForm = this.fb.group({
      requestNo: [{ value: '', disabled: true }],
      requestType: ['0', Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      requestDate: [this.getCurrentDate(), Validators.required],
      dueDate: [this.getCurrentDate(), Validators.required],
      subHeadName: [''],
      generalRemarks: [''],
      createdBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
      verifyByName: [{ value: this.authService.getEmployeeName(), disabled: true }],
      approvedByName: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    this.materialRequestForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.onProjectChange(value);
    });

    this.materialRequestForm.get('requestType')?.valueChanges.subscribe((value) => {
      this.onRequestTypeChange(value);
    });

    this.materialRequestForm.get('subHeadName')?.valueChanges.subscribe((value) => {
      this.onSubHeadChange(value);
    });
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.materialRequestForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return 'Required';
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

  generateNextRequestNo(): void {
    this.service.generateNextRequestNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.materialRequestForm.patchValue({
              requestNo: response.entryAutoNo,
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => {
        console.error('Error generating request number:', error);
        this.ngZone.run(() => {
          this.materialRequestForm.patchValue({ requestNo: '' });
          this.cdr.detectChanges();
        });
      },
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.service.getProjects().subscribe({
      next: (response) => {
        if (response) {
          const projectData = response || [];
          this.originalProjects = projectData.result;
          this.projectOptions = projectData.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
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
    this.service.getSitesByProject(projectId).subscribe({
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

  onProjectChange(selectedProjectName: string): void {
    const name = selectedProjectName?.trim();

    this.materialRequestForm.patchValue({ siteName: '' });
    this.siteOptions = [];
    this.materials = [];

    if (name) {
      const project = this.originalProjects.find(
        (p) => p.projectName.trim().toLowerCase() === name.toLowerCase(),
      );

      if (project) {
        this.fetchSites(project.id);
      }
    }

    this.clearFieldError('projectName');
  }

  onSubHeadChange(selectedSubHeadName: string): void {
    this.clearMaterialFields();

    if (selectedSubHeadName) {
      const subHead = this.originalSubHeads.find(
        (sh) => sh.materialSubName === selectedSubHeadName,
      );
      if (subHead) {
        this.service.getMaterialsBySubHead(subHead.id).subscribe({
          next: (response) => {
            if (response.success) {
              this.originalMaterials = response.result;
              this.materialOptions = response.result.map((material: any) => ({
                value: material.materialName,
                label: material.materialName,
              }));
            }
          },
          complete: () => this.cdr.detectChanges(),
        });
      }
    } else {
      const requestType = this.materialRequestForm.get('requestType')?.value;
      if (requestType === '0' || requestType === '1') {
        const asset = requestType === '1';
        this.fetchMaterialsByRequestType(asset);
      }
    }
  }

  onMaterialNameChange(selectedMaterialName: string): void {
    const trimmedName = (selectedMaterialName || '').trim();
    const normalized = trimmedName.toLowerCase();

    if (!trimmedName) {
      this.clearMaterialFields();
      return;
    }

    const exists = this.materials.some(
      (m) => (m.materialName || '').trim().toLowerCase() === normalized
    );

    if (exists) {
      this.showAlert(`"${trimmedName}" is already added in the table.`);
      this.clearMaterialFields();
      this.materialName = '';
      this.cdr.detectChanges();
      return;
    }

    this.materialDescription = '';
    this.materialUnit = '';
    this.materialStockQty = '0.00';
    this.materialEstBalQty = '0.00';
    this.materialQty = '';
    this.displayQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentScaleId = 0;

    const name = selectedMaterialName?.trim();
    if (!name) return;

    const material = this.originalMaterials.find((m) => m.materialName.trim() === name);
    if (!material) return;

    this.currentMaterialId = material.id;
    this.materialDescription = material.description || '';

    const formValue = this.materialRequestForm.getRawValue();
    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    if (!project || !site) {
      if (!project) {
        this.materialRequestForm?.get('projectName')?.markAsTouched();
        this.fieldValidationErrors['projectName'] = true;
        this.validationErrors['projectName'] = 'Required';
      }
      if (!site) {
        this.materialRequestForm.get('siteName')?.markAsTouched();
        this.fieldValidationErrors['siteName'] = true;
        this.validationErrors['siteName'] = 'Required';
      }
      this.showAlert('Please select Project and Site before selecting the material');
      this.clearMaterialFields();
      this.materialName = '';
      this.cdr.detectChanges();
      return;
    }

    this.service.getScaleName(material.id).subscribe({
      next: (resp) => {
        if (resp?.success) {
          this.materialUnit = resp.unitName || '';
          this.currentScaleId = resp.id;
        }
      },
      complete: () => this.cdr.detectChanges(),
    });

    this.entryPartApiServices.getStockNdBalQty(project.id, site.id, material.id).subscribe({
      next: (response) => {
        if (response?.success) {
          this.materialStockQty = String(response.result.stockQty || 0);
          this.materialEstBalQty = String(response.result.balQty || 0);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching stock and balance quantity:', err);
        this.materialStockQty = '0';
        this.materialEstBalQty = '0';
      },
    });
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const controlKeys = new Set([
      'Backspace', 'Tab', 'Enter', 'Escape', 'End', 'Home',
      'ArrowLeft', 'ArrowRight', 'Delete', 'ArrowUp', 'ArrowDown',
    ]);

    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return;

    const isDigit = /^[0-9]$/.test(event.key);
    if (isDigit) return;

    const isDot = event.key === '.';
    if (isDot) {
      const input = event.target as HTMLInputElement;
      if (input && input.value.indexOf('.') === -1) return;
    }

    event.preventDefault();
  }

  onQtyFocus(): void {
    if (!this.materialName?.trim()) {
      this.showAlert('Please select a material before entering quantity.');
      (document.activeElement as HTMLElement)?.blur();
      return;
    }

    const estBalQty = parseFloat(this.materialEstBalQty);

    if (this.isGeneralMaterial && !isNaN(estBalQty) && estBalQty <= 0) {
      this.displayQty = '0.00';
      this.showAlert(`Quantity cannot be entered because the estimated balance quantity is zero or negative.`);
      return;
    }

    if (this.displayQty === '0.00' || this.displayQty === '0' || this.displayQty === '0.0') {
      this.displayQty = '';
    }
  }

  onQtyBlur(): void {
    const estBalQty = parseFloat(this.materialEstBalQty);

    if (this.isGeneralMaterial && !isNaN(estBalQty) && estBalQty <= 0) {
      this.displayQty = '0.00';
      this.materialQty = '0.00';
      this.qtyValidated = false;
      return;
    }

    let val = this.displayQty?.trim() || '';

    if (!val || val === '0' || val === '.') {
      this.displayQty = '';
      this.materialQty = '';
      this.qtyValidated = false;
      return;
    }

    val = val.replace(/[^\d.]/g, '');
    const num = parseFloat(val);

    if (!isNaN(num) && num > 0) {
      if (this.isGeneralMaterial && !isNaN(estBalQty) && num > estBalQty) {
        this.showAlert(
          `Quantity (${num.toFixed(2)}) cannot exceed estimated balance quantity (${estBalQty.toFixed(2)}).`
        );
        this.displayQty = estBalQty.toFixed(2);
        this.materialQty = estBalQty.toFixed(2);
      } else {
        this.displayQty = num.toFixed(2);
        this.materialQty = num.toFixed(2);
      }
    } else {
      this.displayQty = '';
      this.materialQty = '';
    }

    this.qtyValidated = false;
  }

  onQtyInput(event: any): void {
    const estBalQty = parseFloat(this.materialEstBalQty);

    if (this.isGeneralMaterial && !isNaN(estBalQty) && estBalQty <= 0) {
      this.displayQty = '0.00';
      this.materialQty = '0.00';
      event.target.value = '0.00';
      return;
    }

    let value = event.target.value;

    value = value.replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    const num = parseFloat(value);

    if (this.isGeneralMaterial && !isNaN(num) && estBalQty > 0 && num > estBalQty) {
      value = 0.00;
      this.showAlert(
        `Quantity cannot exceed estimated balance quantity (${estBalQty.toFixed(2)}). Auto-corrected to estimated balance quantity.`,
      );
    }

    this.displayQty = value;
    this.materialQty = value;
    event.target.value = value;
  }

  addMaterialToTable(): void {
    if (!this.materialName?.trim()) {
      this.showAlert('Please select/fill the material name.');
      return;
    }

    const qtyValue = parseFloat(this.materialQty || '0');
    if (isNaN(qtyValue) || qtyValue <= 0) {
      this.qtyValidated = true;
      this.showAlert('Please enter a valid quantity greater than 0.');
      this.cdr.detectChanges();
      return;
    }

    const enteredQty = qtyValue;
    const estBalQty = parseFloat(this.materialEstBalQty || '0');

    if (this.isGeneralMaterial && estBalQty <= 0) {
      this.showAlert(
        `Material "${this.materialName.trim()}" has zero or negative estimated balance quantity (${estBalQty.toFixed(2)}). Cannot be added.`
      );
      this.clearMaterialFields();
      this.cdr.detectChanges();
      return;
    }

    if (this.isGeneralMaterial && enteredQty > estBalQty) {
      this.showAlert(
        `Entered quantity (${enteredQty.toFixed(2)}) exceeds estimated balance quantity (${estBalQty.toFixed(2)}) for "${this.materialName.trim()}".`
      );
      this.qtyValidated = true;
      this.cdr.detectChanges();
      return;
    }

    const normalizedName = this.materialName.trim().toLowerCase();
    const exists = this.materials.some(
      (m) => (m.materialName || '').trim().toLowerCase() === normalizedName
    );

    if (exists) {
      this.showAlert(`"${this.materialName.trim()}" is already added in the table.`);
      this.materialName = '';
      this.clearMaterialFields();
      this.cdr.detectChanges();
      return;
    }

    const newMaterial: SiteRequestIssueSlipItem = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.materialName?.trim() || '',
      description: this.materialDescription || '',
      unit: this.materialUnit || '',
      scaleId: this.currentScaleId,
      stockQty: parseFloat((parseFloat(this.materialStockQty) || 0).toFixed(2)),
      estBalQty: estBalQty,
      qty: enteredQty,
      remarks: this.materialRemarks || '',
    };

    this.materials.push(newMaterial);
    this.invalidMaterialNames.delete(newMaterial.materialName);
    this.reindexMaterials();
    this.updatePagination();
    this.clearMaterialFields();
    this.cdr.detectChanges();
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
    this.materialDescription = '';
    this.materialEstBalQty = '0.00';
    this.materialUnit = '';
    this.materialStockQty = '0.00';
    this.materialQty = '';
    this.displayQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentScaleId = 0;
    this.qtyValidated = false;
  }

  isInvalidMaterial(materialName: string): boolean {
    return this.invalidMaterialNames.has(materialName);
  }

  onTableQtyChange(materialName: string): void {
    this.invalidMaterialNames.delete(materialName);
  }

  // ─── Material Modal ───────────────────────────────────────────────────────
  openMaterialModal(): void {
    if (
      !this.materialRequestForm.get('projectName')?.value ||
      !this.materialRequestForm.get('siteName')?.value
    ) {
      this.materialRequestForm.markAllAsTouched();
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    this.fetchModalMaterials();

    this.showMaterialModal = true;
    this.materialSearchText = '';
    this.selectAllChecked = false;
  }

  closeMaterialModal(): void {
    this.showMaterialModal = false;
    this.materialSearchText = '';
    this.selectAllChecked = false;
    this.modalMaterials.forEach((m) => (m.selected = false));
  }

  fetchModalMaterials(): void {
    this.modalMaterialsLoading = true;
    this.modalMaterialsError = '';

    const formValue = this.materialRequestForm.getRawValue();
    const requestType = formValue.requestType;
    const asset = requestType === '1';

    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase()
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase()
    );

    const subHeadName = formValue.subHeadName;
    const subHead = this.originalSubHeads.find((sh) => sh.materialSubName === subHeadName);
    const subId = subHead?.id || 0;

    if (!project || !site) return;

    this.service.getMaterials(asset, project.id, site.id, subId).subscribe({
      next: (response) => {
        if (response?.success && response.result?.length) {
          this.modalMaterials = response.result.map((item: any) => ({
            id: item.id || 0,
            materialName: item.MaterialName || 'Unknown',
            scaleName: item.ScaleName || '',
            scaleId: item.ScaleID || 1,
            stockQty: parseFloat(item.StockQty) || 0,
            EstBalQty: parseFloat(item.BalQty) || 0,
            selected: false,
          }));
          this.filteredModalMaterials = [...this.modalMaterials];
        } else {
          this.modalMaterials = [];
          this.filteredModalMaterials = [];
          this.modalMaterialsError = 'No materials available';
        }
      },
      error: () => {
        this.modalMaterials = [];
        this.filteredModalMaterials = [];
        this.modalMaterialsError = 'Failed to load materials. Please try again.';
      },
      complete: () => {
        this.modalMaterialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onMaterialSearchChange(): void {
    const searchText = this.materialSearchText.trim().toLowerCase();

    if (!searchText) {
      this.filteredModalMaterials = [...this.modalMaterials];
    } else {
      this.filteredModalMaterials = this.modalMaterials.filter((m) =>
        m.materialName.toLowerCase().includes(searchText)
      );
    }
    this.cdr.detectChanges();
  }

  toggleSelectAll(): void {
    this.filteredModalMaterials.forEach((material) => {
      material.selected = this.selectAllChecked;
    });
  }

  onMaterialCheckChange(): void {
    const allSelected = this.filteredModalMaterials.every((m) => m.selected);
    this.selectAllChecked = allSelected;
  }

  addSelectedMaterials(): void {
    const selectedMaterials = this.modalMaterials.filter((m) => m.selected);
    if (selectedMaterials.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const formValue = this.materialRequestForm.getRawValue();
    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase()
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase()
    );

    if (!project || !site) {
      this.showAlert('Project and Site must be selected');
      return;
    }

    const existingNames = new Set(this.materials.map((m) => m.materialName.trim().toLowerCase()));
    let addedCount = 0;

    selectedMaterials.forEach((material) => {
      const normalizedName = material.materialName.trim().toLowerCase();

      if (existingNames.has(normalizedName)) {
        this.showAlert(`"${material.materialName}" is already added to the table.`);
        return;
      }

      this.entryPartApiServices.getStockNdBalQty(project.id, site.id, material.id).subscribe({
        next: (response) => {
          if (response?.success) {
            const estBalQty = Number(response.result.balQty || 0);

            if (this.isGeneralMaterial && estBalQty <= 0) {
              this.showAlert(
                `Cannot add "${material.materialName}" — estimated balance quantity is zero or negative (${estBalQty.toFixed(2)}).`
              );
              return;
            }

            const newMaterial: SiteRequestIssueSlipItem = {
              sno: this.materials.length + 1,
              materialId: material.id,
              materialName: material.materialName,
              description: '',
              unit: material.scaleName,
              scaleId: material.scaleId || 1,
              stockQty: 0,
              estBalQty: estBalQty,
              qty: 0,
              remarks: '',
            };

            this.materials.push(newMaterial);
            addedCount++;
            existingNames.add(normalizedName);
            this.reindexMaterials();
            this.updatePagination();
          }
        },
        error: () => {
          this.showAlert(`Failed to verify balance for "${material.materialName}". Not added.`);
        },
      });
    });

    this.modalMaterials.forEach((m) => (m.selected = false));
    this.selectAllChecked = false;
    this.materialSearchText = '';
    this.closeMaterialModal();
  }

  fetchSubHeadsByRequestType(asset: boolean): void {
    this.subHeadsLoading = true;
    this.entryPartApiServices.getGetSubNameBasedonRequestType(asset).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalSubHeads = response.result.map((item: any) => ({
            id: item.id,
            materialSubName: item.subName.trim(),
          }));
          this.subHeadOptions = this.originalSubHeads.map((subHead) => ({
            value: subHead.materialSubName,
            label: subHead.materialSubName,
          }));
        } else {
          this.originalSubHeads = [];
          this.subHeadOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching subheads by request type:', error);
        this.originalSubHeads = [];
        this.subHeadOptions = [];
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialsByRequestType(asset: boolean): void {
    this.materialsLoading = true;
    this.entryPartApiServices.getMRNRequestType(asset).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterials = response.result.map((item: any) => ({
            id: item.id,
            materialName: item.materialName.trim(),
            description: '',
            stockQty: 0,
          }));
          this.materialOptions = this.originalMaterials.map((material: any) => ({
            value: material.materialName,
            label: material.materialName,
          }));
        } else {
          this.originalMaterials = [];
          this.materialOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching materials by request type:', error);
        this.originalMaterials = [];
        this.materialOptions = [];
      },
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Change Material Modal ────────────────────────────────────────────────
  openMChange(item: SiteRequestIssueSlipItem): void {
    this.selectedItemForChange = item;
    this.currentChangeMaterialName = item.materialName;
    this.showChangeMaterialModal = true;
    this.cdr.detectChanges();
  }

  onChangeMaterialClose(): void {
    this.showChangeMaterialModal = false;
    this.selectedItemForChange = null;
    this.currentChangeMaterialName = '';
    this.cdr.detectChanges();
  }


onChangeMaterialUpdate(event: {
  oldMaterialName: string;
  newMaterialId: number;
  newMaterialName: string;
}): void {
  if (!this.selectedItemForChange) return;

  const isDuplicate = this.materials.some(
    (m) =>
      m !== this.selectedItemForChange &&
      m.materialName.trim().toLowerCase() === event.newMaterialName.trim().toLowerCase()
  );

  if (isDuplicate) {
    this.showAlert(`"${event.newMaterialName}" already exists in the table. Please select a different material.`);
    return;
  }

  const item = this.selectedItemForChange;

  const formValue = this.materialRequestForm.getRawValue();
  const project = this.originalProjects.find(
    (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase()
  );
  const site = this.originalSites.find(
    (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase()
  );

  if (!project || !site) {
    this.showAlert('Project and Site must be selected.');
    return;
  }

  this.entryPartApiServices.getStockNdBalQty(project.id, site.id, event.newMaterialId).subscribe({
    next: (response) => {
      if (response?.success) {
        const estBalQty = Number(response.result.balQty || 0);

        if (this.isGeneralMaterial && estBalQty <= 0) {
          this.showAlert(
            `Cannot change to "${event.newMaterialName}" — estimated balance quantity is zero or negative (${estBalQty.toFixed(2)}). Material not changed.`
          );
          return;
        }

        // ── Check if this material was previously in the table with a qty ──
        const previousEntry = (item as any)._history?.find(
          (h: any) => h.materialId === event.newMaterialId
        );
        const restoredQty = previousEntry ? previousEntry.qty : 0;

        // ── Save current state to history before changing ──
        if (!(item as any)._history) {
          (item as any)._history = [];
        }
        // Store old material's qty in history
        const alreadyInHistory = (item as any)._history.find(
          (h: any) => h.materialId === item.materialId
        );
        if (!alreadyInHistory) {
          (item as any)._history.push({
            materialId: item.materialId,
            materialName: item.materialName,
            qty: item.qty,
          });
        } else {
          // Update existing history entry with latest qty
          alreadyInHistory.qty = item.qty;
        }

        // ── Apply the change ──
        item.materialName = event.newMaterialName;
        item.materialId = event.newMaterialId;
        item.stockQty = Number(response.result.stockQty || 0);
        item.estBalQty = estBalQty;

        // Restore previous qty if this material was seen before, else 0
        item.qty = restoredQty;

        // Fetch updated scale/unit
        this.service.getScaleName(event.newMaterialId).subscribe({
          next: (resp) => {
            if (resp?.success) {
              item.unit = resp.unitName || item.unit;
              item.scaleId = resp.id;
            }
          },
          complete: () => this.cdr.detectChanges(),
        });

        this.onChangeMaterialClose();
        this.cdr.detectChanges();
      }
    },
    error: () => {
      this.showAlert(`Failed to verify balance quantity for "${event.newMaterialName}". Material not changed.`);
    },
  });
}


  // ─── Save / Update ────────────────────────────────────────────────────────
  onSave(): void {
    this.materialRequestForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.materialRequestForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const hasPendingMaterialInputs =
      !!(this.materialName && this.materialName.trim() !== '') ||
      !!(this.materialQty && Number(this.materialQty) > 0);

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('Save not done without material');
      return;
    }

    const invalidQty = this.materials.filter((m) => !m.qty || m.qty <= 0);
    if (invalidQty.length > 0) {
      invalidQty.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid quantity for all materials in the table');
      this.cdr.detectChanges();
      return;
    }

    if (this.isGeneralMaterial) {
      const qtyExceedingBalance = this.materials.filter(
        (m) => m.estBalQty > 0 && m.qty > m.estBalQty
      );
      if (qtyExceedingBalance.length > 0) {
        qtyExceedingBalance.forEach((m) => this.invalidMaterialNames.add(m.materialName));
        this.showAlert('Some materials have quantity exceeding their estimated balance quantity');
        this.cdr.detectChanges();
        return;
      }
    }

    const formValue = this.materialRequestForm.getRawValue();
    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    if (!project || !site) {
      this.showAlert(!project ? 'Invalid Project selected' : 'Invalid Site selected');
      this.scrollToTop();
      return;
    }

    const payload = this.buildSavePayload(project.id, site.id, formValue);

    this.service.createRequest(payload).subscribe({
      next: (response) => {
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            message: response?.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/site-request-issue-slip-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/site-request-issue-slip-list',
          });
        });
      },
      error: (error) => {
        const errorMsg = error?.error?.message || 'Failed to save site request issue slip';
        this.showAlert(errorMsg);
      },
    });
  }

  onUpdate(): void {
    if (!this.isEditMode || !this.updateId) return;

    this.materialRequestForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.materialRequestForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const hasPendingMaterialInputs =
      !!(this.materialName && this.materialName.trim() !== '') ||
      !!(this.materialQty && Number(this.materialQty) > 0);

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('Update not done without material');
      return;
    }

    this.invalidMaterialNames.clear();
    const invalidMaterials = this.materials.filter((m) => !m.qty || m.qty <= 0);
    if (invalidMaterials.length > 0) {
      invalidMaterials.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid qty for all materials in the table');
      this.cdr.detectChanges();
      return;
    }

    const payload = this.buildUpdatePayload();

    this.service.updateRequest(this.updateId, payload).subscribe({
      next: (response) => {
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            title: 'Site Request Issue Slip Updated Successfully!',
            message: response?.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/site-request-issue-slip-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/site-request-issue-slip-list',
          });
        });
      },
      error: (error) => {
        const errorMsg = error?.error?.message || 'Failed to update site request issue slip';
        this.showAlert(errorMsg);
      },
    });
  }

  private buildSavePayload(projectId: number, siteId: number, formValue: any): any {
    const currentDateTime = new Date().toISOString();
    const requestType = formValue.requestType === '0' ? 'PO' : 'CP';

    return {
      id: 0,
      reqOrdNo: formValue.requestNo,
      reqOrdDate: formValue.requestDate,
      reqdueDate: formValue.dueDate,
      requestType: requestType,
      indentType: 'PRE',
      projectID: projectId,
      siteID: siteId,
      reqRemarks: formValue.generalRemarks || '',
      createdBy: this.authService.getEmployeeId(),
      createdDt: currentDateTime,
      verifyBy: 0,
      verifyStatus: 'N',
      verifyDate: currentDateTime,
      approveRemarks: 'N',
      approveStatus: 'N',
      updatedBy: this.authService.getEmployeeId(),
      updatedDate: currentDateTime,
      preApproveBy: 0,
      preApproveStatus: 'N',
      preApproveDate: currentDateTime,
      approvedBy: 0,
      approveDate: currentDateTime,
      submitBy: 0,
      submitStatus: 'N',
      quoteVerifyBy: 0,
      quoteVerifyStatus: 'N',
      quoteVerifyDt: currentDateTime,
      quotePreApprovedBy: 0,
      quotePreApproveStatus: 'N',
      quotePreApproveDt: currentDateTime,
      quoteApprovedBy: 0,
      quoteApproveStatus: 'N',
      quoteApproveDt: currentDateTime,
      quoteRemarks: 'N',
      quoteAppRemarks: 'N',
      fromProjectName: '',
      siteName: '',
      createdName: '',
      verifyName: '',
      approvedName: '',
      preApprovedName: '',
      projectName: '',
      approveNo: '',
      mMatReqMasLink: this.materials.map((m) => ({
        id: 0,
        materialReqOrdMasid: 0,
        materialID: m.materialId || 0,
        scaleID: m.scaleId || 1,
        siteID: siteId,
        refProjectId: 0,
        reqQty: m.qty,
        qty: m.qty,
        remarks: m.remarks || '',
        reqDescription: m.description || '',
        preApproveType: 'N',
        preApproveStatus: 'N',
        approveType: 'N',
        approveStatus: 'N',
        materialName: '',
        scaleName: '',
        refProjectName: '',
        stockQty: 0,
        balQty: 0,
        stockQtyFormatted: '',
        balQtyFormatted: '',
      })),
    };
  }

  private buildUpdatePayload(): any {
    const currentDateTime = new Date().toISOString();
    const formValue = this.materialRequestForm.getRawValue();

    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    const requestType = formValue.requestType === '0' ? 'PO' : 'CP';

    return {
      id: this.updateId,
      reqOrdNo: formValue.requestNo,
      reqOrdDate: formValue.requestDate,
      reqdueDate: formValue.dueDate,
      indentType: 'PRE',
      projectID: project?.id || 0,
      siteID: site?.id || 0,
      reqRemarks: formValue.generalRemarks || '',
      approveRemarks: 'N',
      approveStatus: 'N',
      verifyBy: 0,
      verifyStatus: 'N',
      requestType: requestType,
      verifyDate: currentDateTime,
      createdBy: this.authService.getEmployeeId(),
      createdDt: currentDateTime,
      updatedDate: currentDateTime,
      updatedBy: this.authService.getEmployeeId(),
      projectName: '',
      fromProjectName: '',
      siteName: '',
      createdName: '',
      verifyName: '',
      approvedName: '',
      approveNo: '',
      preApproveBy: 0,
      preApproveStatus: 'N',
      preApproveDate: currentDateTime,
      approvedBy: 0,
      approveDate: currentDateTime,
      submitBy: 0,
      submitStatus: 'N',
      quoteVerifyBy: 0,
      quoteVerifyStatus: 'N',
      quoteVerifyDt: currentDateTime,
      quotePreApprovedBy: 0,
      quotePreApproveStatus: 'N',
      quotePreApproveDt: currentDateTime,
      quoteApprovedBy: 0,
      quoteApproveStatus: 'N',
      quoteApproveDt: currentDateTime,
      quoteRemarks: 'N',
      quoteAppRemarks: 'N',
      mMatReqMasLink: this.materials.map((m) => ({
        id: (m as any).originalId || 0,
        materialReqOrdMasid: this.updateId,
        materialID: m.materialId || 0,
        scaleID: m.scaleId || 1,
        siteID: site?.id || 0,
        refProjectId: 0,
        reqQty: m.qty,
        qty: m.qty,
        remarks: m.remarks || '',
        reqDescription: m.description || '',
        preApproveType: 'N',
        preApproveStatus: 'N',
        approveType: 'N',
        approveStatus: 'N',
        materialName: '',
        scaleName: '',
        refProjectName: '',
        stockQty: 0,
        balQty: 0,
        stockQtyFormatted: '',
        balQtyFormatted: '',
      })),
    };
  }

  private fetchRequestById(id: number): void {
    this.service.getRequestById(id).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          const item = response.result;
          this.updateId = item.id;
          const rt = (item.requestType || '').trim().toUpperCase();
          const requestType = rt === 'CP' ? '1' : '0';

          this.fetchedVerifyById = item.verifyBy || 0;

          this.materialRequestForm.patchValue({
            requestNo: (item.reqOrdNo || '').trim(),
            requestType: requestType.trim(),
            projectName: (item.projectName || '').trim(),
            requestDate: item.reqOrdDate ? item.reqOrdDate.split('T')[0] : this.getCurrentDate(),
            dueDate: item.reqdueDate ? item.reqdueDate.split('T')[0] : this.getCurrentDate(),
            generalRemarks: item.reqRemarks || '',
            createdBy: item.createdName?.toString() || 'ADMIN',
            verifyByName: this.isApprovalMode ? (item.verifyName?.toString() || '') : this.authService.getEmployeeName(),
          });

          if (this.isVerificationMode || this.isApprovalMode) {
            this.materialRequestForm.get('requestType')?.disable({ emitEvent: false });
            this.materialRequestForm.get('projectName')?.disable({ emitEvent: false });
            this.materialRequestForm.get('siteName')?.disable({ emitEvent: false });
          }

          let matchedProject = this.originalProjects.find(
            (p) =>
              (p.projectName || '').trim().toLowerCase() ===
              (item.projectName || '').trim().toLowerCase()
          );

          if (!matchedProject && item.projectID) {
            matchedProject = this.originalProjects.find((p) => p.id === item.projectID);
          }

          if (matchedProject) {
            this.sitesLoading = true;
            this.service.getSitesByProject(matchedProject.id).subscribe({
              next: (siteResponse) => {
                if (siteResponse.success && siteResponse.result) {
                  this.originalSites = siteResponse.result;
                  this.siteOptions = siteResponse.result.map((site: any) => ({
                    value: site.siteName.trim(),
                    label: site.siteName.trim(),
                  }));

                  const savedSiteName = (item.siteName || '').trim();
                  this.materialRequestForm.patchValue({ siteName: savedSiteName });
                  if (this.isVerificationMode || this.isApprovalMode) {
                    this.materialRequestForm.get('siteName')?.disable({ emitEvent: false });
                  }

                  this.materials = [];

                  if (item.mMatReqMasLink?.length) {
                    item.mMatReqMasLink.forEach((link: any, index: number) => {
                      const materialEntry: SiteRequestIssueSlipItem = {
                        sno: index + 1,
                        materialName: link.materialName?.trim() || '',
                        description: link.reqDescription || '',
                        unit: link.scaleName || '',
                        stockQty: link.stockQty || 0,
                        estBalQty: link.balQty || 0,
                        qty: link.qty || 0,
                        reqQty: link.reqQty || 0,
                        remarks: link.remarks || '',
                        originalId: link.id,
                        materialId: link.materialID,
                        scaleId: link.scaleID || 1,
                      };
                      this.materials.push(materialEntry);
                    });
                  }

                  this.updatePagination();
                  this.cdr.detectChanges();
                }

                this.sitesLoading = false;
                this.cdr.detectChanges();
              },
              error: (err) => {
                console.error('Error loading sites during edit:', err);
                this.sitesLoading = false;
                this.cdr.detectChanges();
              },
            });
          } else {
            this.materialRequestForm.patchValue({
              siteName: (item.siteName || '').trim(),
            });

            this.materials = (item.mMatReqMasLink || []).map(
              (link: any, index: number): SiteRequestIssueSlipItem => ({
                sno: index + 1,
                materialName: link.materialName?.trim() || '',
                description: link.reqDescription || '',
                unit: '',
                stockQty: 0,
                estBalQty: 0,
                qty: link.qty || 0,
                reqQty: link.reqQty || 0,
                remarks: link.remarks || '',
                materialId: link.materialID,
                scaleId: link.scaleID || 1,
              })
            );

            this.updatePagination();
            this.cdr.detectChanges();
          }
        }
      },
      error: (error) => {
        console.error('Error fetching site request issue slip:', error);
        this.showAlert('Failed to load data. Please try again.');
      },
    });
  }

  private showFieldValidationErrors(): void {
    const controls = this.materialRequestForm.controls;

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    let hasErrors = false;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
        hasErrors = true;
      }
    });

    if (hasErrors) {
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);
    }

    this.cdr.detectChanges();
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  onVerify(): void {
    if (!this.updateId) return;

    if (this.materials.length === 0) {
      this.showAlert('No materials found to verify.');
      return;
    }

    this.invalidMaterialNames.clear();
    const invalidMaterials = this.materials.filter((m) => !m.qty || m.qty <= 0);
    if (invalidMaterials.length > 0) {
      invalidMaterials.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid approved quantity for all materials.');
      this.cdr.detectChanges();
      return;
    }

    const currentDateTime = new Date().toISOString();
    const formValue = this.materialRequestForm.getRawValue();

    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    const requestType = formValue.requestType === '0' ? 'PO' : 'CP';

    const payload = {
      id: this.updateId,
      reqOrdNo: formValue.requestNo,
      reqOrdDate: formValue.requestDate,
      reqdueDate: formValue.dueDate,
      indentType: 'PRE',
      projectID: project?.id || 0,
      siteID: site?.id || 0,
      reqRemarks: formValue.generalRemarks || '',
      approveRemarks: 'N',
      approveStatus: 'N',
      requestType: requestType,
      verifyStatus: 'Y',
      verifyBy: this.authService.getEmployeeId(),
      verifyDate: currentDateTime,
      createdBy: this.authService.getEmployeeId(),
      createdDt: currentDateTime,
      updatedDate: currentDateTime,
      updatedBy: this.authService.getEmployeeId(),
      projectName: '',
      fromProjectName: '',
      siteName: '',
      createdName: '',
      verifyName: '',
      approvedName: '',
      approveNo: '',
      preApproveBy: 0,
      preApproveStatus: 'N',
      preApproveDate: currentDateTime,
      approvedBy: 0,
      approveDate: currentDateTime,
      submitBy: 0,
      submitStatus: 'N',
      quoteVerifyBy: 0,
      quoteVerifyStatus: 'N',
      quoteVerifyDt: currentDateTime,
      quotePreApprovedBy: 0,
      quotePreApproveStatus: 'N',
      quotePreApproveDt: currentDateTime,
      quoteApprovedBy: 0,
      quoteApproveStatus: 'N',
      quoteApproveDt: currentDateTime,
      quoteRemarks: 'N',
      quoteAppRemarks: 'N',
      mMatReqMasLink: this.materials.map((m) => ({
        id: (m as any).originalId || 0,
        materialReqOrdMasid: this.updateId,
        materialID: m.materialId || 0,
        scaleID: m.scaleId || 1,
        siteID: site?.id || 0,
        refProjectId: 0,
        reqQty: m.reqQty || m.qty,
        qty: m.qty,
        remarks: m.remarks || '',
        reqDescription: m.description || '',
        preApproveType: 'N',
        preApproveStatus: 'N',
        approveType: 'N',
        approveStatus: 'N',
        materialName: '',
        scaleName: '',
        refProjectName: '',
        stockQty: 0,
        balQty: 0,
        stockQtyFormatted: '',
        balQtyFormatted: '',
      })),
    };

    this.service.updateRequest(this.updateId, payload).subscribe({
      next: (response) => {
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            message: response?.message || 'Site Request Verified Successfully!',
            ctaText: 'Go to List',
            onCTA: () => this.router.navigate([this.verificationReturnUrl]),
            autoHideDuration: 2000,
            autoRedirectUrl: this.verificationReturnUrl,
          });
        });
      },
      error: (error) => {
        const errorMsg = error?.error?.message || 'Failed to verify site request';
        this.showAlert(errorMsg);
      },
    });
  }

  onApprove(): void {
    if (!this.updateId) return;

    if (this.materials.length === 0) {
      this.showAlert('No materials found to approve.');
      return;
    }

    this.invalidMaterialNames.clear();
    const invalidMaterials = this.materials.filter((m) => !m.qty || m.qty <= 0);
    if (invalidMaterials.length > 0) {
      invalidMaterials.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid approved quantity for all materials.');
      this.cdr.detectChanges();
      return;
    }

    const currentDateTime = new Date().toISOString();
    const formValue = this.materialRequestForm.getRawValue();

    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    const requestType = formValue.requestType === '0' ? 'PO' : 'CP';

    const payload = {
      id: this.updateId,
      reqOrdNo: formValue.requestNo,
      reqOrdDate: formValue.requestDate,
      reqdueDate: formValue.dueDate,
      indentType: 'PRE',
      projectID: project?.id || 0,
      siteID: site?.id || 0,
      reqRemarks: formValue.generalRemarks || '',
      approveRemarks: 'N',
      approveStatus: 'Y',
      requestType: requestType,
      verifyStatus: 'Y',
      verifyBy: this.fetchedVerifyById,
      verifyDate: currentDateTime,
      createdBy: this.authService.getEmployeeId(),
      createdDt: currentDateTime,
      updatedDate: currentDateTime,
      updatedBy: this.authService.getEmployeeId(),
      preApproveBy: this.authService.getEmployeeId(),
      preApproveStatus: 'Y',
      preApproveDate: currentDateTime,
      approvedBy: this.authService.getEmployeeId(),
      approveDate: currentDateTime,
      projectName: '',
      fromProjectName: '',
      siteName: '',
      createdName: '',
      verifyName: '',
      approvedName: '',
      approveNo: '',
      submitBy: 0,
      submitStatus: 'N',
      quoteVerifyBy: 0,
      quoteVerifyStatus: 'N',
      quoteVerifyDt: currentDateTime,
      quotePreApprovedBy: 0,
      quotePreApproveStatus: 'N',
      quotePreApproveDt: currentDateTime,
      quoteApprovedBy: 0,
      quoteApproveStatus: 'N',
      quoteApproveDt: currentDateTime,
      quoteRemarks: 'N',
      quoteAppRemarks: 'N',
      mMatReqMasLink: this.materials.map((m) => ({
        id: (m as any).originalId || 0,
        materialReqOrdMasid: this.updateId,
        materialID: m.materialId || 0,
        scaleID: m.scaleId || 1,
        siteID: site?.id || 0,
        refProjectId: 0,
        reqQty: m.reqQty || m.qty,
        qty: m.qty,
        remarks: m.remarks || '',
        reqDescription: m.description || '',
        preApproveType: 'N',
        preApproveStatus: 'N',
        approveType: 'S',
        approveStatus: 'Y',
        materialName: '',
        scaleName: '',
        refProjectName: '',
        stockQty: 0,
        balQty: 0,
        stockQtyFormatted: '',
        balQtyFormatted: '',
      })),
    };

    this.service.updateRequest(this.updateId, payload).subscribe({
      next: (response) => {
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            message: response?.message || 'Site Request Approved Successfully!',
            ctaText: 'Go to List',
            onCTA: () => this.router.navigate([this.approvalReturnUrl]),
            autoHideDuration: 2000,
            autoRedirectUrl: this.approvalReturnUrl,
          });
        });
      },
      error: (error) => {
        const errorMsg = error?.error?.message || 'Failed to approve site request';
        this.showAlert(errorMsg);
      },
    });
  }

  onCancel(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    if (this.isVerificationMode) {
      this.router.navigate([this.verificationReturnUrl]);
    } else if (this.isApprovalMode) {
      this.router.navigate([this.approvalReturnUrl]);
    } else {
      this.router.navigate(['/site-request-issue-slip-list']);
    }
  }

  clearForm(): void {
    this.generateNextRequestNo();
    this.materialRequestForm.patchValue({
      requestType: '0',
      projectName: '',
      siteName: '',
      requestDate: this.getCurrentDate(),
      dueDate: this.getCurrentDate(),
      subHeadName: '',
      generalRemarks: '',
      createdBy: this.authService.getEmployeeName(),
    });

    this.materialRequestForm.markAsPristine();
    this.materialRequestForm.markAsUntouched();
    this.materialRequestForm.updateValueAndValidity();

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.clearMaterialFields();
    this.materials = [];
    this.invalidMaterialNames.clear();
    this.siteOptions = [];
    this.materialOptions = [];

    this.paginationService.initialize(0, 10);
    this.paginatedMaterials = [];

    this.scrollToTop();
    this.cdr.detectChanges();
  }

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
}
