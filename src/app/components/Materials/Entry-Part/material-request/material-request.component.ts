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
import {
  MaterialRequestItem,
  Level3MrnItem,
} from './material-request.interfaces';
import { MaterialRequestService } from './material-request.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import {
  MaterialRequestValidatorService,
  ValidationResult,
} from '../../../../services/validation/material-request.validator.service';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { distinctUntilChanged } from 'rxjs';
import { MaterialRequestState } from './material-request.state';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';
import { AppConfigService } from '../../../../app-config.service';

@Component({
  selector: 'app-material-request',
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
    ClearConfirmModalComponent
  ],
  templateUrl: './material-request.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MaterialRequestComponent extends MaterialRequestState implements OnInit {


  constructor(
    private fb: FormBuilder,
    private materialRequestService: MaterialRequestService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private entryPartApiServices: EntryPartApiServices,
    private materialRequestValidator: MaterialRequestValidatorService,
    private paginationService: PaginationService,
    private authService: AuthService,
    private balQtyVisibility: BalQtyVisibilityService,
    private appConfigService: AppConfigService
  ) {
    super();
  }

  ngOnInit(): void {
    this.balQtyVisibility.getShowBalQty().subscribe((visible) => {
      this.showBalQty = visible;
      this.cdr.detectChanges();
    });

    this.initializeForm();

    this.materialRequestForm
      .get('projectName')
      ?.valueChanges.pipe(distinctUntilChanged())
      .subscribe((newProject) => {
        if (newProject && !this.isFromStoreTransfer) {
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
        if (newSite && !this.isFromStoreTransfer) {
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

        const checkProjectsAndLoad = () => {
          if (this.originalProjects.length > 0) {
            this.fetchMaterialRequestById(Number(id));
          } else {
            setTimeout(checkProjectsAndLoad, 100);
          }
        };

        if (this.originalProjects.length > 0) {
          this.fetchMaterialRequestById(Number(id));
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

        // Pre-fill from Store Transfer Pending (via query params)
        if (params['fromStoreTransfer']) {
          this.prefillFromStoreTransferById({
            projectID: Number(params['projectID']) || 0,
            projectName: params['projectName'] || '',
            siteName: params['siteName'] || '',
            materialIds: (params['materialIds'] || '').split(',').filter(Boolean).map(Number),
          });
        }
      }
    });
    this.cdr.detectChanges();
  }

  private prefillFromStoreTransferById(params: {
    projectID: number;
    projectName: string;
    siteName: string;
    materialIds: number[];
  }): void {
    this.isFromStoreTransfer = true;

    const { materialIds, siteName } = params;
    if (materialIds.length === 0) return;

    let completedCount = 0;
    let resolvedProjectId = params.projectID;
    let resolvedProjectName = params.projectName;
    const results: (MaterialRequestItem | null)[] = new Array(materialIds.length).fill(null);

    const onAllDone = () => {
      if (this.originalProjects.length === 0) {
        setTimeout(onAllDone, 100);
        return;
      }

      // Look up matching project from loaded options (same logic as prefillFromStoreTransfer)
      const matchedProject = this.originalProjects.find(
        (p) =>
          (resolvedProjectId > 0 && p.id === resolvedProjectId) ||
          ((resolvedProjectName || '').trim() !== '' &&
            (p.projectName || '').trim().toLowerCase() ===
            (resolvedProjectName || '').trim().toLowerCase()),
      );

      if (!matchedProject) {
        console.warn('prefillFromStoreTransferById: No matching project found in user allocation', {
          resolvedProjectId,
          resolvedProjectName,
        });
        return;
      }

      resolvedProjectId = matchedProject.id;
      const projectNameToSet = matchedProject.projectName.trim();

      this.materialRequestForm.patchValue({ projectName: projectNameToSet });
      this.materialRequestForm.get('requestType')?.disable();
      this.materialRequestForm.get('projectName')?.disable();
      this.materialRequestForm.get('subHeadName')?.disable();

      this.materialRequestService.getStoreTransferSites(resolvedProjectId).subscribe({
        next: (siteResponse) => {
          if (siteResponse.success && siteResponse.result) {
            this.originalSites = siteResponse.result;
            this.siteOptions = siteResponse.result.map((site: any) => ({
              value: site.siteName.trim(),
              label: site.siteName.trim(),
            }));
            if (siteName.trim()) {
              this.materialRequestForm.patchValue({ siteName: siteName.trim() });
            } else if (siteResponse.result.length === 1) {
              this.materialRequestForm.patchValue({
                siteName: siteResponse.result[0].siteName.trim(),
              });
            }
          }
          this.materials = results.filter((r): r is MaterialRequestItem => r !== null);
          this.reindexMaterials();
          this.updatePagination();
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('prefillFromStoreTransferById getStoreTransferSites error:', err);
          this.cdr.detectChanges();
        },
      });
    };

    materialIds.forEach((materialId: number, index: number) => {
      this.materialRequestService.getMakeIndentCheck(params.projectID, materialId).subscribe({
        next: (res) => {
          if (res?.success && res.result?.length) {
            const r = res.result[0];
            if (!resolvedProjectId && r.projectid) resolvedProjectId = r.projectid;
            if (!resolvedProjectName && r.ProjectName)
              resolvedProjectName = (r.ProjectName || '').trim();
            results[index] = {
              sno: index + 1,
              materialId: r.materialid || materialId,
              materialName: (r.MaterialName || '').trim(),
              description: '',
              unit: r.ScaleName || '',
              scaleId: r.ScaleID || 0,
              stockQty: Number(r.stkqty) || 0,
              balQty: Number(r.balqty) || 0,
              qty: Number(r.Reqqty) || 0,
              remarks: '',
            };
          }
          completedCount++;
          if (completedCount === materialIds.length) onAllDone();
        },
        error: (err) => {
          console.error(`getMakeIndentCheck error for materialId=${materialId}`, err);
          results[index] = null;
          completedCount++;
          if (completedCount === materialIds.length) onAllDone();
        },
      });
    });
  }

  private prefillFromStoreTransfer(params: {
    projectID: number;
    projectName: string;
    siteName: string;
    materialIds: number[];
  }): void {
    this.isFromStoreTransfer = true;

    let matchedProject = this.originalProjects.find(
      (p) =>
        (params.projectID > 0 && p.id === params.projectID) ||
        ((params.projectName || '').trim() !== '' &&
          (p.projectName || '').trim().toLowerCase() ===
          (params.projectName || '').trim().toLowerCase()),
    );

    if (!matchedProject && this.originalProjects.length === 1) {
      matchedProject = this.originalProjects[0];
    }

    if (!matchedProject) {
      console.warn('prefillFromStoreTransfer: No matching project found', params);
      return;
    }

    this.materialRequestForm.patchValue({ projectName: matchedProject.projectName.trim() });
    this.materialRequestForm.get('requestType')?.disable();
    this.materialRequestForm.get('projectName')?.disable();
    this.materialRequestForm.get('subHeadName')?.disable();

    this.materialRequestService.getStoreTransferSites(matchedProject.id).subscribe({
      next: (siteResponse) => {
        if (siteResponse.success && siteResponse.result) {
          this.originalSites = siteResponse.result;
          this.siteOptions = siteResponse.result.map((site: any) => ({
            value: site.siteName.trim(),
            label: site.siteName.trim(),
          }));

          if ((params.siteName || '').trim()) {
            this.materialRequestForm.patchValue({ siteName: params.siteName.trim() });
          } else if (siteResponse.result.length === 1) {
            // Auto-select if only one site
            this.materialRequestForm.patchValue({
              siteName: siteResponse.result[0].siteName.trim(),
            });
          }
        }

        const materialIds = params.materialIds || [];
        if (materialIds.length === 0) {
          this.updatePagination();
          this.cdr.detectChanges();
          return;
        }

        let completedCount = 0;
        const results: (MaterialRequestItem | null)[] = new Array(materialIds.length).fill(null);

        materialIds.forEach((materialId: number, index: number) => {
          this.materialRequestService.getMakeIndentCheck(matchedProject!.id, materialId).subscribe({
            next: (res) => {
              if (res?.success && res.result?.length) {
                const r = res.result[0];
                results[index] = {
                  sno: index + 1,
                  materialId: r.materialid || materialId,
                  materialName: (r.MaterialName || '').trim(),
                  description: '',
                  unit: r.ScaleName || '',
                  scaleId: r.ScaleID || 0,
                  stockQty: Number(r.stkqty) || 0,
                  balQty: Number(r.balqty) || 0,
                  qty: Number(r.Reqqty) || 0,
                  remarks: '',
                };
              } else {
                console.warn(`MakeIndentCheck returned no result for materialId=${materialId}`);
                results[index] = {
                  sno: index + 1,
                  materialId,
                  materialName: '',
                  description: '',
                  unit: '',
                  scaleId: 0,
                  stockQty: 0,
                  balQty: 0,
                  qty: 0,
                  remarks: '',
                };
              }
            },
            error: (err) => {
              console.error(`MakeIndentCheck error for materialId=${materialId}`, err);
              results[index] = {
                sno: index + 1,
                materialId,
                materialName: '',
                description: '',
                unit: '',
                scaleId: 0,
                stockQty: 0,
                balQty: 0,
                qty: 0,
                remarks: '',
              };
            },
            complete: () => {
              completedCount++;
              if (completedCount === materialIds.length) {
                this.materials = results.filter((r): r is MaterialRequestItem => r !== null);
                this.reindexMaterials();
                this.updatePagination();
                this.cdr.detectChanges();
              }
            },
          });
        });
      },
      error: (err) => {
        (console.error('prefillFromStoreTransfer getSitesByProject error:', err),
          this.cdr.detectChanges());
      },
    });
  }

  toggleMaterialExpand(item: MaterialRequestItem): void {
    (item as any)['_expanded'] = !(item as any)['_expanded'];
  }

  isMaterialExpanded(item: MaterialRequestItem): boolean {
    return !!(item as any)['_expanded'];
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
    console.log('currentValue :', currentValue);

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

  onTableQtyInput(event: Event, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/[^\d.]/g, '');

    const dotIndex = value.indexOf('.');
    if (dotIndex !== -1) {
      const beforeDot = value.substring(0, dotIndex);
      const afterDot = value
        .substring(dotIndex + 1)
        .replace(/\./g, '')
        .substring(0, 2);
      value = beforeDot + '.' + afterDot;
    }

    input.value = value;

    const num = parseFloat(value) || 0;

    const material = this.materials.find((m) => m.materialName === materialName);
    if (!material) return;

    const balQty = material.balQty || 0;

    const requestType = this.materialRequestForm.get('requestType')?.value;
    if (
      this.showBalQty &&
      !this.isFromStoreTransfer &&
      requestType !== '1' &&
      num > balQty &&
      balQty > 0
    ) {
      const corrected = balQty.toFixed(2);
      input.value = corrected;
      material.qty = 0;
      this.invalidMaterialNames.add(materialName);
      this.liveTableQtyErrors[materialName] = `Max: ${corrected}`;
      this.showAlert(
        `Quantity for "${materialName}" cannot exceed balance quantity (${corrected}). Auto-corrected.`,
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
      const requestType = this.materialRequestForm.get('requestType')?.value;
      if (
        this.showBalQty &&
        !this.isFromStoreTransfer &&
        requestType !== '1' &&
        !isNaN(material.balQty) &&
        material.balQty > 0 &&
        num > material.balQty
      ) {
        this.showAlert(
          `Quantity for ${materialName} (${num}) cannot exceed balance quantity (${material.balQty}). Setting to balance quantity.`,
        );
        input.value = material.balQty.toFixed(2);
        material.qty = material.balQty;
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

  onQtyFocus(): void {
    if (!this.materialName?.trim()) {
      this.showAlert('Please select a material before entering quantity.');
      (document.activeElement as HTMLElement)?.blur();
      return;
    }

    const balanceQty = parseFloat(this.materialBalanceQty);

    const requestType = this.materialRequestForm.get('requestType')?.value;
    if (
      this.showBalQty &&
      !this.isFromStoreTransfer &&
      requestType !== '1' &&
      !isNaN(balanceQty) &&
      balanceQty <= 0
    ) {
      this.displayQty = '0.00';
      this.showAlert(
        `Quantity cannot be entered because the balance quantity is zero or negative.`,
      );
      return;
    }

    if (this.displayQty === '0.00' || this.displayQty === '0' || this.displayQty === '0.0') {
      this.displayQty = '';
    }
  }

  onQtyBlur(): void {
    const balanceQty = parseFloat(this.materialBalanceQty);

    const requestType = this.materialRequestForm.get('requestType')?.value;
    if (
      this.showBalQty &&
      !this.isFromStoreTransfer &&
      requestType !== '1' &&
      !isNaN(balanceQty) &&
      balanceQty <= 0
    ) {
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
      if (
        this.showBalQty &&
        !this.isFromStoreTransfer &&
        requestType !== '1' &&
        !isNaN(balanceQty) &&
        num > balanceQty
      ) {
        this.showAlert(
          `Quantity (${num.toFixed(2)}) cannot exceed balance quantity (${balanceQty.toFixed(2)}).`,
        );
        this.displayQty = balanceQty.toFixed(2);
        this.materialQty = balanceQty.toFixed(2);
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
    const balanceQty = parseFloat(this.materialBalanceQty);

    const requestType = this.materialRequestForm.get('requestType')?.value;
    if (
      this.showBalQty &&
      !this.isFromStoreTransfer &&
      requestType !== '1' &&
      !isNaN(balanceQty) &&
      balanceQty <= 0
    ) {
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

    if (
      this.showBalQty &&
      !this.isFromStoreTransfer &&
      requestType !== '1' &&
      !isNaN(num) &&
      balanceQty > 0 &&
      num > balanceQty
    ) {
      value = 0.0;
      this.showAlert(
        `Quantity cannot exceed balance quantity (${balanceQty.toFixed(2)}). Auto-corrected to balance quantity.`,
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
    const balanceQty = parseFloat(this.materialBalanceQty || '0');

    const requestType = this.materialRequestForm.get('requestType')?.value;
    if (this.showBalQty && !this.isFromStoreTransfer && requestType !== '1' && balanceQty <= 0) {
      this.showAlert(
        `Material "${this.materialName.trim()}" has zero or negative balance quantity (${balanceQty.toFixed(2)}). Cannot be added.`,
      );
      this.clearMaterialFields();
      this.cdr.detectChanges();
      return;
    }

    if (
      this.showBalQty &&
      !this.isFromStoreTransfer &&
      requestType !== '1' &&
      enteredQty > balanceQty
    ) {
      this.showAlert(
        `Entered quantity (${enteredQty.toFixed(2)}) exceeds balance quantity (${balanceQty.toFixed(2)}) for "${this.materialName.trim()}".`,
      );
      this.qtyValidated = true;
      this.cdr.detectChanges();
      return;
    }

    const normalizedName = this.materialName.trim().toLowerCase();
    const exists = this.materials.some(
      (m) => (m.materialName || '').trim().toLowerCase() === normalizedName,
    );

    if (exists) {
      this.showAlert(`"${this.materialName.trim()}" is already added in the table.`);
      this.materialName = '';
      this.clearMaterialFields();
      this.cdr.detectChanges();
      return;
    }

    const newMaterial: MaterialRequestItem = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.materialName?.trim() || '',
      description: this.materialDescription || '',
      unit: this.materialUnit || '',
      scaleId: this.currentScaleId,
      stockQty: parseFloat((parseFloat(this.materialStockQty) || 0).toFixed(2)),
      balQty: balanceQty,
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


  onSave(): void {
    if (this.isSubmitting) return;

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

    const tempMaterialRequest = {
      materials: this.materials,
    } as any;

    const validation = this.materialRequestValidator.validateForm(tempMaterialRequest);
    if (!validation.isValid) {
      this.showValidationErrors(validation);
      return;
    }

    const requestType = this.materialRequestForm.get('requestType')?.value;
    const qtyExceedingBalance =
      this.showBalQty && !this.isFromStoreTransfer && requestType !== '1'
        ? this.materials.filter((m) => m.balQty > 0 && m.qty > m.balQty)
        : [];

    if (qtyExceedingBalance.length > 0) {
      qtyExceedingBalance.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.navigateToFirstInvalidMaterial();
      this.showAlert('Some materials have quantity exceeding their balance quantity');
      this.cdr.detectChanges();
      return;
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

    this.isSubmitting = true;
    this.cdr.detectChanges();

    this.materialRequestService.createMaterialRequest(payload).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            message: response?.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/material-request-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/material-request-list',
          });
        });
      },
      error: (error) => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
        const errorMsg = error?.error?.message || 'Failed to save material request';
        this.showAlert(errorMsg);
      },
    });
  }

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  onRequestTypeChange(requestType: string): void {
    if (this.isFromStoreTransfer) return;
    this.materialRequestForm.patchValue({
      subHeadName: '',
      projectName: '',
      siteName: '',
    });

    // ← ADD THESE LINES
    this.siteOptions = [];
    this.materials = [];
    this.invalidMaterialNames.clear();
    this.updatePagination();
    // ← END ADD

    this.clearMaterialFields();

    // Clear options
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
      transferType: ['1'],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      requestDate: [this.getCurrentDate(), Validators.required],
      dueDate: [this.getCurrentDate(), Validators.required],
      subHeadName: [''],
      generalRemarks: [''],
      createdBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    // Listen to project changes
    this.materialRequestForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.onProjectChange(value);
    });

    // Listen to REQUEST TYPE changes - UPDATED
    this.materialRequestForm.get('requestType')?.valueChanges.subscribe((value) => {
      this.onRequestTypeChange(value);
    });

    // Listen to subhead changes
    this.materialRequestForm.get('subHeadName')?.valueChanges.subscribe((value) => {
      this.onSubHeadChange(value);
    });

    // Listen to transfer type changes
    this.materialRequestForm.get('transferType')?.valueChanges.subscribe((value) => {
      this.onTransferTypeChange(value);
    });
  }

  get showBoqFlow(): boolean {
    return this.appConfigService.showBoqFlowInMaterialRequest;
  }

  get isBoqMode(): boolean {
    return this.materialRequestForm?.get('transferType')?.value === '1';
  }

  onTransferTypeChange(value: string): void {
    if (value !== '1') {
      this.selectedBoqItems = [];
      this.level3Items = [];
      this.filteredLevel3Items = [];
      this.materials.forEach(m => { m.level3Id = ''; m.level3ItemName = ''; });
      this.cdr.detectChanges();
    }
  }

  loadLevel3Items(): void {
    const formValue = this.materialRequestForm.getRawValue();
    const project = this.originalProjects.find(
      p => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase()
    );
    const site = this.originalSites.find(
      s => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase()
    );
    if (!project || !site) return;

    this.level3ItemsLoading = true;
    this.materialRequestService.getLevel3ItemsForMRN(project.id, site.id).subscribe({
      next: (res) => {
        const selectedIds = new Set(this.selectedBoqItems.map(i => i.id));
        this.level3Items = (res?.result || []).map((i: Level3MrnItem) => ({
          ...i,
          selected: selectedIds.has(i.id),
        }));
        this.filteredLevel3Items = [...this.level3Items];
        this.selectAllBoqChecked =
          this.filteredLevel3Items.length > 0 &&
          this.filteredLevel3Items.every(i => i.selected);
        this.level3ItemsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.level3ItemsLoading = false; this.cdr.detectChanges(); },
    });
  }

  openBoqItemsModal(): void {
    this.boqSearchText = '';
    this.filteredLevel3Items = [];
    this.selectAllBoqChecked = false;
    this.showBoqItemsModal = true;
    this.loadLevel3Items();
  }

  closeBoqItemsModal(): void {
    this.showBoqItemsModal = false;
    this.boqSearchText = '';
    this.selectAllBoqChecked = false;
  }

  openBoqViewModal(): void {
    this.showBoqViewModal = true;
  }

  closeBoqViewModal(): void {
    this.showBoqViewModal = false;
  }

  addSelectedBoqItems(): void {
    const checked = this.level3Items.filter(i => i.selected);
    if (checked.length === 0) {
      this.showAlert('Please select at least one BOQ item.');
      return;
    }
    this.selectedBoqItems = [...checked];
    this.closeBoqItemsModal();
    this.cdr.detectChanges();
  }

  onBoqSelectAllChange(): void {
    const filteredIds = new Set(this.filteredLevel3Items.map(i => i.id));
    this.level3Items.forEach(i => {
      if (filteredIds.has(i.id)) i.selected = this.selectAllBoqChecked;
    });
    this.filteredLevel3Items = [...this.filteredLevel3Items];
  }

  onBoqItemCheckChange(): void {
    this.selectAllBoqChecked =
      this.filteredLevel3Items.length > 0 &&
      this.filteredLevel3Items.every(i => i.selected);
    this.cdr.detectChanges();
  }

  onBoqSearchChange(): void {
    const s = this.boqSearchText.toLowerCase();
    this.filteredLevel3Items = s
      ? this.level3Items.filter(i =>
          i.level3Item.toLowerCase().includes(s) ||
          i.headandSubName.toLowerCase().includes(s) ||
          i.seqNo.toLowerCase().includes(s))
      : [...this.level3Items];
    this.selectAllBoqChecked =
      this.filteredLevel3Items.length > 0 &&
      this.filteredLevel3Items.every(i => i.selected);
  }

  getBoqGroups(): string[] {
    return [...new Set(this.filteredLevel3Items.map(i => i.headandSubName))];
  }

  getBoqItemsByGroup(group: string): Level3MrnItem[] {
    return this.filteredLevel3Items.filter(i => i.headandSubName === group);
  }

  getSelectedBoqGroups(): string[] {
    return [...new Set(this.selectedBoqItems.map(i => i.headandSubName))];
  }

  getSelectedBoqItemsByGroup(group: string): Level3MrnItem[] {
    return this.selectedBoqItems.filter(i => i.headandSubName === group);
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.materialRequestForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      if (fieldName === 'requestType') return 'Required';
      if (fieldName === 'projectName') return 'Required';
      if (fieldName === 'siteName') return 'Required';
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

  private refreshMaterialData(): void {
    this.fetchAllMaterials();
    this.fetchModalMaterials();
    this.cdr.detectChanges();
  }

  openMaterialCreationPopup(): void {
    const routePath = `${this.appConfigService.baseHref}material-creation`;
    try {
      const url = this.router.serializeUrl(this.router.createUrlTree([routePath]));

      // Get the full URL
      const fullUrl = window.location.origin + url;

      const width = 1000;
      const height = 700;
      const left = screen.width / 2 - width / 2;
      const top = screen.height / 2 - height / 2;

      const popup = window.open(
        fullUrl,
        'MaterialCreationPopup',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes,toolbar=no,menubar=no,location=no`,
      );

      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        this.showAlert('Popup was blocked. Please allow popups for this site.');
        return;
      }

      const checkPopupClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkPopupClosed);
          this.refreshMaterialData();
        }
      }, 500);
    } catch (error) {
      console.error('Error opening material creation popup:', error);
      this.showAlert('Failed to open material creation form. Please try again.');
    }
  }

  generateNextRequestNo(): void {
    this.materialRequestService.generateNextRequestNo().subscribe({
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

  // Fetch Projects
  fetchProjects(): void {
    this.projectsLoading = true;
    this.materialRequestService.getProjects().subscribe({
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

  // Fetch Sites
  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.materialRequestService.getSitesByProject(projectId).subscribe({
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

  // Fetch SubHeads
  fetchSubHeads(): void {
    this.subHeadsLoading = true;
    this.materialRequestService.getMaterialSubHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead) => ({
            value: subHead.materialSubName,
            label: subHead.materialSubName,
          }));
        }
      },
      error: (error) => console.error('Error fetching subheads:', error),
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Fetch All Materials
  fetchAllMaterials(): void {
    this.materialsLoading = true;
    this.materialRequestService.getAllMaterials().subscribe({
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

  // Fetch Materials by SubHead
  fetchMaterials(subHeadId: number): void {
    this.materialsLoading = true;
    this.materialRequestService.getMaterialsBySubHead(subHeadId).subscribe({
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
    if (this.isFromStoreTransfer) return;
    const name = selectedProjectName?.trim();

    // Clear site selection and materials table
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
        this.fetchMaterials(subHead.id);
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
      (m) => (m.materialName || '').trim().toLowerCase() === normalized,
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
    this.materialBalanceQty = '0.00';
    this.materialQty = '';
    this.displayQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentScaleId = 0;

    const name = selectedMaterialName?.trim();
    if (!name) return;

    // Find material
    const material = this.originalMaterials.find((m) => m.materialName.trim() === name);

    console.log('material material :', material);
    if (!material) return;

    this.currentMaterialId = material.id;
    this.materialDescription = material.description || '';

    // Get project and site IDs from form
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

    // Fetch unit name
    this.materialRequestService.getScaleName(material.id).subscribe({
      next: (resp) => {
        if (resp?.success) {
          this.materialUnit = resp.unitName || '';
          this.currentScaleId = resp.id;
        }
      },
      complete: () => this.cdr.detectChanges(),
    });

    // Fetch stock quantity
    this.entryPartApiServices.getStockNdBalQty(project.id, site.id, material.id).subscribe({
      next: (response) => {
        if (response?.success) {
          this.materialStockQty = String(response.result.stockQty || 0);
          this.materialBalanceQty = String(response.result.balQty || 0);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching stock and balace quantity:', err);
        this.materialStockQty = '0';
        this.materialBalanceQty = '0';
      },
    });
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const controlKeys = new Set([
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'End',
      'Home',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
      'ArrowUp',
      'ArrowDown',
    ]);

    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return; // allow copy/paste/select all

    const isDigit = /^[0-9]$/.test(event.key);
    if (isDigit) return;

    const isDot = event.key === '.';
    if (isDot) {
      const input = event.target as HTMLInputElement;
      if (input && input.value.indexOf('.') === -1) return; // allow single dot
    }

    event.preventDefault();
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

  removeMaterial(index: number): void {
    // Calculate actual index based on current page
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
    this.materialBalanceQty = '0.00';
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

  autoExpandTextarea(event: any): void {
    const textarea = event.target;
    textarea.style.height = 'auto';
    const newHeight = Math.min(textarea.scrollHeight, 100);
    textarea.style.height = newHeight + 'px';

    if (textarea.scrollHeight > 100) {
      textarea.style.overflowY = 'scroll';
    } else {
      textarea.style.overflowY = 'auto';
    }
  }

  // Modal methods
  openMaterialModal(): void {
    // Validate project and site first
    if (
      !this.materialRequestForm.get('projectName')?.value ||
      !this.materialRequestForm.get('siteName')?.value
    ) {
      this.materialRequestForm.markAllAsTouched();
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    // ← fetch here, after project + site confirmed selected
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
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    const subHeadName = formValue.subHeadName;
    const subHead = this.originalSubHeads.find((sh) => sh.materialSubName === subHeadName);
    const subId = subHead?.id || 0;

    if (!project || !site) return;

    this.materialRequestService.getMaterials(asset, project.id, site.id, subId).subscribe({
      next: (response) => {
        if (response?.success && response.result?.length) {
          this.modalMaterials = response.result.map((item: any) => ({
            id: item.id || 0,
            materialName: item.MaterialName || 'Unknown',
            scaleName: item.ScaleName || '',
            scaleId: item.ScaleID || 1,
            stockQty: parseFloat(item.StockQty) || 0,
            BalQty: parseFloat(item.BalQty) || 0,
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

  // onMaterialSearchChange(): void {
  //   if (this.searchTimeout) clearTimeout(this.searchTimeout);

  //   const searchText = this.materialSearchText.trim();

  //   if (!searchText) {
  //     this.fetchModalMaterials();
  //     return;
  //   }

  //   this.searchTimeout = setTimeout(() => {
  //     this.modalMaterialsLoading = true;

  //     this.materialRequestService.getMaterialBySearch(searchText).subscribe({
  //       next: (response) => {
  //         if (response?.success && response.result?.length) {
  //           this.modalMaterials = response.result.map((item: any) => ({
  //             id: item.id || 0,
  //             materialName: item.materialName || 'Unknown',
  //             scaleName: item.scaleName || '',
  //             scaleId: item.scaleId || 1, // MUST include scaleId
  //             selected: false,
  //           }));
  //         } else {
  //           this.modalMaterials = [];
  //           this.modalMaterialsError = 'No materials found';
  //         }
  //       },
  //       error: (err) => {
  //         this.modalMaterials = [];
  //         this.modalMaterialsError = 'Search failed. Please try again.';
  //       },
  //       complete: () => {
  //         this.modalMaterialsLoading = false;
  //         this.cdr.detectChanges();
  //       },
  //     });
  //   }, 500);
  // }

  onMaterialSearchChange(): void {
    const searchText = this.materialSearchText.trim().toLowerCase();

    if (!searchText) {
      this.filteredModalMaterials = [...this.modalMaterials];
    } else {
      this.filteredModalMaterials = this.modalMaterials.filter((m) =>
        m.materialName.toLowerCase().includes(searchText),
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
    const noneSelected = this.filteredModalMaterials.every((m) => !m.selected);

    if (allSelected) {
      this.selectAllChecked = true;
    } else if (noneSelected) {
      this.selectAllChecked = false;
    } else {
      this.selectAllChecked = false;
    }
  }

  // Add this method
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

  // Add this method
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

  addSelectedMaterials(): void {
    const selectedMaterials = this.modalMaterials.filter((m) => m.selected);
    if (selectedMaterials.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const formValue = this.materialRequestForm.getRawValue();
    const project = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.projectName?.trim().toLowerCase(),
    );
    const site = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === formValue.siteName?.trim().toLowerCase(),
    );

    if (!project || !site) {
      this.showAlert('Project and Site must be selected');
      return;
    }

    const existingNames = new Set(this.materials.map((m) => m.materialName.trim().toLowerCase()));
    let addedCount = 0;
    let blockedCount = 0;
    const blockedMaterials: string[] = [];

    selectedMaterials.forEach((material) => {
      const normalizedName = material.materialName.trim().toLowerCase();

      if (existingNames.has(normalizedName)) {
        this.showAlert(`"${material.materialName}" is already added to the table.`);
        return;
      }

      // Fetch balance (synchronous feel via async handling)
      this.entryPartApiServices.getStockNdBalQty(project.id, site.id, material.id).subscribe({
        next: (response) => {
          if (response?.success) {
            const balQty = Number(response.result.balQty || 0);

            const requestType = this.materialRequestForm.get('requestType')?.value;
            if (this.showBalQty && requestType !== '1' && balQty <= 0) {
              blockedCount++;
              blockedMaterials.push(material.materialName);
              this.showAlert(
                `Cannot add "${material.materialName}" — balance quantity is zero or negative (${balQty.toFixed(2)}).`,
              );
              return;
            }

            // Safe to add
            const newMaterial: MaterialRequestItem = {
              sno: this.materials.length + 1,
              materialId: material.id,
              materialName: material.materialName,
              description: '',
              unit: material.scaleName,
              scaleId: material.scaleId || 1,
              stockQty: 0,
              balQty: balQty,
              qty: 0, // user will enter later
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
        complete: () => {
          // Summary alert after all async completes (optional - can move outside if preferred)
          if (addedCount > 0 || blockedCount > 0) {
            let msg = addedCount > 0 ? `Added ${addedCount} material(s). ` : '';
            if (blockedCount > 0) {
              msg += `Blocked ${blockedCount} material(s) due to zero/insufficient balance.`;
              this.showAlert(msg.trim());
            }
          }
        },
      });
    });

    // Clear modal state
    this.modalMaterials.forEach((m) => (m.selected = false));
    this.selectAllChecked = false;
    this.materialSearchText = '';
    this.closeMaterialModal();
  }

  // Add validation error display method
  private showValidationErrors(validation: ValidationResult): void {
    this.showAlert(validation.errors[0]);

    if (validation.invalidMaterialNames?.length) {
      this.invalidMaterialNames.clear();
      validation.invalidMaterialNames.forEach((name) => this.invalidMaterialNames.add(name));
      this.navigateToFirstInvalidMaterial();
      this.cdr.detectChanges();
      return;
    }

    this.scrollToTop();
  }

  // Add navigation to invalid material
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

  onCancel(): void {
    // Optional: clear validation before leaving
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.router.navigate(['/material-request-list']);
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

    // Reset pagination
    this.paginationService.initialize(0, 10);
    this.paginatedMaterials = [];

    this.scrollToTop();
    this.cdr.detectChanges();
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
  private fetchMaterialRequestById(id: number): void {
    this.materialRequestService.getMaterialRequestById(id).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.requestDetails = response.result;
          console.log('Material Request fetched for edit:', response.result);
          const item = response.result;
          this.updateId = item.id;
          const requestType = item.requestType.trim() === 'PO' ? '0' : '1';

          // Patch basic fields first
          this.materialRequestForm.patchValue({
            requestNo: (item.reqOrdNo || '').trim(),
            requestType: requestType.trim(),
            transferType: (item.mrnType ?? 0).toString(),
            projectName: (item.projectName || '').trim(),
            requestDate: item.reqOrdDate ? item.reqOrdDate.split('T')[0] : this.getCurrentDate(),
            dueDate: item.reqdueDate ? item.reqdueDate.split('T')[0] : this.getCurrentDate(),
            generalRemarks: item.reqRemarks || '',
            createdBy: item.createdName?.toString() || 'ADMIN',
          });

          console.log(
            'Patched basic form values for edit:',
            this.materialRequestForm.getRawValue(),
          );

          // Robust project matching with fallback
          let matchedProject = this.originalProjects.find((p) => {
            const a = (p.projectName || '').trim().toLowerCase();
            const b = (item.projectName || '').trim().toLowerCase();
            return a === b;
          });

          // Fallback: Try partial match or by projectID if available
          if (!matchedProject && item.projectID) {
            matchedProject = this.originalProjects.find((p) => p.id === item.projectID);
          }

          // Final fallback: Try contains match (least strict)
          if (!matchedProject) {
            const searchName = (item.projectName || '').trim().toLowerCase();
            matchedProject = this.originalProjects.find((p) =>
              (p.projectName || '').trim().toLowerCase().includes(searchName),
            );
          }

          // Log for debugging (remove later)
          console.log('Project search name:', (item.projectName || '').trim());
          console.log(
            'Available projects:',
            this.originalProjects.map((p) => ({ id: p.id, name: p.projectName.trim() })),
          );
          console.log('Matched Project:', matchedProject);

          console.log('Matched Project during edit load:', matchedProject);

          if (matchedProject) {
            // Load sites for this project
            this.sitesLoading = true;
            this.materialRequestService.getSitesByProject(matchedProject.id).subscribe({
              next: (siteResponse) => {
                console.log('siteResponse:', siteResponse);
                if (siteResponse.success && siteResponse.result) {
                  this.originalSites = siteResponse.result;

                  // Populate site dropdown options
                  this.siteOptions = siteResponse.result.map((site: any) => ({
                    value: site.siteName.trim(),
                    label: site.siteName.trim(),
                  }));

                  // Get the saved site name from API response
                  const savedSiteName = (item.siteName || '').trim();

                  // Find the matching site object to get its ID
                  const selectedSite = siteResponse.result.find(
                    (s: any) => s.siteName.trim() === savedSiteName,
                  );

                  // NOW patch siteName — after options are loaded!
                  this.materialRequestForm.patchValue({
                    siteName: savedSiteName,
                  });

                  // Clear and reload materials table
                  this.materials = [];

                  if (item.mMatReqMasLink?.length) {
                    item.mMatReqMasLink.forEach((link: any, index: number) => {
                      const materialEntry: MaterialRequestItem & { originalId?: number } = {
                        sno: index + 1,
                        materialName: link.materialName?.trim() || '',
                        description: link.reqDescription || '',
                        unit: link.scaleName || '',
                        stockQty: link.stockQty || 0,
                        balQty: link.balQty || 0,
                        qty: link.qty || 0,
                        remarks: link.remarks || '',
                        originalId: link.id,
                        materialId: link.materialID,
                        scaleId: link.scaleID || 1,
                        level3Id: link.level3Id?.toString() || '',
                        level3ItemName: link.level3ItemName || '',
                      };

                      this.materials.push(materialEntry);

                      const projectId = matchedProject.id;
                      const siteId = selectedSite?.id;

                      // Skip if missing required IDs
                      if (!link.materialID || !projectId || !siteId) {
                        return;
                      }

                      if (!link.scaleName && link.materialID) {
                        this.materialRequestService.getScaleName(link.materialID).subscribe({
                          next: (unitResp) => {
                            if (unitResp?.success && unitResp.unitName) {
                              const mat = this.materials.find(
                                (m) => m.materialId === link.materialID,
                              );
                              if (mat) {
                                mat.unit = unitResp.unitName;
                                this.cdr.detectChanges();
                              }
                            }
                          },
                          error: (err) => console.error('Error fetching unit:', err),
                        });
                      }
                    });
                  }

                  // Restore selected BOQ items from level3Id
                  const firstLevel3Id = item.mMatReqMasLink?.find((l: any) => l.level3Id)?.level3Id || '';
                  if (firstLevel3Id && this.showBoqFlow) {
                    this.materialRequestService.getLevel3ItemsByIds(firstLevel3Id).subscribe({
                      next: (l3Res) => {
                        if (l3Res?.result?.length) {
                          this.selectedBoqItems = l3Res.result.map((l3: any) => ({
                            id: l3.id,
                            level3Item: l3.level3Item || '',
                            headandSubName: l3.headandSubName,
                            seqNo: l3.seqNo || '',
                            qty: l3.qty || 0,
                            scaleName: l3.scaleName || '',
                            scaleId: l3.scaleId || 0,
                            projectid: l3.projectid || 0,
                            siteId: l3.siteId || 0,
                            selected: true,
                          }));
                          this.cdr.detectChanges();
                        }
                      },
                    });
                  }

                  // Update table pagination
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
            // Fallback if project not found in dropdown list
            console.warn('Matched project not found in loaded projects list');
            this.materialRequestForm.patchValue({
              siteName: (item.siteName || '').trim(),
            });

            // Load materials without stock/balance data
            this.materials = (item.mMatReqMasLink || []).map(
              (link: any, index: number) =>
                ({
                  sno: index + 1,
                  materialName: link.materialName?.trim() || '',
                  description: link.reqDescription || '',
                  unit: '',
                  stockQty: 0,
                  balQty: 0,
                  qty: link.qty || 0,
                  remarks: link.remarks || '',
                  materialId: link.materialID,
                  scaleId: link.scaleID || 1,
                }) as MaterialRequestItem,
            );

            this.updatePagination();
            this.cdr.detectChanges();
          }
        }
      },
      error: (error) => {
        console.error('Error fetching material request:', error);
        this.showAlert('Failed to load material request data. Please try again.');
      },
    });
  }

  handleRedirect(): void {
    this.router.navigate(['/material-request-list']);
  }

  private buildSavePayload(projectId: number, siteId: number, formValue: any): any {
    const currentDateTime = new Date().toISOString();
    const requestType = formValue.requestType === '0' ? 'PO' : 'CP';

    console.log('materials this :', this.materials);
    this.materials.map((material) => {
      console.log('material :', material);
    });

    return {
      id: 0,
      reqOrdNo: formValue.requestNo,
      reqOrdDate: formValue.requestDate,
      reqdueDate: formValue.dueDate,
      indentType: 'POST',
      mrnType: parseInt(formValue.transferType || '0'),
      projectID: projectId,
      siteID: siteId,
      reqRemarks: formValue.generalRemarks || '',
      approveRemarks: '',
      approveStatus: 'N',
      verifyBy: 0,
      verifyStatus: 'N',
      requestType: requestType || 'PO',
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
      mMatReqMasLink: this.materials.map((m) => ({
        id: 0,
        materialReqOrdMasid: 0,
        materialID: m.materialId || 0,
        qty: m.qty,
        scaleID: m.scaleId || 1,
        siteID: siteId,
        approveStatus: 'N',
        approveType: 'N',
        refProjectId: 0,
        reqQty: m.qty,
        remarks: m.remarks || '',
        reqDescription: m.description || '',
        preApproveType: 'N',
        preApproveStatus: 'N',
        level3Id: this.selectedBoqItems.map(i => i.id).join(','),
        materialName: '',
        scaleName: '',
        refProjectName: '',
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

    // ✅ Use existing approval values from loaded data or default to 'N'
    const existingData = this.requestDetails || {}; // You'll need to store the API response

    return {
      id: this.updateId,
      reqOrdNo: formValue.requestNo,
      reqOrdDate: formValue.requestDate,
      reqdueDate: formValue.dueDate,
      mrnType: parseInt(formValue.transferType || '0'),
      projectID: project?.id || 0,
      siteID: site?.id || 0,
      reqRemarks: formValue.generalRemarks || '',
      approveRemarks: existingData.approveRemarks || '',

      // ✅ Preserve existing statuses - DON'T hardcode to 'N'
      approveStatus: existingData.approveStatus || 'N',
      verifyBy: existingData.verifyBy || 0,
      verifyStatus: existingData.verifyStatus || 'N',
      verifyDate: existingData.verifyDate || currentDateTime,
      preApproveBy: existingData.preApproveBy || 0,
      preApproveStatus: existingData.preApproveStatus || 'N',
      preApproveDate: existingData.preApproveDate || currentDateTime,
      approvedBy: existingData.approvedBy || 0,
      approveDate: existingData.approveDate || currentDateTime,

      requestType: requestType || 'PO',
      createdBy: existingData.createdBy || this.authService.getEmployeeId(),
      createdDt: existingData.createdDt || currentDateTime,
      updatedDate: currentDateTime,
      updatedBy: this.authService.getEmployeeId(),
      projectName: '',
      fromProjectName: '',
      siteName: '',
      createdName: '',
      verifyName: '',
      approvedName: '',
      approveNo: existingData.approveNo || '',

      mMatReqMasLink: this.materials.map((m) => {
        // ✅ Find matching existing item to preserve its approval statuses
        const existingItem = existingData.mMatReqMasLink?.find(
          (link: any) => link.id === (m as any).originalId,
        );

        return {
          id: (m as any).originalId || 0,
          materialReqOrdMasid: this.updateId,
          materialID: m.materialId || 0,
          qty: m.qty,
          scaleID: m.scaleId || 1,
          siteID: site?.id || 0,

          // ✅ Preserve existing item-level statuses
          level3Id: this.selectedBoqItems.map(i => i.id).join(','),
          approveStatus: existingItem?.approveStatus || 'N',
          approveType: existingItem?.approveType || 'N',
          preApproveType: existingItem?.preApproveType || 'N',
          preApproveStatus: existingItem?.preApproveStatus || 'N',

          refProjectId: existingItem?.refProjectId || 0,
          reqQty: m.qty,
          remarks: m.remarks || '',
          reqDescription: m.description || '',
          materialName: '',
          scaleName: '',
          refProjectName: '',
        };
      }),
    };
  }

  // Update
  onUpdate(): void {
    if (this.isSubmitting) return;

    if (!this.isEditMode || !this.updateId) {
      return;
    }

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

    this.isSubmitting = true;
    this.cdr.detectChanges();

    this.materialRequestService.updateMaterialRequest(this.updateId, payload).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.invalidMaterialNames.clear();
        this.ngZone.run(() => {
          this.successModalService.show({
            title: 'Material Request Updated Successfully!',
            message: response?.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/material-request-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/material-request-list',
          });
        });
      },
      error: (error) => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
        const errorMsg = error?.error?.message || 'Failed to update material request';
        this.showAlert(errorMsg);
      },
    });
  }
}
