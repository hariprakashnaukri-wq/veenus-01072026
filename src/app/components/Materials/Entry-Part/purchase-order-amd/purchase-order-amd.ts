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
import { PurchaseOrderAmdService } from './purchase-order-amd.service';
import { forkJoin } from 'rxjs';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { environment } from '../../../../../environment/environment';
import { HttpClient } from '@angular/common/http';
import { DeleteModalComponent } from "../../../../shared/form/modal/delete-modal/delete-modal";

interface AmendmentMaterial {
  sno: number;
  req_mas_det_id: number;
  id: number;
  amdDetId: number;       // ← add
  purOrdDetId: number;    // ← add
  materialId: number;
  materialName: string;
  poQty: number;
  unit: string;
  scaleId: number;
  inwQty: number;
  addQty: number;
  lessQty: number;
  qtyPlusPlus: number;
  qtyMinusMinus: number;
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
    AlertModalComponent,
    DeleteModalComponent
  ],
  templateUrl: './purchase-order-amd.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PurchaseOrderAmdComponent implements OnInit {
  // Form
  amendmentForm!: FormGroup;
  isRevertMode: boolean = false;
  isApproveMode: boolean = false;
  // State
  poNo: number = 0;
  amdId: number = 0;
  mode: string = "";
  projectId: number = 0;
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Materials Table
  materials: AmendmentMaterial[] = [];

  siteId: number = 0;      // ← new
  inwardId: number = 0;

  fromPage!: string;
  fromAmdApproval: boolean = false;

  // Scale/Unit mapping
  scaleMapping: { [key: number]: string } = {};

  // Delete modal state
  deleteModalOpen = false;
  deleteItemDetails: { label: string; value: string }[] = [];
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage = '';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Purchase Order Qty Amendment',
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
    private purchaseOrderAmdService: PurchaseOrderAmdService,
    private authService: AuthService,
    public navigationService: NavigationHistoryService,
    public http: HttpClient
  ) { }


  ngOnInit(): void {
    this.initializeForm();
    const state = history.state || {};

    this.route.queryParams.subscribe(params => {
      this.poNo = Number(params['PONO']) || 0;
      this.amdId = Number(params['AMDID']) || 0;
      this.mode = (params['mode'] || 'create').toLowerCase();
      this.fromPage = state?.from || params['from'] || '';

      this.isRevertMode = this.mode === 'revert' && this.amdId > 0;
      this.isApproveMode = this.mode === 'approve' || this.mode === 'approval' && this.amdId > 0;
      const isEditLike = this.mode === 'edit' || this.isApproveMode || this.isRevertMode;

      if (this.fromPage === 'po-qty-amd-approval') {
        this.fromAmdApproval = true;
      }

      if (!this.poNo) {
        this.showAlert('Invalid Purchase Order');
        setTimeout(() => this.router.navigate(['/purchase-order-amd-list']), 2000);
        return;
      }

      // Try to get projectId from navigation state (fallback)
      const navigation = history.state;
      this.projectId = navigation?.projectID || 0;

      console.log(`[ngOnInit] Mode: ${this.mode} | amdId: ${this.amdId} | poNo: ${this.poNo} | initial projectId from state: ${this.projectId}`);
      console.log(`[ngOnInit] isEditLike: ${isEditLike} | isApproveMode: ${this.isApproveMode} | isRevertMode: ${this.isRevertMode}`);

      // Prepare API calls
      const observables = [
        // Master data - use amdId for edit/approve/revert, poNo for create
        this.purchaseOrderAmdService.getAmendmentMaster(
          isEditLike || this.isApproveMode ? this.amdId : this.poNo,
          isEditLike || this.isApproveMode ? 'amdid' : 'poid'
        ),
        // Details - same logic
        this.purchaseOrderAmdService.getQtyAmendmentDetails(
          isEditLike || this.isApproveMode ? this.amdId : this.poNo,
          isEditLike || this.isApproveMode ? 'amdid' : 'poid'
        ),
      ];

      this.fetchAmendmentDetails();  // <-- call details separately to log params clearly

      // Only get new amendment number in create mode
      if (!isEditLike) {
        observables.unshift(this.purchaseOrderAmdService.getAmendmentNo());
      }

      forkJoin(observables).subscribe({
        next: (results) => {
          let idx = 0;

          // 1. Amendment number (only in create mode)
          if (!isEditLike) {
            const noRes = results[idx++];
            if (noRes?.success && noRes.entryAutoNo) {
              this.amendmentForm.patchValue({
                amendmentNo: noRes.entryAutoNo.trim()
              });
              console.log('[ngOnInit] New amendmentNo generated:', noRes.entryAutoNo.trim());
            } else {
              this.amendmentForm.patchValue({ amendmentNo: '' });
              console.warn('[ngOnInit] Failed to generate amendment number');
            }
          }

          // 2. Master data
          const masterRes = results[idx++];
          if (masterRes?.success && masterRes.result?.length > 0) {
            const data = masterRes.result[0];

            // IMPORTANT: Extract IDs from API response
            this.projectId = Number(data.Projectid || data.projectId || data.ProjectID || data.project_id || 0);
            this.siteId = Number(data.siteid || data.siteId || data.SiteID || data.site_id || 0);
            this.inwardId = Number(data.inward_id || data.InwardId || data.InwardID || 0);

            const formattedPoDate = this.formatDateToISO(
              data.Pur_ord_date ||
              data.pur_ordAmd_date ||
              data.PODate ||
              data.poDate ||
              ''
            );

            this.amendmentForm.patchValue({
              // In edit/approve/revert modes → use existing amendment number from API
              amendmentNo: isEditLike
                ? (data.pur_ordAmd_No || data.AmdNo || data.amdNo || data.amendmentNo || 'ERR-NO-AMDN').trim()
                : this.amendmentForm.get('amendmentNo')?.value || 'NEW',

              projectName: (data.ProjectName || data.projectName || '').trim(),
              siteName: (data.SiteName || data.siteName || '').trim(),
              supplierName: (data.SupplierName || data.supplierName || '').trim(),
              poNo: (data.Pur_ord_No || data.PurchaseOrdNo || data.PurchaseOrdno || '').trim(),
              poDate: formattedPoDate,
              remarks: data.remarks || data.Remarks || '',
            });

            console.log('[ngOnInit] Master data loaded:', {
              projectId: this.projectId,
              siteId: this.siteId,
              projectName: this.amendmentForm.get('projectName')?.value,
              siteName: this.amendmentForm.get('siteName')?.value,
              amendmentNo: this.amendmentForm.get('amendmentNo')?.value
            });
          } else {
            console.warn('[ngOnInit] No master data returned or empty result');
          }

          // 3. Details / materials
          const detailsRes = results[idx];
          if (detailsRes?.success && detailsRes.result?.length > 0) {

            console.log("detailsRes.result? :", detailsRes.result)
            // Inside forkJoin next handler → materials mapping block
            this.materials = detailsRes.result.map((item: any, index: number) => ({
              sno: index + 1,
              req_mas_det_id: item.req_mas_det_id || 0,
              id: item.AmdDetId || 0,
              amdDetId: item.AmdDetId || 0,
              purOrdDetId: item.PurOrdDetId || 0,
              materialId: item.Materialid || item.materialID || 0,
              materialName: (item.MaterialName || item.materialName || '').trim(),
              unit: item.ScaleName || item.unitName || '',
              scaleId: item.scale || item.scaleID || 0,

              // ────────────────────────────────────────────────
              // Force plain number (no comma) and exactly 2 decimal places
              poQty: Number((item.poqty ?? item.POQty ?? 0).toFixed(2)),
              inwQty: Number((item.inwqty ?? item.inwardQty ?? 0).toFixed(2)),
              addQty: Number((item.ADDqty ?? item.addQty ?? 0).toFixed(2)),
              lessQty: Number((item.LESSqty ?? item.lessQty ?? 0).toFixed(2)),
              qtyPlusPlus: Number((item.ADDqty ?? item.addQty ?? 0).toFixed(2)),
              qtyMinusMinus: Number((item.LESSqty ?? item.lessQty ?? 0).toFixed(2)),
              // ────────────────────────────────────────────────
            }));

            console.log(`[ngOnInit] Loaded ${this.materials.length} material lines`);
          } else {
            this.materials = [];
            console.log('[ngOnInit] No materials found');
          }

          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('[ngOnInit] Failed to load amendment data:', err);
          this.showAlert('Failed to load purchase order amendment details');
          this.cdr.detectChanges();
        }
      });
    });
  }

  private formatDateToISO(dateStr: string): string {
    if (!dateStr || dateStr.trim() === '') {
      return '';
    }

    // Handle common formats like "05-Feb-2026", "05-Feb-2026", etc.
    const months: { [key: string]: string } = {
      'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04', 'may': '05', 'jun': '06',
      'jul': '07', 'aug': '08', 'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12',
      'January': '01', 'February': '02', 'March': '03', 'April': '04', 'May': '05',
      'June': '06', 'July': '07', 'August': '08', 'September': '09', 'October': '10',
      'November': '11', 'December': '12'
    };

    // Try to split by common separators
    const parts = dateStr.trim().split(/[-/ ]+/);
    if (parts.length !== 3) {
      console.warn('Unrecognized date format:', dateStr);
      return ''; // or return a fallback
    }

    let day: string, month: string, year: string;

    // Detect order: most common is DD-MMM-YYYY or DD-Month-YYYY
    if (parts[0].length === 2 && isNaN(Number(parts[1]))) {
      // DD-MMM-YYYY
      day = parts[0].padStart(2, '0');
      const mon = parts[1].substring(0, 3).toLowerCase();
      month = months[mon] || '01';
      year = parts[2];
    } else if (parts[2].length === 4) {
      // Possible YYYY-MM-DD already (but unlikely from your API)
      return dateStr;
    } else {
      // Fallback - assume DD-MMM-YYYY
      day = parts[0].padStart(2, '0');
      const mon = parts[1].substring(0, 3).toLowerCase();
      month = months[mon] || '01';
      year = parts[2];
    }

    // Validate roughly
    if (!year || year.length !== 4 || !month || !day) {
      return '';
    }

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
      amendmentDate: [this.getCurrentDate(), Validators.required],   // ← this must be yyyy-mm-dd
      amendmentType: [{ value: 'DIRECT', disabled: true }],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });
  }


  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;   // MUST be 2026-02-05
  }

  fetchAmendmentNo(): void {
    this.purchaseOrderAmdService.getAmendmentNo().subscribe({
      next: (response) => {
        if (response?.success && response.entryAutoNo) {
          this.amendmentForm.patchValue({
            amendmentNo: response.entryAutoNo,
          });
        }
      },
      error: (error) => {
        console.error('Error fetching amendment number:', error);
        this.amendmentForm.patchValue({ amendmentNo: '' });
      },
    });
  }

  fetchAmendmentMasterData(): void {
    let methodParams = this.mode === "edit" ? this.amdId : this.poNo;
    let paramsType = this.mode === "edit" ? "amdid" : "poid";

    this.purchaseOrderAmdService.getAmendmentMaster(methodParams, paramsType).subscribe({
      next: (response) => {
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
          });

          console.log('Formatted poDate for input type=date:', formattedPoDate);
        }
      },
      error: (error) => {
        console.error('Error fetching amendment master data:', error);
        this.showAlert('Failed to load purchase order details');
      },
    });
  }

  fetchAmendmentDetails(): void {
    // Always prefer amdId if available (edit/approve)
    const param = this.amdId > 0 ? this.amdId : this.poNo;
    const paramType = this.amdId > 0 ? 'amdid' : 'poid';

    console.log('Fetching amendment details with params:', { param, paramType });

    console.log(`Fetching details using: ${paramType} = ${param}`);

    this.purchaseOrderAmdService.getQtyAmendmentDetails(param, paramType).subscribe({
      next: (response) => {

        console.log('Amendment details response:', response);

        if (response?.success && response.result) {

          console.log("response :", response.result);

          this.materials = response.result.map((item: any, index: number) => ({
            sno: index + 1,
            req_mas_det_id: item.req_mas_det_id || 0,
            id: item.AmdDetId || 0,
            amdDetId: item.AmdDetId || 0,       // ← add
            purOrdDetId: item.PurOrdDetId || 0, // ← add
            materialId: item.Materialid || 0,
            materialName: (item.MaterialName || '').trim(),
            unit: item.ScaleName || '',
            scaleId: item.scale || 0,

            poQty: parseFloat((item.poqty ?? item.POQty ?? 0).toFixed(2)),
            inwQty: parseFloat((item.inwqty ?? item.inwardQty ?? 0).toFixed(2)),
            addQty: parseFloat((item.ADDqty ?? item.addQty ?? 0).toFixed(2)),
            lessQty: parseFloat((item.LESSqty ?? item.lessQty ?? 0).toFixed(2)),
            qtyPlusPlus: parseFloat((item.ADDqty ?? item.addQty ?? 0).toFixed(2)),
            qtyMinusMinus: parseFloat((item.LESSqty ?? item.lessQty ?? 0).toFixed(2)),
          }));
        } else {
          this.materials = [];
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error fetching amendment details:', error);
        this.showAlert('Failed to load amendment details');
        this.materials = [];
      },
    });
  }

  formatQty(value: number): string {
    return value.toFixed(2);
  }

  onQtyPlusPlusInput(event: Event, material: AmendmentMaterial): void {
    const input = event.target as HTMLInputElement;
    // Remove any commas that browser might insert
    let value = input.value.replace(/,/g, '').replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;           // ← no toLocaleString or commas
    material.qtyPlusPlus = Number(value) || 0;  // ← use Number()
  }

  onQtyMinusMinusInput(event: Event, material: AmendmentMaterial): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/,/g, '').replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;
    material.qtyMinusMinus = Number(value) || 0;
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

  onQtyFocus(event: Event): void {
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

  // Open modal with item details
  openRevertDeleteModal(): void {
    if (!this.amdId) {
      this.showAlert('No amendment ID found');
      return;
    }

    // Optional: show some context in modal
    this.deleteItemDetails = [
      { label: 'Amendment No', value: this.amendmentForm.get('amendmentNo')?.value || '—' },
      { label: 'PO No', value: this.amendmentForm.get('poNo')?.value || '—' },
      { label: 'Project', value: this.amendmentForm.get('projectName')?.value || '—' },
      { label: 'Site', value: this.amendmentForm.get('siteName')?.value || '—' }
    ];

    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
    this.deleteModalOpen = true;
    this.cdr.detectChanges();
  }

  // Close modal
  closeDeleteModal(): void {
    this.deleteModalOpen = false;
    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
    this.deleteItemDetails = [];
    this.cdr.detectChanges();
  }

  // Confirm → perform DELETE
  confirmRevertDelete(): void {
    this.deleteStatus = 'deleting';
    this.deleteErrorMessage = '';
    this.cdr.detectChanges();

    const deleteUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdAmd/DeleteAmd?id=${this.amdId}`;

    this.http.delete<any>(deleteUrl).subscribe({
      next: (response) => {
        if (response?.success) {
          this.deleteStatus = 'success';
          this.cdr.detectChanges();

          // Auto-close modal and navigate back after 2 seconds
          setTimeout(() => {
            this.closeDeleteModal();
            this.navigationService.goBack('/po-qty-amd-approval');
          }, 2200);
        } else {
          this.deleteStatus = 'error';
          this.deleteErrorMessage = response?.message || response?.result || 'Delete failed';
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.deleteStatus = 'error';
        let msg = 'Failed to delete amendment';

        if (err?.error?.message) msg = err.error.message;
        else if (err?.error?.result) msg = err.error.result;
        else if (err?.message) msg = err.message;

        this.deleteErrorMessage = msg;
        this.cdr.detectChanges();
      }
    });
  }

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

    const hasChanges = this.materials.some(
      m => m.qtyPlusPlus > 0 || m.qtyMinusMinus > 0
    );

    // For revert mode → allow even without changes (revert is intentional action)
    if (!hasChanges && !this.isRevertMode) {
      this.showAlert('Please enter quantity changes for at least one material');
      return;
    }

    const payload = this.buildSavePayload();

    let observable;


    if (this.isRevertMode) {
      observable = this.purchaseOrderAmdService.revertAmendmentQty(payload);
    } else if (this.isApproveMode || this.mode === 'edit') {
      // Assuming you have / will create this method
      observable = this.purchaseOrderAmdService.updateAmendmentQty(this.amdId, payload);
    } else {
      observable = this.purchaseOrderAmdService.addAmendmentQty(payload);
    }


    observable.subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          let verb = 'saved';
          if (this.isApproveMode) verb = 'approved';
          else if (this.mode === 'edit') verb = 'updated';
          else if (this.isRevertMode) verb = 'reverted';

          this.successModalService.show({
            message: response?.result || `Amendment successfully ${verb}.`,
            ctaText: 'Go to List Page',
            onCTA: () => this.navigationService.goBack(),
            autoHideDuration: 2000,
            autoRedirectUrl: this.fromPage === "po-qty-amd-approval" ? 'po-qty-amd-approval' : '/purchase-order-amd-list',
          });
        });
      },
      error: (err) => {
        let action = 'save';
        if (this.isApproveMode) action = 'approve';
        else if (this.mode === 'edit') action = 'update';
        else if (this.isRevertMode) action = 'revert';

        const msg = err?.error?.message || `Failed to ${action} amendment`;
        this.showAlert(msg);
      }
    });
  }

  buildSavePayload(): any {
    const formValue = this.amendmentForm.getRawValue();
    const now = new Date().toISOString();

    const base = {
      id: (this.isRevertMode || this.isApproveMode || this.mode === 'edit') ? this.amdId : 0,
      amdNo: formValue.amendmentNo || '',
      amdDate: formValue.amendmentDate || this.getCurrentDate(),
      amdType: 'Q',
      inwardType: 'P',
      projectID: this.projectId,
      siteID: this.siteId,
      purOrdMasId: this.poNo,
      workOrdMasId: 0,
      inwardId: this.inwardId,
      totalAmount: 0,
      remarks: formValue.remarks || '',
      createdBy: 1,
      createdDt: now,
      approveBy: 0,
      amdStatus: this.isRevertMode ? 'N' : this.isApproveMode && 'Y',
      approveDate: now,
      materialPurOrdAmdDetLink: this.materials
        .filter(m => this.isRevertMode || (m.qtyPlusPlus > 0 || m.qtyMinusMinus > 0))
        .map(m => ({
          id: (this.isRevertMode || this.isApproveMode || this.mode === 'edit') ? m.amdDetId : 0,
          materialPurOrdAmdMasID: (this.isRevertMode || this.isApproveMode || this.mode === 'edit') ? this.amdId : 0,
          purOrdDetId: m.purOrdDetId,
          workOrdDetId: 0,
          materialID: m.materialId,
          scaleID: m.scaleId,
          addQty: m.qtyPlusPlus || 0,
          lessQty: m.qtyMinusMinus || 0,
          rate: 0,
          sgstPercentage: 0,
          cgstPercentage: 0,
          igstPercentage: 0,
          discntPercentage: 0,
          gstRevised: false,
        })),
    };

    return base;
  }

  goBack(): void {
    this.navigationService.goBack();
  }

  revertAndDelete(): void {
  }

  scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
