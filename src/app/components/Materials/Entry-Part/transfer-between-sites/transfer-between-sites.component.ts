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
  MaterialData,
  TransferMaterial,
} from './transfer-between-sites.interfaces';
import { TransferBetweenSitesService } from './transfer-between-sites.service';
import {
  TransferBetweenSitesValidatorService,
  ValidationResult,
} from '../../../../services/validation/transfer-between-sites.validator.service';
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
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';

@Component({
  selector: 'app-transfer-between-sites',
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

  templateUrl: './transfer-between-sites.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class TransferBetweenSitesComponent implements OnInit, OnDestroy {
  @ViewChild('dateInput', { static: false }) dateInput?: ElementRef<HTMLInputElement>;

  // Icons
  icons = { trash: faTrashAlt };
  private validationTimeout: any = null;
  // Add this property
  showBalQty: boolean = true;
  private expandedMaterials = new Set<any>();
  
  // Form
  transferForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // State
  isEditMode: boolean = false;
  isFromStoreTransferPending: boolean = false;
  private storeTransferReqOrdMasId: number = 0;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();
  invalidMaterialNames: Set<string> = new Set();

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
  toSiteOptions: SelectOption[] = [];
  originalToSites: SiteData[] = [];

  // Dropdown Data - SubContractors
  subContractorOptions: SelectOption[] = [];
  originalSubContractors: any[] = []; // Update type if possible
  subContractorsLoading: boolean = false;

  toSitesLoading: boolean = false;

  // Dropdown Data - Materials
  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  // Material Entry Fields (not in form)
  materialName: string = '';
  materialUnit: string = '';
  materialStockQty: string = '';
  qty: string = '';
  balQty: string = '';
  stockQtyValidated: boolean = false;
  qtyValidated: boolean = false;

  // Materials Table
  materials: TransferMaterial[] = [];

  // Display values for focus/blur
  displayStockQty: string = '';
  displayRateQty: string = '';
  paginatedMaterials: TransferMaterial[] = [];

  constructor(
    private fb: FormBuilder,
    private transferService: TransferBetweenSitesService,
    private transferValidator: TransferBetweenSitesValidatorService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private paginationService: PaginationService,
    private authService: AuthService,
    private balQtyVisibility: BalQtyVisibilityService,
  ) { }

  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  ngOnInit(): void {
    this.balQtyVisibility.getShowBalQty().subscribe((visible) => {
      this.showBalQty = visible;
      this.cdr.detectChanges();
    });
    this.initializeForm();
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode) {
        this.scrollToTop();
        this.fetchProjectsThenTransfer(Number(id));
      } else {
        this.generateNextTransferNo();
        setTimeout(() => {
          this.paginationService.initialize(0, 5);
          this.paginatedMaterials = [];
        });

        const reqOrdMasId = params['reqOrdMasId'];
        if (reqOrdMasId && params['isStoreTransfer'] === 'true') {
          this.isFromStoreTransferPending = true;
          this.containerConfig = { ...this.containerConfig, showRightButton: false };
          const waitAndPrefillById = () => {
            if (this.originalProjects.length > 0) {
              this.loadStoreTransferPendingById(Number(reqOrdMasId));
            } else {
              setTimeout(waitAndPrefillById, 100);
            }
          };
          waitAndPrefillById();
        } else {
          this.isFromStoreTransferPending = false;
          this.storeTransferReqOrdMasId = 0;
          this.containerConfig = { ...this.containerConfig, showRightButton: true };
        }
      }
    });
    if (!this.isEditMode) {
      this.fetchProjects();
    }
  }

  private prefillFromStoreTransferPending(state: any): void {
    this.isFromStoreTransferPending = true;
    const matchedProject = this.originalProjects.find(
      (p: any) =>
        p.id === state.projectID ||
        (p.projectName || '').trim().toLowerCase() ===
        (state.projectName || '').trim().toLowerCase(),
    );

    if (!matchedProject) return;

    this.transferForm.patchValue({
      projectName: matchedProject.projectName.trim(),
      transferType: 'Transfer',
    });
    this.transferForm.get('transferType')?.disable();

    // Load from-sites for the project using store-transfer API
    const toSiteId = state.toSiteId || 0;
    this.transferService.getStoreTransferSites(matchedProject.id, toSiteId).subscribe({
      next: (siteRes: any) => {
        if (siteRes?.success && siteRes.result) {
          this.originalSites = siteRes.result;
          this.siteOptions = siteRes.result.map((s: any) => ({
            value: s.siteName.trim(),
            label: s.siteName.trim(),
          }));
        }

        // Pre-fill toSiteName from state and disable the field
        const toSiteNameVal = (state.toSiteName || '').trim();
        this.originalToSites = [{ id: toSiteId, siteName: toSiteNameVal } as SiteData];
        this.toSiteOptions = [{ value: toSiteNameVal, label: toSiteNameVal }];
        this.transferForm.patchValue({ toSiteName: toSiteNameVal });
        this.transferForm.get('toSiteName')?.disable();

        this.materials = (state.materials || []).map((m: any, index: number) => ({
          sno: index + 1,
          materialId: m.materialId || 0,
          materialName: m.materialName || '',
          materialUnit: m.unit || '',
          materialUnitId: m.scaleId || 0,
          materialStockQty: m.materialStockQty || 0,
          qty: m.qty || 0,
          balQty: m.balQty || 0,
          rate: 0,
          displayQty: (m.qty || 0).toFixed(2),
          reqOrdDetId: m.reqOrdDetId || 0,
        }));

        this.updatePagination();
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('prefillFromStoreTransferPending sites error:', err),
    });
  }

  private loadStoreTransferPendingById(reqOrdMasId: number): void {
    this.storeTransferReqOrdMasId = reqOrdMasId;
    this.transferService.getReqordDetailsById(reqOrdMasId).subscribe({
      next: (res) => {
        if (!res?.success || !res.result) return;
        const d = res.result;
        this.storeTransferReqOrdMasId = d.ReqMasid || reqOrdMasId;
        const items: any[] = d.mReqDetList || [];
        const materials = items.map((item: any) => ({
          materialId: item.materialid || 0,
          materialName: item.MaterialName || '',
          unit: item.Scalename || '',
          scaleId: 0,
          materialStockQty: Number(item.stockQty) || 0,
          qty: Number(item.qty) || 0,
          balQty: Number(item.balqty) || 0,
          remarks: '',
          reqOrdDetId: item.Reqdetid || 0,
        }));
        this.prefillFromStoreTransferPending({
          fromStoreTransferPending: true,
          reqOrdMasId: d.ReqMasid || reqOrdMasId,
          projectName: d.ProjectName || '',
          toSiteName: d.ToSiteName || '',
          toSiteId: d.ToSiteId || 0,
          projectID: d.ProjectId || 0,
          materials,
        });
      },
      error: (err) => console.error('loadStoreTransferPendingById error:', err),
    });
  }

  private fetchProjectsThenTransfer(id: number): void {
    this.projectsLoading = true;
    this.transferService.getProjectsList(1, 'A').subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));

          this.fetchTransferById(id);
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

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Transfer Between Sites',
    redirectURL: '/transfer-between-sites-list',
    rightButtonText: 'List',
    skipValidation: true,
  };

  onTableStockQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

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

  onTableQtyFocus(event: any, item: TransferMaterial): void {
    if (item.displayQty === '0.00' || item.displayQty === '0') {
      item.displayQty = '';
    }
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

  onTableQtyInput(item: TransferMaterial): void {
    const val = item.displayQty || '';
    const bal = item.balQty || 0;
    const stock = item.materialStockQty || 0;

    this.invalidMaterialNames.clear();

    if (val && val !== '') {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (stock > 0 && num > stock) {
          this.showAlert('Transfer Qty cannot be greater than Stock Qty');
          item.qty = stock;
          item.displayQty = stock.toFixed(2);
        } else if (!this.isFromStoreTransferPending && num > bal && bal > 0) {
          this.showAlert('Qty cannot be greater than Bal Qty');
          item.qty = bal;
          item.displayQty = bal.toFixed(2);
        } else {
          item.qty = num;
        }
      }
    } else {
      item.qty = 0;
    }
  }

  onTableQtyBlur(event: any, item: TransferMaterial): void {
    let val = (item.displayQty || '').trim();
    const bal = item.balQty || 0;
    const stock = item.materialStockQty || 0;

    if (!val || val === '') {
      item.qty = 0;
      item.displayQty = '0.00';
    } else {
      let num = parseFloat(val);
      if (isNaN(num)) num = 0;

      if (stock > 0 && num > stock) {
        this.showAlert('Transfer Qty cannot be greater than Stock Qty');
        num = stock;
      } else if (!this.isFromStoreTransferPending && num > bal && bal > 0) {
        this.showAlert('Qty cannot be greater than Bal Qty');
        num = bal;
      }

      item.qty = num;
      item.displayQty = num.toFixed(2);
    }
  }

  initializeForm(): void {
    this.transferForm = this.fb.group({
      transferNo: [''],
      projectName: ['', Validators.required],
      fromSiteName: ['', Validators.required],
      toSiteName: ['', Validators.required],
      subContractorName: [''],
      transferType: ['TransferAndUsage', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    this.transferForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('projectName');
      this.onProjectChange(value);
    });

    this.transferForm.get('fromSiteName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('fromSiteName');
      this.onFromSiteChange(value);
    });

    this.transferForm.get('toSiteName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('toSiteName');
    });

    this.transferForm.get('subContractorName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('subContractorName');
    });

    this.transferForm.get('date')?.valueChanges.subscribe((value) => {
      this.clearFieldError('date');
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
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.transferForm.get(fieldName);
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

  generateNextTransferNo(): void {
    this.transferService.generateNextTransferNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.transferForm.patchValue({
              transferNo: response.entryAutoNo,
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => console.error('Error generating transfer number:', error),
    });
  }

  // Fetch Projects
  fetchProjects(): void {
    this.projectsLoading = true;
    this.transferService.getProjectsList(1, 'A').subscribe({
      next: (response) => {
        if (response) {
          console.log('Projects fetched:', response.result);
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
    this.transferService.getSitesByProject(projectId).subscribe({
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

  fetchToSites(projectId: number, fromSiteId: number): void {
    this.toSitesLoading = true;
    this.transferService.getToSitesByFromSite(projectId, fromSiteId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalToSites = response.result.map((s: any) => ({
            ...s,
            siteName: s.siteName.trim(), // ← trim here so originalToSites matches form value
          }));
          this.toSiteOptions = this.originalToSites.map((s) => ({
            value: s.siteName,
            label: s.siteName,
          }));
        } else {
          this.originalToSites = [];
          this.toSiteOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching to sites:', error);
        this.originalToSites = [];
        this.toSiteOptions = [];
      },
      complete: () => {
        this.toSitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubContractors(projectId: number): void {
    this.subContractorsLoading = true;
    this.transferService.getSubContractors(projectId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalSubContractors = response.result;
          this.subContractorOptions = this.originalSubContractors.map((s: any) => ({
            value: s.subcontractorName || s.subcontractName || s.name,
            label: s.subcontractorName || s.subcontractName || s.name,
          }));
        } else {
          this.originalSubContractors = [];
          this.subContractorOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching subcontractors:', error);
        this.originalSubContractors = [];
        this.subContractorOptions = [];
      },
      complete: () => {
        this.subContractorsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // -------------------------------------------------------------------------
  // Project & Site & SubContractor
  // -------------------------------------------------------------------------
  onProjectChange(projectName: string): void {
    const selectedProject = this.originalProjects.find((p) => p.projectName === projectName);

    this.sitesLoading = true;
    this.toSitesLoading = true;
    this.subContractorsLoading = true;

    // Reset dependent fields
    this.transferForm.patchValue({
      fromSiteName: '',
      ...(this.isFromStoreTransferPending ? {} : { toSiteName: '' }),
      subContractorName: '',
    });

    this.siteOptions = [];
    if (!this.isFromStoreTransferPending) this.toSiteOptions = [];
    this.subContractorOptions = [];

    // Clear materials table and input fields when project changes (skip in store-transfer mode)
    if (!this.isFromStoreTransferPending) {
      this.materials = [];
      this.paginatedMaterials = [];
      this.invalidMaterialNames.clear();
      this.clearMaterialFields();
      this.updatePagination();
    }

    if (selectedProject) {
      if (this.isFromStoreTransferPending) {
        const toSiteIdForFromSites = this.originalToSites[0]?.id || 0;
        if (!toSiteIdForFromSites) {
          // toSiteId not ready yet — prefillFromStoreTransferPending will load from-sites
          this.sitesLoading = false;
        } else {
          this.sitesLoading = true;
          this.transferService
            .getStoreTransferSites(selectedProject.id, toSiteIdForFromSites)
            .subscribe({
              next: (response) => {
                if (response?.success && response.result) {
                  this.originalSites = response.result;
                  this.siteOptions = response.result.map((s) => ({
                    value: s.siteName.trim(),
                    label: s.siteName.trim(),
                  }));
                } else {
                  this.originalSites = [];
                  this.siteOptions = [];
                }
              },
              error: () => {
                this.originalSites = [];
                this.siteOptions = [];
              },
              complete: () => {
                this.sitesLoading = false;
                this.cdr.detectChanges();
              },
            });
        }
      } else {
        this.fetchSites(selectedProject.id);
      }
      this.fetchSubContractors(selectedProject.id);
    } else {
      // Reset if invalid project
      this.sitesLoading = false;
      this.toSitesLoading = false;
      this.subContractorsLoading = false;
      this.siteOptions = [];
      this.toSiteOptions = [];
      this.subContractorOptions = [];

      this.transferForm.patchValue({
        fromSiteName: '',
        ...(this.isFromStoreTransferPending ? {} : { toSiteName: '' }),
        subContractorName: '',
      });
    }
  }

  onFromSiteChange(siteName: string): void {
    const projectName = this.transferForm.get('projectName')?.value;

    const project = this.originalProjects.find((p) => p.projectName === projectName);

    const site = this.originalSites.find((s) => s.siteName === siteName);

    if (this.isFromStoreTransferPending && !siteName) {
      this.materials = [];
      this.paginatedMaterials = [];
      this.updatePagination();
      this.cdr.detectChanges();
      return;
    }

    if (!this.isFromStoreTransferPending) {
      // Clear materials table and input fields when from site changes
      this.materials = [];
      this.paginatedMaterials = [];
      this.invalidMaterialNames.clear();
      this.clearMaterialFields();
      this.updatePagination();
    }

    if (project && site) {
      if (!this.isFromStoreTransferPending) {
        this.fetchToSites(project.id, site.id);
        this.fetchMaterialsByProjectAndSite(project.id, site.id);
      } else {
        this.updateStockQtyFromFromSite(site.id);
      }
    } else {
      this.materialOptions = [];
      this.originalMaterials = [];
      if (!this.isFromStoreTransferPending) {
        this.toSiteOptions = [];
        this.transferForm.patchValue({ toSiteName: '' });
      }
    }
  }

  private updateStockQtyFromFromSite(fromSiteId: number): void {
    if (!this.storeTransferReqOrdMasId) return;
    this.transferService
      .getReqordDetailsByIdAndFromSite(this.storeTransferReqOrdMasId, fromSiteId)
      .subscribe({
        next: (res) => {
          if (!res?.success || !res.result) return;
          const items: any[] = res.result.mReqDetList || [];
          this.materials = items.map((item: any, index: number) => ({
            sno: index + 1,
            materialId: item.materialid || 0,
            materialName: item.MaterialName || '',
            materialUnit: item.Scalename || '',
            materialUnitId: 0,
            materialStockQty: Number(item.stockQty) || 0,
            qty: Number(item.qty) || 0,
            balQty: Number(item.balqty) || 0,
            rate: 0,
            displayQty: (Number(item.qty) || 0).toFixed(2),
            reqOrdDetId: item.Reqdetid || 0,
          }));
          this.updatePagination();
          this.cdr.detectChanges();
        },
        error: (err) => console.error('updateStockQtyFromFromSite error:', err),
      });
  }

  // New method to fetch materials by project and site
  fetchMaterialsByProjectAndSite(projectId: number, siteId: number): void {
    this.materialsLoading = true;

    this.transferService.getMaterialsByProjectAndSite(projectId, siteId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterials = response.result;
          this.materialOptions = response.result.map((material: any) => ({
            value: material.materialName,
            label: material.materialName,
          }));
        } else {
          this.originalMaterials = [];
          this.materialOptions = [];
        }
      },
      error: (error) => {
        console.error('Error fetching materials:', error);
        this.originalMaterials = [];
        this.materialOptions = [];
      },
      complete: () => {
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onMaterialNameChange(selectedMaterialName: string): void {
    // Clear qty validation when material changes
    this.qtyValidated = false;

    if (this.transferValidator.isMaterialDuplicate(selectedMaterialName, this.materials)) {
      this.showAlert('Material Already Exists');
      setTimeout(() => {
        this.materialName = '';
        this.cdr.detectChanges();
      });
      return;
    }

    this.materialUnit = '';
    this.materialStockQty = '';
    this.qty = '';
    this.displayStockQty = '';
    this.displayRateQty = '';
    this.balQty = '0.00'; // ← always reset to 0.00 upfront
    this.currentMaterialId = 0;

    const name = selectedMaterialName?.trim();
    if (!name) return;

    const material = this.originalMaterials.find((m) => m.materialName.trim() === name);
    if (!material) return;

    this.currentMaterialId = material.id;

    // Fetch Unit
    this.transferService.getScaleName(material.id).subscribe({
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

    const projectName = this.transferForm.get('projectName')?.value;
    const fromSiteName = this.transferForm.get('fromSiteName')?.value;
    const toSiteName = this.transferForm.get('toSiteName')?.value;

    const project = this.originalProjects.find((p) => p.projectName === projectName);
    const fromSite = this.originalSites.find((s) => s.siteName === fromSiteName);
    const toSite = this.originalToSites.find((s) => s.siteName === toSiteName?.trim());

    console.log('from site :', fromSite);
    console.log('to site :', toSite);

    if (project && fromSite) {
      // Fetch stockQty using fromSiteId (isBalqty = false)
      this.transferService
        .getStockAndBalQty(project.id, material.id, fromSite.id, undefined, false)
        .subscribe({
          next: (res) => {
            this.ngZone.run(() => {
              if (res?.success && res.result) {
                const stk = res.result.stockQty || 0;
                this.materialStockQty = stk.toString();
                this.displayStockQty = stk.toFixed(2);
                if (!this.materialUnit && res.result.scaleName) {
                  this.materialUnit = res.result.scaleName.trim();
                }
              } else {
                this.materialStockQty = '0';
                this.displayStockQty = '0.00';
              }
              this.cdr.detectChanges();
            });
          },
          error: (err) => {
            console.error('StockQty fetch error', err);
            this.materialStockQty = '0';
            this.displayStockQty = '0.00';
          },
        });

      // Fetch balQty using toSiteId (isBalqty = true)
      if (toSite) {
        this.transferService
          .getStockAndBalQty(project.id, material.id, undefined, toSite.id, true)
          .subscribe({
            next: (res) => {
              this.ngZone.run(() => {
                if (res?.success && res.result) {
                  const bal = res.result.balQty || 0;
                  this.balQty = bal.toFixed(2);
                } else {
                  this.balQty = '0.00';
                }
                this.cdr.detectChanges();
              });
            },
            error: (err) => {
              console.error('BalQty fetch error', err);
              this.balQty = '0.00';
            },
          });
      } else {
        this.balQty = '0.00';
      }
    } else {
      this.materialStockQty = '0';
      this.displayStockQty = '0.00';
      this.balQty = '0.00';
    }
  }

  blockNonNumeric(event: KeyboardEvent): void {
    this.transferValidator.blockNonNumeric(event);
  }

  sanitizeDecimalInput(event: Event): void {
    this.transferValidator.sanitizeDecimalInput(event);
  }

  onStockQtyInput(event: Event): void {
    const val = this.transferValidator.sanitizeDecimalInput(event);
    this.materialStockQty = val;
    this.displayStockQty = val;
  }

  onRateQtyInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = this.transferValidator.sanitizeDecimalInput(event);
    const stock = parseFloat(this.materialStockQty) || 0;
    const currentQty = parseFloat(val) || 0;

    this.qtyValidated = false;

    if (stock > 0 && currentQty > stock) {
      this.showAlert('Transfer Qty cannot be greater than Stock Qty');
      this.qty = '0.00';
      this.displayRateQty = '0.00';
      input.value = '0.00';
    } else if (this.showBalQty) {
      // Only check bal qty when balQty is visible
      const bal = parseFloat(this.balQty) || 0;
      if (currentQty > bal) {
        this.showAlert('Qty cannot be greater than Bal Qty');
        this.qty = '0.00';
        this.displayRateQty = '0.00';
        input.value = '0.00';
      } else {
        this.qty = val;
        this.displayRateQty = val;
      }
    } else {
      this.qty = val;
      this.displayRateQty = val;
    }
  }

  onStockQtyFocus(): void {
    if (this.displayStockQty === '0.00' || this.displayStockQty === '0') {
      this.displayStockQty = '';
    }
  }

  onStockQtyBlur(): void {
    const val = this.displayStockQty;
    if (!val || val === '' || isNaN(parseFloat(val))) {
      this.displayStockQty = '';
      this.materialStockQty = '';
    } else {
      const num = parseFloat(val);
      this.displayStockQty = num.toFixed(2);
      this.materialStockQty = num.toFixed(2);
    }
    this.stockQtyValidated = false;
  }

  onBalQtyInput(event: Event): void {
    const val = this.transferValidator.sanitizeDecimalInput(event);
    this.balQty = val;
    if (val === '') {
      return;
    }
    // Calculate Qty based on Bal Qty (Qty = Stock - Bal)
    const stock = parseFloat(this.displayStockQty) || 0;
    const currentBal = parseFloat(val) || 0;

    if (currentBal > stock) {
      this.showAlert('Bal Qty cannot be greater than Stock Qty');
      this.balQty = '';
      this.qty = '';
      return;
    }

    const calculatedQty = stock - currentBal;
    this.qty = calculatedQty.toFixed(2);
    this.displayRateQty = calculatedQty.toFixed(2);
  }

  onRateQtyFocus(): void {
    if (this.displayRateQty === '0.00' || this.displayRateQty === '0') {
      this.displayRateQty = '';
    }
    // Clear validation flag on focus
    this.qtyValidated = false;
  }

  onRateQtyBlur(): void {
    const val = this.displayRateQty;
    if (!val || val === '' || isNaN(parseFloat(val))) {
      this.displayRateQty = '';
      this.qty = '';
    } else {
      const num = parseFloat(val);
      const stock = parseFloat(this.materialStockQty) || 0;

      if (stock > 0 && num > stock) {
        this.showAlert('Transfer Qty cannot be greater than Stock Qty');
        this.displayRateQty = '0.00';
        this.qty = '0.00';
      } else if (this.showBalQty) {
        const bal = parseFloat(this.balQty) || 0;
        if (num > bal) {
          this.showAlert('Qty cannot be greater than Bal Qty');
          this.displayRateQty = bal.toFixed(2);
          this.qty = bal.toFixed(2);
        } else {
          this.displayRateQty = num.toFixed(2);
          this.qty = num.toFixed(2);
        }
      } else {
        this.displayRateQty = num.toFixed(2);
        this.qty = num.toFixed(2);
      }
    }
  }

  onTableStockQtyChange(materialName: string): void {
    if (this.invalidMaterialNames.has(materialName)) {
      this.invalidMaterialNames.delete(materialName);
    }
  }

  private parseNumber(value: string): number {
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
  }

  clearMaterialFields(): void {
    this.materialName = '';
    this.materialStockQty = '';
    this.qty = '';
    this.materialUnit = '';
    this.displayStockQty = '';
    this.displayRateQty = '';
    this.balQty = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.qtyValidated = false;
    delete this.fieldValidationErrors['materialName'];
    delete this.validationErrors['materialName'];
    this.cdr.detectChanges();
  }

  addMaterialToTable(): void {
    const validation = this.transferValidator.validateMaterialBeforeAdd({
      ...this.transferForm.value,
      materialName: this.materialName,
      materialStockQty: this.parseNumber(this.displayStockQty),
      materialQty: this.parseNumber(this.displayRateQty),
      materials: this.materials,
    });

    if (!validation.isValid) {
      if (validation.errorField === 'qty') {
        this.qtyValidated = true;
      }
      this.showAlert(validation.error || 'Invalid material');
      return;
    }

    const qty = this.parseNumber(this.displayRateQty);
    const bal = parseFloat(this.balQty) || 0;
    const stock = parseFloat(this.materialStockQty) || 0;

    if (qty <= 0) {
      this.qtyValidated = true;
      this.showAlert('Please enter a valid Transfer quantity greater than 0.');
      return;
    }

    if (stock > 0 && qty > stock) {
      this.qtyValidated = true;
      this.showAlert('Transfer Qty cannot be greater than Stock Qty');
      return;
    }

    // ← REPLACE the existing `if (qty > bal)` block with this:
    if (this.showBalQty) {
      if (qty > bal) {
        this.qtyValidated = true;
        this.showAlert('Qty cannot be greater than Bal Qty');
        return;
      }
    }

    // Reset validation flag on success
    this.qtyValidated = false;

    const qtyValue = this.parseNumber(this.displayRateQty);
    const newMaterial: TransferMaterial = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.materialName,
      materialUnit: this.materialUnit,
      materialUnitId: this.currentMaterialUnitId,
      materialStockQty: this.parseNumber(this.displayStockQty),
      qty: qtyValue,
      balQty: parseFloat(this.balQty) || 0,
      displayQty: qtyValue.toFixed(2),
    };

    // Update table
    this.materials = [...this.materials, newMaterial];
    this.updatePagination();

    // Reset inputs
    this.materialName = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.materialUnit = '';
    this.displayStockQty = '';
    this.displayRateQty = '';
    this.materialStockQty = ''; // Reset underlying var
    this.qty = ''; // Reset underlying var
    this.balQty = '';
    this.stockQtyValidated = false;
    this.qtyValidated = false;
    this.transferForm.patchValue({
      materialName: '',
    });
  }

  removeMaterial(index: number): void {
    const state = this.paginationService.getCurrentState();
    const actualIndex = (state.currentPage - 1) * state.entriesPerPage + index;

    this.materials.splice(actualIndex, 1);
    this.updatePagination();
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  validate(): boolean {
    const projectName = this.transferForm.get('projectName')?.value;
    const fromSiteName = this.transferForm.get('fromSiteName')?.value;
    const date = this.transferForm.get('date')?.value;

    let isValid = true;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidMaterialNames.clear();

    const rawValues = this.transferForm.getRawValue();
    const formControls = this.isFromStoreTransferPending
      ? ['projectName', 'fromSiteName', 'toSiteName', 'date']
      : ['projectName', 'fromSiteName', 'toSiteName', 'date'];
    formControls.forEach((control) => {
      if (!rawValues[control]) {
        this.fieldValidationErrors[control] = true;
        this.validationErrors[control] = 'Required';
        isValid = false;
      }
    });

    if (!isValid) return false;

    // Validate Project/Site against original lists
    const psValidation = this.transferValidator.validateProjectAndSite(
      projectName,
      fromSiteName,
      this.originalProjects,
      this.originalSites,
    );

    if (!psValidation.isValid) {
      this.showAlert(psValidation.error || 'Validation Failed');
      return false;
    }

    // Validate logic via Service
    const transferData = {
      ...this.transferForm.getRawValue(),
      materials: this.materials,
      materialName: this.materialName,
      materialStockQty: parseFloat(this.materialStockQty) || 0,
      qty: parseFloat(this.qty) || 0,
      materialQty: parseFloat(this.qty) || 0,
    };

    const logicValidation = this.transferValidator.validateForm(transferData);

    if (!logicValidation.isValid) {
      // Show first error message
      if (logicValidation.errors.length > 0) {
        this.showAlert(logicValidation.errors[0]);
      }

      // Add invalid material names for red border styling
      if (logicValidation.invalidMaterialNames) {
        logicValidation.invalidMaterialNames.forEach((name) => this.invalidMaterialNames.add(name));
      }

      return false;
    }

    return true;
  }

  onSave(): void {
    if (!this.validate()) return;
    const formValues = this.transferForm.getRawValue();
    const psValidation = this.transferValidator.validateProjectAndSite(
      formValues.projectName,
      formValues.fromSiteName,
      this.originalProjects,
      this.originalSites,
    );
    if (!psValidation.isValid) {
      this.showAlert(psValidation.error || 'Invalid Project or Site');
      return;
    }
    const selectedToSite = this.originalToSites.find(
      (s) => s.siteName.trim() === (formValues.toSiteName || '').trim(),
    );
    const selectedSubContractor = this.originalSubContractors.find(
      (s) =>
        (s.subcontractorName || s.subcontractName || s.name || '').trim() ===
        (formValues.subContractorName || '').trim(),
    );
    const transferTypeInt = formValues.transferType === 'TransferAndUsage' ? 1 : 0;

    const payload = {
      id: 0, // Add = 0
      transferNo: formValues.transferNo,
      entryDt: formValues.date, // User sample has "entryDt"
      fromSiteid: psValidation.site.id,
      toSiteId: selectedToSite ? selectedToSite.id : 0,
      remarks: formValues.remarks || '',
      fromProjectId: psValidation.project.id,
      subContractId: selectedSubContractor ? selectedSubContractor.id : 0,
      transferType: formValues.transferType === 'TransferAndUsage' ? 1 : 0,
      createdBy: 1, // Hardcoded as per sample
      createdDt: new Date().toISOString(), // Current time
      updatedBy: 0,
      updatedDt: new Date().toISOString(),
      frProjectName: psValidation.project.projectName,
      frSiteName: psValidation.site.siteName,
      toSiteName: selectedToSite ? selectedToSite.siteName : '',
      subcontractName: selectedSubContractor
        ? selectedSubContractor.subcontractorName ||
        selectedSubContractor.subcontractName ||
        selectedSubContractor.name
        : '',
      createdName: this.authService.getEmployeeName(),
      reqOrdMasId: this.isFromStoreTransferPending ? this.storeTransferReqOrdMasId : 0,

      materialSiteLink: this.materials.map((m) => ({
        id: 0,
        transferSiteId: 0,
        materialId: m.materialId,
        qty: m.qty,
        rate: m.rate || 0,
        amount: 0,
        materialName: m.materialName,
        createdBy: 1,
        createdDt: new Date().toISOString(),
        updatedBy: 0,
        updatedDt: new Date().toISOString(),
        reqOrdDetId: this.isFromStoreTransferPending ? m.reqOrdDetId || 0 : 0,
      })),
    };

    console.log('Payload:', payload);

    this.transferService.createTransfer(payload).subscribe({
      next: (response) => {
        this.hideAlert();
        if (response?.success) {
          const successMsg = response.message || 'Transfer Created Successfully';
          const redirectUrl = this.isFromStoreTransferPending
            ? '/store-transfer-pending'
            : '/transfer-between-sites-list';
          this.successModalService.show({
            message: successMsg,
            autoRedirectUrl: redirectUrl,
            ctaText: this.isFromStoreTransferPending ? 'Go to Pending List' : 'Go to List Page',
            autoHideDuration: 2000,
          });
        } else {
          this.showAlert(response?.message || 'Failed to save transfer');
        }
      },
      error: (error) => {
        this.hideAlert();
        this.showAlert('An error occurred while saving');
      },
    });
  }

  onUpdate(): void {
    if (!this.validate()) return;
    const formValues = this.transferForm.getRawValue();
    const psValidation = this.transferValidator.validateProjectAndSite(
      formValues.projectName,
      formValues.fromSiteName,
      this.originalProjects,
      this.originalSites,
    );
    if (!psValidation.isValid) return;
    const selectedToSite = this.originalToSites.find(
      (s) => s.siteName.trim() === (formValues.toSiteName || '').trim(),
    );
    const selectedSubContractor = this.originalSubContractors.find(
      (s) =>
        (s.subcontractorName || s.subcontractName || s.name || '').trim() ===
        (formValues.subContractorName || '').trim(),
    );
    const payload = {
      id: this.updateId,
      transferNo: formValues.transferNo,
      entryDt: formValues.date,
      fromSiteid: psValidation.site.id,
      toSiteId: selectedToSite ? selectedToSite.id : 0,
      remarks: formValues.remarks || '',
      fromProjectId: psValidation.project.id,
      subContractId: selectedSubContractor ? selectedSubContractor.id : 0,
      transferType: formValues.transferType === 'TransferAndUsage' ? 1 : 0,

      createdBy: 1,
      createdDt: new Date().toISOString(),
      updatedBy: 1,
      updatedDt: new Date().toISOString(),

      frProjectName: psValidation.project.projectName,
      frSiteName: psValidation.site.siteName,
      toSiteName: selectedToSite ? selectedToSite.siteName : '',
      subcontractName: selectedSubContractor
        ? selectedSubContractor.subcontractName || selectedSubContractor.name
        : '',
      createdName: this.authService.getEmployeeName(),
      reqOrdMasId: this.storeTransferReqOrdMasId,
      materialSiteLink: this.materials.map((m) => ({
        id: m.originalId || 0,
        transferSiteId: this.updateId,
        materialId: m.materialId,
        qty: m.qty,
        rate: m.rate || 0,
        amount: 0,
        materialName: m.materialName,
        unitID: m.materialUnitId || 0,
        unitName: m.materialUnit || '',
        createdBy: 1,
        createdDt: new Date().toISOString(),
        updatedBy: 1,
        updatedDt: new Date().toISOString(),
        reqOrdDetId: m.reqOrdDetId || 0,
      })),
    };

    this.transferService.updateTransfer(this.updateId!, payload).subscribe({
      next: (response) => {
        this.hideAlert();
        if (response?.success) {
          this.successModalService.show({
            message: response.message || 'Transfer Updated Successfully',
            autoRedirectUrl: '/transfer-between-sites-list',
            autoHideDuration: 2000,
            ctaText: 'Go to List Page',
          });
        } else {
          this.showAlert(response?.message || 'Failed to update transfer');
        }
      },
      error: (error) => {
        this.hideAlert();
        console.error('Error updating transfer:', error);
        this.showAlert('An error occurred while updating');
      },
    });
  }

  fetchTransferById(id: number): void {
    this.updateId = id;
    this.transferService.getTransferById(id).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          const data = response.result;
          this.storeTransferReqOrdMasId = data.reqOrdMasId || 0;
          this.transferForm.patchValue({
            transferNo: data.transferNo.trim(),
            projectName: data.frProjectName,
            fromSiteName: data.frSiteName,
            toSiteName: data.toSiteName,
            subContractorName: data.subcontractName,
            transferType: data.transferType === 0 ? 'Transfer' : 'TransferAndUsage',
            date: data.entryDt ? data.entryDt.split('T')[0] : '',
            remarks: data.remarks,
          });

          const projID = data.fromProjectId;
          const fromSiteID = data.fromSiteid;
          const toSiteID = data.toSiteId;

          if (projID) {
            this.fetchSites(projID);
            this.fetchSubContractors(projID);
            if (fromSiteID) {
              this.fetchToSites(projID, fromSiteID);
              this.fetchMaterialsByProjectAndSite(projID, fromSiteID);
            }
          }

          // Build a lookup map from materialSiteLink for originalId, unitName, unitID
          const linkMap = new Map<number, any>();
          (data.materialSiteLink || []).forEach((d: any) => {
            linkMap.set(d.materialId, d);
          });

          // Load table from the dedicated detail API
          if (projID && toSiteID && fromSiteID) {
            this.transferService
              .getTransferBetweenSiteDet(projID, toSiteID, fromSiteID, id)
              .subscribe({
                next: (detRes) => {
                  if (detRes?.success && detRes.result) {
                    this.materials = (detRes.result as any[]).map((item: any, index: number) => {
                      const link = linkMap.get(item.Materialid) || {};
                      return {
                        sno: index + 1,
                        materialId: item.Materialid || 0,
                        materialName: item.MaterialName || '',
                        materialUnit: link.unitName || '',
                        materialUnitId: item.ScaleID || link.unitID || 0,
                        materialStockQty: Number(item.stockQty) || 0,
                        qty: Number(item.qty) || 0,
                        balQty: Number(item.balqty) || 0,
                        rate: Number(item.Rate) || 0,
                        originalId: link.id || 0,
                        reqOrdDetId: item.ReqOrdDetId || 0,
                        displayQty: (Number(item.qty) || 0).toFixed(2),
                      };
                    });
                  } else {
                    this.materials = [];
                  }
                  this.updatePagination();
                  this.cdr.detectChanges();
                },
                error: (err) => {
                  console.error('Error fetching transfer detail:', err);
                  this.materials = [];
                  this.updatePagination();
                  this.cdr.detectChanges();
                },
              });
          }

          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error fetching transfer details:', error);
        this.showAlert('Failed to load transfer details');
      },
    });
  }

  clearForm(): void {
    this.transferForm.reset();
    this.transferForm.patchValue({
      date: this.getCurrentDate(),
      preparedBy: this.authService.getEmployeeName(),
      transferType: 'TransferAndUsage', // ← add this
    });
    this.materials = [];
    this.paginatedMaterials = [];
    this.materialOptions = [];
    this.originalMaterials = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidMaterialNames.clear();
    this.clearMaterialFields();
    this.generateNextTransferNo();
    this.updatePagination();
  }

  onCancel(): void {
    if (this.isFromStoreTransferPending) {
      this.router.navigate(['/store-transfer-pending']);
    } else {
      this.router.navigate(['/transfer-between-sites-list']);
    }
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

  isInvalidMaterial(materialName: string): boolean {
    return this.invalidMaterialNames.has(materialName);
  }
}
