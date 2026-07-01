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
} from './transfer-between-projects.interfaces';
import { TransferBetweenProjectsService } from './transfer-between-projects.service';
import {
  TransferBetweenProjectsValidatorService,
} from '../../../../services/validation/transfer-between-projects.validator.service';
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
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-transfer-between-projects',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    ClearConfirmModalComponent
  ],
  templateUrl: './transfer-between-projects.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class TransferBetweenProjectsComponent implements OnInit, OnDestroy {
  @ViewChild('dateInput', { static: false }) dateInput?: ElementRef<HTMLInputElement>;

  icons = { trash: faTrashAlt };
  private validationTimeout: any = null;

  transferForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  isEditMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();
  invalidMaterialNames: Set<string> = new Set();

  reqMasId: number | null = null;
  transferRequestId: number | null = null;
  pendingToProjectId: number = 0;
  originalTransferDetails: any[] = [];
  isPendingTransfer: boolean = false;
  isTransferRequestPending: boolean = false;
  selectedDetIds: number[] = [];

  private currentMaterialUnitId: number = 0;
  private currentMaterialId: number = 0;

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  fromProjectsLoading: boolean = false;
  originalFromProjects: ProjectData[] = [];
  fromProjectOptions: SelectOption[] = [];
  private expandedMaterials = new Set<any>();
  toProjectsLoading: boolean = false;
  originalToProjects: ProjectData[] = [];
  toProjectOptions: SelectOption[] = [];

  sitesLoading: boolean = false;
  originalSites: SiteData[] = [];
  siteOptions: SelectOption[] = [];

  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  transferTypeOptions: SelectOption[] = [
    { value: 'R', label: 'Against Transfer Request' },
    { value: 'A', label: 'Against MRN Approval' },
    { value: 'D', label: 'Direct' },
  ];

  approvalsLoading: boolean = false;
  approvalNoOptions: SelectOption[] = [];

  isDirectTransfer: boolean = false;

  materialName: string = '';
  materialUnit: string = '';
  materialStockQty: string = '';
  qty: string = '';
  balQty: string = '';
  materialRemarks: string = '';
  stockQtyValidated: boolean = false;
  qtyValidated: boolean = false;

  materials: TransferMaterial[] = [];

  displayStockQty: string = '';
  displayRateQty: string = '';
  paginatedMaterials: TransferMaterial[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Transfer Between Projects',
    redirectURL: '/transfer-between-projects-list',
    rightButtonText: 'List',
    skipValidation: true
  };

  constructor(
    private fb: FormBuilder,
    private transferService: TransferBetweenProjectsService,
    private transferValidator: TransferBetweenProjectsValidatorService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private successModalService: SuccessModalService,
    private paginationService: PaginationService,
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
      const reqMasId = params['reqMasId'];
      const transferRequestId = params['transferRequestId'];

      if (id) {
        this.isEditMode = true;
        this.scrollToTop();
        this.loadEditModeData(Number(id));
      } else if (reqMasId) {
        this.reqMasId = Number(reqMasId);
        this.isPendingTransfer = true;
        this.containerConfig = { ...this.containerConfig, redirectURL: '/transfer-pending-view' };

        // Parse detId param → e.g. "91,92" → [91, 92]
        const detId = params['detId'];
        this.selectedDetIds = detId
          ? detId.split(',').map(Number).filter((n: number) => n > 0)
          : [];

        this.generateNextTransferNo();
        this.fetchTransferDetails(this.reqMasId);
      } else if (transferRequestId) {
        this.transferRequestId = Number(transferRequestId);
        this.isTransferRequestPending = true;
        this.isPendingTransfer = true;
        this.containerConfig = { ...this.containerConfig, redirectURL: '/transfer-request-pending-view' };
        const detIds = params['detIds'];
        this.selectedDetIds = detIds ? detIds.split(',').map(Number).filter((n: number) => n > 0) : [];
        this.generateNextTransferNo();
        this.fetchTransferRequestDetails(this.transferRequestId);
      } else {
        this.generateNextTransferNo();
        this.loadAddModeData();
      }
    });
  }

  fetchTransferDetails(reqMasId: number): void {
    this.fromProjectsLoading = true;
    this.toProjectsLoading = true;

    this.transferService.getTransferDetails(reqMasId, this.selectedDetIds.length > 0 ? this.selectedDetIds : undefined).subscribe({
      next: (resp) => {
        if (resp.success && resp.result && resp.result.length > 0) {
          this.originalTransferDetails = resp.result;
          const details = resp.result[0];
          this.patchTransferDetails(details, reqMasId);
        } else {
          this.showAlert('No details found for this transfer request.');
          this.fromProjectsLoading = false;
          this.toProjectsLoading = false;
        }
      },
      error: (err) => {
        console.error('Error fetching transfer details:', err);
        this.showAlert('Failed to load transfer details');
        this.fromProjectsLoading = false;
        this.toProjectsLoading = false;
      }
    });
  }


  // Method to toggle material expansion
  toggleMaterialExpand(item: any): void {
    if (this.expandedMaterials.has(item)) {
      this.expandedMaterials.delete(item);
    } else {
      this.expandedMaterials.add(item);
    }
  }

  // Method to check if material is expanded
  isMaterialExpanded(item: any): boolean {
    return this.expandedMaterials.has(item);
  }

  private loadMaterialsFromTransferDetails(details: any[]): void {
    let mapped = details.map((item: any, index: number) => ({
      sno: index + 1,
      materialId: item.MaterialId || item.materialId || 0,
      materialName: (item.MaterialName || item.materialName || '').trim(),
      materialUnit: (item.ScaleName || item.scaleName || '').trim(),
      materialUnitId: item.ScaleId || item.scaleId || 0,
      materialStockQty: item.StockQty || item.stockQty || 0,
      balQty: item.BalQty || item.balQty || 0,
      qty: 0,
      rate: item.Rate || item.rate || 0,
      amount: 0,
      remarks: item.Remarks || item.remarks || '',
      originalId: item.Reqdetid || item.reqdetid || 0,
      reqQty: item.ReqQty || item.reqQty || 0,
      displayQty: '0.00',
      displayRate: (item.Rate || item.rate || 0).toFixed(2),
    }));

    // Filtering is handled server-side via reqDetId param

    this.materials = mapped.map((m, i) => ({ ...m, sno: i + 1 }));
    this.updatePagination();
    this.calculateTotalCost();
    this.cdr.detectChanges();
  }

  fetchTransferRequestDetails(id: number): void {
    this.fromProjectsLoading = true;
    this.toProjectsLoading = true;

    this.transferService.getMTRViewAndSearch(id).subscribe({
      next: (resp) => {
        if (resp.success && resp.result && resp.result.length > 0) {
          const details = resp.result[0];
          this.patchTransferRequestDetails(details, resp.result);
        } else {
          this.showAlert('No details found for this transfer request.');
          this.fromProjectsLoading = false;
          this.toProjectsLoading = false;
        }
      },
      error: (err) => {
        console.error('Error fetching transfer request details:', err);
        this.showAlert('Failed to load transfer request details');
        this.fromProjectsLoading = false;
        this.toProjectsLoading = false;
      }
    });
  }

  private patchTransferRequestDetails(details: any, allRows: any[]): void {
    const fromProjectId = details.FromProjectId;
    const fromProjectName = details.FromProjectName?.trim();
    const toProjectId = details.ToProjectId;
    const toProjectName = details.ToProjectName?.trim();
    const siteId = details.FromSiteId;
    const siteName = details.SiteName?.trim();

    this.pendingToProjectId = toProjectId || 0;

    // Use master id from response, trim TransferNo to remove trailing spaces
    const masterId = details.id;
    const transferNo = details.TransferNo?.trim() || `${masterId}`;

    this.approvalNoOptions = [{ value: masterId, label: transferNo }];

    // All disabled fields — populate options directly from response to avoid extra API calls
    this.originalFromProjects = fromProjectId ? [{ id: fromProjectId, projectName: fromProjectName }] : [];
    this.fromProjectOptions = fromProjectName ? [{ value: fromProjectName, label: fromProjectName }] : [];
    this.originalSites = siteId ? [{ id: siteId, siteName: siteName }] : [];
    this.siteOptions = siteName ? [{ value: siteName, label: siteName }] : [];
    this.originalToProjects = toProjectId ? [{ id: toProjectId, projectName: toProjectName }] : [];
    this.toProjectOptions = toProjectName ? [{ value: toProjectName, label: toProjectName }] : [];
    this.fromProjectsLoading = false;
    this.toProjectsLoading = false;
    this.sitesLoading = false;

    // emitEvent: false prevents valueChanges from firing onFromProjectChange / onFromSiteChange
    // which would otherwise trigger GetProjectWiseSiteList, ToProDiff, GetMaterialBasedOnProjAndSite
    this.transferForm.patchValue({
      fromProjectName: fromProjectName,
      fromSiteName: siteName,
      toProjectName: toProjectName,
      transferType: 'R',
      approvalNo: masterId,
    }, { emitEvent: false });

    this.transferForm.get('fromProjectName')?.disable();
    this.transferForm.get('fromSiteName')?.disable();
    this.transferForm.get('transferType')?.disable();
    this.transferForm.get('toProjectName')?.disable();
    this.transferForm.get('approvalNo')?.disable();

    // Build materials table directly from GetMTRViewAndSearch rows — no extra API call needed
    let mapped = allRows.map((item: any, index: number) => ({
      sno: index + 1,
      materialId: item.Materialid || item.materialId || 0,
      materialName: (item.MaterialName || item.materialName || '').trim(),
      materialUnit: (item.ScaleName || item.scaleName || '').trim(),
      materialUnitId: item.ScaleID || item.scaleId || 0,
      materialStockQty: item.StockQty || item.stockQty || 0,
      balQty: item.balQty || item.BalQty || 0,
      qty: 0,
      rate: item.rate || 0,
      amount: 0,
      remarks: item.Remarks || item.remarks || '',
      originalId: item.detId || item.id || 0,
      reqQty: item.Qty || item.qty || 0,
      displayQty: '0.00',
      displayRate: (item.rate || 0).toFixed(2)
    }));

    if (this.selectedDetIds.length > 0) {
      mapped = mapped.filter(m => this.selectedDetIds.includes(m.originalId));
    }

    this.materials = mapped.map((m, i) => ({ ...m, sno: i + 1 }));
    this.updatePagination();
    this.calculateTotalCost();
    this.cdr.detectChanges();
  }

  private patchTransferDetails(details: any, reqMasId: number): void {
    const fromProjectId = details.FromProjectid;
    const fromProjectName = details.FromProjectName?.trim();
    const toProjectId = details.ToProjectId;
    const toProjectName = details.ToprojectName?.trim();
    const siteId = details.SiteId;

    this.approvalNoOptions = [{ value: reqMasId, label: details.RequestNo || `${reqMasId}` }];

    this.transferForm.patchValue({
      transferType: 'A',
      approvalNo: reqMasId,
    });

    this.transferForm.get('transferType')?.disable();
    this.transferForm.get('toProjectName')?.disable();
    this.transferForm.get('approvalNo')?.disable();
    this.loadDependentDataForDetails(fromProjectId, fromProjectName, toProjectId, toProjectName, reqMasId);
  }

  private loadDependentDataForDetails(fromProjectId: number, fromProjectName: string, toProjectId: number, toProjectName: string, pendingReqMasId?: number, skipFromAndSite: boolean = false): void {
    if (!skipFromAndSite) {
      if (pendingReqMasId) {
        // Pending transfer mode: use dedicated API that returns projects for this request
        this.transferService.getFromProjectsForPendingTransfer(pendingReqMasId).subscribe((resp) => {
          if (resp.success && resp.result) {
            const projects = (resp.result as any[])
              .filter(p => p.id > 0 && p.projectName)
              .map(p => ({ id: p.id, projectName: p.projectName.trim() }));
            this.originalFromProjects = projects;
            this.fromProjectOptions = projects.map(p => ({ value: p.projectName, label: p.projectName }));
          }
          this.fromProjectsLoading = false;
          this.cdr.detectChanges();
        });
      } else {
        this.transferService.getFromProjects(1, 'A').subscribe((fromResp) => {
          if (fromResp.success) {
            this.originalFromProjects = fromResp.result;
            this.fromProjectOptions = fromResp.result.map(p => ({ value: p.projectName.trim(), label: p.projectName.trim() }));

            const fromProject = this.originalFromProjects.find(p => p.id === fromProjectId);
            if (!fromProject) {
              this.fromProjectOptions.push({ value: fromProjectName, label: fromProjectName });
            }
          }
          this.fromProjectsLoading = false;
          this.cdr.detectChanges();
        });
      }

      this.sitesLoading = true;
      this.transferService.getSitesByProject(fromProjectId).subscribe({
        next: (siteResp) => {
          if (siteResp.success) {
            this.originalSites = siteResp.result;
            this.siteOptions = siteResp.result.map(s => ({
              value: s.siteName.trim(),
              label: s.siteName.trim()
            }));
          }
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching sites:', err);
          this.sitesLoading = false;
          this.cdr.detectChanges();
        }
      });
    }

    if (pendingReqMasId || skipFromAndSite) {
      // toProjectName is disabled — use the name from the details response directly, no API call needed
      if (!skipFromAndSite) {
        // only set here if not already pre-populated by the caller (skipFromAndSite path sets them before calling)
        this.originalToProjects = toProjectId ? [{ id: toProjectId, projectName: toProjectName }] : [];
        this.toProjectOptions = [{ value: toProjectName, label: toProjectName }];
        this.transferForm.patchValue({ toProjectName: toProjectName });
      }
      this.toProjectsLoading = false;
      this.cdr.detectChanges();
    } else {
      this.transferService.getToProjects().subscribe((toResp) => {
        if (toResp.success) {
          this.originalToProjects = toResp.result;
          this.toProjectOptions = toResp.result.map(p => ({ value: p.projectName.trim(), label: p.projectName.trim() }));

          const toProject = this.originalToProjects.find(p => p.id === toProjectId);
          if (toProject) {
            this.transferForm.patchValue({ toProjectName: toProject.projectName.trim() });
          } else {
            this.toProjectOptions.push({ value: toProjectName, label: toProjectName });
            this.transferForm.patchValue({ toProjectName: toProjectName });
          }
        }
        this.toProjectsLoading = false;
        this.cdr.detectChanges();
      });
    }
  }

  private loadTableFromDetLoadBasedOnNo(no: number, projectId: number, siteId: number, type: string): void {
    this.transferService.getDetLoadBasedOnNo(no, projectId, siteId, type).subscribe({
      next: (resp) => {
        if (resp && resp.success && Array.isArray(resp.result)) {

          console.log(" resp.result :", resp.result)
          let mapped = resp.result.map((item: any, index: number) => {
            const qty = this.isPendingTransfer ? 0 : (item.trQty || 0);
            return {
              sno: index + 1,
              materialId: item.materialId,
              materialName: item.materialName ? item.materialName.trim() : '',
              materialUnit: (item.ScaleName || item.scaleName || '').trim(),
              materialUnitId: item.scaleId || 0,
              materialStockQty: item.StockQty || item.stockQty || 0,
              balQty: item.BalQty || item.balqty || 0,
              qty: qty,
              rate: item.rate || 0,
              amount: qty * (item.rate || 0),
              remarks: item.Remarks || item.remarks || '',
              originalId: item.id,
              reqQty: item.ReqQty || 0,
              displayQty: qty.toFixed(2),
              displayRate: (item.rate || 0).toFixed(2)
            };
          });


          if (this.selectedDetIds.length > 0) {
            mapped = mapped.filter(m => this.selectedDetIds.includes(m.originalId));
          }

          this.materials = mapped.map((m, i) => ({ ...m, sno: i + 1 }));
          this.updatePagination();
          this.calculateTotalCost();
        } else {
          this.materials = [];
          this.updatePagination();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error("Error fetching details based on No", err);
        this.materials = [];
        this.updatePagination();
        this.cdr.detectChanges();
      }
    });
  }

  private loadEditModeData(id: number): void {
    this.fromProjectsLoading = true;
    this.toProjectsLoading = true;

    this.transferService.getFromProjects(1, 'A').subscribe({
      next: (resp) => {
        if (resp.success) {
          this.originalFromProjects = resp.result;
          this.fromProjectOptions = resp.result.map(p => ({
            value: p.projectName.trim(),
            label: p.projectName.trim()
          }));
        }
        this.transferService.getToProjects().subscribe({
          next: (resp2) => {
            if (resp2.success) {
              this.originalToProjects = resp2.result;
              this.toProjectOptions = resp2.result.map(p => ({
                value: p.projectName.trim(),
                label: p.projectName.trim()
              }));
            }
            this.fromProjectsLoading = false;
            this.toProjectsLoading = false;
            this.fetchTransferById(id);
          },
          error: (err) => {
            console.error("Error fetching to projects", err);
            this.fromProjectsLoading = false;
            this.toProjectsLoading = false;
          }
        });
      },
      error: (err) => {
        console.error("Error fetching from projects", err);
        this.fromProjectsLoading = false;
        this.toProjectsLoading = false;
      }
    });
  }

  initializeForm(): void {
    this.transferForm = this.fb.group({
      transferNo: [''],
      fromProjectName: ['', Validators.required],
      toProjectName: ['', Validators.required],
      fromSiteName: ['', Validators.required],
      transferType: [''],
      approvalNo: [''],
      dcNo: ['', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
      vehicleName: [''],
      driverName: [''],
      transportAmount: ['0.00'],
      totalAmount: [0]
    });

    this.transferForm.get('fromProjectName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('fromProjectName');
      this.onFromProjectChange(value);
    });

    this.transferForm.get('toProjectName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('toProjectName');
    });

    this.transferForm.get('fromSiteName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('fromSiteName');
      this.onFromSiteChange(value);
    });

    this.transferForm.get('transferType')?.valueChanges.subscribe((value) => {
      this.clearFieldError('transferType');
      this.onTransferTypeChange(value);
    });

    this.transferForm.get('approvalNo')?.valueChanges.subscribe((no) => {
      if (!no || this.isPendingTransfer || this.isEditMode) return;

      const noInt = parseInt(no, 10);
      if (!noInt) return;

      const fromProjectName = this.transferForm.get('fromProjectName')?.value;
      const fromSiteName = this.transferForm.get('fromSiteName')?.value;
      const transferType = this.transferForm.get('transferType')?.value;

      const project = this.originalFromProjects.find(p => p.projectName === fromProjectName);
      const site = this.originalSites.find(s => s.siteName === fromSiteName);

      if (project && site && transferType) {
        this.loadTableFromDetLoadBasedOnNo(noInt, project.id, site.id, transferType);
      }
    });
  }

  onTransferTypeChange(transferType: string): void {
    if (this.isPendingTransfer) {
      this.isDirectTransfer = false;
      return;
    }

    if (this.isEditMode) {
      this.isDirectTransfer = transferType?.trim() === 'D';
      return;
    }

    this.isDirectTransfer = transferType === 'D';
    this.approvalNoOptions = [];
    this.transferForm.patchValue({ approvalNo: '' });
    this.materials = [];
    this.updatePagination();

    if (this.isDirectTransfer) {
      this.clearFieldError('approvalNo');
    } else {
      this.resetMaterialInputFields();

      const fromProjectName = this.transferForm.get('fromProjectName')?.value;
      const fromSiteName = this.transferForm.get('fromSiteName')?.value;
      const project = this.originalFromProjects.find(p => p.projectName === fromProjectName);
      const site = this.originalSites.find(s => s.siteName === fromSiteName);

      if (project && site && transferType) {
        this.fetchNoDropdown(project.id, site.id, transferType);
      }
    }
    this.cdr.detectChanges();
  }

  // Check if user has entered anything in the material entry row
  hasMaterialEntryData(): boolean {
    const stockQtyFilled = !!this.displayStockQty && this.displayStockQty !== '0.00';
    const balQtyFilled = !!this.balQty && this.balQty !== '0.00';
    return !!(
      this.materialName?.trim() ||
      this.materialUnit?.trim() ||
      stockQtyFilled ||
      balQtyFilled ||
      this.displayRateQty?.trim() ||
      this.materialRemarks?.trim()
    );
  }

  // Already exists – but make sure it's public/accessible
  resetMaterialInputFields(): void {
    this.materialName = '';
    this.materialUnit = '';
    this.materialStockQty = '';
    this.displayStockQty = '0.00';
    this.balQty = '0.00';
    this.qty = '';
    this.displayRateQty = '';
    this.materialRemarks = '';
    this.currentMaterialId = 0;
    this.currentMaterialUnitId = 0;
    this.qtyValidated = false;
    this.cdr.detectChanges();
  }

  addEmptyRow(): void {
    const newRow: TransferMaterial = {
      sno: this.materials.length + 1,
      materialId: 0,
      materialName: '',
      materialUnit: '',
      materialUnitId: 0,
      materialStockQty: 0,
      qty: 0,
      balQty: 0,
      rate: 0,
      amount: 0,
      displayQty: '0.00',
      displayRate: '0.00'
    };
    this.materials.push(newRow);
    this.updatePagination();
  }

  onTableMaterialChange(event: any, index: number): void {
    const name = this.materials[index].materialName;
    if (!name) return;

    const material = this.originalMaterials.find(m => m.materialName === name);
    if (material) {
      const duplicate = this.materials.some((m, i) => i !== index && m.materialName === name);
      if (duplicate) {
        this.showAlert("Material already added");
        this.materials[index].materialName = '';
        return;
      }

      this.materials[index].materialId = material.materialId;
      this.materials[index].materialStockQty = material.stockQty || 0;

      // Fetch Balance Qty for table row
      const fromProjectName = this.transferForm.get('fromProjectName')?.value;
      const fromSiteName = this.transferForm.get('fromSiteName')?.value;
      const project = this.originalFromProjects.find(p => p.projectName === fromProjectName);
      const site = this.originalSites.find(s => s.siteName === fromSiteName);

      if (project && site) {
        this.transferService.getBalanceQuantity(project.id, site.id, material.materialId).subscribe({
          next: (resp) => {
            if (resp && resp.success && resp.result) {
              this.materials[index].balQty = resp.result.balanceQuantity || 0;
            } else {
              this.materials[index].balQty = 0;
            }
            this.cdr.detectChanges();
          },
          error: (err) => {
            console.error("Error fetching balance qty for table row", err);
            this.materials[index].balQty = 0;
            this.cdr.detectChanges();
          }
        });
      } else {
        this.materials[index].balQty = material.stockQty || 0;
      }

      this.transferService.getScaleName(material.materialId).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.materials[index].materialUnit = resp.unitName;
            this.materials[index].materialUnitId = resp.unitId;
          }
        }
      });
    }
  }

  onDirectQtyFocus(): void {
    if (this.displayRateQty === '0.00' || this.displayRateQty === '0' || this.displayRateQty === '') {
      this.displayRateQty = '';
      this.qty = '';
    }
  }

  onTableQtyFocus(event: any, item: TransferMaterial): void {
    const currentValue = item.displayQty?.trim();

    if (currentValue === '0.00' || currentValue === '0' || currentValue === '') {
      item.displayQty = '';
    }
  }

  onTableQtyInput(item: TransferMaterial): void {
    const val = item.displayQty || '';
    const bal = item.balQty || 0;
    const stock = item.materialStockQty || 0;

    this.invalidMaterialNames.clear();

    if (val && val !== '') {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (this.isDirectTransfer) {
          if (stock > 0 && num > stock) {
            this.showAlert(`Transfer Qty cannot be greater than Stock Qty (${stock.toFixed(2)})`);
            item.qty = stock;
            item.displayQty = stock.toFixed(2);
          } else {
            item.qty = num;
          }
        } else {
          if (bal > 0 && num > bal) {
            this.showAlert(`Transfer Qty cannot be greater than Bal Qty (${bal.toFixed(2)})`);
            item.qty = bal;
            item.displayQty = bal.toFixed(2);
          } else if (stock > 0 && num > stock) {
            this.showAlert(`Transfer Qty cannot be greater than Stock Qty (${stock.toFixed(2)})`);
            item.qty = stock;
            item.displayQty = stock.toFixed(2);
          } else {
            item.qty = num;
          }
        }
        this.calculateRowAmount(item);
      }
    } else {
      item.qty = 0;
      this.calculateRowAmount(item);
    }
  }

  onTableQtyBlur(event: any, item: TransferMaterial): void {
    let val = (item.displayQty || '').trim();

    if (!val || val === '') {
      item.qty = 0;
      item.displayQty = '0.00';
    } else {
      let num = parseFloat(val);
      if (isNaN(num)) num = 0;

      // Validation logic (existing)
      const bal = item.balQty || 0;
      const stock = item.materialStockQty || 0;

      if (this.isDirectTransfer) {
        if (stock > 0 && num > stock) {
          this.showAlert(`Transfer Qty cannot be greater than Stock Qty (${stock.toFixed(2)})`);
          num = stock;
        }
      } else {
        if (bal > 0 && num > bal) {
          this.showAlert(`Transfer Qty cannot be greater than Bal Qty (${bal.toFixed(2)})`);
          num = bal;
        } else if (stock > 0 && num > stock) {
          this.showAlert(`Transfer Qty cannot be greater than Stock Qty (${stock.toFixed(2)})`);
          num = stock;
        }
      }

      item.qty = num;
      item.displayQty = num.toFixed(2);
    }

    this.calculateRowAmount(item);
  }

  onTableRateFocus(event: any, item: TransferMaterial): void {
    if (item.displayRate === '0.00' || item.displayRate === '0') {
      item.displayRate = '';
    }
  }

  onTableRateInput(item: TransferMaterial): void {
    const val = item.displayRate || '';
    if (val && val !== '') {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        item.rate = num;
        this.calculateRowAmount(item);
      }
    } else {
      item.rate = 0;
      this.calculateRowAmount(item);
    }
  }

  onTableRateBlur(event: any, item: TransferMaterial): void {
    let val = (item.displayRate || '').trim();

    if (!val || val === '') {
      item.rate = 0;
      item.displayRate = '0.00';
    } else {
      let num = parseFloat(val);
      if (isNaN(num)) num = 0;
      item.rate = num;
      item.displayRate = num.toFixed(2);
    }
    this.calculateRowAmount(item);
  }

  calculateRowAmount(item: TransferMaterial | number): void {
    let material: TransferMaterial;
    if (typeof item === 'number') {
      material = this.materials[item];
    } else {
      material = item;
    }

    if (material) {
      const qty = material.qty || 0;
      const rate = material.rate || 0;
      material.amount = qty * rate;
      this.calculateTotalCost();
    }
  }

  calculateTotalCost(): void {
    const transportCost = Number(this.transferForm.get('transportAmount')?.value) || 0;
    const materialsTotal = this.materials.reduce((sum, item) => sum + (item.amount || 0), 0);
    const total = transportCost + materialsTotal;
    this.transferForm.patchValue({ totalAmount: total.toFixed(2) }, { emitEvent: false });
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
              transferNo: response.entryAutoNo.toUpperCase(),
            });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error) => console.error('Error generating transfer number:', error),
    });
  }

  loadAddModeData(): void {
    this.fromProjectsLoading = true;
    this.transferService.getFromProjects().subscribe({
      next: (resp) => {
        if (resp.success) {
          this.originalFromProjects = resp.result;
          this.fromProjectOptions = resp.result.map(p => ({
            value: p.projectName.trim(),
            label: p.projectName.trim()
          }));
        }
        this.fromProjectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.fromProjectsLoading = false;
        console.error(err);
      }
    });
    // To Projects will be loaded via onFromProjectChange when From Project is selected
    // using ToProDiff API (getToProjectsExcludingCurrent)
  }

  onFromProjectChange(projectName: string): void {
    if (this.isTransferRequestPending) return;
    if (this.isPendingTransfer && !this.isTransferRequestPending) {
      // Pending transfer (from transfer-pending-view): reload sites only; table fills on site change
      const project = this.originalFromProjects.find(p => p.projectName === projectName);
      if (project) {
        this.sitesLoading = true;
        this.materials = [];
        this.updatePagination();
        this.transferForm.patchValue({ fromSiteName: '' });
        this.transferService.getSitesByProject(project.id).subscribe({
          next: (resp) => {
            if (resp.success) {
              this.originalSites = resp.result;
              this.siteOptions = resp.result.map((s: any) => ({
                value: s.siteName.trim(),
                label: s.siteName.trim()
              }));
            }
            this.sitesLoading = false;
            this.cdr.detectChanges();
          },
          error: () => { this.sitesLoading = false; }
        });
      }
      return;
    }

    if (this.isEditMode) {
      return;
    }

    this.transferForm.patchValue({
      fromSiteName: '',
      toProjectName: '',
      transferType: '',          // ← clear Transfer Type
      approvalNo: '',
      dcNo: '0'                  // ← reset DC No to default
    });

    // ── Clear material entry row (Direct mode inputs) ──
    this.resetMaterialInputFields();

    // ── Clear table & pagination ──
    this.materials = [];
    this.updatePagination();

    // ── Clear validation states ──
    this.invalidMaterialNames.clear();
    this.qtyValidated = false;

    // ── Reset dropdown options ──
    this.siteOptions = [];
    this.materialOptions = [];
    this.originalMaterials = [];
    this.approvalNoOptions = [];

    const project = this.originalFromProjects.find(p => p.projectName === projectName);
    if (project) {
      this.sitesLoading = true;
      this.transferService.getSitesByProject(project.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.originalSites = resp.result;
            this.siteOptions = resp.result.map(s => ({
              value: s.siteName.trim(),
              label: s.siteName.trim()
            }));
          }
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.sitesLoading = false;
        }
      });

      this.toProjectsLoading = true;
      this.transferService.getToProjectsExcludingCurrent(project.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.originalToProjects = resp.result;
            this.toProjectOptions = resp.result.map(p => ({
              value: p.projectName.trim(),
              label: p.projectName.trim()
            }));
          }
          this.toProjectsLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error(err);
          this.toProjectsLoading = false;
        }
      });
    }
  }

  onFromSiteChange(siteName: string): void {
    if (this.isTransferRequestPending) return;
    if (this.isEditMode) {
      return;
    }

    const fromProjectName = this.transferForm.get('fromProjectName')?.value;
    const project = this.originalFromProjects.find(p => p.projectName === fromProjectName);
    const site = this.originalSites.find(s => s.siteName === siteName);

    if (project && site) {
      if (this.isPendingTransfer && this.reqMasId) {
        const transferType = this.transferForm.get('transferType')?.value || 'A';
        this.loadTableFromDetLoadBasedOnNo(this.reqMasId, project.id, site.id, transferType);
      } else if (this.isTransferRequestPending && this.transferRequestId) {
      }

      // Fetch materials only for Direct transfer (not needed in pending mode)
      if (!this.isPendingTransfer) {
        this.fetchMaterialsByProjectAndSite(project.id, site.id);
      }
    }

    if (!this.isPendingTransfer) {
      this.approvalNoOptions = [];
      this.transferForm.patchValue({ approvalNo: '' });
    }
  }

  fetchMaterialsByProjectAndSite(projectId: number, siteId: number): void {
    this.materialsLoading = true;
    this.transferService.getMaterialsByProjectAndSite(projectId, siteId).subscribe({
      next: (resp) => {
        if (resp.success && resp.result) {
          this.originalMaterials = resp.result;
          this.originalMaterials = resp.result.map((m: any) => ({ ...m, materialId: m.materialId ?? m.id }));
          this.materialOptions = resp.result.map(m => ({
            value: m.materialName,
            label: m.materialName
          }));
        } else {
          this.originalMaterials = [];
          this.materialOptions = [];
        }
        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching materials:', err);
        this.originalMaterials = [];
        this.materialOptions = [];
        this.materialsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }


  fetchNoDropdown(projectId: number, siteId: number, type: string): void {
    this.approvalsLoading = true;
    this.transferService.getNoDropdown(projectId, siteId, type).subscribe({
      next: (resp: any) => {
        if (resp && resp.success && resp.result) {
          this.approvalNoOptions = resp.result.map((item: any) => ({
            value: item.ID,
            label: item.TransferNo.toUpperCase()
          }));
        } else {
          this.approvalNoOptions = [];
        }
        this.approvalsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching no dropdown:', err);
        this.approvalsLoading = false;
      }
    });
  }

  onApprovalNoChange(no: any): void {
    if (!no) return;

    const noInt = parseInt(no, 10);
    if (!noInt) return;


    console.log("noInt :", noInt)

    const fromProjectName = this.transferForm.get('fromProjectName')?.value;
    const fromSiteName = this.transferForm.get('fromSiteName')?.value;
    const transferType = this.transferForm.get('transferType')?.value;

    const project = this.originalFromProjects.find(p => p.projectName === fromProjectName);
    const site = this.originalSites.find(s => s.siteName === fromSiteName);

    if (!project || !site || !transferType) {
      console.warn('Missing project, site, or transfer type for API call');
      return;
    }

    this.loadTableFromDetLoadBasedOnNo(noInt, project.id, site.id, transferType);
  }

  onMaterialNameChange(selectedMaterialName: string): void {
    this.qtyValidated = false;
    const name = selectedMaterialName?.trim();

    if (this.transferValidator.isMaterialDuplicate(name, this.materials)) {
      this.showAlert('Material Already Exists');
      setTimeout(() => {
        this.materialName = '';
        this.resetMaterialInputFields();
        this.cdr.detectChanges();
      });
      return;
    }

    this.resetMaterialInputFields();

    if (!name) return;

    this.materialName = name;

    const material = this.originalMaterials.find(m => m.materialName === name);
    if (!material) return;

    this.currentMaterialId = material.materialId;

    if (material.stockQty !== undefined) {
      this.materialStockQty = material.stockQty.toString();
      this.displayStockQty = material.stockQty.toFixed(2);
    } else {
      this.materialStockQty = '0';
      this.displayStockQty = '0.00';
    }
    // Initialize balQty to 0, will be updated by API call
    this.balQty = '0.00';
    this.cdr.detectChanges();

    const fromProjectName = this.transferForm.get('fromProjectName')?.value;
    const fromSiteName = this.transferForm.get('fromSiteName')?.value;
    const project = this.originalFromProjects.find(p => p.projectName === fromProjectName);
    const site = this.originalSites.find(s => s.siteName === fromSiteName);

    if (project && site) {
      // Fetch Stock Qty
      this.transferService.getStockQty(project.id, site.id, this.currentMaterialId).subscribe({
        next: (resp) => {
          if (resp && resp.success && resp.data && resp.data.length > 0) {
            const stock = resp.data[0].stkQty || 0;
            this.materialStockQty = stock.toString();
            this.displayStockQty = stock.toFixed(2);
          } else {
            this.materialStockQty = '0';
            this.displayStockQty = '0.00';
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error("Error fetching stock qty", err);
          this.materialStockQty = '0';
          this.displayStockQty = '0.00';
          this.cdr.detectChanges();
        }
      });

      // Fetch Balance Qty
      this.transferService.getBalanceQuantity(project.id, site.id, this.currentMaterialId).subscribe({
        next: (resp) => {
          if (resp && resp.success && resp.result) {
            const balanceQty = resp.result.balanceQuantity || 0;
            this.balQty = balanceQty.toFixed(2);
          } else {
            this.balQty = '0.00';
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.balQty = '0.00';
          this.cdr.detectChanges();
        }
      });
    }

    this.transferService.getScaleName(this.currentMaterialId).subscribe({
      next: (resp) => {
        if (resp.success) {
          this.materialUnit = resp.unitName;
          this.currentMaterialUnitId = resp.unitId;
        }
        this.cdr.detectChanges();
      }
    });
  }

  blockNonNumeric(event: KeyboardEvent): void {
    this.transferValidator.blockNonNumeric(event);
  }

  onTransportCostFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/,/g, '');
    if (value === '0' || value === '0.00') {
      input.value = '';
      this.transferForm.get('transportAmount')?.setValue('', { emitEvent: false });
    }
  }

  onTransportCostBlur(): void {
    const control = this.transferForm.get('transportAmount');
    if (!control) return;
    const raw = (control.value ?? '').toString().trim();
    if (raw === '' || raw === '0' || raw === '0.00') {
      control.setValue('0.00', { emitEvent: false });
    } else {
      const num = parseFloat(raw.replace(/,/g, ''));
      control.setValue(isNaN(num) ? '0.00' : num.toFixed(2), { emitEvent: false });
    }
    this.calculateTotalCost();
  }

  onTransportCostInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/[^0-9.]/g, '');
    if ((value.match(/\./g) || []).length > 1) {
      value = value.substring(0, value.lastIndexOf('.'));
    }
    const parts = value.split('.');
    if (parts.length > 1 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }
    input.value = value;
    this.transferForm.get('transportAmount')?.setValue(value, { emitEvent: false });
    this.calculateTotalCost();
  }

  sanitizeDecimalInput(event: Event): void {
    this.transferValidator.sanitizeDecimalInput(event);
  }

  onRateQtyInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = this.transferValidator.sanitizeDecimalInput(event);

    if (!val || val === '') {
      this.qty = '';
      this.displayRateQty = '';
      this.qtyValidated = false;
      return;
    }

    const currentQty = parseFloat(val);
    const bal = parseFloat(this.balQty) || 0;
    const stock = parseFloat(this.materialStockQty) || 0;

    if (!isNaN(currentQty)) {
      if (stock > 0 && currentQty > stock) {
        this.showAlert('Transfer Qty cannot be greater than Stock Qty');
        this.qty = '0.00';
        this.displayRateQty = '0.00';
        input.value = '0.00';
      } else if (!this.isDirectTransfer && currentQty > bal) {
        this.showAlert('Transfer Qty cannot be greater than Bal Qty');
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

    this.qtyValidated = false;
  }

  onRateQtyBlur(): void {
    let val = this.displayRateQty;
    if (!val || val === '' || val === '0') {
      this.displayRateQty = '';
      this.qty = '';
      this.qtyValidated = false;
      return;
    }

    const num = parseFloat(val);
    if (!isNaN(num)) {
      const bal = parseFloat(this.balQty) || 0;
      const stock = parseFloat(this.materialStockQty) || 0;

      if (stock > 0 && num > stock) {
        this.showAlert('Transfer Qty cannot be greater than Stock Qty');
        this.qty = '0.00';
        this.displayRateQty = '0.00';
      } else if (!this.isDirectTransfer && num > bal) {
        this.showAlert('Transfer Qty cannot be greater than Bal Qty');
        this.qty = bal.toFixed(2);
        this.displayRateQty = bal.toFixed(2);
      } else {
        this.qty = num.toFixed(2);
        this.displayRateQty = num.toFixed(2);
      }
    } else {
      this.displayRateQty = '';
      this.qty = '';
    }
    this.qtyValidated = false;
  }

  addMaterialToTable(): void {
    const validation = this.transferValidator.validateMaterialBeforeAdd({
      materialName: this.materialName,
      materialStockQty: parseFloat(this.materialStockQty) || 0,
      materialQty: parseFloat(this.qty) || 0,
      materials: this.materials
    });

    const bal = parseFloat(this.balQty) || 0;
    const qty = parseFloat(this.qty) || 0;

    if (qty <= 0) {
      this.qtyValidated = true;
      this.showAlert('Please enter a valid Transfer quantity greater than 0.');
      return;
    }

    const stock = parseFloat(this.materialStockQty) || 0;

    if (stock > 0 && qty > stock) {
      this.qtyValidated = true;
      this.showAlert('Transfer Qty cannot be greater than Stock Qty');
      return;
    }

    if (!this.isDirectTransfer && qty > bal) {
      this.qtyValidated = true;
      this.showAlert('Transfer Qty cannot be greater than Bal Qty');
      return;
    }

    if (!validation.isValid) {
      this.qtyValidated = validation.errorField === 'qty';
      this.showAlert(validation.error || 'Invalid');
      return;
    }

    const qtyValue = parseFloat(this.qty) || 0;
    const newMaterial: TransferMaterial = {
      sno: this.materials.length + 1,
      materialId: this.currentMaterialId,
      materialName: this.materialName,
      materialUnit: this.materialUnit,
      materialUnitId: this.currentMaterialUnitId,
      materialStockQty: parseFloat(this.materialStockQty) || 0,
      qty: qtyValue,
      balQty: parseFloat(this.balQty) || 0,
      remarks: this.materialRemarks,
      rate: 0,
      amount: 0,
      displayQty: qtyValue.toFixed(2),
      displayRate: '0.00'
    };

    this.materials = [...this.materials, newMaterial];
    this.updatePagination();

    this.resetMaterialInputFields();
    this.transferForm.patchValue({ materialName: '' });
  }

  removeMaterial(index: number): void {
    const state = this.paginationService.getCurrentState();
    const actualIndex = (state.currentPage - 1) * state.entriesPerPage + index;
    const item = this.materials[actualIndex];
    if (item?.materialName) {
      this.invalidMaterialNames.delete(item.materialName);
    }
    this.materials.splice(actualIndex, 1);
    this.materials.forEach((m, i) => (m.sno = i + 1));
    this.updatePagination();
    this.calculateTotalCost();
  }

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) delete this.fieldValidationErrors[field];
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }


  validate(): boolean {
    const formValues = this.transferForm.getRawValue();
    let isValid = true;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const requiredFields = ['fromProjectName', 'fromSiteName', 'transferType', 'toProjectName', 'dcNo', 'vehicleName'];

    requiredFields.forEach(field => {
      if (!formValues[field]) {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        isValid = false;
      }

      const dcNoStr = (formValues.dcNo || '').toString().trim();
      if (!dcNoStr || dcNoStr === '0') {
        this.fieldValidationErrors['dcNo'] = true;
        this.validationErrors['dcNo'] = 'Required';
        isValid = false;
      }
    });

    if (!this.isDirectTransfer) {
      if (!formValues.approvalNo) {
        this.fieldValidationErrors['approvalNo'] = true;
        this.validationErrors['approvalNo'] = 'Required';
        isValid = false;
      }
    }

    if (!isValid) {
      return false;
    }

    if (!this.isTransferRequestPending) {
      const psValidation = this.transferValidator.validateProjectAndSite(
        formValues.fromProjectName,
        formValues.toProjectName,
        formValues.fromSiteName,
        this.originalFromProjects,
        this.originalToProjects,
        this.originalSites
      );

      if (!psValidation.isValid) {
        this.showAlert(psValidation.error || 'Invalid Selection');
        return false;
      }
    }

    // Block save if entry fields are filled but Add not clicked (regardless of table rows)
    if (this.isDirectTransfer && this.hasMaterialEntryData()) {
      this.showAlert('Material details are entered but not added to the list');
      return false;
    }

    // Check if materials table is empty
    if (!this.materials || this.materials.length === 0) {
      if (this.isEditMode) {
        this.showAlert('Update cannot be done without Material');
      } else {
        this.showAlert('Save not done without Material');
      }
      return false;
    }

    // Validate Transfer Qty based on transfer mode
    if (this.isDirectTransfer) {
      // Direct transfer: every row must have qty > 0
      const missingQty = this.materials.filter(m => !m.qty || m.qty <= 0).map(m => m.materialName);
      if (missingQty.length > 0) {
        this.invalidMaterialNames = new Set(missingQty);
        this.showAlert('Enter valid transfer qty for all rows');
        return false;
      }
    } else {
      // Pending / Transfer-request-pending: at least one row must have qty > 0
      const hasAtLeastOne = this.materials.some(m => m.qty && m.qty > 0);
      if (!hasAtLeastOne) {
        this.invalidMaterialNames = new Set(this.materials.map(m => m.materialName));
        this.showAlert('Enter transfer qty for at least one item');
        return false;
      }
    }

    // Check Transfer Qty does not exceed Bal Qty first, then Stock Qty
    const balQtyInvalid: string[] = [];
    const stockQtyInvalid: string[] = [];
    for (const m of this.materials) {
      const qty = m.qty || 0;
      const bal = m.balQty || 0;
      const stock = m.materialStockQty || 0;
      if (this.isDirectTransfer) {
        if (stock > 0 && qty > stock) stockQtyInvalid.push(m.materialName);
      } else {
        if (bal > 0 && qty > bal) {
          balQtyInvalid.push(m.materialName);
        } else if (stock > 0 && qty > stock) {
          stockQtyInvalid.push(m.materialName);
        }
      }
    }
    if (balQtyInvalid.length > 0) {
      this.invalidMaterialNames = new Set(balQtyInvalid);
      this.showAlert('Transfer Qty cannot be greater than Bal Qty');
      return false;
    }
    if (stockQtyInvalid.length > 0) {
      this.invalidMaterialNames = new Set(stockQtyInvalid);
      this.showAlert('Transfer Qty cannot be greater than Stock Qty');
      return false;
    }

    const logicValidation = this.transferValidator.validateForm({ materials: this.materials });
    if (!logicValidation.isValid) {
      this.invalidMaterialNames = new Set(logicValidation.invalidMaterialNames);
      this.showAlert(logicValidation.errors[0]);
      return false;
    }

    this.invalidMaterialNames.clear();
    return true;
  }



  saveOrUpdate(): void {
    if (!this.validate()) return;
    const form = this.transferForm.getRawValue();
    const fromProject = this.originalFromProjects.find(p => p.projectName === form.fromProjectName);
    const toProject = this.originalToProjects.find(p => p.projectName === form.toProjectName);
    const site = this.originalSites.find(s => s.siteName === form.fromSiteName);
    const totalQty = this.materials.reduce((sum, m) => sum + (m.qty || 0), 0);
    const transferType = form.transferType || "D";
    const approvalId = form.approvalNo || 0;
    const matReqMasId = transferType === 'A' ? approvalId : 0;
    const matTransReqMasId = transferType === 'R' ? approvalId : 0;
    const resolvedToProjectId = this.isTransferRequestPending
      ? this.pendingToProjectId
      : (toProject ? toProject.id : 0);
    const payload = {
      id: this.isEditMode && this.updateId ? this.updateId : 0,
      transferNo: form.transferNo,
      fromProjectId: fromProject ? fromProject.id : 0,
      toProjectId: resolvedToProjectId,
      fromSiteid: site ? site.id : 0,
      ackStatus: "P",
      matReqMasId: matReqMasId,
      matTransReqMasId: matTransReqMasId,
      remarks: form.remarks || "",
      vehicleName: form.vehicleName || "",
      driverName: form.driverName || "",
      transportAmount: Number(form.transportAmount) || 0,
      totalAmount: Number(form.totalAmount) || 0,
      entryType: transferType,
      entryDate: form.date,
      dcNo: form.dcNo || "",
      createdBy: this.authService.getEmployeeId(),
      createdDt: new Date().toISOString(),
      frProjectName: form.fromProjectName || "",
      toProjectName: form.toProjectName || "",
      frSiteName: form.fromSiteName || "",
      reqOrdNo: "",
      matTransferReqNo: "",
      approveNo: "",
      createdName: "",
      materialName: "",
      scaleName: "",
      qty: totalQty,
      approvedBy: 0,
      approveStatus: "y",
      approveDate: new Date().toISOString(),
      verifyStatus: "y",
      verifyBy: 0,
      verifyDate: new Date().toISOString(),
      materialTransLinks: this.materials.filter(m => (m.qty || 0) > 0).map(m => ({
        id: this.isEditMode ? (m.originalId || 0) : 0,
        materialTransferMasId: this.isEditMode ? this.updateId : 0,
        materialId: m.materialId,
        materialName: m.materialName,
        qty: m.qty,
        stockQty: m.materialStockQty || 0,
        balQty: m.balQty || 0,
        balTfrQty: 0,
        rate: m.rate || 0,
        ackRemarks: "",
        remarks: m.remarks || "",
        ackQty: 0,
        matReqNo: "",
        reqMasDetId: transferType === 'A' ? (m.reqMasDetId || m.originalId || 0) : 0,
        transReqDetId: transferType === 'R' ? (m.transReqDetId || m.originalId || 0) : 0,
        scaleId: m.materialUnitId || 0,
        scaleName: m.materialUnit || "",
        transReqNo: "",
        ackDiffStatus: "N",
        amount: m.amount || 0
      }))
    };

    this.transferService.addOrUpdateTransfer(payload).subscribe({
      next: (resp) => {
        if (resp.success) {
          // Determine the correct redirect URL based on the mode
          let redirectUrl = '/transfer-between-projects-list';

          if (this.isTransferRequestPending) {
            // If coming from Transfer Request (R type)
            redirectUrl = '/transfer-request-pending-view';
          } else if (this.isPendingTransfer) {
            // If coming from Pending Transfer (A type)
            redirectUrl = '/transfer-pending-view';
          }

          this.successModalService.show({
            message: resp.message || (this.isEditMode ? 'Updated Successfully' : 'Saved Successfully'),
            autoRedirectUrl: redirectUrl,
            ctaText: 'Go to List Page',
            autoHideDuration: 2000
          });
        } else {
          this.showAlert(resp.message || 'Operation Failed');
        }
      },
      error: () => {
        this.showAlert('Error Occurred');
      }
    });
  }

  onSave(): void { this.saveOrUpdate(); }
  onUpdate(): void { this.saveOrUpdate(); }

  fetchTransferById(id: number): void {
    this.updateId = id;
    this.transferService.getTransferById(id).subscribe({
      next: (resp) => {
        if (resp.success && resp.result) {
          const data = resp.result;
          this.populateFormWithData(data);
        }
      },
      error: (err) => {
        console.error("Error fetching transfer by id:", err);
        this.showAlert('Error loading transfer data');
      }
    });
  }

  private populateFormWithData(data: any): void {
    const fromProjectId = data.fromProjectId;
    const toProjectId = data.toProjectId;
    const fromSiteId = data.fromSiteid;

    const fromProject = this.originalFromProjects.find(p => p.id === fromProjectId);
    const toProject = this.originalToProjects.find(p => p.id === toProjectId);

    this.transferForm.patchValue({
      transferNo: data.transferNo,
      transferType: data.entryType ? data.entryType.trim() : 'D',
      dcNo: data.dcNo || '',
      date: data.entryDate ? data.entryDate.split('T')[0] : '',
      remarks: data.remarks,
      vehicleName: data.vehicleName,
      driverName: data.driverName,
      transportAmount: (Number(data.transportAmount) || 0).toFixed(2),
      totalAmount: data.totalAmount
    });

    this.isDirectTransfer = (data.entryType && data.entryType.trim() === 'D');

    if (fromProject) {
      this.transferForm.patchValue({ fromProjectName: fromProject.projectName.trim() });
      this.loadDependentDataForEdit(fromProjectId, fromSiteId, toProjectId, data);
    }

    if (toProject) {
      this.transferForm.patchValue({ toProjectName: toProject.projectName.trim() });
    }

    // Freeze fields in edit mode — only DC No remains editable
    this.transferForm.get('fromProjectName')?.disable();
    this.transferForm.get('fromSiteName')?.disable();
    this.transferForm.get('transferType')?.disable();
    this.transferForm.get('toProjectName')?.disable();
    this.transferForm.get('approvalNo')?.disable();
  }

  private loadDependentDataForEdit(fromProjectId: number, fromSiteId: number, toProjectId: number, data: any): void {
    this.sitesLoading = true;
    this.transferService.getSitesByProject(fromProjectId).subscribe(sResp => {
      if (sResp.success) {
        this.originalSites = sResp.result;
        this.siteOptions = sResp.result.map(s => ({
          value: s.siteName.trim(),
          label: s.siteName.trim()
        }));

        const site = this.originalSites.find(s => s.id === fromSiteId);
        if (site) {
          this.transferForm.patchValue({ fromSiteName: site.siteName.trim() });

          this.fetchMaterialsByProjectAndSite(fromProjectId, fromSiteId);

          const entryType = data.entryType ? data.entryType.trim() : 'D';
          if (entryType !== 'D') {

            const approvalNoValue = entryType === 'R' ? data.matTransReqMasId : data.matReqMasId;

            this.approvalsLoading = true;
            this.transferService.getNoDropdown(fromProjectId, fromSiteId, entryType).subscribe({
              next: (noResp: any) => {
                if (noResp && noResp.success && noResp.result) {


                  this.approvalNoOptions = noResp.result.map((item: any) => ({
                    value: item.ID,
                    label: item.TransferNo ? item.TransferNo.trim().toUpperCase() : `${item.ID}`
                  }));

                  const editLabel = (data.matTransferReqNo || '').trim().toUpperCase();
                  if (editLabel) {
                    this.approvalNoOptions = [
                      { value: approvalNoValue, label: editLabel },
                      ...this.approvalNoOptions.filter(
                        o => o.label !== editLabel
                      )
                    ];
                  }

                  setTimeout(() => {
                    this.transferForm.patchValue({ approvalNo: approvalNoValue });
                    this.cdr.detectChanges();
                  }, 100);

                }
                this.approvalsLoading = false;
                this.cdr.detectChanges();
              },
              error: (err: any) => {
                console.error('Error fetching no dropdown:', err);
                this.approvalsLoading = false;
              }
            });
          }
        }
      }
      this.sitesLoading = false;
      this.cdr.detectChanges();
    });

    this.toProjectsLoading = true;
    this.transferService.getToProjectsExcludingCurrent(fromProjectId).subscribe({
      next: (resp2) => {
        if (resp2.success) {
          this.originalToProjects = resp2.result;
          this.toProjectOptions = resp2.result.map(p => ({
            value: p.projectName.trim(),
            label: p.projectName.trim()
          }));

          const toProject = this.originalToProjects.find(p => p.id === toProjectId);
          if (toProject) {
            setTimeout(() => {
              this.transferForm.patchValue({ toProjectName: toProject.projectName.trim() });
              this.cdr.detectChanges();
            }, 100);
          }
        }
        this.toProjectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error("Error fetching to projects:", err);
        this.toProjectsLoading = false;
      }
    });

    this.materials = (data.materialTransLinks || []).map((m: any, index: number) => ({
      sno: index + 1,
      originalId: m.id,
      materialId: m.materialId,
      materialName: m.materialName.trim(),
      materialUnit: m.scaleName ? m.scaleName.trim() : '',
      materialUnitId: m.scaleId || 0,
      materialStockQty: m.stockQty || 0,
      qty: m.qty,
      balQty: m.balQty || 0,
      rate: m.rate || 0,
      amount: (m.qty || 0) * (m.rate || 0),
      displayQty: (m.qty || 0).toFixed(2),
      displayRate: (m.rate || 0).toFixed(2),
      remarks: m.ackRemarks || '',
      reqMasDetId: m.reqMasDetId || 0,       // ← ADD THIS
      transReqDetId: m.transReqDetId || 0,   // ← ADD THIS
    }));

    this.materials.forEach(m => {
      if (!m.materialUnit || m.materialUnit === '') {
        this.transferService.getScaleName(m.materialId).subscribe(uResp => {
          if (uResp.success) {
            m.materialUnit = uResp.unitName;
            m.materialUnitId = uResp.unitId;
            this.cdr.detectChanges();
          }
        });
      }
    });

    this.updatePagination();
    this.calculateTotalCost();
    this.cdr.detectChanges();
  }

  clearForm(): void {
    this.transferForm.reset();
    this.transferForm.patchValue({
      date: this.getCurrentDate(),
      transferType: '',
      preparedBy: this.authService.getEmployeeName(),
      transportAmount: '0.00',
      totalAmount: 0,
      dcNo: '0'
    });

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidMaterialNames.clear();
    this.resetMaterialInputFields();
    this.isDirectTransfer = false;
    this.materials = [];
    this.paginatedMaterials = [];
    this.updatePagination();
    this.generateNextTransferNo();
    this.cdr.detectChanges();
  }

  onCancel(): void {
    if (this.isTransferRequestPending) {
      this.router.navigate(['/transfer-request-pending-view']);
    } else if (this.isPendingTransfer) {
      this.router.navigate(['/transfer-pending-view']);
    } else {
      this.router.navigate(['/transfer-between-projects-list']);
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

  onDcNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    if (input.value === '0') {
      input.value = '';
    }
  }

  onDcNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    if (value === '') {
      this.transferForm.patchValue({ dcNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }
}
