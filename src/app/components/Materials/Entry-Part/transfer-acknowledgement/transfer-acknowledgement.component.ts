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
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TransferAcknowledgementService } from './transfer-acknowledgement.service';
import { AcknowledgementMaterial, TransferNoOption, MaterialDetailResponse, ProjectData, SiteData, AckSavePayload, GetByIdACKResponse } from './transfer-acknowledgement.interfaces';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SmartContainerConfig, SmartContainerComponent } from '../../../../wrappers/container/container';
import { PaginationService, PaginationState } from '../../../../services/ui/form/pagination.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-transfer-acknowledgement',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    ClearConfirmModalComponent,
    AlertModalComponent
],
  templateUrl: './transfer-acknowledgement.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class TransferAcknowledgementComponent implements OnInit, OnDestroy {
  ackForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  isEditMode: boolean = false;
  isPendingMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = this.getCurrentDate();

  // Loading states
  transferNosLoading: boolean = false;

  // Dropdown Options
  fromProjectOptions: SelectOption[] = [];
  toProjectOptions: SelectOption[] = [];
  siteOptions: SelectOption[] = [];
  transferNoOptions: SelectOption[] = [];

  // Raw data for lookups
  fromProjectsData: ProjectData[] = [];
  transferNosData: TransferNoOption[] = [];

  // Store IDs from API response for save payload
  selectedFromProjectId: number = 0;
  selectedToProjectId: number = 0;
  selectedToSiteId: number = 0;
  selectedTransferNo: string = '';
  selectedTransferId: number = 0; // The 'id' from GetTransNo API for save payload
  pendingDetId: number = 0;

  // Materials Table
  materials: AcknowledgementMaterial[] = [];
  paginatedMaterials: AcknowledgementMaterial[] = [];

  // Validation for Ack Qty
  invalidAckQtyIndices: Set<number> = new Set();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Transfer Acknowledgement',
    redirectURL: '/transfer-acknowledgement-list',
    rightButtonText: 'List',
    skipValidation: true
  };

  showAlertModal: boolean = false;
  alertModalMessage: string = '';
