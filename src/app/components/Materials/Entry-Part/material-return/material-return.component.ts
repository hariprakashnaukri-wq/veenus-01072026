import {
  ChangeDetectorRef,
  Component,
  OnInit,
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
  SupplierData,
  MaterialData,
  MaterialReturnItem,
  StockItem,
} from './material-return.interfaces';
import { MaterialReturnService } from './material-return.service';
import { MaterialReturnValidatorService } from '../../../../services/validation/material-return.validator.service';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SmartContainerConfig, SmartContainerComponent } from '../../../../wrappers/container/container';
import { PaginationService, PaginationState } from '../../../../services/ui/form/pagination.service';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-material-return',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    PaginationComponent,
    ClearConfirmModalComponent
  ],
  providers: [DecimalPipe],
  templateUrl: './material-return.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MaterialReturnComponent implements OnInit {
  // Icons
  icons = { trash: faTrashAlt };

  // Form
  returnForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
private expandedMaterials = new Set<any>();


  // State
  isEditMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();
  invalidMaterialKeys: Set<string> = new Set();
  originalReturnData: any = null;
  isLoadingEditData: boolean = false;

  // Material tracking
  private currentMaterialUnitId: number = 0;
  private currentMaterialId: number = 0;
  private currentStockInId: number = 0;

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

  // Dropdown Data - Suppliers
  suppliersLoading: boolean = false;
  originalSuppliers: SupplierData[] = [];
  supplierOptions: SelectOption[] = [];

  // Dropdown Data - Materials
  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  // Dropdown Data - GRN
  grnLoading: boolean = false;
  originalStocks: StockItem[] = [];
  grnOptions: SelectOption[] = [];

  // Material Entry Fields (not in form)
  materialName: string = '';
  materialUnit: string = '';
  selectedGrnNo: string = '';
  materialStockQty: string = '';
  returnQty: string = '';
  returnQtyValidated: boolean = false;

  // Materials Table
  materials: MaterialReturnItem[] = [];
  paginatedMaterials: MaterialReturnItem[] = [];

  // Display values for focus/blur
  displayStockQty: string = '';
  displayReturnQty: string = '';

  constructor(
    private fb: FormBuilder,
    private materialReturnService: MaterialReturnService,
    private returnValidator: MaterialReturnValidatorService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private paginationService: PaginationService,
    private decimalPipe: DecimalPipe,
    private successModalService: SuccessModalService,
    @Inject(LOCALE_ID) private locale: string,
    private authService: AuthService,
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
        this.fetchProjectsThenReturn(Number(id));
      } else {
        this.generateNextReturnNo();
        setTimeout(() => {
          this.paginationService.initialize(0, 5);
          this.paginatedMaterials = [];
        });
      }
    });

    if (!this.isEditMode) {
      this.fetchProjects();
      this.fetchSuppliers();
    }
  }

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Material Return',
    redirectURL: '/material-return-list',
    rightButtonText: 'List',
    skipValidation: true,
  };

  private fetchProjectsThenReturn(id: number): void {
    this.projectsLoading = true;
    this.materialReturnService.getProjects().subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
          this.fetchSuppliersThenReturn(id);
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

  private fetchSuppliersThenReturn(id: number): void {
    this.suppliersLoading = true;
    this.materialReturnService.getSuppliers().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSuppliers = response.result;
          this.supplierOptions = response.result.map((supplier: any) => ({
            value: supplier.supplierName.trim(),
            label: supplier.supplierName.trim(),
          }));
        }
        this.fetchReturnById(id);
      },
      error: (error) => {
        console.error('Error fetching suppliers:', error);
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchReturnById(id: number): void {
    this.isLoadingEditData = true;
    this.materialReturnService.getMaterialReturnById(id).subscribe({
      next: (response) => {
        if (response.success && response.result) {
          const data = response.result;
          this.updateId = data.id;
          this.originalReturnData = data;
          this.returnForm.patchValue({
            returnNo: (data.returnNo || '').trim(),
            projectName: data.projectName,
            siteName: data.siteName,
            date: data.entryDt ? data.entryDt.split('T')[0] : '',
            toSupplierName: data.toSupplierName,
            remarks: data.remarks,
          });

          // Trigger dependent loads
          this.onProjectChange(data.projectName);
          setTimeout(() => {
            this.returnForm.patchValue({ siteName: data.siteName });
            this.onSiteChange(data.siteName);
            this.returnForm.patchValue({ toSupplierName: data.toSupplierName });
            setTimeout(() => {
              this.isLoadingEditData = false;
            }, 100);
          }, 500);

          // Map materials
          if (data.matReturnLink && Array.isArray(data.matReturnLink)) {
            this.materials = data.matReturnLink.map((item: any, index: number) => ({
              sno: index + 1,
              id: item.id,
              materialId: item.materialId,
              materialName: item.materialName || '',
              materialUnit: item.unitName || '',
              materialUnitId: item.unitID || 0,
              stockInId: item.stockinId || 0,
              grnNo: item.grNno || '',
              stockQty: item.stockQty || 0,
              returnQty: (item.qty || 0).toFixed(2),
              rate: item.rate || 0,
              amount: item.amount || 0,
            }));

            // Show table immediately, then resolve Stock Qty & GRN No via API
            this.updatePagination();
            this.resolveGrnAndStockForEditMaterials(data.siteid, data.toSuplierID);
          }
        }
      },
      error: (err) => {
        console.error(err);
        this.isLoadingEditData = false;
      },
    });
  }

  private resolveGrnAndStockForEditMaterials(siteId: number, supplierId: number): void {
    this.materials.forEach((material) => {
      // Resolve Stock Qty only if not already set from edit API response
      if (material.stockInId && !material.stockQty) {
        this.materialReturnService.getStockDetail(material.stockInId).subscribe({
          next: (res) => {
            if (res?.success && res.result) {
              material.stockQty = res.result.stockQty || 0;
              this.paginatedMaterials = [...this.paginationService.getPaginatedData(this.materials)];
              this.cdr.detectChanges();
            }
          },
          error: () => { },
        });
      }

      // Resolve GRN No via GetStocks API
      if (material.materialId && siteId && supplierId) {
        this.materialReturnService.getStocks(siteId, material.materialId, supplierId).subscribe({
          next: (res) => {
            if (res?.success && res.result) {
              const matchedStock = res.result.find((s: any) => s.stockInId === material.stockInId);
              if (matchedStock) {
                material.grnNo = matchedStock.transNo || '';
                this.paginatedMaterials = [...this.paginationService.getPaginatedData(this.materials)];
                this.cdr.detectChanges();
              }
            }
          },
          error: () => { },
        });
      }
    });
  }

  initializeForm(): void {
    this.returnForm = this.fb.group({
      returnNo: [{ value: '', disabled: true }],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      toSupplierName: ['', Validators.required],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    this.returnForm.get('projectName')?.valueChanges.subscribe((value) => {
      if (value && value.trim() !== '') {
        this.clearFieldError('projectName');
      }
      this.onProjectChange(value);
    });

    this.returnForm.get('siteName')?.valueChanges.subscribe((value) => {
      if (value && value.trim() !== '') {
        this.clearFieldError('siteName');
      }
      this.onSiteChange(value);
    });

    this.returnForm.get('toSupplierName')?.valueChanges.subscribe((value) => {
      if (value && value.trim() !== '') {
        this.clearFieldError('toSupplierName');
      }
      this.onSupplierChange(value);
    });

    this.returnForm.get('date')?.valueChanges.subscribe((value) => {
      if (value && value.trim() !== '') {
        this.clearFieldError('date');
      }
    });
  }

  // ========== Dropdown Change Handlers ==========

  onProjectChange(selectedProjectName: string): void {
    const name = selectedProjectName?.trim();

    this.returnForm.patchValue({ siteName: '' });
    this.siteOptions = [];

    if (!this.isLoadingEditData) {
      this.clearMaterialFieldsAndTable();
    }

    if (name && name !== '') {
      const project = this.originalProjects.find(
        (p) => p.projectName.trim().toLowerCase() === name.toLowerCase()
      );
      if (project) {
        this.fetchSites(project.id);
      }
    }

    this.clearFieldError('projectName');
  }

  onSiteChange(selectedSite: string): void {
    if (!this.isLoadingEditData) {
      this.clearMaterialFieldsAndTable();
    }

    const siteName = selectedSite?.trim();
    if (siteName && siteName !== '') {
      this.fetchMaterialsIfReady();
    }
  }

  onSupplierChange(selectedSupplier: string): void {
    if (!this.isLoadingEditData) {
      this.clearMaterialFieldsAndTable();
    }

    const supplierName = selectedSupplier?.trim();
    if (supplierName && supplierName !== '') {
      this.fetchMaterialsIfReady();
    }
  }

  private fetchMaterialsIfReady(): void {
    const projectName = this.returnForm.get('projectName')?.value?.trim();
    const siteName = this.returnForm.get('siteName')?.value?.trim();
    const supplierName = this.returnForm.get('toSupplierName')?.value?.trim();

    if (!projectName || !siteName || !supplierName) return;

    const projectId = this.originalProjects.find(
      (p) => p.projectName.trim().toLowerCase() === projectName.toLowerCase()
    )?.id;
    const siteId = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === siteName.toLowerCase()
    )?.id;
    const supplierId = this.originalSuppliers.find(
      (s) => s.supplierName.trim().toLowerCase() === supplierName.toLowerCase()
    )?.id;

    if (projectId && siteId && supplierId) {
      this.fetchMaterialsForReturn(projectId, siteId, supplierId);
    }
  }

  // ========== API Calls ==========

  generateNextReturnNo(): void {
    this.materialReturnService.generateNextReturnNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.ngZone.run(() => {
            this.returnForm.patchValue({ returnNo: response.entryAutoNo });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => console.error('Error generating return number:', error),
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.materialReturnService.getProjects().subscribe({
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
    this.materialReturnService.getSitesByProject(projectId).subscribe({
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

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    this.materialReturnService.getSuppliers().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSuppliers = response.result;
          this.supplierOptions = response.result.map((supplier) => ({
            value: supplier.supplierName.trim(),
            label: supplier.supplierName.trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching suppliers:', error),
      complete: () => {
        this.suppliersLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialsForReturn(projectId: number, siteId: number, supplierId: number): void {
    this.materialsLoading = true;
    this.materialReturnService.getMaterialsForReturn(projectId, siteId, supplierId).subscribe({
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

  fetchStocks(siteId: number, materialId: number, supplierId: number): void {
    this.grnLoading = true;
    this.materialReturnService.getStocks(siteId, materialId, supplierId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalStocks = response.result;
          this.grnOptions = response.result.map((stock) => ({
            value: stock.transNo,
            label: stock.transNo,
          }));
        } else {
          this.grnOptions = [];
        }
      },
      error: (err) => {
        console.error('Error fetching stocks', err);
        this.grnLoading = false;
      },
      complete: () => {
        this.grnLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ========== Material Name Change ==========

  onMaterialNameChange(selectedMaterialName: string): void {
    this.clearFieldError('materialName');
    this.returnQtyValidated = false;

    // Reset GRN and stock fields
    this.selectedGrnNo = '';
    this.grnOptions = [];
    this.originalStocks = [];
    this.materialStockQty = '';
    this.displayStockQty = '';
    this.returnQty = '';
    this.displayReturnQty = '';
    this.currentStockInId = 0;

    this.materialUnit = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;

    const name = selectedMaterialName?.trim();
    if (!name) return;

    const material = this.originalMaterials.find((m) => m.materialName.trim() === name);
    if (!material) return;

    this.currentMaterialId = material.id;

    // Fetch unit name
    this.materialReturnService.getScaleName(material.id).subscribe({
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

    // Fetch GRN list
    const siteName = this.returnForm.get('siteName')?.value?.trim();
    const supplierName = this.returnForm.get('toSupplierName')?.value?.trim();
    const siteId = this.originalSites.find(
      (s) => s.siteName.trim().toLowerCase() === siteName?.toLowerCase()
    )?.id;
    const supplierId = this.originalSuppliers.find(
      (s) => s.supplierName.trim().toLowerCase() === supplierName?.toLowerCase()
    )?.id;

    if (siteId && supplierId) {
      this.fetchStocks(siteId, this.currentMaterialId, supplierId);
    }
  }

  // ========== GRN No Change ==========

  onGrnNoChange(selectedGrnNo: string): void {
    this.clearFieldError('grnNo');
    this.materialStockQty = '';
    this.displayStockQty = '';
    this.currentStockInId = 0;

    const grn = selectedGrnNo?.trim();
    if (!grn) return;

    const stock = this.originalStocks.find((s) => s.transNo.trim() === grn);
    if (!stock) return;

    this.currentStockInId = stock.stockInId;

    // Fetch stock qty
    this.materialReturnService.getStockDetail(stock.stockInId).subscribe({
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

  blockNonNumeric(event: KeyboardEvent): void {
    this.returnValidator.blockNonNumeric(event);
  }

  onReturnQtyInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // Sanitize
    val = val.replace(/[^\d.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;

    if (val && val !== '') {
      const num = parseFloat(val);
      if (!isNaN(num)) {
        const stock = parseFloat(this.materialStockQty || '0');
        if (num > stock) {
          this.showAlert('Return Qty cannot be greater than Stock Qty');
          this.displayReturnQty = stock.toFixed(2);
          this.returnQty = stock.toFixed(2);
          input.value = stock.toFixed(2);
        } else {
          this.displayReturnQty = val;
          this.returnQty = val;
        }
      } else {
        this.displayReturnQty = val;
        this.returnQty = val;
      }
    } else {
      this.displayReturnQty = val;
      this.returnQty = val;
    }
    this.returnQtyValidated = false;
  }

  onReturnQtyFocus(): void {
    if (this.displayReturnQty === '0.00' || this.displayReturnQty === '0') {
      this.displayReturnQty = '';
    }
    this.returnQtyValidated = false;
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

  onReturnQtyBlur(): void {
    let val = this.displayReturnQty.trim();

    if (!val || val === '' || val === '0') {
      this.displayReturnQty = '';
      this.returnQty = '';
      this.returnQtyValidated = false;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        const stock = parseFloat(this.materialStockQty || '0');
        if (num > stock) {
          this.showAlert('Return Qty cannot be greater than Stock Qty');
          this.displayReturnQty = stock.toFixed(2);
          this.returnQty = stock.toFixed(2);
        } else {
          this.displayReturnQty = num.toFixed(2);
          this.returnQty = num.toFixed(2);
        }
        this.returnQtyValidated = false;
      } else {
        this.displayReturnQty = '';
        this.returnQty = '';
        this.returnQtyValidated = false;
      }
    }
  }

  // ========== Table Input Handling ==========

  onTableReturnQtyInput(event: any, item: MaterialReturnItem): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    value = value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) value = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = value;

    const num = parseFloat(value);
    const stock = item.stockQty || 0;

    // Clear red border
    const key = this.getMaterialKey(item.materialName, item.grnNo);
    if (this.invalidMaterialKeys.has(key)) {
      this.invalidMaterialKeys.delete(key);
    }

    if (!isNaN(num) && num > stock) {
      this.showAlert('Return Qty cannot be greater than Stock Qty');
      input.value = stock.toFixed(2);
      item.returnQty = stock.toFixed(2);
    } else {
      item.returnQty = value;
    }
  }

  onTableReturnQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;
    if (currentValue === '0' || currentValue === '0.0' || currentValue === '0.00' || parseFloat(currentValue) === 0) {
      input.value = '';
    }
  }

  onTableReturnQtyBlur(event: any, item: MaterialReturnItem): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const stock = item.stockQty || 0;

    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      item.returnQty = '0.00';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (num > stock) {

          this.showAlert('Return Qty cannot be greater than Stock Qty');
          input.value = stock.toFixed(2);
          item.returnQty = stock.toFixed(2);
        } else {
          input.value = num.toFixed(2);
          item.returnQty = num.toFixed(2);
        }

        const key = this.getMaterialKey(item.materialName, item.grnNo);
        if (parseFloat(String(item.returnQty)) > 0 && this.invalidMaterialKeys.has(key)) {
          this.invalidMaterialKeys.delete(key);
        }
      } else {
        input.value = '0.00';
        item.returnQty = '0.00';
      }
    }
    this.cdr.detectChanges();
  }

  // ========== Add Material to Table ==========

  addMaterialToTable(): void {
    const validation = this.returnValidator.validateMaterialBeforeAdd({
      materialName: this.materialName,
      grnNo: this.selectedGrnNo,
      returnQty: parseFloat(this.returnQty || '0'),
      stockQty: parseFloat(this.materialStockQty || '0'),
      materials: this.materials,
    });

    if (!validation.isValid) {
      if (validation.errorField === 'qty') {
        this.returnQtyValidated = true;
      }
      this.showAlert(validation.error || 'Invalid material entry');
      return;
    }

    const formattedReturnQty = (Number(this.returnQty) || 0).toFixed(2);

    const newItem: MaterialReturnItem = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.materialName,
      materialUnit: this.materialUnit,
      materialUnitId: this.currentMaterialUnitId,
      stockInId: this.currentStockInId,
      grnNo: this.selectedGrnNo,
      stockQty: parseFloat(this.materialStockQty || '0'),
      returnQty: formattedReturnQty,
      rate: 0,
      amount: 0,
    };

    this.materials.push(newItem);
    this.updatePagination();

    // Reset fields
    this.materialName = '';
    this.materialUnit = '';
    this.selectedGrnNo = '';
    this.grnOptions = [];
    this.originalStocks = [];
    this.returnQty = '';
    this.materialStockQty = '';
    this.displayReturnQty = '';
    this.displayStockQty = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.currentStockInId = 0;
    this.returnQtyValidated = false;
  }

  // ========== Validation ==========

  private validateForm(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let hasErrors = false;

    const requiredFields = [
      { field: 'projectName', label: 'Project Name' },
      { field: 'siteName', label: 'Site Name' },
      { field: 'toSupplierName', label: 'To Supplier Name' },
      { field: 'date', label: 'Date' },
    ];

    requiredFields.forEach(({ field, label }) => {
      const value = this.returnForm.get(field)?.value;
      if (value === null || value === undefined || value === '' || (typeof value === 'string' && value.trim() === '')) {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        hasErrors = true;
      }
    });

    if (hasErrors) {
      this.cdr.detectChanges();
      this.scrollToTop();
      return false;
    }

    // Check for pending material inputs
    const hasPendingInputs = this.materialName && this.materialName.trim() !== '';
    if (hasPendingInputs) {
      this.showAlert(this.isEditMode ? 'Update cannot be done without Material' : 'Material details are entered but not added to the list');
      return false;
    }

    if (this.materials.length === 0) {
      this.showAlert(this.isEditMode ? 'Update cannot be done without Material' : 'Material details are entered but not added to the list');
      return false;
    }

    const materialsValidation = this.returnValidator.validateMaterials(this.materials);
    if (!materialsValidation.isValid) {
      this.invalidMaterialKeys.clear();
      materialsValidation.invalidMaterialNames?.forEach((name) => {
        const material = this.materials.find((m) => m.materialName === name);
        if (material) {
          this.invalidMaterialKeys.add(this.getMaterialKey(material.materialName, material.grnNo));
        }
      });
      this.cdr.detectChanges();
      this.showAlert(materialsValidation.errors[0]);
      return false;
    }

    return true;
  }

  // ========== Save ==========

  onSave(): void {
    if (!this.validateForm()) return;

    const formVal = this.returnForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === formVal.projectName);
    const site = this.originalSites.find((s) => s.siteName?.trim() === formVal.siteName?.trim());
    const supplier = this.originalSuppliers.find((s) => s.supplierName?.trim() === formVal.toSupplierName?.trim());

    const payload: any = {
      id: 0,
      returnNo: formVal.returnNo,
      entryDt: formVal.date,
      projectid: project?.id || 0,
      siteid: site?.id || 0,
      toSuplierID: supplier?.id || 0,
      remarks: formVal.remarks || '',
      createdBy: 1,
      createdDt: new Date().toISOString(),
      updatedBy: 0,
      updatedDt: new Date().toISOString(),
      projectName: formVal.projectName,
      siteName: formVal.siteName,
      toSupplierName: formVal.toSupplierName,
      createdName: this.authService.getEmployeeName(),
      matReturnLink: this.materials.map((m) => ({
        id: 0,
        returnId: 0,
        materialId: m.materialId || 0,
        qty: parseFloat(String(m.returnQty)) || 0,
        rate: m.rate || 0,
        amount: m.amount || 0,
        stockinId: m.stockInId || 0,
        grNno: m.grnNo || '',
        stockQty: m.stockQty || 0,
        materialName: m.materialName,
        unitID: m.materialUnitId || 0,
        unitName: m.materialUnit,
        createdBy: this.authService.getEmployeeId(),
        createdDt: new Date().toISOString(),
        updatedBy: 0,
        updatedDt: new Date().toISOString(),
      })),
    };

    this.materialReturnService.createMaterialReturn(payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              title: 'Material Return Added Successfully!',
              message: res.message || 'Material Return Added Successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/material-return-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/material-return-list',
            });
            this.clearForm();
          });
        } else {
          this.showAlert(res.message || 'Failed to save');
        }
      },
      error: (err) => {
        console.error(err);
        this.showAlert(err.error?.message || 'Error occurred while saving');
      },
    });
  }

  // ========== Update ==========

  onUpdate(): void {
    if (!this.validateForm()) return;

    const formVal = this.returnForm.getRawValue();
    const project = this.originalProjects.find((p) => p.projectName === formVal.projectName);
    const site = this.originalSites.find((s) => s.siteName?.trim() === formVal.siteName?.trim());
    const supplier = this.originalSuppliers.find((s) => s.supplierName?.trim() === formVal.toSupplierName?.trim());

    const payload: any = {
      id: this.updateId,
      returnNo: formVal.returnNo,
      entryDt: formVal.date,
      projectid: project?.id || 0,
      siteid: site?.id || 0,
      toSuplierID: supplier?.id || 0,
      remarks: formVal.remarks || '',
      createdBy: this.originalReturnData?.createdBy || 1,
      createdDt: this.originalReturnData?.createdDt || new Date().toISOString(),
      updatedBy: 1,
      updatedDt: new Date().toISOString(),
      projectName: formVal.projectName,
      siteName: formVal.siteName,
      toSupplierName: formVal.toSupplierName,
      createdName: this.originalReturnData?.createdName || 'VEENUS',
      matReturnLink: this.materials.map((m) => {
        const originalItem = this.originalReturnData?.matReturnLink?.find((l: any) => l.id === m.id);
        return {
          id: m.id || 0,
          returnId: this.updateId,
          materialId: m.materialId || 0,
          qty: parseFloat(String(m.returnQty)) || 0,
          rate: m.rate || 0,
          amount: m.amount || 0,
          stockinId: m.stockInId || 0,
          grNno: m.grnNo || '',
          stockQty: m.stockQty || 0,
          materialName: m.materialName,
          unitID: m.materialUnitId || 0,
          unitName: m.materialUnit,
          createdBy: originalItem?.createdBy || 1,
          createdDt: originalItem?.createdDt || new Date().toISOString(),
          updatedBy: this.authService.getEmployeeId(),
          updatedDt: new Date().toISOString(),
        };
      }),
    };

    this.materialReturnService.updateMaterialReturn(this.updateId!, payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              title: 'Material Return Updated Successfully!',
              message: res.message || 'Material Return Updated Successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/material-return-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/material-return-list',
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to update');
        }
      },
      error: (err) => {
        console.error(err);
        this.showAlert(err.error?.message || 'Error occurred while updating');
      },
    });
  }

  // ========== Pagination ==========

  onPaginationChange(state: PaginationState): void {
    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();
  }

  private updatePagination(): void {
    this.paginationService.updateTotalItems(this.materials.length);
    this.paginatedMaterials = this.paginationService.getPaginatedData(this.materials);
    this.cdr.detectChanges();
  }

  // ========== Utility Methods ==========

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

  clearFieldError(field: string): void {
    delete this.fieldValidationErrors[field];
    delete this.validationErrors[field];
    this.cdr.detectChanges();
  }

  clearMaterialFields(): void {
    this.materialName = '';
    this.materialUnit = '';
    this.selectedGrnNo = '';
    this.materialStockQty = '';
    this.returnQty = '';
    this.displayStockQty = '';
    this.displayReturnQty = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.currentStockInId = 0;
    this.grnOptions = [];
    this.originalStocks = [];
    this.returnQtyValidated = false;
    this.fieldValidationErrors['materialName'] = false;
    delete this.fieldValidationErrors['materialName'];
    delete this.fieldValidationErrors['grnNo'];
    this.cdr.detectChanges();
  }

  private clearMaterialFieldsAndTable(): void {
    this.materialName = '';
    this.materialUnit = '';
    this.selectedGrnNo = '';
    this.materialStockQty = '';
    this.returnQty = '';
    this.displayStockQty = '';
    this.displayReturnQty = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.currentStockInId = 0;

    this.materials = [];
    this.paginatedMaterials = [];

    this.invalidMaterialKeys.clear();
    this.returnQtyValidated = false;

    this.materialOptions = [];
    this.originalMaterials = [];
    this.grnOptions = [];
    this.originalStocks = [];

    this.cdr.detectChanges();
  }

  onCancel(): void {
    this.router.navigate(['/material-return-list']);
  }

  clearForm(): void {
    this.returnForm.reset();
    this.returnForm.patchValue({
      date: this.getCurrentDate(),
      preparedBy: 'VEENUS',
    });
    this.materials = [];
    this.paginatedMaterials = [];
    this.invalidMaterialKeys.clear();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.materialOptions = [];
    this.grnOptions = [];
    this.originalStocks = [];

    this.generateNextReturnNo();
    this.cdr.detectChanges();
  }

  removeMaterial(item: MaterialReturnItem): void {
    const key = this.getMaterialKey(item.materialName, item.grnNo);
    this.invalidMaterialKeys.delete(key);
    const idx = this.materials.indexOf(item);
    if (idx > -1) {
      this.materials.splice(idx, 1);
    }
    this.materials.forEach((m, i) => (m.sno = i + 1));
    this.updatePagination();
  }

  isInvalidMaterial(name: string, grnNo: string): boolean {
    return this.invalidMaterialKeys.has(this.getMaterialKey(name, grnNo));
  }

  private getMaterialKey(name: string, grnNo: string): string {
    return `${name}__${grnNo}`;
  }
}
