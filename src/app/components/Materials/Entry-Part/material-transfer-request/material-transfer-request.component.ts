import {
  ChangeDetectorRef,
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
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
  MaterialData,
  MaterialTransferItem,
  MaterialTransferPayload,
} from './material-transfer-request.interfaces';
import { MaterialTransferRequestService } from './material-transfer-request.service';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import {
  MaterialRequestValidatorService,
  ValidationResult,
} from '../../../../services/validation/material-request.validator.service';
import { FormHelperService } from '../../../../helpers/form/form-helper.service';
import {
  EntryTableComponent,
  TableColumn,
  TableAction,
} from '../../../../shared/form/entry-table/entry-table';
import { PaginationService } from '../../../../services/ui/form/pagination.service';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';


export interface SiteData {
  id: number;
  siteName: string;
  projectId: number;
}

export interface SiteApiResponse {
  success: boolean;
  result: SiteData[];
  message?: string;
}

export interface MaterialTransferFormData {
  requestNo: string;
  requestDate: string;
  fromProjectName: string;
  toProjectName: string;
  fromSiteName?: string;
  generalRemarks: string;
  createdBy: string;
}

@Component({
  selector: 'app-material-transfer-request',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    EntryTableComponent,
    AlertModalComponent,
    ClearConfirmModalComponent
  ],
  templateUrl: './material-transfer-request.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MaterialTransferRequestComponent implements OnInit {
  icons = { trash: faTrashAlt };

  materialTransferForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  private materialsOriginalTrQty: { [materialId: number]: number } = {};
  isEditMode = false;
  isVerifyMode = false;
  isApprovalMode = false;
  updateId: number | null = null;
  maxDate: string = this.formHelper.getCurrentDate();
  invalidMaterialNames: Set<string> = new Set();

  private originalVerifyStatus: boolean = false;
  private originalVerifyBy: number = 0;
  private originalVerifyDate: string | null = null;
  private originalApproveStatus: boolean = false;
  private originalApprovedBy: number = 0;
  private originalApproveDate: string | null = null;

  liveTableQtyErrors: { [materialName: string]: string } = {};

  private currentMaterialId = 0;
  private currentScaleId = 0;

  showAlertModal = false;
  alertModalMessage = '';

  // Projects
  fromProjectsLoading = false;
  originalFromProjects: ProjectData[] = [];
  fromProjectOptions: SelectOption[] = [];

  toProjectsLoading = false;
  originalToProjects: ProjectData[] = [];
  toProjectOptions: SelectOption[] = [];

  // Sites
  fromSitesLoading = false;
  originalFromSites: SiteData[] = [];
  fromSiteOptions: SelectOption[] = [];

  // Materials
  materialsLoading = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  // Entry fields
  materialName = '';
  materialUnit = '';
  materialStockQty = '';
  materialTransferQty = '';
  materialRemarks = '';
  displayQty = '';
  qtyValidated = false;

  materials: MaterialTransferItem[] = [];
  materialTableColumns: TableColumn<MaterialTransferItem>[] = [];
  materialTableActions: TableAction[] = [];
  materialsWithOriginalQty: { [materialId: number]: number } = {};
  materialsPaginationService!: PaginationService;
  fromPage: string = '';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Material Transfer Request',
    redirectURL: '/material-transfer-request-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private materialTransferService: MaterialTransferRequestService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private entryPartApiServices: EntryPartApiServices,
    private materialTransferValidator: MaterialRequestValidatorService,
    private formHelper: FormHelperService,
    public paginationService: PaginationService,
    private authService: AuthService,
  ) {
    this.materialsPaginationService = new PaginationService();
  }


  ngOnInit(): void {
    this.initializeForm();
    this.initializeMaterialTable();
    this.materialsPaginationService.initialize(0, 10);
    this.fetchProjects();

    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      const op = params['Op'];
      const fromPage = params['fromPage'];

      this.fromPage = fromPage || '';

      const hideListButton = this.fromPage === 'tr-verification-pending' || this.fromPage === 'mtr-tobe-approval-pending';

      let breadcrumbSuffix = 'Material Transfer Request';
      if (this.fromPage === 'tr-verification-pending') {
        breadcrumbSuffix = 'Material Transfer Verification';
      } else if (this.fromPage === 'mtr-tobe-approval-pending') {
        breadcrumbSuffix = 'Material Transfer Approval';
      }

      this.containerConfig = { ...this.containerConfig, showRightButton: !hideListButton, breadcrumbSuffix };

      this.isEditMode = !!id && !op;
      this.isVerifyMode = op === 'verify' && !!id;
      this.isApprovalMode = op === 'approval' && !!id;

      if (this.isEditMode || this.isVerifyMode || this.isApprovalMode) {
        this.scrollToTop();
        const wait = () => {
          if (this.originalFromProjects.length > 0) {
            this.fetchMaterialTransferById(Number(id));
          } else {
            setTimeout(wait, 100);
          }
        };
        wait();
      } else {
        this.generateNextRequestNo();
      }
    });

    this.cdr.detectChanges();
  }

  private initializeMaterialTable(): void {
    this.materialTableColumns = [
      {
        header: 'MATERIAL NAME',
        field: 'materialName',
        width: '30%',
        type: 'text',
        editable: false,
        textAlign: 'left'
      },
      {
        header: 'SCALE',
        field: 'unit',
        width: '10%',
        type: 'text',
        editable: false,
        textAlign: 'center'
      },
      {
        header: 'STOCK QTY',
        field: 'stockQty',
        width: '14%',
        type: 'number',
        editable: false,
        textAlign: 'center',
        renderer: (item, value) => (value || 0).toFixed(2),
      },
      {
        header: 'TRANSFER QTY',
        field: 'transferQty',
        width: '16%',
        type: 'text',
        editable: true,
        required: true,
        textAlign: 'right',
        placeholder: '0.00',
        cellClass: (item) => this.isInvalidMaterial(item.materialName) ? 'border-red-500 ring-2 ring-red-500' : '',
        renderer: (item, value) => {
          const num = parseFloat(String(value ?? 0));
          return isNaN(num) ? '0.00' : num.toFixed(2);
        },
        onFocus: (item: MaterialTransferItem) => {
          const val = parseFloat(String(item.transferQty ?? 0));
          if (!val || val === 0) {
            item.transferQty = '' as any;
            this.cdr.detectChanges();
          }
        },
        validator: (item: MaterialTransferItem, value: any) => {
          const num = parseFloat(String(value ?? 0));
          if (isNaN(num) || num <= 0) {
            return { isValid: false, message: 'Quantity must be greater than 0' };
          }
          return { isValid: true };
        },
        onChange: (item: MaterialTransferItem, newValue: any) => {
          const strVal = String(newValue ?? '');

          // ← ADD: always sync to array so verify/approve sees current screen value
          const syncNum = strVal === '' ? 0 : (parseFloat(strVal) || 0);
          item.transferQty = syncNum;
          this.materialsWithOriginalQty[item.materialId] = syncNum;

          // Allow still-typing states to pass through without further validation
          if (strVal.endsWith('.') || strVal.endsWith('.0') || strVal.endsWith('.00') || strVal === '') {
            this.cdr.detectChanges();
            return newValue;
          }

          const num = parseFloat(strVal) || 0;
          const stockQty = item.stockQty || 0;

          if (stockQty <= 0) {
            item.transferQty = 0;
            this.materialsWithOriginalQty[item.materialId] = 0;
            this.invalidMaterialNames.add(item.materialName);
            this.showAlert(`No stock available for "${item.materialName}". Transfer quantity set to 0.`);
            this.cdr.detectChanges();
            return 0;
          }

          if (num > stockQty) {
            item.transferQty = 0;
            this.materialsWithOriginalQty[item.materialId] = 0;
            this.invalidMaterialNames.add(item.materialName);
            this.showAlert(`Transfer qty cannot exceed stock qty (${stockQty.toFixed(2)}) for "${item.materialName}". Value cleared to 0.`);
            this.cdr.detectChanges();
            return 0;
          }

          item.transferQty = num;
          this.materialsWithOriginalQty[item.materialId] = num;
          this.invalidMaterialNames.delete(item.materialName);
          delete this.liveTableQtyErrors[item.materialName];
          this.cdr.detectChanges();
          return num;
        },
        onBlur: (item) => {
          if ((item.transferQty ?? 0) > 0) {
            this.invalidMaterialNames.delete(item.materialName);
            this.materialsWithOriginalQty[item.materialId] = item.transferQty ?? 0;
          }
          this.cdr.detectChanges();
        },
      },
      {
        header: 'REMARKS',
        field: 'remarks',
        width: '30%',
        type: 'text',
        editable: true,
        textAlign: 'left',
        placeholder: 'Enter Remarks'
      },
    ];

    this.materialTableActions = [
      { action: 'delete', label: 'Remove', color: 'text-red-600', icon: 'trash' }
    ];
  }

  onMaterialAction(event: { action: string; item: MaterialTransferItem }): void {
    if (event.action === 'delete') {
      const index = this.materials.findIndex(m => m.materialId === event.item.materialId);
      if (index !== -1) this.removeMaterialByIndex(index);
    }
  }


  onMaterialValueChange(event: { item: MaterialTransferItem; field: string; value: any }): void {
    const index = this.materials.findIndex(m => m.materialId === event.item.materialId);
    if (index !== -1) {
      const material = this.materials[index];

      if (event.field !== 'transferQty') {
        (material as any)[event.field] = event.value;
        this.cdr.detectChanges();
      }

      if (event.field === 'transferQty') {
        const strVal = String(event.value ?? '').trim();
        const num = strVal === '' ? 0 : (parseFloat(strVal) || 0);
        material.transferQty = num;
        this.materialsWithOriginalQty[material.materialId] = num;

        if (num <= 0) {
          this.invalidMaterialNames.add(material.materialName);
        } else {
          this.invalidMaterialNames.delete(material.materialName);
        }
        this.cdr.detectChanges();
      }
    }
  }

  onApprove(): void {
    if (!this.updateId) {
      this.showAlert('Invalid request ID');
      return;
    }

    // ← ADD THESE VALIDATIONS
    const hasPendingMaterialInputs =
      !!(this.materialName && this.materialName.trim() !== '') ||
      !!(this.materialTransferQty && Number(this.materialTransferQty) > 0);

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('Approve not done without material');
      return;
    }

    this.invalidMaterialNames.clear();
    const invalidMaterials = this.materials.filter((m) => !(m.transferQty ?? 0) || (m.transferQty ?? 0) <= 0);
    if (invalidMaterials.length > 0) {
      invalidMaterials.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid transfer qty for all materials in the table');
      this.cdr.detectChanges();
      return;
    }
    const formValue = this.materialTransferForm.getRawValue();

    const fromProject = this.originalFromProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.fromProjectName?.trim().toLowerCase()
    );

    const toProject = this.originalToProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.toProjectName?.trim().toLowerCase()
    );

    if (!fromProject || !toProject) {
      this.showAlert('Project information missing. Please refresh and try again.');
      return;
    }

    let fromSiteId = 0;
    if (formValue.fromSiteName) {
      const fromSite = this.originalFromSites.find(
        (s) => s.siteName.trim().toLowerCase() === formValue.fromSiteName?.trim().toLowerCase()
      );
      fromSiteId = fromSite?.id || 0;
    }

    const payload = {
      id: this.updateId,
      transferNo: formValue.requestNo || '',
      transferEntryDate: formValue.requestDate,
      fromProjectId: fromProject.id,
      fromSiteId: fromSiteId,
      toProjectId: toProject.id,
      preparedBy: 1,
      remarks: formValue.generalRemarks || '',

      // ← keep original verify data unchanged
      verifyStatus: this.originalVerifyStatus,
      verifyBy: this.originalVerifyBy,
      verifyDate: this.originalVerifyDate,

      // ← only update approve part
      approveStatus: true,
      approvedBy: this.authService.getEmployeeId(),
      approveDate: new Date().toISOString(),

      createdBy: 1,
      createdDate: new Date().toISOString(),
      materialTransferRequestDets: this.materials.map(m => ({
        id: (m as any).originalId || 0,
        materialTransferRequestMasId: this.updateId,
        materialId: m.materialId,
        qty: m.transferQty || 0,
        trQty: this.materialsOriginalTrQty[m.materialId] ?? m.transferQty ?? 0,
        remarks: m.remarks || ''
      }))
    };

    this.materialTransferService.approveMaterialTransferRequest(payload).subscribe({
      next: (response) => {
        if (response.success) {
          this.successModalService.show({
            message: response.message,
            ctaText: 'Go to Pending List',
            onCTA: () => this.router.navigate([this.fromPage === "mtr-approval-pending" ? 'mtr-approval-pending' : '/mtr-tobe-approval-pending']),
            autoRedirectUrl: this.fromPage === "mtr-approval-pending" ? 'mtr-approval-pending' : '/mtr-tobe-approval-pending',
            autoHideDuration: 3000
          });
        } else {
          this.showAlert(response.message || 'Approval failed. Please try again.');
        }
      },
      error: (error) => {
        console.error('Approve API error:', error);
        const msg = error?.error?.message || 'Failed to approve request. Please try again.';
        this.showAlert(msg);
      }
    });
  }

  private removeMaterialByIndex(index: number): void {
    const material = this.materials[index];
    if (material?.materialName) {
      this.invalidMaterialNames.delete(material.materialName);
      delete this.liveTableQtyErrors[material.materialName];
    }
    this.materials = this.materials.filter((_, i) => i !== index);
    this.reindexMaterials();
    this.materialsPaginationService.updateTotalItems(this.materials.length);
    this.cdr.detectChanges();
  }

  onTableRateQtyFocus(event: any): void {
    this.formHelper.onTableRateQtyFocus(event);
  }

  // UPDATED: Live validation during typing in table cells
  onTableQtyInput(event: Event, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.trim();

    // Sanitize input (numbers + one dot + max 2 decimals)
    value = value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // Parse current typed value
    const num = parseFloat(value) || 0;

    // Find material
    const material = this.materials.find(m => m.materialName === materialName);
    if (!material) {
      input.value = value;
      return;
    }

    const stockQty = material.stockQty || 0;

    // ── LIVE CHECK & PREVENT / CORRECT / ALERT ──
    if (num > stockQty && stockQty > 0) {
      // 1. Auto-correct to stock qty immediately
      value = stockQty.toFixed(2);
      input.value = value;
      material.transferQty = stockQty;

      // 2. Show red border live
      this.invalidMaterialNames.add(materialName);

      // 3. Show alert modal RIGHT AWAY (not on blur)
      this.showAlert(
        `Transfer quantity for "${materialName}" cannot exceed stock quantity (${stockQty.toFixed(2)}). Auto-corrected.`
      );

      // Optional: live message under cell
      this.liveTableQtyErrors[materialName] = `Max: ${stockQty.toFixed(2)}`;
    } else {
      // Valid → remove red border & message
      this.invalidMaterialNames.delete(materialName);
      delete this.liveTableQtyErrors[materialName];
      material.transferQty = num;
    }

    // Update input value
    input.value = value;

    // Force UI update (red border + message appear/disappear instantly)
    this.cdr.detectChanges();
  }

  // UPDATED: Blur handler with stock validation
  onTableQtyBlur(event: any, materialName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // Find the material
    const material = this.materials.find((m) => m.materialName === materialName);
    if (!material) return;

    // If empty or just 0 or just dot, set to 0.00
    if (!val || val === '' || val === '0' || val === '.') {
      input.value = '0.00';
      material.transferQty = 0;
    } else {
      // Clean and parse the value
      val = val.replace(/[^\d.]/g, '');
      const num = parseFloat(val);

      if (!isNaN(num) && num >= 0) {
        // Get stock qty with proper type checking
        const stockQty = material.stockQty ?? 0;

        // Check if stock qty is valid and if qty exceeds it
        if (stockQty > 0 && num > stockQty) {
          this.showAlert(
            `Transfer quantity for ${materialName} (${num.toFixed(2)}) cannot exceed stock quantity (${stockQty.toFixed(2)}). Setting quantity to stock quantity.`
          );
          // Auto-correct to stock qty
          input.value = stockQty.toFixed(2);
          material.transferQty = stockQty;
        } else {
          input.value = num.toFixed(2);
          material.transferQty = num;
        }
      } else {
        input.value = '0.00';
        material.transferQty = 0;
      }
    }

    this.onTableQtyChange(materialName);
  }


  private onSiteChange(): void {
    this.clearMaterialFields();
    const formValue = this.materialTransferForm.getRawValue();
    const projectName = formValue.fromProjectName?.trim();
    if (!projectName) return;

    const project = this.originalFromProjects.find(p => p.projectName.trim().toLowerCase() === projectName.toLowerCase());
    if (!project) return;

    const siteName = formValue.fromSiteName?.trim();
    const site = siteName
      ? this.originalFromSites.find(s => s.siteName.trim().toLowerCase() === siteName.toLowerCase())
      : null;

    this.fetchMaterialsForProjectAndSite(project.id, site?.id || 0);
  }


  initializeForm(): void {
    this.materialTransferForm = this.fb.group({
      requestNo: [{ value: '', disabled: true }],
      fromProjectName: ['', Validators.required],
      fromSiteName: ['', Validators.required],
      toProjectName: ['', Validators.required],
      requestDate: [this.formHelper.getCurrentDate(), Validators.required],
      generalRemarks: [''],
      createdBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    this.materialTransferForm.get('fromProjectName')?.valueChanges.subscribe(value => this.onFromProjectChange(value));
    this.materialTransferForm.get('fromSiteName')?.valueChanges.subscribe(() => this.onSiteChange());
  }


  getValidationErrorMessage(fieldName: string): string {
    const customMessages = {
      fromProjectName: 'Required',
      fromSiteName: 'Required',
      toProjectName: 'Required',
    };

    return this.formHelper.getValidationErrorMessage(
      this.materialTransferForm,
      fieldName,
      customMessages
    );
  }

  private scrollToTop(): void {
    this.formHelper.scrollToTop();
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
    this.materialTransferService.generateNextRequestNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.materialTransferForm.patchValue({
              requestNo: response.entryAutoNo,
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => {
        console.error('Error generating request number:', error);
        this.ngZone.run(() => {
          this.materialTransferForm.patchValue({ requestNo: '' });
          this.cdr.detectChanges();
        });
      },
    });
  }

  fetchProjects(): void {
    this.fromProjectsLoading = true;

    this.materialTransferService.getProjectBasedOnUserAllocation().subscribe({
      next: (res) => {
        if (res?.success) {
          this.originalFromProjects = res.result;
          this.fromProjectOptions = res.result.map((p: any) => ({
            value: p.projectName.trim(),
            label: p.projectName.trim()
          }));
        }
        this.fromProjectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.fromProjectsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private fetchMaterialsForProjectAndSite(projectId: number, siteId: number = 0): void {
    if (!projectId) {
      console.warn('fetchMaterialsForProjectAndSite: Invalid projectId');
      this.originalMaterials = [];
      this.materialOptions = [];
      this.materialsLoading = false;
      this.cdr.detectChanges();
      return;
    }

    this.materialsLoading = true;

    this.materialTransferService
      .getProjectByProjectIdSiteId(projectId, siteId)
      .subscribe({
        next: (response) => {
          if (response?.success && Array.isArray(response.result)) {
            this.originalMaterials = response.result;

            this.materialOptions = response.result.map((material: any) => ({
              value: material.materialName?.trim() || '',
              label: material.materialName?.trim() || '',
            }));
          } else {
            this.originalMaterials = [];
            this.materialOptions = [];
            console.warn('No materials returned for projectId:', projectId, 'siteId:', siteId);
          }
        },
        error: (error) => {
          console.error('Error fetching materials for project/site:', error);
          this.showAlert('Failed to load materials. Please try again.');
          this.originalMaterials = [];
          this.materialOptions = [];
        },
        complete: () => {
          this.materialsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  private fetchToProjects(fromProjectId: number): void {
    this.toProjectsLoading = true;

    this.materialTransferService.getToProjectsByFromProject(fromProjectId).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalToProjects = res.result;
          this.toProjectOptions = res.result.map((p: any) => ({
            value: p.projectName.trim(),
            label: p.projectName.trim()
          }));
        } else {
          this.originalToProjects = [];
          this.toProjectOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching To Projects:', error);
        this.originalToProjects = [];
        this.toProjectOptions = [];
      },
      complete: () => {
        this.toProjectsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }


  onFromProjectChange(selectedName: string): void {
    const name = selectedName?.trim();
    this.clearMaterialFields();

    // Clear materials and sites
    this.materials = [];
    this.originalFromSites = [];
    this.fromSiteOptions = [];
    this.originalMaterials = [];
    this.materialOptions = [];

    // Clear validation tracking
    this.invalidMaterialNames.clear();
    this.liveTableQtyErrors = {};

    // Clear To Project selection
    this.materialTransferForm.patchValue({
      fromSiteName: '',
      toProjectName: ''
    });

    this.originalToProjects = [];
    this.toProjectOptions = [];

    if (name) {
      const project = this.originalFromProjects.find(
        p => p.projectName.trim().toLowerCase() === name.toLowerCase()
      );

      if (project) {
        this.fetchSitesForProject(project.id);
        this.fetchMaterialsForProjectAndSite(project.id, 0);
        this.fetchToProjects(project.id);
      }
    }
  }

  fetchSitesForProject(projectId: number): void {
    this.fromSitesLoading = true;
    this.materialTransferService.getSitesByProject(projectId).subscribe({
      next: (res) => {
        if (res?.success) {
          this.originalFromSites = res.result || [];
          this.fromSiteOptions = this.originalFromSites.map(s => ({ value: s.siteName.trim(), label: s.siteName.trim() }));
        } else {
          this.originalFromSites = [];
          this.fromSiteOptions = [];
        }
      },
      error: () => {
        this.originalFromSites = [];
        this.fromSiteOptions = [];
      },
      complete: () => {
        this.fromSitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }


  onVerify(): void {
    if (!this.updateId) {
      this.showAlert('Invalid request ID');
      return;
    }

    // ← ADD THESE VALIDATIONS
    const hasPendingMaterialInputs =
      !!(this.materialName && this.materialName.trim() !== '') ||
      !!(this.materialTransferQty && Number(this.materialTransferQty) > 0);

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('Verify not done without material');
      return;
    }

    this.invalidMaterialNames.clear();
    const invalidMaterials = this.materials.filter((m) => !(m.transferQty ?? 0) || (m.transferQty ?? 0) <= 0);
    if (invalidMaterials.length > 0) {
      invalidMaterials.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid transfer qty for all materials in the table');
      this.cdr.detectChanges();
      return;
    }
    // ← END ADD

    const formValue = this.materialTransferForm.getRawValue();

    const fromProject = this.originalFromProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.fromProjectName?.trim().toLowerCase()
    );

    const toProject = this.originalToProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.toProjectName?.trim().toLowerCase()
    );

    if (!fromProject || !toProject) {
      this.showAlert('Project information missing. Please refresh and try again.');
      return;
    }

    let fromSiteId = 0;
    if (formValue.fromSiteName) {
      const fromSite = this.originalFromSites.find(
        (s) => s.siteName.trim().toLowerCase() === formValue.fromSiteName?.trim().toLowerCase()
      );
      fromSiteId = fromSite?.id || 0;
    }

    const payload = {
      id: this.updateId,
      transferNo: formValue.requestNo || '',
      transferEntryDate: formValue.requestDate,
      fromProjectId: fromProject.id,
      fromSiteId: fromSiteId,
      toProjectId: toProject.id,
      preparedBy: 1,
      remarks: formValue.generalRemarks || '',

      // ← only update verify part
      verifyStatus: true,
      verifyBy: this.authService.getEmployeeId(),
      verifyDate: new Date().toISOString(),

      // ← keep original approve data unchanged
      approveStatus: this.originalApproveStatus,
      approvedBy: this.originalApprovedBy,
      approveDate: this.originalApproveDate,

      createdBy: this.authService.getEmployeeId(),
      createdDate: new Date().toISOString(),
      materialTransferRequestDets: this.materials.map(m => ({
        id: (m as any).originalId || 0,
        materialTransferRequestMasId: this.updateId,
        materialId: m.materialId,
        qty: m.transferQty || 0,
        trQty: this.materialsOriginalTrQty[m.materialId] ?? m.transferQty ?? 0,
        remarks: m.remarks || ''
      }))
    };

    this.materialTransferService.verifyMaterialTransferRequest(payload).subscribe({
      next: (response) => {
        if (response.success) {
          this.successModalService.show({
            message: response.message,
            ctaText: 'Go to Pending List',
            onCTA: () => this.router.navigate(['/tr-verification-pending']),
            autoRedirectUrl: '/tr-verification-pending',
            autoHideDuration: 3000
          });
        } else {
          this.showAlert(response.message || 'Verification failed. Please try again.');
        }
      },
      error: (error) => {
        console.error('Verify API error:', error);
        const msg = error?.error?.message || 'Failed to verify request. Please try again.';
        this.showAlert(msg);
      }
    });
  }

  // UPDATED: Duplicate detection with alert and auto-clear
  onMaterialNameChange(selectedName: string): void {
    const trimmedName = (selectedName || '').trim();
    const normalized = trimmedName.toLowerCase();

    // Check for duplicate FIRST
    const exists = this.materials.some(
      (m) => (m.materialName || '').trim().toLowerCase() === normalized
    );

    if (exists) {
      this.showAlert(`"${trimmedName}" is already added in the table.`);

      // Auto-clear the dropdown field
      this.materialName = '';
      this.clearMaterialFields();
      this.cdr.detectChanges();

      // Force clear again after Angular's change detection cycle
      setTimeout(() => {
        this.materialName = '';
        this.cdr.detectChanges();
      }, 0);

      return; // Stop execution
    }

    // Continue with normal flow if not duplicate
    this.clearMaterialFields();

    const selected = selectedName?.trim();
    if (!selected) return;

    const normalize = (str: string) => str?.trim().replace(/\s+/g, ' ').toLowerCase();
    const normalizedSelected = normalize(selected);

    const material = this.originalMaterials.find(m =>
      normalize(m.materialName) === normalizedSelected
    );

    if (!material || !material.materialId) {
      console.log('Not found:', selected, '| Available:', this.originalMaterials.map(m => m.materialName));
      this.showAlert('Selected material not found. Please try selecting again.');
      this.materialName = '';
      return;
    }

    this.currentMaterialId = material.materialId;
    this.materialName = material.materialName.trim();

    const formValue = this.materialTransferForm.getRawValue();
    const fromProject = this.originalFromProjects.find(
      p => p.projectName.trim().toLowerCase() === formValue.fromProjectName?.trim().toLowerCase()
    );

    if (!fromProject) {
      this.showAlert('Please select From Project first');
      this.materialName = '';
      return;
    }

    const siteId = formValue.fromSiteName
      ? this.originalFromSites.find(s => s.siteName.trim().toLowerCase() === formValue.fromSiteName.trim().toLowerCase())?.id || 0
      : 0;

    // Fetch unit
    if (this.currentMaterialId > 0) {
      this.materialTransferService.getScaleName(this.currentMaterialId).subscribe({
        next: (resp) => {
          this.materialUnit = resp?.success ? (resp.unitName || '-') : '-';
          this.cdr.detectChanges();
        },
        error: () => {
          this.materialUnit = '-';
          this.cdr.detectChanges();
        }
      });
    }

    // Fetch stock
    this.materialTransferService.getStockQuantity(fromProject.id, siteId, this.currentMaterialId).subscribe({
      next: (resp) => {
        this.materialStockQty = resp?.success ? String(resp.result.stockQty || 0) : '0';
        this.cdr.detectChanges();
      },
      error: () => {
        this.materialStockQty = '0';
        this.cdr.detectChanges();
      }
    });
  }


  sanitizeDecimalInput(event: Event): void {
    this.formHelper.sanitizeDecimalInput(event);
  }

  blockNonNumeric(event: KeyboardEvent): void {
    this.formHelper.blockNonNumeric(event);
  }


  onQtyFocus(): void {
    // Block focus if no material selected
    if (!this.materialName?.trim()) {
      this.showAlert('Please select a material first.');
      (document.activeElement as HTMLElement)?.blur();
      return;
    }

    const stockQty = parseFloat(this.materialStockQty || '0');
    if (stockQty <= 0) {
      this.showAlert('No stock available for this material. Cannot enter transfer quantity.');
      (document.activeElement as HTMLElement)?.blur();
      return;
    }

    this.displayQty = this.formHelper.onQtyFocus(this.displayQty);
  }


  onQtyInput(event: any): void {
    const input = event.target as HTMLInputElement;

    // Block if no material selected
    if (!this.materialName?.trim()) {
      input.value = '';
      this.displayQty = '';
      this.materialTransferQty = '';
      this.showAlert('Please select a material first.');
      return;
    }

    const stockQty = parseFloat(this.materialStockQty || '0');

    // Block if stock is zero or negative
    if (stockQty <= 0) {
      input.value = '';
      this.displayQty = '';
      this.materialTransferQty = '';
      this.showAlert('No stock available for this material. Cannot enter transfer quantity.');
      return;
    }

    let value = input.value;

    // Remove non-numeric except dot
    value = value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) value = parts[0] + '.' + parts[1].substring(0, 2);

    const num = parseFloat(value) || 0;

    if (!isNaN(num) && num > stockQty) {
      // Set to 0 instead of stockQty
      value = '';
      this.displayQty = '';
      this.materialTransferQty = '';
      this.qtyValidated = true;
      input.value = '';
      this.showAlert(
        `Transfer quantity cannot exceed stock quantity (${stockQty.toFixed(2)}). Value cleared.`
      );
      this.cdr.detectChanges();
      return;
    } else {
      this.qtyValidated = false;
    }

    this.displayQty = value;
    this.materialTransferQty = value;
    input.value = value;
  }


  onQtyBlur(): void {
    let val = this.displayQty.trim();

    if (!val || val === '' || val === '0' || val === '.') {
      this.displayQty = '';
      this.materialTransferQty = '';
      this.qtyValidated = false;
      return;
    }

    val = val.replace(/[^\d.]/g, '');
    const num = parseFloat(val);
    const stockQty = parseFloat(this.materialStockQty || '0');

    if (!isNaN(num) && num > 0) {
      if (!isNaN(stockQty) && stockQty > 0 && num > stockQty) {
        // Set to 0, not stockQty
        this.displayQty = '';
        this.materialTransferQty = '';
        this.qtyValidated = false;
        this.showAlert(
          `Transfer quantity (${num.toFixed(2)}) cannot exceed stock quantity (${stockQty.toFixed(2)}). Value cleared.`
        );
      } else {
        this.displayQty = num.toFixed(2);
        this.materialTransferQty = num.toFixed(2);
        this.qtyValidated = false;
      }
    } else {
      this.displayQty = '';
      this.materialTransferQty = '';
      this.qtyValidated = false;
    }
  }


  addMaterialToTable(): void {
    // 1. Material selection check
    if (!this.materialName?.trim()) {
      this.showAlert('Please select a material.');
      return;
    }

    // 2. Transfer quantity check
    if (!this.materialTransferQty || Number(this.materialTransferQty) <= 0) {
      this.showAlert('Please enter a valid transfer quantity greater than 0.');
      this.qtyValidated = true;
      this.cdr.detectChanges();
      return;
    }

    const enteredQty = this.formHelper.parseDecimal(this.materialTransferQty);
    const stockQty = this.formHelper.parseDecimal(this.materialStockQty || '0');

    // 3. Exceeds stock?
    if (enteredQty > stockQty) {
      this.showAlert(
        `Transfer quantity (${enteredQty.toFixed(2)}) cannot exceed stock quantity (${stockQty.toFixed(2)}).`
      );
      this.qtyValidated = true;
      this.cdr.detectChanges();
      return;
    }

    // 4. Check for duplicate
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

    // 5. All good → Add to table
    const newItem: MaterialTransferItem = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.formHelper.cleanString(this.materialName),
      unit: this.materialUnit || '',
      scaleId: this.currentScaleId,
      stockQty: stockQty,
      transferQty: enteredQty,
      remarks: this.materialRemarks || '',
    };

    this.materials = [...this.materials, newItem];
    this.materialsWithOriginalQty[newItem.materialId] = enteredQty;
    this.invalidMaterialNames.delete(newItem.materialName);
    delete this.liveTableQtyErrors[newItem.materialName];
    this.reindexMaterials();
    this.materialsPaginationService.updateTotalItems(this.materials.length);

    // 6. Clear fields
    this.clearMaterialFields();
    this.qtyValidated = false;
    this.cdr.detectChanges();
  }

  removeMaterial(index: number): void {
    this.removeMaterialByIndex(index);
  }

  private reindexMaterials(): void {
    this.materials = this.materials.map((item, i) => ({ ...item, sno: i + 1 }));
  }

  clearMaterialFields(): void {
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.materialTransferQty = '';
    this.displayQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentScaleId = 0;
    this.qtyValidated = false;
  }

  isInvalidMaterial(name: string): boolean {
    return this.invalidMaterialNames.has(name);
  }

  onTableQtyChange(name: string): void {
    this.invalidMaterialNames.delete(name);
    delete this.liveTableQtyErrors[name];
  }

  autoExpandTextarea(event: any): void {
    this.formHelper.autoExpandTextarea(event, 100);
  }


  onSave(): void {
    this.materialTransferForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.materialTransferForm.invalid) {
      this.showFieldValidationErrors();
      return;
    }

    const hasPendingMaterialInputs =
      !!(this.materialName && this.materialName.trim() !== '') ||
      !!(this.materialTransferQty && Number(this.materialTransferQty) > 0);

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('Save not done without material');
      return;
    }

    // Validate materials using validator service
    const tempMaterialTransfer = {
      materials: this.materials,
    } as any;

    const validation =
      this.materialTransferValidator.validateMaterialTransfer(tempMaterialTransfer);

    if (!validation.isValid) {
      console.log('Validation failed:', validation.errors);
      this.showValidationErrors(validation);
      return;
    }

    // Check stock qty violations
    const qtyExceedingStock = this.materials.filter(
      (m) => (m.transferQty ?? 0) > (m.stockQty ?? 0)
    );

    if (qtyExceedingStock.length > 0) {
      qtyExceedingStock.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.navigateToFirstInvalidMaterial();
      this.showAlert('Some materials have transfer quantity exceeding their stock quantity');
      this.cdr.detectChanges();
      return;
    }

    const formValue = this.materialTransferForm.getRawValue();

    const fromProject = this.originalFromProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.fromProjectName?.trim().toLowerCase()
    );
    const toProject = this.originalToProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.toProjectName?.trim().toLowerCase()
    );

    if (!fromProject || !toProject) {
      this.showAlert(
        !fromProject ? 'Invalid From Project selected' : 'Invalid To Project selected'
      );
      this.scrollToTop();
      return;
    }

    let fromSiteId = 0;
    if (formValue.fromSiteName) {
      const fromSite = this.originalFromSites.find(
        (s) => s.siteName.trim().toLowerCase() === formValue.fromSiteName?.trim().toLowerCase()
      );
      fromSiteId = fromSite?.id || 0;
    }

    const payload = this.buildSavePayload(fromProject.id, toProject.id, fromSiteId, formValue);

    this.materialTransferService.createMaterialTransferRequest(payload).subscribe({
      next: (response) => {

        if (response.success) {
          this.invalidMaterialNames.clear();
          this.liveTableQtyErrors = {};
          this.ngZone.run(() => {
            this.successModalService.show({
              // title: 'Material Transfer Request Saved Successfully!',
              // message: 'Your material transfer request has been saved.',
              message: response.message,
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/material-transfer-request-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/material-transfer-request-list',
            });
          });
        } else {
          const errorMsg = response.message;
          this.showAlert(errorMsg);
        }
      },
      error: (error) => {
        const errorMsg = error?.error?.message || 'Failed to save material transfer request';
        this.showAlert(errorMsg);
      },
    });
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

    this.scrollToTop();
  }


  private navigateToFirstInvalidMaterial(): void {
    if (this.invalidMaterialNames.size === 0) return;

    const firstInvalidIndex = this.materials.findIndex((m) =>
      this.invalidMaterialNames.has(m.materialName)
    );

    if (firstInvalidIndex === -1) return;

    this.scrollToTable();
    this.cdr.detectChanges();
  }

  private scrollToTable(): void {
    this.formHelper.scrollToTable();
  }

  private scrollToInvalidField(fieldName: string): void {
    setTimeout(() => {
      const element = document.querySelector(`[formControlName="${fieldName}"]`) as HTMLElement;

      if (element) {
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
        element.focus();
      } else {
        const labelElement = document.querySelector(`label[for="${fieldName}"], app-form-input[formControlName="${fieldName}"]`) as HTMLElement;
        if (labelElement) {
          labelElement.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
        } else {
          this.scrollToTop();
        }
      }
    }, 100);
  }

  private showFieldValidationErrors(): void {
    const controls = this.materialTransferForm.controls;

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    let firstInvalidField: string | null = null;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);

        if (!firstInvalidField) {
          firstInvalidField = key;
        }
      }
    });

    if (firstInvalidField) {
      this.scrollToInvalidField(firstInvalidField);
    } else {
      this.scrollToTop();
    }

    this.cdr.detectChanges();

    setTimeout(() => {
      this.fieldValidationErrors = {};
      this.validationErrors = {};
      this.cdr.detectChanges();
    }, 5000);
  }

  clearFieldError(fieldName: string): void {
    this.formHelper.clearFieldError(fieldName, this.fieldValidationErrors, this.validationErrors);
  }

  onCancel(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    if (this.isVerifyMode) {
      this.router.navigate(['/tr-verification-pending']);
    } else if (this.isApprovalMode) {
      const approvalBack = this.fromPage === 'mtr-approval-pending' ? '/mtr-approval-pending' : '/mtr-tobe-approval-pending';
      this.router.navigate([approvalBack]);
    } else {
      this.router.navigate(['/material-transfer-request-list']);
    }
  }

  clearForm(): void {
    this.generateNextRequestNo();
    this.materialTransferForm.patchValue({
      fromProjectName: '',
      toProjectName: '',
      requestDate: this.formHelper.getCurrentDate(),
      generalRemarks: '',
      createdBy: this.authService.getEmployeeName() || '',
    });

    this.materialTransferForm.markAsPristine();
    this.materialTransferForm.markAsUntouched();
    this.materialTransferForm.updateValueAndValidity();

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.clearMaterialFields();
    this.materials = [];
    this.invalidMaterialNames.clear();
    this.liveTableQtyErrors = {};
    this.materialOptions = [];

    this.scrollToTop();
    this.cdr.detectChanges();
  }


  private fetchMaterialTransferById(id: number): void {
    this.materialTransferService.getMaterialTransferById(id).subscribe({
      next: (response) => {
        if (!response?.success || !response.result) {
          this.showAlert('Failed to load transfer request.');
          return;
        }

        const master = response.result;
        this.updateId = master.id;

        // ← store original verify/approve data
        this.originalVerifyStatus = master.verifyStatus ?? false;
        this.originalVerifyBy = master.verifyBy ?? 0;
        this.originalVerifyDate = master.verifyDate ?? null;
        this.originalApproveStatus = master.approveStatus ?? false;
        this.originalApprovedBy = master.approvedBy ?? 0;
        this.originalApproveDate = master.approveDate ?? null;

        const fromProject = this.originalFromProjects.find(p => p.id === master.fromProjectId);
        if (!fromProject) {
          this.showAlert('From Project not found in your allocated projects. Cannot load details.');
          return;
        }

        this.materialTransferForm.patchValue({
          requestNo: master.transferNo?.trim() || '',
          requestDate: master.transferEntryDate || this.formHelper.getCurrentDate(),
          fromProjectName: fromProject.projectName?.trim() || '',
          toProjectName: '',
          fromSiteName: '',
          generalRemarks: master.remarks || '',
          createdName: master.createdName || '',
        });

        const siteId = master.fromSiteId || 0;

        // Step: Load To Projects → patch toProjectName after loaded
        this.toProjectsLoading = true;
        this.materialTransferService.getToProjectsByFromProject(fromProject.id).subscribe({
          next: (toRes) => {
            if (toRes?.success && toRes.result) {
              this.originalToProjects = toRes.result;
              this.toProjectOptions = toRes.result.map((p: any) => ({
                value: p.projectName.trim(),
                label: p.projectName.trim()
              }));

              const toProject = toRes.result.find((p: any) => p.id === master.toProjectId);
              if (toProject) {
                this.materialTransferForm.patchValue({
                  toProjectName: toProject.projectName?.trim() || ''
                });
              }
            }
          },
          error: () => { this.toProjectsLoading = false; },
          complete: () => {
            this.toProjectsLoading = false;
            this.cdr.detectChanges();
          }
        });

        // Step: Load Sites → patch fromSiteName after loaded
        if (siteId > 0) {
          this.fromSitesLoading = true;
          this.materialTransferService.getSitesByProject(fromProject.id).subscribe({
            next: (siteRes) => {
              if (siteRes?.success && siteRes.result) {
                this.originalFromSites = siteRes.result;
                this.fromSiteOptions = siteRes.result.map((s: any) => ({
                  value: s.siteName.trim(),
                  label: s.siteName.trim()
                }));
                const site = siteRes.result.find((s: any) => s.id === siteId);
                if (site) {
                  this.materialTransferForm.patchValue({
                    fromSiteName: site.siteName.trim()
                  });
                }
              }
            },
            error: () => { this.fromSitesLoading = false; },
            complete: () => {
              this.fromSitesLoading = false;
              this.cdr.detectChanges();
            }
          });
        }

        this.materials = master.materialTransferRequestDets.map((det: any, idx: number) => {
          console.log('Material Det:', det);
          const trQty = Number(det.trQty ?? 0);
          const qty = Number(det.qty ?? 0);

          this.materialsOriginalTrQty[det.materialId] = trQty;
          this.materialsWithOriginalQty[det.materialId] = trQty;

          const displayTransferQty = this.isApprovalMode ? qty : trQty;

          return {
            sno: idx + 1,
            materialId: det.materialId,
            materialName: 'Loading...',
            unit: det.scaleName || '',
            stockQty: det.stockQty ?? 0,
            transferQty: displayTransferQty,
            remarks: det.remarks || '',
            originalId: det.id,
          };
        });

        this.reindexMaterials();
        this.materialsPaginationService.updateTotalItems(this.materials.length);
        this.cdr.detectChanges();

        // Step: Load material names + units + stock
        this.materialTransferService.getProjectByProjectIdSiteId(fromProject.id, siteId).subscribe({
          next: (matRes) => {
            if (matRes?.success && matRes.result?.length) {
              this.originalMaterials = matRes.result;
              this.materialOptions = matRes.result.map((m: any) => ({
                value: m.materialName?.trim() || '',
                label: m.materialName?.trim() || '',
              }));

              this.materials = this.materials.map(item => {
                const found = matRes.result.find((m: any) => m.materialId === item.materialId);
                return {
                  ...item,
                  materialName: found?.materialName?.trim() || `Material ID ${item.materialId}`,
                };
              });
            } else {
              this.materials = this.materials.map(m => ({
                ...m,
                materialName: `ID ${m.materialId} (no materials loaded)`
              }));
            }
            this.cdr.detectChanges();
          },
          error: () => {
            this.materials = this.materials.map(m => ({
              ...m,
              materialName: `ID ${m.materialId} (load failed)`
            }));
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => {
        console.error('GetById failed:', err);
        this.showAlert('Failed to load transfer request details.');
      }
    });
  }

  private loadUnitsAndStockForAllMaterials(projectId: number, siteId: number): void {
    this.materials.forEach((mat) => {
      const mid = mat.materialId;
      if (!mid || mid <= 0) return;

      this.entryPartApiServices.getStockQuantity(projectId, siteId, mid).subscribe({
        next: (response) => {

          console.log("Here Data :", response);
          if (response?.success) {
            const target = this.materials.find(m => m.materialId === mid);
            if (target) {
              target.stockQty = Number(response.result.stockQty ?? 0);
              target.unit = response.result.scaleName;
              this.cdr.detectChanges();
            }
          }
        },
        error: () => {
          const target = this.materials.find(m => m.materialId === mid);
          if (target) target.stockQty = 0;
          this.cdr.detectChanges();
        }
      });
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
  handleRedirect(): void {
    this.router.navigate(['/material-transfer-request-list']);
  }

  private buildSavePayload(fromProjectId: number, toProjectId: number, fromSiteId: number, formValue: any): MaterialTransferPayload {
    const currentDateTime = new Date().toISOString();
    const requestDate = formValue.requestDate || this.formHelper.getCurrentDate();

    return {
      id: 0,
      transferNo: formValue.requestNo,
      transferEntryDate: requestDate,
      fromProjectId: fromProjectId,
      fromSiteId: fromSiteId,
      toProjectId: toProjectId,
      preparedBy: 1,
      remarks: formValue.generalRemarks || '',
      verifyStatus: false,
      verifyBy: 0,
      verifyDate: currentDateTime,
      approveStatus: false,
      approvedBy: 0,
      approveDate: currentDateTime,
      createdBy: this.authService.getEmployeeId(),
      createdDate: currentDateTime,
      materialTransferRequestDets: this.materials.map((m) => ({
        id: 0,
        materialTransferRequestMasId: 0,
        materialId: m.materialId || 0,
        qty: m.transferQty || 0,
        trQty: m.transferQty || 0,
        remarks: m.remarks || '',
      })),
    };
  }

  private buildUpdatePayload(fromProjectId: number, toProjectId: number, fromSiteId: number, formValue: any): MaterialTransferPayload {
    const currentDateTime = new Date().toISOString();
    const requestDate = formValue.requestDate || this.formHelper.getCurrentDate();

    return {
      id: this.updateId || 0,
      transferNo: formValue.requestNo,
      transferEntryDate: requestDate,
      fromProjectId: fromProjectId,
      fromSiteId: fromSiteId,
      toProjectId: toProjectId,
      preparedBy: 1,
      remarks: formValue.generalRemarks || '',
      verifyStatus: false,
      verifyBy: 0,
      verifyDate: currentDateTime,
      approveStatus: false,
      approvedBy: 0,
      approveDate: currentDateTime,
      createdBy: this.authService.getEmployeeId(),
      createdDate: currentDateTime,
      materialTransferRequestDets: this.materials.map((m) => ({
        id: (m as any).originalId || 0,
        materialTransferRequestMasId: this.updateId || 0,
        materialId: m.materialId || 0,
        qty: m.transferQty || 0,
        trQty: m.transferQty || 0,
        remarks: m.remarks || '',
      })),
    };
  }

  onUpdate(): void {
    if (!this.isEditMode || !this.updateId) {
      return;
    }

    this.materialTransferForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.materialTransferForm.invalid) {
      this.showFieldValidationErrors();
      return;
    }

    const hasPendingMaterialInputs =
      !!(this.materialName && this.materialName.trim() !== '') ||
      !!(this.materialTransferQty && Number(this.materialTransferQty) > 0);

    if (hasPendingMaterialInputs) {
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('Update not done without material');
      return;
    }

    this.invalidMaterialNames.clear();
    const invalidMaterials = this.materials.filter((m) => !(m.transferQty ?? 0) || (m.transferQty ?? 0) <= 0);

    if (invalidMaterials.length > 0) {
      invalidMaterials.forEach((m) => this.invalidMaterialNames.add(m.materialName));
      this.showAlert('Please enter valid transfer qty for all materials in the table');
      this.cdr.detectChanges();
      return;
    }

    const formValue = this.materialTransferForm.getRawValue();

    const fromProject = this.originalFromProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.fromProjectName?.trim().toLowerCase()
    );

    const toProject = this.originalToProjects.find(
      (p) => p.projectName.trim().toLowerCase() === formValue.toProjectName?.trim().toLowerCase()
    );

    if (!fromProject || !toProject) {
      this.showAlert(!fromProject ? 'Invalid From Project selected' : 'Invalid To Project selected');
      this.scrollToTop();
      return;
    }

    let fromSiteId = 0;
    if (formValue.fromSiteName) {
      const fromSite = this.originalFromSites.find(
        (s) => s.siteName.trim().toLowerCase() === formValue.fromSiteName?.trim().toLowerCase()
      );
      fromSiteId = fromSite?.id || 0;
    }

    const payload = this.buildUpdatePayload(fromProject.id, toProject.id, fromSiteId, formValue);

    this.materialTransferService.updateMaterialTransferRequest(payload).subscribe({
      next: (response) => {
        this.invalidMaterialNames.clear();
        this.liveTableQtyErrors = {};

        this.ngZone.run(() => {
          this.successModalService.show({
            // title: 'Material Transfer Request Updated Successfully!',
            // message: 'Your changes have been saved.',
            message: response.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/material-transfer-request-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/material-transfer-request-list',
          });
        });
      },
      error: (error) => {
        console.error('Update error:', error);
        const errorMsg = error?.error?.message || 'Failed to update material transfer request';
        this.showAlert(errorMsg);
      },
    });
  }
}

