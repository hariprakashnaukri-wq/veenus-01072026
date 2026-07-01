import {
  ChangeDetectorRef,
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { PurchaseOrderAmdRateService } from './purchase-order-amd-rate.service';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';

interface AmendmentMaterialRate {
  sno: number;
  req_mas_det_id: number;
  id: number;
  detailId: number;
  materialId: number;
  materialName: string;
  unit: string;
  scaleId: number;
  poRate: number;
  sgstPer: number;
  cgstPer: number;
  igstPer: number;
  amdRate: number;
  amdSgstPer: number;
  amdCgstPer: number;
  amdIgstPer: number;
  discntPercentage: number;
  gstRevised: boolean;
}

@Component({
  selector: 'app-purchase-order-amd',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent
  ],
  templateUrl: './purchase-order-amd-rate.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PurchaseOrderAmdRate implements OnInit {
  amendmentForm!: FormGroup;
  invalidRateRows = new Set<number>();
  poNo: number = 0;
  mode: string = "";
  fromPage!: string;
  isBillEntry: boolean = false;
  isApproveMode: boolean = false;
  amdId: number = 0;  // ADD THIS
  podeid: string = '';  // ADD THIS
  projectId: number = 0;
  maxDate: string = this.getCurrentDate();
  isEditMode: boolean = false;  // ADD THIS
  isRevertMode: boolean = false;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  materials: AmendmentMaterialRate[] = [];
  scaleMapping: { [key: number]: string } = {};

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Purchase Order Rate Amendment',
    redirectURL: '/purchase-order-amd-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    private PurchaseOrderAmdRateService: PurchaseOrderAmdRateService,
    public navigationHistory: NavigationHistoryService
  ) { }

  ngOnInit(): void {
    this.initializeForm();

    const state = history.state;

    this.route.queryParams.subscribe({
      next: (params) => {
        this.poNo = Number(params['PONO']) || 0;
        this.amdId = Number(params['AMDID']) || 0;
        this.podeid = params['podeid'];
        this.mode = (params['mode'] || '').toLowerCase();
        this.fromPage = state?.from;

        if (this.fromPage === "bill-entry") {
          this.isBillEntry = true;
        } else if (this.fromPage === "po-rate-amd-approval") {
          this.isApproveMode = true;
        }

        this.isEditMode = this.mode === 'approve' && this.amdId > 0;

        console.log("mode from amd :", this.mode);
        this.isRevertMode = this.mode === 'revert' && this.amdId > 0;

        if (!this.poNo) {
          this.showAlert('Invalid Purchase Order');
          this.router.navigate(['/purchase-order-amd-list']);
          return;
        }

        const navigation = this.router.getCurrentNavigation();
        if (navigation?.extras?.state) {
          this.projectId = navigation.extras.state['projectID'] || 0;
        }

        // ────────────────────────────────────────────────
        // Data loading logic
        // ────────────────────────────────────────────────
        if (this.isEditMode || this.isRevertMode) {
          this.fetchAmendmentMasterDataForEdit();
          this.fetchRateAmendmentDetailsForEdit();
        } else {
          this.fetchAmendmentNo();
          this.fetchAmendmentMasterData();
          this.fetchRateAmendmentDetails();
        }

        this.cdr.detectChanges();
      },
      error: () => {
        this.showAlert('Error reading route parameters');
      }
    });
  }

  private formatDateToISO(dateStr: string): string {
    if (!dateStr || dateStr.trim() === '') return '';

    const months: { [key: string]: string } = {
      'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04', 'may': '05', 'jun': '06',
      'jul': '07', 'aug': '08', 'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12',
      'January': '01', 'February': '02', 'March': '03', 'April': '04', 'May': '05',
      'June': '06', 'July': '07', 'August': '08', 'September': '09', 'October': '10',
      'November': '11', 'December': '12'
    };

    const parts = dateStr.trim().split(/[-/ ]+/);
    if (parts.length !== 3) return '';

    let day: string, month: string, year: string;

    if (parts[0].length === 2 && isNaN(Number(parts[1]))) {
      day = parts[0].padStart(2, '0');
      const mon = parts[1].substring(0, 3).toLowerCase();
      month = months[mon] || '01';
      year = parts[2];
    } else {
      day = parts[0].padStart(2, '0');
      const mon = parts[1].substring(0, 3).toLowerCase();
      month = months[mon] || '01';
      year = parts[2];
    }

    if (!year || year.length !== 4 || !month || !day) return '';
    return `${year}-${month}-${day}`;
  }

  initializeForm(): void {
    this.amendmentForm = this.fb.group({
      amendmentNo: [{ value: '', disabled: true }],
      projectName: [{ value: '', disabled: true }],
      siteName: [{ value: '', disabled: true }],
      supplierName: [{ value: '', disabled: true }],
      poNo: [{ value: '', disabled: true }],
      poDate: [{ value: '', disabled: true }],
      amendmentDate: [this.getCurrentDate(), Validators.required],
      amendmentType: [{ value: 'DIRECT', disabled: true }],
      remarks: [''],
      preparedBy: [{ value: 'ADMIN', disabled: true }],
      projectId: [0],
      siteId: [0],
      supplierId: [0],  // ADD THIS
    });
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // ========== ADD MODE APIs ==========
  fetchAmendmentNo(): void {
    this.PurchaseOrderAmdRateService.getAmendmentNo().subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response?.success && response.entryAutoNo) {
            this.amendmentForm.patchValue({ amendmentNo: response.entryAutoNo });
          }
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          console.error('getAmendmentNo failed', err);
          this.amendmentForm.patchValue({ amendmentNo: '' });
          this.cdr.detectChanges();
        });
      }
    });
  }

  fetchAmendmentMasterData(): void {
    const param = this.amdId > 0 ? this.amdId : this.poNo;
    const paramType = this.amdId > 0 ? 'amdid' : 'poid';

    this.PurchaseOrderAmdRateService.getAmendmentMaster(param, paramType).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response?.success && response.result?.length > 0) {
            const data = response.result[0];
            const formattedPoDate = this.formatDateToISO(data.Pur_ord_date || '');

            this.amendmentForm.patchValue({
              projectName: (data.ProjectName || '').trim(),
              siteName: (data.SiteName || '').trim(),
              supplierName: (data.SupplierName || '').trim(),
              poNo: (data.Pur_ord_No || '').trim(),
              poDate: formattedPoDate,
              remarks: data.remarks || '',
              projectId: data.Projectid || 0,
              siteId: data.siteid || 0,
            });
          }
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          console.error('getAmendmentMaster failed', err);
          this.showAlert('Failed to load purchase order details');
          this.cdr.detectChanges();
        });
      }
    });
  }

  //   {
  //     "id": 42,
  //     "itemid": 7202,
  //     "itemname": "CEMENT OPC 53",
  //     "Unit": 11,
  //     "AMDRate": 0,
  //     "SitChk": 0,
  //     "PoRate": 100.00,
  //     "SGSTPer": 0.00,
  //     "CGSTPer": 0.00,
  //     "IGSTPer": 0.00,
  //     "AMD_SGSTPer": 0.00,
  //     "AMD_CGSTPer": 0.00,
  //     "AMD_IGSTPer": 0.00
  // },


  fetchRateAmendmentDetails(): void {

    const param = this.amdId > 0 ? this.amdId : this.poNo;
    const paramType = this.amdId > 0 ? 'amdid' : 'poid';

    console.log(`Fetching details using: ${paramType} = ${param}`);

    this.PurchaseOrderAmdRateService.getRateAmendmentDetails(param, this.podeid).subscribe({
      next: (response) => {
        if (response?.success && response.result?.length > 0) {
          const newMaterials = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            req_mas_det_id: 0,
            id: item.id || 0,
            detailId: 0,
            materialId: item.itemid || 0,
            materialName: (item.itemname || '').trim(),
            unit: item.ScaleName ?? '',
            scaleId: item.Unit || 0,
            poRate: Number(item.PoRate) || 0,
            sgstPer: Number(item.SGSTPer) || 0,
            cgstPer: Number(item.CGSTPer) || 0,
            igstPer: Number(item.IGSTPer) || 0,
            amdRate: Number(item.AMDRate) || 0,
            amdSgstPer: Number(item.AMD_SGSTPer) || 0,
            amdCgstPer: Number(item.AMD_CGSTPer) || 0,
            amdIgstPer: Number(item.AMD_IGSTPer) || 0,
            discntPercentage: Number(item.DiscntPercentage) || 0,
            gstRevised: !!item.SitChk,
          }));

          // After building newMaterials array, sync cgst = sgst if sgst > 0
          newMaterials.forEach((m: AmendmentMaterialRate) => {
            if (m.amdSgstPer > 0) {
              m.amdCgstPer = m.amdSgstPer;
              m.amdIgstPer = 0;
            } else if (m.amdIgstPer > 0) {
              m.amdSgstPer = 0;
              m.amdCgstPer = 0;
            }
          });

          this.ngZone.run(() => {
            this.materials = newMaterials;
            this.cdr.detectChanges();
          });
        } else {
          this.ngZone.run(() => {
            this.materials = [];
            this.cdr.detectChanges();
          });
        }
      },
      error: (err) => {
        this.ngZone.run(() => {
          console.error('getRateAmendmentDetails failed', err);
          this.materials = [];
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ========== EDIT MODE APIs ==========
  fetchAmendmentMasterDataForEdit(): void {
    this.PurchaseOrderAmdRateService.getRateAmendmentMaster(this.amdId, this.poNo).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response?.success && response.result?.length > 0) {
            const data = response.result[0];
            const formattedPoDate = this.formatDateToISO(data.Pur_ord_date || '');
            const formattedAmdDate = this.formatDateToISO(data.puramddate || '');


            this.amendmentForm.patchValue({
              amendmentNo: (data.PurAmdno || '').trim(),
              projectName: (data.ProjectName || '').trim(),
              siteName: (data.SiteName || '').trim(),
              supplierName: (data.SupplierName || '').trim(),
              poNo: (data.Pur_ord_No || '').trim(),
              poDate: formattedPoDate,
              amendmentDate: formattedAmdDate,
              remarks: data.Remarks || '',
              preparedBy: data.Preparedbyname || 'ADMIN',
              projectId: data.Projectid || 0,
              siteId: data.Siteid || 0,
              supplierId: data.Supplierid || 0,
            });
          }
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          console.error('getRateAmendmentMaster failed', err);
          this.showAlert('Failed to load amendment master data');
          this.cdr.detectChanges();
        });
      }
    });
  }

  onDiscntPercentageInput(event: Event, material: AmendmentMaterialRate): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    material.discntPercentage = parseFloat(val) || 0;
  }

  fetchRateAmendmentDetailsForEdit(): void {
    this.PurchaseOrderAmdRateService.getRateAmendmentDetailsForEdit(this.amdId).subscribe({
      next: (response) => {
        if (response?.success && response.result?.length > 0) {
          const newMaterials = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            req_mas_det_id: 0,
            id: item.id || 0,
            detailId: item.id || 0,
            materialId: item.itemid || 0,
            materialName: (item.itemname || '').trim(),
            unit: item.ScaleName ?? '',
            scaleId: item.Unit || 0,
            poRate: Number(item.PoRate) || 0,
            sgstPer: Number(item.SGSTPer) || 0,
            cgstPer: Number(item.CGSTPer) || 0,
            igstPer: Number(item.IGSTPer) || 0,
            amdRate: Number(item.AMDRate) || 0,
            amdSgstPer: Number(item.SGSTPercentage) || 0,
            amdCgstPer: Number(item.CGSTPercentage) || 0,
            amdIgstPer: Number(item.IGSTPercentage) || 0,
            discntPercentage: Number(item.DiscntPercentage) || 0,
            gstRevised: !!item.SitChk,
          }));
          // After building newMaterials array, sync cgst = sgst if sgst > 0
          newMaterials.forEach((m: AmendmentMaterialRate) => {
            if (m.amdSgstPer > 0) {
              m.amdCgstPer = m.amdSgstPer;
              m.amdIgstPer = 0;
            } else if (m.amdIgstPer > 0) {
              m.amdSgstPer = 0;
              m.amdCgstPer = 0;
            }
          });

          this.ngZone.run(() => {
            this.materials = newMaterials;
            this.cdr.detectChanges();
          });
        } else {
          this.ngZone.run(() => {
            this.materials = [];
            this.cdr.detectChanges();
          });
        }
      },
      error: (err) => {
        this.ngZone.run(() => {
          console.error('getRateAmendmentDetailsForEdit failed', err);
          this.materials = [];
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ========== INPUT HANDLERS ==========
  onAmdFieldFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value.trim();

    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  onAmdRateInput(event: Event, material: AmendmentMaterialRate): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    material.amdRate = parseFloat(val) || 0;
    if (material.amdRate > 0) {
      this.invalidRateRows.delete(material.sno); // ← clear error on valid input
    }
  }

  onAmdSgstInput(event: Event, material: AmendmentMaterialRate): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    const num = parseFloat(val) || 0;

    material.amdSgstPer = num;
    material.amdCgstPer = num; // auto-mirror to C-GST

    // If S-GST has value → clear and disable I-GST
    if (num > 0) {
      material.amdIgstPer = 0;
    }

    this.cdr.detectChanges();
  }

  onAmdCgstInput(event: Event, material: AmendmentMaterialRate): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    material.amdCgstPer = parseFloat(val) || 0;
  }

  onAmdIgstInput(event: Event, material: AmendmentMaterialRate): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^\d.]/g, '');
    const num = parseFloat(val) || 0;

    material.amdIgstPer = num;

    // If I-GST has value → clear S-GST and C-GST
    if (num > 0) {
      material.amdSgstPer = 0;
      material.amdCgstPer = 0;
    }

    this.cdr.detectChanges();
  }

  onGstRevisedChange(material: AmendmentMaterialRate, event: Event): void {
    material.gstRevised = (event.target as HTMLInputElement).checked;
  }

  onQtyBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    if (!val || val === '' || val === '0' || val === '.') {
      input.value = '0.00';
    } else {
      const num = parseFloat(val);
      if (!isNaN(num) && num >= 0) {
        input.value = num.toFixed(2);
      } else {
        input.value = '0.00';
      }
    }
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
    });
  }

  // ========== SAVE LOGIC ==========
  onSave(): void {
    this.amendmentForm.markAllAsTouched();

    if (this.amendmentForm.invalid) {
      this.showAlert('Please fill all required fields');
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert('No materials to save');
      return;
    }

    // Track which rows are missing rate
    this.invalidRateRows.clear();
    this.materials.forEach(m => {
      if (!m.amdRate || m.amdRate <= 0) {
        this.invalidRateRows.add(m.sno);
      }
    });

    if (this.invalidRateRows.size > 0) {
      this.showAlert('Please enter Amendment Rate for all materials');
      return;
    }


    // For REVERT mode → allow save even if no visible changes (business may want to revert anyway)
    const hasChanges = this.materials.some(m =>
      m.amdRate !== m.poRate ||
      m.amdSgstPer !== m.sgstPer ||
      m.amdCgstPer !== m.cgstPer ||
      m.amdIgstPer !== m.igstPer ||
      m.gstRevised
    );

    if (!hasChanges && !this.isRevertMode) {
      this.showAlert('No rate or GST changes made');
      return;
    }

    const payload = this.buildSavePayload();


    if (this.mode === 'approval') {
      payload.amdStatus = 'Y';
    } else if (this.isRevertMode) {
      payload.amdStatus = 'N';
    } else {
      payload.amdStatus = this.isEditMode ? 'Y' : 'N';
    }

    let saveObservable;

    if (this.isRevertMode) {
      saveObservable = this.PurchaseOrderAmdRateService.revertAmendmentRate(this.amdId, payload);
    } else if (this.isEditMode || this.mode === 'approval') {
      saveObservable = this.PurchaseOrderAmdRateService.updateAmendmentRate(this.amdId, payload);
    } else {
      saveObservable = this.PurchaseOrderAmdRateService.addAmendmentRate(payload);
    }


    // redirection condition part
    let redircetingTo: string = "purchase-order-amd-list";
    if (this.isBillEntry) {
      redircetingTo = "supplier-bill-pending";
    } else if (this.isApproveMode) {
      redircetingTo = "po-rate-amd-approval";
    } else {
      redircetingTo = "purchase-order-amd-list";
    }


    saveObservable.subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          let actionVerb = 'saved';
          if (this.isEditMode) actionVerb = 'updated';
          if (this.isRevertMode) actionVerb = 'reverted';

          this.successModalService.show({
            message: response?.result || `Rate amendment successfully ${actionVerb}.`,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate([`/${redircetingTo}`]),
            autoHideDuration: 2000,
            autoRedirectUrl: `/${redircetingTo}`,
          });
        });
      },
      error: (err) => {
        const action = this.isRevertMode ? 'revert' : (this.isEditMode ? 'update' : 'save');
        const msg = err?.error?.message || `Failed to ${action} amendment`;
        this.showAlert(msg);
      }
    });
  }

  buildSavePayload(): any {
    const formValue = this.amendmentForm.getRawValue();
    const now = new Date().toISOString();

    const projectID = this.amendmentForm.get('projectId')?.value || 0;
    const siteID = this.amendmentForm.get('siteId')?.value || 0;
    const supplierID = this.amendmentForm.get('supplierId')?.value || 0;

    // Determine amdStatus based on mode (approval gets 'Y')
    let amdStatus = 'N'; // default new/revert
    if (this.mode === 'approval' || this.isEditMode) {
      amdStatus = 'Y'; // approved or edited → 'Y'
    }

    return {
      id: this.isRevertMode || this.isEditMode ? this.amdId : 0,
      amdNo: formValue.amendmentNo || '',
      amdDate: formValue.amendmentDate || this.getCurrentDate(),
      amdType: 'R',
      inwardType: 'P',
      projectID: projectID,
      siteID: siteID,
      purOrdMasId: this.poNo,
      workOrdMasId: 0,
      inwardId: 0,
      totalAmount: 0,
      remarks: formValue.remarks || '',
      createdBy: 1,
      createdDt: now,
      approveBy: 0,
      amdStatus: amdStatus,
      approveDate: now,
      materialPurOrdAmdDetLink: this.materials.map(m => ({
        id: this.isRevertMode || this.isEditMode ? m.detailId : 0,
        materialPurOrdAmdMasID: this.isRevertMode || this.isEditMode ? this.amdId : 0,
        purOrdDetId: m.id,
        workOrdDetId: 0,
        materialID: m.materialId,
        scaleID: m.scaleId,
        rate: m.amdRate || 0,
        sgstPercentage: m.amdSgstPer || 0,
        cgstPercentage: m.amdCgstPer || 0,
        igstPercentage: m.amdIgstPer || 0,
        discntPercentage: m.discntPercentage || 0,
        gstRevised: !!m.gstRevised,
        addQty: 0,
        lessQty: 0,
      }))
    };
  }

  goBack(): void {
    if (this.isBillEntry) {
      this.router.navigate(['/supplier-bill-pending'])
    } else {
      this.navigationHistory.goBack();
    }
  }
}