private expandedMaterials = new Set<any>();

  constructor(
    private fb: FormBuilder,
    private ackService: TransferAcknowledgementService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private route: ActivatedRoute,
    private router: Router,
    private paginationService: PaginationService,
    private successModalService: SuccessModalService,
        private authService: AuthService,
  ) { }

  ngOnInit(): void {
    // Ensure modal is hidden on entry (prevents stale state from singleton service)
    this.successModalService.hide();
    this.initializeForm();
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      const pendingId = params['pendingId'];

      if (id) {
        this.isEditMode = true;
        this.updateId = Number(id);
        this.loadEditModeData(this.updateId);
      } else if (pendingId) {
        this.isPendingMode = true;
        this.containerConfig = { ...this.containerConfig, redirectURL: '/transfer-acknowledgement-pending' };
        this.generateNextAckNo();
        this.loadPendingModeData(Number(pendingId));
      } else {
        this.generateNextAckNo();
        this.loadInitialData();
      }
    });
  }

  ngOnDestroy(): void { }

  initializeForm(): void {
    this.ackForm = this.fb.group({
      ackNo: [''],
      date: [this.getCurrentDate(), Validators.required],
      fromProjectName: ['', Validators.required],
      toProjectName: ['', Validators.required],
      toSiteName: ['', Validators.required],
      transferNo: [''],
      dcNo: ['0'],
      goodsIssuedNote: ['-'],
      remarks: [''],
      vehicleNo: ['0'],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });

    // Listeners for dependent dropdowns
    this.ackForm.get('fromProjectName')?.valueChanges.subscribe(val => {
      this.clearFieldError('fromProjectName');
    });

    this.ackForm.get('toProjectName')?.valueChanges.subscribe(val => {
      this.clearFieldError('toProjectName');
    });

    this.ackForm.get('toSiteName')?.valueChanges.subscribe(val => {
      this.clearFieldError('toSiteName');
      // Capture selected site ID
      if (val) {
        this.selectedToSiteId = Number(val) || 0;
      } else {
        this.selectedToSiteId = 0;
      }
    });

    this.ackForm.get('transferNo')?.valueChanges.subscribe(val => {
      this.clearFieldError('transferNo');
      this.onTransferNoChange(val);
    });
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

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  generateNextAckNo(): void {
    this.ackService.getAutoNumber().subscribe({
      next: (resp) => {
        if (resp.success && resp.entryAutoNo) {
          this.ackForm.patchValue({ ackNo: resp.entryAutoNo });
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('AutoNumber Error', err)
    });
  }

  loadInitialData(): void {
    // Load Transfer Nos dropdown
    this.transferNosLoading = true;
    this.ackService.getTransferNos().subscribe({
      next: (resp) => {
        if (resp.success && resp.response) {
          this.transferNosData = resp.response;
          this.transferNoOptions = resp.response.map(t => ({ value: t.detid.toString(), label: t.transferNo.trim() }));
        }
        this.transferNosLoading = false;
      },
      error: () => this.transferNosLoading = false
    });
  }

  onTransferNoChange(transferNoDetId: string): void {
    this.invalidAckQtyIndices.clear();
    if (!transferNoDetId) {
      this.materials = [];
      this.fromProjectOptions = [];
      this.toProjectOptions = [];
      this.siteOptions = [];
      this.selectedFromProjectId = 0;
      this.selectedToProjectId = 0;
      this.selectedToSiteId = 0;
      this.selectedTransferNo = '';
      this.selectedTransferId = 0;
      this.ackForm.patchValue({
        fromProjectName: '',
        toProjectName: '',
        toSiteName: '',
        dcNo: '0',
        vehicleNo: '0'
      });
      this.updatePagination();
      return;
    }

    // Find the transfer option to get the 'id' for saving
    const detId = Number(transferNoDetId);
    const selectedTransfer = this.transferNosData.find(t => t.detid === detId);
    if (selectedTransfer) {
      this.selectedTransferId = selectedTransfer.id; // Store 'id' for save payload
    }

    // Use detid for loading material details
    this.ackService.loadMaterialDetails(detId).subscribe({
      next: (resp) => {
        if (resp.success && resp.response && resp.response.length > 0) {
          const firstItem = resp.response[0];
          // Store IDs for save payload
          this.selectedFromProjectId = firstItem.FromProjectId;
          this.selectedToProjectId = firstItem.ToProjectId;
          this.selectedToSiteId = 0; // Will be set when user selects site
          this.selectedTransferNo = firstItem.TransNO ? firstItem.TransNO.trim() : '';
          // Set From Project dropdown and value
          this.fromProjectOptions = [{
            value: firstItem.FromProjectName.trim(),
            label: firstItem.FromProjectName.trim()
          }];
          // Set To Project dropdown and value
          this.toProjectOptions = [{
            value: firstItem.ToProjectName.trim(),
            label: firstItem.ToProjectName.trim()
          }];

          // Load To Site dropdown based on To Project
          this.loadSitesByProject(firstItem.ToProjectId);

          // Populate form fields (toSiteName will be selected by user)
          this.ackForm.patchValue({
            fromProjectName: firstItem.FromProjectName.trim(),
            toProjectName: firstItem.ToProjectName.trim(),
            toSiteName: '',
            dcNo: firstItem.DcNo || '0',
            vehicleNo: firstItem.VechicleNo || '0'
          });

          // Clear validation errors for fields that are now populated
          this.clearFieldError('fromProjectName');
          this.clearFieldError('toProjectName');
          if (firstItem.DcNo && firstItem.DcNo !== '0') {
            this.clearFieldError('dcNo');
          }

          // Map materials to table
          this.materials = resp.response.map((m: MaterialDetailResponse, i: number) => ({
            sno: i + 1,
            originalId: m.id,
            materialId: m.materialid,
            materialName: m.MaterialName.trim(),
            materialUnit: m.ScaleName ? m.ScaleName.trim() : '',
            materialUnitId: m.ScaleID || 0,
            transferQty: m.transferQty || 0,
            ackQty: m.AckQty || 0,
            displayTransferQty: (m.transferQty || 0).toFixed(2),
            displayAckQty: (m.AckQty || 0).toFixed(2),
            ackRemarks: m.AckRemarks || '',
            reqMasDetId: m.ReqMasDetId
          }));
          this.updatePagination();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading material details', err);
      }
    });
  }

  // Load sites dropdown based on project ID
  private loadSitesByProject(projectId: number): void {
    this.siteOptions = [];
    this.ackService.getSitesByProject(projectId).subscribe({
      next: (resp) => {
        if (resp.success && resp.result) {
          this.siteOptions = resp.result.map(site => ({
            value: site.id.toString(),
            label: (site.siteName || '').trim()
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading sites', err);
      }
    });
  }

  onAckQtyBlur(item: AcknowledgementMaterial, index: number): void {
    let val = item.displayAckQty || '';
    let num = parseFloat(val.replace(/[^0-9.]/g, ''));
    if (isNaN(num)) num = 0;

    const transferQty = item.transferQty || 0;

    // Check if ack qty exceeds transfer qty
    if (num > transferQty && transferQty > 0) {
      this.showAlert('Ack Qty cannot be greater than Transfer Qty');
      num = transferQty;
      this.invalidAckQtyIndices.add(index);
    } else if (num > 0) {
      this.invalidAckQtyIndices.delete(index);
    }

    item.ackQty = num;
    item.displayAckQty = num.toFixed(2);
  }

  // Block non-numeric keys except decimal point and control keys
  blockNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', '.'];
    if (allowedKeys.includes(event.key)) return;
    if (!/^\d$/.test(event.key)) {
      event.preventDefault();
    }
  }

  // Sanitize decimal input to allow only valid decimal numbers
  sanitizeDecimalInput(event: Event, item: AcknowledgementMaterial, index: number): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    value = value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    const transferQty = item.transferQty || 0;
    if (value && value !== '') {
      const num = parseFloat(value);
      if (!isNaN(num) && num > transferQty && transferQty > 0) {
        this.showAlert('Ack Qty cannot be greater than Transfer Qty');
        value = transferQty.toFixed(2);
        item.ackQty = transferQty;
        this.invalidAckQtyIndices.add(index);
      } else if (!isNaN(num) && num > 0) {
        item.ackQty = num;
        this.invalidAckQtyIndices.delete(index);
      }
    }

    input.value = value;
    item.displayAckQty = value;
  }

  // Check if a material's ack qty is invalid
  isAckQtyInvalid(index: number): boolean {
    return this.invalidAckQtyIndices.has(index);
  }

  loadEditModeData(id: number): void {
    // Load acknowledgement details for edit
    this.ackService.getByIdACK(id).subscribe({
      next: (resp) => {
        if (resp.success && resp.response) {
          const data = resp.response;

          // Store IDs for save payload
          this.selectedFromProjectId = data.fromProjectId;
          this.selectedToProjectId = data.toProjectId;
          this.selectedToSiteId = data.toSiteId;
          this.selectedTransferNo = data.transferNo;
          this.selectedTransferId = data.transferId; // Store the 'id' for save payload

          // Set Dropdown Options (Display only)
          this.fromProjectOptions = [{
            value: data.frProjectName,
            label: data.frProjectName
          }];
          this.toProjectOptions = [{
            value: data.toProjectName,
            label: data.toProjectName
          }];

          // Set Transfer No Option directly
          this.transferNoOptions = [{
            value: data.transferNo,
            label: data.transferNo
          }];

          // In edit mode, directly use toSiteName from API response without calling GetProjectWiseSiteList
          this.siteOptions = [{
            value: data.toSiteId.toString(),
            label: data.toSiteName || ''
          }];

          // Populate form with existing data
          this.ackForm.patchValue({
            ackNo: data.acknowledgeNo || '',
            date: data.createdDt ? data.createdDt.split('T')[0] : this.getCurrentDate(),
            fromProjectName: data.frProjectName,
            toProjectName: data.toProjectName,
            toSiteName: data.toSiteId.toString(),
            transferNo: data.transferNo,
            dcNo: data.dcno || '0',
            vehicleNo: data.echileNo || '0',
             remarks: data.remarks || '',
          }, { emitEvent: false });

          // Disable fields in edit mode to freeze them
          this.ackForm.get('transferNo')?.disable({ emitEvent: false });
          this.ackForm.get('fromProjectName')?.disable({ emitEvent: false });
          this.ackForm.get('toProjectName')?.disable({ emitEvent: false });
          this.ackForm.get('toSiteName')?.disable({ emitEvent: false });

          // Map materials from detail array
          this.materials = (data.materialtransferDetDto || []).map((det, index) => ({
            sno: index + 1,
            originalId: det.id,
            materialId: det.materialId,
            materialName: det.materialName,
            materialUnit: det.scaleName,
            materialUnitId: det.scaleId,
            transferQty: det.qty,
            ackQty: det.ackQty,
            displayTransferQty: (det.qty || 0).toFixed(2),
            displayAckQty: (det.ackQty || 0).toFixed(2),
            ackRemarks: det.ackRemarks || ''
          }));

          this.updatePagination();
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading edit data', err)
    });
  }

  loadPendingModeData(id: number): void {
    // Load pending transfer details
    this.ackService.getByIdAckTransferPending(id).subscribe({
      next: (resp) => {
        if (resp.success && resp.result) {
          const dataList = Array.isArray(resp.result) ? resp.result : [resp.result];

          if (dataList.length > 0) {
            const firstItem = dataList[0];
            this.selectedFromProjectId = firstItem.fromProjectId || firstItem.FromProjectId || 0;
            this.selectedToProjectId = firstItem.toProjectId || firstItem.ToProjectId || 0;
            this.selectedToSiteId = firstItem.fromSiteid || firstItem.fromSiteId || firstItem.toSiteId || firstItem.ToSiteId || 0;
            this.selectedTransferNo = (firstItem.transferNo || firstItem.TransferNo || '').trim();
            this.selectedTransferId = firstItem.id || firstItem.ID || 0;

            // Populate form
            this.ackForm.patchValue({
              fromProjectName: (firstItem.fromProjectName || firstItem.FromProjectName || '').trim(),
              toProjectName: (firstItem.toProjectName || firstItem.ToProjectName || '').trim(),
              transferNo: this.selectedTransferNo,
              dcNo: (firstItem.dcNo || firstItem.DcNo || '0'),
              vehicleNo: (firstItem.vehicleName || firstItem.vehicleNo || '0')
            });

            // Set dropdown options
            this.fromProjectOptions = [{ value: this.ackForm.get('fromProjectName')?.value, label: this.ackForm.get('fromProjectName')?.value }];
            this.toProjectOptions = [{ value: this.ackForm.get('toProjectName')?.value, label: this.ackForm.get('toProjectName')?.value }];
            this.transferNoOptions = [{ value: this.selectedTransferNo, label: this.selectedTransferNo }];

            // Load sites dropdown based on to project and pre-select the saved site
            this.loadSitesForEdit(this.selectedToProjectId, 0);

            // Disable fields
            this.ackForm.get('transferNo')?.disable({ emitEvent: false });
            this.ackForm.get('fromProjectName')?.disable({ emitEvent: false });
            this.ackForm.get('toProjectName')?.disable({ emitEvent: false });
            this.ackForm.get('dcNo')?.disable({ emitEvent: false });
            this.ackForm.get('vehicleNo')?.disable({ emitEvent: false });

            // Map materials
            this.materials = dataList.map((m: any, i: number) => ({
              sno: i + 1,
              originalId: m.detid || m.DetId || 0,
              materialId: m.materialid || m.MaterialId || 0,
              materialName: (m.materialName || m.MaterialName || m.ItemName || '').trim(),
              materialUnit: (m.scaleName || m.ScaleName || m.UnitName || '').trim(),
              materialUnitId: m.scaleId || m.ScaleId || 0,
              transferQty: m.transQty || m.TransQty || m.qty || m.Qty || 0,
              ackQty: 0,
              displayTransferQty: (m.transQty || m.TransQty || m.qty || m.Qty || 0).toFixed(2),
              displayAckQty: '',
              ackRemarks: '',
              reqMasDetId: m.detid || m.DetId || 0
            }));
            this.updatePagination();
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading pending data', err)
    });
  }

  // Load sites for edit mode and pre-select the saved site
  private loadSitesForEdit(projectId: number, selectedSiteId: number): void {
    this.siteOptions = [];
    this.ackService.getSitesByProject(projectId).subscribe({
      next: (resp) => {
        if (resp.success && resp.result) {
          this.siteOptions = resp.result.map(site => ({
            value: site.id.toString(),
            label: (site.siteName || '').trim()
          }));
          // Pre-select the saved site
          if (selectedSiteId) {
            this.ackForm.patchValue({
              toSiteName: selectedSiteId.toString()
            }, { emitEvent: false });
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading sites for edit', err);
      }
    });
  }

  private buildSavePayload(): AckSavePayload {
    const formValues = this.ackForm.getRawValue();
    const selectedSite = this.siteOptions.find(s => s.value === formValues.toSiteName);
    const toSiteName = selectedSite ? selectedSite.label : '';

    return {
        id: this.isEditMode && this.updateId ? this.updateId : 0,
        acknowledgeNo: formValues.ackNo || '',
        entryDate: formValues.date || this.getCurrentDate(),
        transferId: this.selectedTransferId,
        fromProjectId: this.selectedFromProjectId,
        toProjectId: this.selectedToProjectId,
        toSiteId: this.selectedToSiteId,
        createdBy: 1,
        createdDt: new Date().toISOString(),
        frProjectName: formValues.fromProjectName || '',
        toProjectName: formValues.toProjectName || '',
        toSiteName: toSiteName,
        transferNo: this.selectedTransferNo,
        createdName: this.authService.getEmployeeName(),
        remarks: formValues.remarks || '',
        materialtransferDetDto: this.materials
        .filter(m => m.ackQty > 0)
        .map(m => ({
          id: this.isPendingMode ? (m.originalId || 0) : (this.isEditMode ? (m.originalId || 0) : 0),
    materialTransferMasId: this.selectedTransferId,
    materialId: m.materialId,
    materialName: m.materialName,
    qty: m.transferQty,
    stockQty: 0,
    balQty: 0,
    balTfrQty: 0,
    rate: 0,
    ackRemarks: m.ackRemarks || '',
    remarks: m.ackRemarks || '',
    ackQty: m.ackQty,
    reqMasDetId: 0,
    matReqNo: '',
transReqDetId: this.isPendingMode ? 0 : (m.originalId || 0),    scaleId: m.materialUnitId,
   scaleName: m.materialUnit,
    transReqNo: this.selectedTransferNo,
    ackDiffStatus: '',
    amount: 0
        }))
      };
  }

  save(): void {
    if (!this.validate()) return;
    const payloads = this.buildSavePayload();
    const redirectUrl = this.isPendingMode ? '/transfer-acknowledgement-pending' : '/transfer-acknowledgement-list';
   this.ackService.addOrUpdateAck(payloads).subscribe({
      next: (response) => {
        if (response.success) {
          this.successModalService.show({
            title: 'Success!',
            ctaText: 'Go to List Page',
            message: 'Material Transfer Acknowledged Successfully',
            autoRedirectUrl: redirectUrl,
            autoHideDuration: 2000
          });
        } else {
          this.showAlert(response.message || 'Failed to save acknowledgement');
        }
      },
      error: (err) => {
        console.error('Save Error', err);
        this.showAlert('Error saving acknowledgement');
      }
    });
  }

  onSave(): void {
    this.save();
  }

  onUpdate(): void {
    if (!this.validate()) return;
    const payload = this.buildSavePayload();
    this.ackService.addOrUpdateAck(payload).subscribe({
      next: (resp) => {
        if (resp.success) {
          this.successModalService.show({
            title: 'Success!',
            ctaText: 'Go to List Page',
            message: resp.message || 'Material Transfer Acknowledged Successfully',
            autoRedirectUrl: '/transfer-acknowledgement-list',
            autoHideDuration: 2000
          });
        } else {
          this.showAlert(resp.message || 'Failed to update acknowledgement');
        }
      },
      error: (err) => {
        console.error('Update Error', err);
        this.showAlert('Error updating acknowledgement');
      }
    });
  }

  onCancel(): void {
    if (this.isPendingMode) {
      this.router.navigate(['/transfer-acknowledgement-pending']);
    } else {
      this.router.navigate(['/transfer-acknowledgement-list']);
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

  clearForm(): void {
    this.ackForm.reset();
    this.initializeForm();
    this.generateNextAckNo();
    this.loadInitialData();
    this.materials = [];
    this.fromProjectOptions = [];
    this.toProjectOptions = [];
    this.siteOptions = [];
    this.selectedFromProjectId = 0;
    this.selectedToProjectId = 0;
    this.selectedToSiteId = 0;
    this.selectedTransferNo = '';
    this.selectedTransferId = 0;
    this.updatePagination();

    // Clear validation errors
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidAckQtyIndices.clear();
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

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) delete this.fieldValidationErrors[field];
    if (this.validationErrors[field]) delete this.validationErrors[field];
    this.cdr.detectChanges();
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

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  validate(): boolean {
    const formValues = this.ackForm.getRawValue();
    let isValid = true;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    // Required fields validation
  const requiredFields = ['transferNo', 'fromProjectName', 'toProjectName', 'toSiteName', 'dcNo'];

    requiredFields.forEach(field => {
      const value = formValues[field];
      if (!value || value.toString().trim() === '' || value === '0') {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = 'Required';
        isValid = false;
      }
    });

      if (!this.fieldValidationErrors['toSiteName'] && (!this.selectedToSiteId || this.selectedToSiteId === 0)) {
    this.fieldValidationErrors['toSiteName'] = true;
    this.validationErrors['toSiteName'] = 'Required';
    isValid = false;
  }

    if (!isValid) {
      this.scrollToTop();
      this.cdr.detectChanges();
      return false;
    }

    // Check if materials are added
    if (!this.materials || this.materials.length === 0) {
      if (this.isEditMode) {
        this.showAlert('Update cannot be done without Material');
      } else {
        this.showAlert('Material details are entered but not added to the list');
      }
      return false;
    }

    // Clear previous invalid indices
    this.invalidAckQtyIndices.clear();

    // All rows must have ack qty > 0
    this.materials.forEach((m, index) => {
      if (!m.ackQty || m.ackQty <= 0) {
        this.invalidAckQtyIndices.add(index);
      }
    });

    if (this.invalidAckQtyIndices.size > 0) {
      this.showAlert('All materials must have Ack Qty greater than 0');
      this.cdr.detectChanges();
      return false;
    }

    // Check if ack qty does not exceed transfer qty
    const invalidMaterial = this.materials.find((m, index) => {
      if (m.ackQty > m.transferQty) {
        this.invalidAckQtyIndices.add(index);
        return true;
      }
      return false;
    });
    if (invalidMaterial) {
      this.showAlert(`Ack Qty cannot exceed Transfer Qty for ${invalidMaterial.materialName}`);
      this.cdr.detectChanges();
      return false;
    }

    return true;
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
      this.ackForm.patchValue({ dcNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }

  onVehicleNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    if (input.value === '0') {
      input.value = '';
    }
  }

  onVehicleNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    if (value === '') {
      this.ackForm.patchValue({ vehicleNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }
}
