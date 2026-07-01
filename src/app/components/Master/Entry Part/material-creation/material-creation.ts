import {
  Component,
  OnInit,
  ChangeDetectorRef,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faTrash, faSave, faEraser, faChevronUp, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { MaterialHeadCreationComponent } from '../material-head-creation/material-head-creation.component';
import {
  MaterialCreationService,
  MaterialMasterPayload,
  MaterialSubMasResponse,
  MaterialSubMasRequest,
} from './material-creation.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { LayoutService } from '../../../../wrappers/layout/LayoutService';
import { forkJoin } from 'rxjs';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ConfirmModalComponent } from '../../../../shared/form/modal/confirm-modal/confirm-modal';

interface MaterialRow {
  sno: number;
  materialId: number | string;
  materialName: string;
  materialCode: string;
  unitId: number | string;
  unit: string;
  hsnCode: string;
  rate: string;
  sgst: string;
  cgst: string;
  igst: string;
  rentRate: string;
  reOrderQty: string;
  expanded: boolean;
}

interface MaterialSubMas {
  sno: number;
  id: number;
  materialSubName: string;
  materialHeadName?: string;
  materialHeadMasId?: number;
}

@Component({
  selector: 'app-material-creation',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    FormInputComponent,
    DataTableComponent,
    FontAwesomeModule,
    MaterialHeadCreationComponent,
    SmartContainerComponent,
    ClearConfirmModalComponent,
    AlertModalComponent,
    ConfirmModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './material-creation.html',
  styleUrls: ['./material-creation.component.css']
})
export class MaterialCreation implements OnInit, OnDestroy {
  @ViewChild('subModalTable') subModalTable!: DataTableComponent;

  // Modal mode inputs/outputs
  @Input() isModalMode: boolean = false;
  @Input() editId: number = 0;
  @Output() onSaveSuccess = new EventEmitter<void>();
  @Output() onCancel = new EventEmitter<void>();

  icons = {
    plus: faPlus,
    trash: faTrash,
    save: faSave,
    eraser: faEraser,
    chevronUp: faChevronUp,      // ← Add
    chevronDown: faChevronDown   // ← Add
  };

  subModalActiveTab: 'form' | 'list' = 'form';
  isHeadModalOpen = false;

  submitted = false;
  isLoading = false;
  isEditMode = false;
  editingId = 0;

  formData = {
    materialHeadId: '' as string,
    materialSubId: '' as string,
  };

  // Track invalid fields by field identifier (e.g., "materialName_0", "materialCode_0", "unit_0")
  invalidFields: Set<string> = new Set();

  // Material Sub Modal properties
  isSubModalOpen = false;
  isEditingSubItem = false;
  editingSubItemId = 0;
  materialSubItems: MaterialSubMas[] = [];

  modalSubFormData = {
    materialHeadId: '' as string,
    materialSubName: '',
  };

  materialSubTableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'materialHeadName', label: 'MATERIAL HEAD' },
    { key: 'materialSubName', label: 'MATERIAL SUBITEM' },
  ];

  isAsset = false;
  isMaterialFrozen = false;
  originalMaterialHeads: any[] = [];

  // Dropdown change confirmation
  confirmDropdownModal = false;
  pendingDropdownValue = '';
  pendingDropdownType: 'head' | 'sub' = 'head';
  prevHeadId = '';
  prevSubId = '';

  materialHeadOptions: SelectOption[] = [];
  materialSubItemOptions: SelectOption[] = [];
  unitOptions: SelectOption[] = [];

  // Add these properties to your component class
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  // Add these two properties (replace any old subModalValidationErrors)
  subModalFieldErrors: { [key: string]: boolean } = {}; // Only booleans
  subModalErrorMessages: { [key: string]: string } = {}; // Only strings

  activeMobileTab: 'form' | 'list' = 'form';

  materialRows: MaterialRow[] = [
    {
      sno: 1,
      materialId: 0,
      materialName: '',
      materialCode: '0',
      unitId: null as any,
      unit: '',
      hsnCode: '0',
      rate: '0.00',
      sgst: '0.00',
      cgst: '0.00',
      igst: '0.00',
      rentRate: '0.00',
      reOrderQty: '0.00',
      expanded: true,
    },
  ];

  // Add these near your other validation objects
  subModalValidationErrors: { [key: string]: string | boolean } = {};
  private isPopup = false;

  // Smart container config
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Material Creation',
    redirectURL: '/material-creation-list',
    listRoute: '/material-creation-list',
    rightButtonText: 'List',
    skipValidation: true,
  };

  constructor(
    private materialService: MaterialCreationService,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private layoutService: LayoutService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    // First load all dropdown data, then handle edit mode
    this.loadDropdownData().then(() => {
      // Check if in modal mode
      if (this.isModalMode && this.editId) {
        this.editingId = this.editId;
        this.isEditMode = true;
        this.loadMaterialData(this.editId);
      } else if (!this.isModalMode) {
        this.checkEditMode();
      }
    });

    this.route.queryParams.subscribe((params) => {
      this.isPopup = window.name === 'MaterialCreationPopup';

      if (this.isPopup) {
        this.layoutService.hideBoth();
        document.body.classList.add('popup-mode');
      }
    });
  }

  onNumericFieldFocus(row: any, fieldName: string): void {
    const value = row[fieldName];
    if (value === '0' || value === '0.0' || value === '0.00' || value === 0) {
      row[fieldName] = '';
    }
  }

  onNumericFieldBlur(row: any, fieldName: string): void {
    const value = row[fieldName];
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      row[fieldName] = '0.00';
    } else {
      const num = parseFloat(value.toString().replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        row[fieldName] = num.toFixed(2);
      } else {
        row[fieldName] = '0.00';
      }
    }
    // Sync C-GST formatting if S-GST is blurred
    if (fieldName === 'sgst') {
      row.cgst = row.sgst;
    }
  }

  onHsnCodeInput(event: any, row: MaterialRow): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/[^0-9]/g, '');
    row.hsnCode = value;
    input.value = value;
  }

  onHsnCodeBlur(row: MaterialRow): void {
    const value = row.hsnCode;
    if (!value || value.trim() === '') {
      row.hsnCode = '0';
    }
  }

  ngOnDestroy(): void {
    if (this.isPopup) {
      this.layoutService.showBoth(); // Restore on close (optional, but safe)
      document.body.classList.remove('popup-mode');
    }
  }
  // Convert Material Name to uppercase
  onMaterialNameInput(event: any, rowIndex: number): void {
    const input = event.target as HTMLInputElement;
    this.materialRows[rowIndex].materialName = input.value;
  }

  onMaterialCodeInput(event: any, rowIndex: number): void {
    const input = event.target as HTMLInputElement;
    const alphanumericValue = input.value.replace(/[^A-Za-z0-9\-_]/g, '').toUpperCase();
    this.materialRows[rowIndex].materialCode = alphanumericValue;
    input.value = alphanumericValue;
  }

  // Allow only numbers and decimal for numeric fields (HSN, Rate, SGST, CGST, IGST)
  // Allow only numbers and decimal for numeric fields (HSN, Rate, SGST, CGST, IGST)
  keyPressNumbers(event: any) {
    const charCode = (event.which) ? event.which : event.keyCode;
    // Only Numbers 0-9
    if ((charCode < 48 || charCode > 57)) {
      event.preventDefault();
      return false;
    } else {
      return true;
    }
  }

  onDecimalFieldInput(event: any, row: MaterialRow, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Remove any non-numeric characters except dot
    value = value.replace(/[^0-9.]/g, '');

    // Prevent multiple dots
    if ((value.match(/\./g) || []).length > 1) {
      value = value.substring(0, value.lastIndexOf('.'));
    }

    // Limit to 2 decimal places
    const parts = value.split('.');
    if (parts.length > 1 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // Update the model and input
    // Note: We deliberately don't cast to number here to preserve trailing dots or zeros during typing
    if (fieldName === 'hsnCode') row.hsnCode = value;
    if (fieldName === 'rate') row.rate = value;
    if (fieldName === 'sgst') {
      row.sgst = value;
      row.cgst = value; // Auto-fill C-GST
    }
    if (fieldName === 'cgst') row.cgst = value;
    if (fieldName === 'igst') row.igst = value;

    input.value = value;
  }

  // Helper for Indian Currency Formatting
  formatCurrency(value: string | number): string {
    if (value === null || value === undefined || value === '') return '0.00';
    // Convert to number, removing invalid chars
    const num = parseFloat(value.toString().replace(/[^0-9.]/g, ''));
    if (isNaN(num)) return '0.00';

    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  }

  parseCurrency(value: string): string {
    if (!value) return '0';
    // Remove commas for parsing
    return value.replace(/,/g, '');
  }

  onRateFocus(row: any): void {
    // When focusing, remove commas to allow editing
    if (row.rate) {
      const rawValue = this.parseCurrency(row.rate.toString());
      if (parseFloat(rawValue) === 0) {
        row.rate = '';
      } else {
        row.rate = rawValue;
      }
    }
  }

  onRateBlur(row: any): void {
    // When blurring, format back to Indian Currency
    let value = row.rate;
    if (!value || value.toString().trim() === '') {
      row.rate = '0.00';
    } else {
      row.rate = this.formatCurrency(value);
    }
  }

  isSgstFilled(row: MaterialRow): boolean {
    const val = parseFloat(row.sgst);
    return !isNaN(val) && val > 0;
  }

  isIgstFilled(row: MaterialRow): boolean {
    const val = parseFloat(row.igst);
    return !isNaN(val) && val > 0;
  }

  onMaterialCodeFocus(rowIndex: number): void {
    const value = this.materialRows[rowIndex].materialCode;
    if (value === '0') {
      this.materialRows[rowIndex].materialCode = '';
    }
  }

  onMaterialCodeBlur(rowIndex: number): void {
    const value = this.materialRows[rowIndex].materialCode;
    if (!value || value.trim() === '') {
      this.materialRows[rowIndex].materialCode = '0';
    }
  }

  private validateForm(): boolean {
    // Clear previous validation errors
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidFields.clear(); // Clear invalid field tracking
    let isValid = true;

    // Material Head validation
    if (!this.formData.materialHeadId || this.formData.materialHeadId === '') {
      this.fieldValidationErrors['materialHeadId'] = true;
      this.validationErrors['materialHeadId'] = 'Required';
      isValid = false;
    }

    // Material Sub Item validation
    if (!this.formData.materialSubId || this.formData.materialSubId === '') {
      this.fieldValidationErrors['materialSubId'] = true;
      this.validationErrors['materialSubId'] = 'Required';
      isValid = false;
    }

    // Only validate table fields if dropdowns are filled
    if (this.formData.materialHeadId && this.formData.materialSubId) {
      this.materialRows.forEach((row, index) => {
        // Material Name validation (REQUIRED)
        if (!row.materialName || row.materialName.trim() === '') {
          this.invalidFields.add(`materialName_${index}`);
          isValid = false;
        }

        // Material Code validation (REQUIRED) - '0' is ALLOWED now
        if ((!row.materialCode && row.materialCode !== '0') || row.materialCode.toString().trim() === '') {
          this.invalidFields.add(`materialCode_${index}`);
          isValid = false;
        }

        // Unit validation (REQUIRED)
        if (!row.unitId || row.unitId === '' || row.unitId === 0) {
          this.invalidFields.add(`unit_${index}`);
          isValid = false;
        }

        // HSN Code - NO VALIDATION (allow 0)
        // Rate - NO VALIDATION (allow 0)
        // SGST - NO VALIDATION (allow 0)
        // CGST - NO VALIDATION (allow 0)
        // IGST - NO VALIDATION (allow 0)
      });
    }

    return isValid;
  }
  clearSubModalError(field: string): void {
    delete this.subModalFieldErrors[field];
    delete this.subModalErrorMessages[field];
    this.cdr.detectChanges();
  }

  private validateSubModalForm(): boolean {
    // Clear previous errors
    this.subModalFieldErrors = {};
    this.subModalErrorMessages = {};

    let isValid = true;

    if (!this.modalSubFormData.materialHeadId) {
      this.subModalFieldErrors['materialHeadId'] = true;
      this.subModalErrorMessages['materialHeadId'] = 'Required';
      isValid = false;
    }

    if (
      !this.modalSubFormData.materialSubName ||
      this.modalSubFormData.materialSubName.trim() === ''
    ) {
      this.subModalFieldErrors['materialSubName'] = true;
      this.subModalErrorMessages['materialSubName'] = 'Required';
      isValid = false;
    }

    return isValid;
  }

  onNumberFieldFocus(event: FocusEvent, row: MaterialRow, field: string): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;

    if (value === '0' || value === '0.0' || value === '0.00') {
      if (field === 'hsnCode') row.hsnCode = '';
      if (field === 'rate') row.rate = '';
      if (field === 'sgst') row.sgst = '';
      if (field === 'cgst') row.cgst = '';
      if (field === 'igst') row.igst = '';
      if (field === 'rentRate') row.rentRate = '';
      if (field === 'reOrderQty') row.reOrderQty = '';
      input.value = '';
    }
  }

  onNumberFieldBlur(event: FocusEvent, row: MaterialRow, field: string): void {
    const input = event.target as HTMLInputElement;

    if (!input.value || input.value.trim() === '') {
      if (field === 'hsnCode') row.hsnCode = '0.00';
      if (field === 'rate') row.rate = '0.00';
      if (field === 'sgst') row.sgst = '0.00';
      if (field === 'cgst') row.cgst = '0.00';
      if (field === 'igst') row.igst = '0.00';
      if (field === 'rentRate') row.rentRate = '0.00';
      if (field === 'reOrderQty') row.reOrderQty = '0.00';
    } else {
      const num = parseFloat(input.value.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        if (field === 'hsnCode') row.hsnCode = num.toFixed(2);
        if (field === 'rate') row.rate = num.toFixed(2);
        if (field === 'sgst') row.sgst = num.toFixed(2);
        if (field === 'cgst') row.cgst = num.toFixed(2);
        if (field === 'igst') row.igst = num.toFixed(2);
        if (field === 'rentRate') row.rentRate = num.toFixed(2);
        if (field === 'reOrderQty') row.reOrderQty = num.toFixed(2);
        input.value = num.toFixed(2);
      } else {
        if (field === 'hsnCode') row.hsnCode = '0.00';
        if (field === 'rate') row.rate = '0.00';
        if (field === 'sgst') row.sgst = '0.00';
        if (field === 'cgst') row.cgst = '0.00';
        if (field === 'igst') row.igst = '0.00';
        if (field === 'rentRate') row.rentRate = '0.00';
        if (field === 'reOrderQty') row.reOrderQty = '0.00';
      }
    }
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  isDesktop(): boolean {
    return window.innerWidth >= 640;
  }


  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      delete this.fieldValidationErrors[fieldName];
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    this.cdr.detectChanges();
  }

  // Helper methods for table validation with individual field tracking
  isInvalidField(fieldName: string, index: number): boolean {
    return this.invalidFields.has(`${fieldName}_${index}`);
  }

  onTableFieldChange(fieldName: string, index: number): void {
    const row = this.materialRows[index];
    const fieldKey = `${fieldName}_${index}`;

    // Check if this specific field is valid
    let isFieldValid = false;

    if (fieldName === 'materialName') {
      isFieldValid = !!(row.materialName && row.materialName.trim() !== '');
    } else if (fieldName === 'materialCode') {
      // Explicitly allow '0'
      isFieldValid = !!((row.materialCode || row.materialCode === '0') && row.materialCode.toString().trim() !== '');
    } else if (fieldName === 'unit') {
      isFieldValid = !!(row.unitId && row.unitId !== '' && row.unitId !== 0);
    }

    // Update the invalid field tracking
    if (isFieldValid) {
      this.invalidFields.delete(fieldKey); // Remove red border from this field
    } else {
      this.invalidFields.add(fieldKey); // Keep/add red border to this field
    }

    this.cdr.detectChanges();
  }

  checkEditMode(): void {
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      if (id) {
        this.editingId = parseInt(id);
        this.isEditMode = true;
        this.loadMaterialData(this.editingId);
      }
    });
  }

  loadMaterialData(id: number): void {
    this.isLoading = true;

    forkJoin({
      material: this.materialService.getMaterialById(id),
      frozen: this.materialService.checkEditMat(id),
    }).subscribe({
      next: ({ material, frozen }) => {
        this.isMaterialFrozen = frozen;
        this.handleMaterialData(material);
      },
      error: () => {
        this.showAlert('Failed to load material data. Please try again.');
        this.isLoading = false;
      },
    });
  }

  private handleMaterialData(material: MaterialMasterPayload): void {
        // Normalize backend strings (remove trailing spaces safely)
        const materialHeadName = material.materialHeadName?.trim().toLowerCase() || '';
        const scaleName = material.scaleName?.trim().toLowerCase() || '';

        const materialHeadMatch = this.materialHeadOptions.find(
          opt => opt.label.trim().toLowerCase() === materialHeadName
        );

        const unitMatch = this.unitOptions.find(
          opt => opt.label.trim().toLowerCase() === scaleName
        );

        const headId = materialHeadMatch?.value || '';
        this.formData.materialHeadId = headId;
        this.prevHeadId = headId;

        const head = this.originalMaterialHeads.find(h => h.id.toString() === headId);
        this.isAsset = head?.isAsset ?? false;

        // Load sub items by head, then set the sub selection
        if (headId) {
          this.materialService.getMaterialSubByHead(Number(headId)).subscribe({
            next: (items) => {
              this.materialSubItemOptions = items.map((item) => ({
                value: item.id.toString(),
                label: item.materialSubName,
              }));

              const materialSubName = material.materialSubName?.trim().toLowerCase() || '';
              const materialSubMatch = this.materialSubItemOptions.find(
                opt => opt.label.trim().toLowerCase() === materialSubName
              );
              this.formData.materialSubId = materialSubMatch?.value || '';
              this.prevSubId = this.formData.materialSubId;
              this.cdr.detectChanges();
            },
            error: () => {
              this.materialSubItemOptions = [];
              this.cdr.detectChanges();
            },
          });
        }

        this.materialRows = [
          {
            sno: 1,
            materialId: material.id,
            materialCode: material.materialCode || '0',
            materialName: material.materialName?.trim() || '',
            unitId: unitMatch?.value || '',
            unit: material.scaleName?.trim() || '',
            hsnCode: material.hsnCode ? parseInt(material.hsnCode.toString()).toString() : '0',
            rate: (material.rate || 0).toFixed(2),
            sgst: (material.sgstPer || 0).toFixed(2),
            cgst: (material.cgstPer || 0).toFixed(2),
            igst: (material.igstPer || 0).toFixed(2),
            rentRate: (material.rentRate || 0).toFixed(2),
            reOrderQty: (material.reOrderQty || 0).toFixed(2),
            expanded: true,
          },
        ];
        this.cdr.detectChanges();
        this.isLoading = false;
  }


  loadDropdownData(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.isLoading = true;

      forkJoin({
        materialHeads: this.materialService.getMaterialHeadItems(),
        scales: this.materialService.getAllScales()
      }).subscribe({
        next: (results) => {
          // Map material heads
          this.originalMaterialHeads = results.materialHeads;
          this.materialHeadOptions = results.materialHeads.map((item) => ({
            value: item.id.toString(),
            label: item.materialHeadName,
          }));

          // Map scales/units
          this.unitOptions = results.scales.map((item) => ({
            value: item.id.toString(),
            label: item.scaleName,
          }));

          this.isLoading = false;
          this.cdr.detectChanges();
          resolve();
        },
        error: (error) => {
          this.isLoading = false;
          reject(error);
        },
      });
    });
  }

  onHeadDropdownChange(newValue: string): void {
    if (this.isEditMode) {
      this.pendingDropdownValue = newValue;
      this.pendingDropdownType = 'head';
      setTimeout(() => {
        this.formData.materialHeadId = this.prevHeadId;
        this.cdr.detectChanges();
      });
      this.confirmDropdownModal = true;
      this.cdr.detectChanges();
      return;
    }
    this.prevHeadId = newValue;
    this.onMaterialHeadChange(newValue);
  }

  onSubDropdownChange(newValue: string): void {
    if (this.isEditMode) {
      this.pendingDropdownValue = newValue;
      this.pendingDropdownType = 'sub';
      setTimeout(() => {
        this.formData.materialSubId = this.prevSubId;
        this.cdr.detectChanges();
      });
      this.confirmDropdownModal = true;
      this.cdr.detectChanges();
      return;
    }
    this.prevSubId = newValue;
    this.clearFieldError('materialSubId');
  }

  onDropdownChangeConfirm(): void {
    this.confirmDropdownModal = false;
    if (this.pendingDropdownType === 'head') {
      this.prevHeadId = this.pendingDropdownValue;
      this.formData.materialHeadId = this.pendingDropdownValue;
      this.onMaterialHeadChange(this.pendingDropdownValue);
    } else {
      this.prevSubId = this.pendingDropdownValue;
      this.formData.materialSubId = this.pendingDropdownValue;
      this.clearFieldError('materialSubId');
    }
    this.pendingDropdownValue = '';
    this.cdr.detectChanges();
  }

  onDropdownChangeCancel(): void {
    this.confirmDropdownModal = false;
    this.pendingDropdownValue = '';
    this.cdr.detectChanges();
  }

  onMaterialHeadChange(headId: string): void {
    this.clearFieldError('materialHeadId');
    this.formData.materialSubId = '';
    this.materialSubItemOptions = [];

    const head = this.originalMaterialHeads.find(h => h.id.toString() === headId);
    this.isAsset = head?.isAsset ?? false;

    if (headId) {
      this.materialService.getMaterialSubByHead(Number(headId)).subscribe({
        next: (items) => {
          this.materialSubItemOptions = items.map((item) => ({
            value: item.id.toString(),
            label: item.materialSubName,
          }));
          this.cdr.detectChanges();
        },
        error: () => {
          this.materialSubItemOptions = [];
          this.cdr.detectChanges();
        },
      });
    }
  }

  isFormValid(): boolean {
    return !!(
      this.formData.materialHeadId &&
      this.formData.materialSubId &&
      this.materialRows.length > 0 &&
      this.materialRows.every((row) => row.materialName && row.unitId)
    );
  }

  toggleRowExpansion(index: number): void {
    if (this.materialRows[index]) {
      this.materialRows[index].expanded = !this.materialRows[index].expanded;
      this.cdr.detectChanges();
    }
  }

  onAddNewHead(): void {
    this.openHeadModal();
  }

  onAddNewRow(): void {
    const newRow: MaterialRow = {
      sno: this.materialRows.length + 1,
      materialId: 0,
      materialName: '',
      materialCode: '0',
      unitId: null as any,
      unit: '',
      hsnCode: '0',
      rate: '0.00',
      sgst: '0.00',
      cgst: '0.00',
      igst: '0.00',
      rentRate: '0.00',
      reOrderQty: '0.00',
      expanded: true,
    };
    this.materialRows.push(newRow);
  }

  onDeleteRow(index: number): void {
    if (this.materialRows.length > 1) {
      this.materialRows.splice(index, 1);
      this.materialRows = this.materialRows.map((row, idx) => ({
        ...row,
        sno: idx + 1,
      }));
    }
  }

  onSave(): void {
    this.submitted = true;

    // Run validation to show red borders on required fields
    if (!this.validateForm()) {
      // Force change detection to show red borders
      this.ngZone.run(() => {
        this.cdr.detectChanges();
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.isLoading = true;

    const selectedMaterialHead = this.materialHeadOptions.find(
      (opt) => opt.value === this.formData.materialHeadId.toString()
    );
    const selectedMaterialSub = this.materialSubItemOptions.find(
      (opt) => opt.value === this.formData.materialSubId.toString()
    );

    const payloads: MaterialMasterPayload[] = this.materialRows.map((row) => {
      const selectedUnit = this.unitOptions.find((opt) => opt.value === row.unitId.toString());

      return {
        id: this.isEditMode ? this.editingId : 0,
        materialCode: row.materialCode,
        materialName: row.materialName.trim().replace(/\s+/g, ' '),
        materialHeadID: Number(this.formData.materialHeadId),
        materialSubID: Number(this.formData.materialSubId),
        hsnCode: row.hsnCode || '0',
        scaleID: Number(row.unitId),
        rate: parseFloat(row.rate.toString().replace(/,/g, '')) || 0,
        sgstPer: parseFloat(row.sgst) || 0,
        cgstPer: parseFloat(row.cgst) || 0,
        igstPer: parseFloat(row.igst) || 0,
        rentRate: this.isAsset ? (parseFloat(row.rentRate) || 0) : 0,
        reOrderQty: this.isAsset ? (parseFloat(row.reOrderQty) || 0) : 0,
        active: true,
        createdBy: 1,
        createdDt: new Date().toISOString(),
        materialSubName: selectedMaterialSub?.label.trim() || '',
        materialHeadName: selectedMaterialHead?.label.trim() || '',
        scaleName: selectedUnit?.label.trim() || '',
        createdName: '',
        opStock: 0,
      };
    });

    this.materialService.saveMaterial(payloads).subscribe({
      next: (response: any) => {
        // Check if success is false
        if (response.success === false) {
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          this.isLoading = false;
          return;
        }

        // Clear validation errors on success (like opening stock)
        this.invalidFields.clear();

        const apiMessage = response?.message || 'Success!';
        if (this.isModalMode) {
          this.onSaveSuccess.emit();
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'OK',
            autoHideDuration: 2000,
          });
        } else {
          // Normal mode - show modal and redirect to list
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Material List',
            onCTA: () => {
              this.router.navigate(['/material-creation-list']);
            },
            autoHideDuration: 2000,
            autoRedirectUrl: '/material-creation-list',
          });
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.isLoading = false;
      },
    });
  }

  handleCancel(): void {
    if (this.isModalMode) {
      this.onCancel.emit();
    } else {
      this.onClear();
    }
  }


  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.onClear();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  onClear(): void {
    this.formData = {
      materialHeadId: '',
      materialSubId: '',
    };
    this.materialRows = [
      {
        sno: 1,
        materialId: 0,
        materialName: '',
        materialCode: '0',
        unitId: null as any,
        unit: '',
        hsnCode: '0',
        rate: '0.00',
        sgst: '0.00',
        cgst: '0.00',
        igst: '0.00',
        rentRate: '0.00',
        reOrderQty: '0.00',
        expanded: true,
      },
    ];
    this.isAsset = false;
    this.isMaterialFrozen = false;
    this.prevHeadId = '';
    this.prevSubId = '';
    this.submitted = false;
    this.isEditMode = false;
    this.editingId = 0;
    // Clear validation errors and red borders
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.invalidFields.clear();
  }

  openSubModal(): void {
    // Close any open dropdowns before opening the sub modal
    if (isPlatformBrowser(this.platformId)) {
      document.body.click();
    }
    this.isSubModalOpen = true;
    this.loadMaterialSubForTable();
    this.modalSubFormData = {
      materialHeadId: '',
      materialSubName: '',
    };
    this.isEditingSubItem = false;
    this.editingSubItemId = 0;
    this.cdr.detectChanges();

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = 'hidden';
    }
  }

  onSubModalBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeSubModal();
    }
  }

  closeSubModal(): void {
    this.isSubModalOpen = false;
    this.modalSubFormData = {
      materialHeadId: '',
      materialSubName: '',
    };
    this.isEditingSubItem = false;
    this.editingSubItemId = 0;

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }

    this.cdr.detectChanges();
  }

  loadMaterialSubForTable(): void {
    this.materialService.getAllMaterialSubMas().subscribe({
      next: (items: MaterialSubMasResponse[]) => {
        this.materialSubItems = items.map((item, index) => ({
          sno: index + 1,
          id: item.id,
          materialSubName: item.materialSubName.trim(),
          materialHeadName: item.materialHeadMasName?.trim() || '',
          materialHeadMasId: item.materialHeadID,
        }));
        this.cdr.detectChanges();
      },
      error: (error) => { },
    });
  }

  onSubModalSubmit(): void {
    // Run validation first
    if (!this.validateSubModalForm()) {
      return;
    }

    const requestData: MaterialSubMasRequest = {
      id: this.isEditingSubItem ? this.editingSubItemId : 0,
      materialSubName: this.modalSubFormData.materialSubName.trim(),
      active: true,
      createdBy: 1,
      materialHeadID: Number(this.modalSubFormData.materialHeadId),
      materialHeadMasName: '',
      createdDt: new Date().toISOString(),
    };

    this.isLoading = true;

    this.materialService.addOrUpdateMaterialSubMas(requestData).subscribe({
      next: (response) => {
        // Check if response.success is false
        if (response.success === false) {
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          this.isLoading = false;
          return;
        }

        // Use backend message directly
        const apiMessage = response?.message || 'Success!';
        this.successModalService.show({
          title: apiMessage,
          message: apiMessage,
          ctaText: 'Okay',
          autoHideDuration: 2500,
        });

        // Reset validation state
        this.subModalValidationErrors = {};

        this.loadDropdownData();
        this.loadMaterialSubForTable();
        // Refresh sub item dropdown if a head is selected
        if (this.formData.materialHeadId) {
          this.materialService.getMaterialSubByHead(Number(this.formData.materialHeadId)).subscribe({
            next: (items) => {
              this.materialSubItemOptions = items.map((item) => ({
                value: item.id.toString(),
                label: item.materialSubName,
              }));
              this.cdr.detectChanges();
            },
          });
        }
        this.clearSubModalForm();
        this.isLoading = false;
      },
      error: (err: any) => {
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.isLoading = false;
      },
    });
  }

  clearSubModalForm(): void {
    this.modalSubFormData = { materialHeadId: '', materialSubName: '' };
    this.subModalFieldErrors = {};
    this.subModalErrorMessages = {};
    this.isEditingSubItem = false;
    this.editingSubItemId = 0;
  }

  handleRedirect(): void {
    this.router.navigate(['/material-creation-list']);
  }

  onEditSubItem(item: MaterialSubMas): void {
    this.isLoading = true;
    this.materialService.getMaterialSubMasById(item.id).subscribe({
      next: (response: any) => {

        // Set edit mode BEFORE setting form data
        this.isEditingSubItem = true;
        this.editingSubItemId = item.id;

        // Populate the form with the data
        this.modalSubFormData = {
          materialHeadId: response.materialHeadID?.toString() || '',
          materialSubName: response.materialSubName?.trim() || '',
        };

        this.isLoading = false;
        this.cdr.detectChanges();

        // Scroll to top of modal to show the form
        if (isPlatformBrowser(this.platformId)) {
          const modalBody = document.querySelector('.overflow-y-auto');
          if (modalBody) {
            modalBody.scrollTop = 0;
          }
        }
      },
      error: (error) => {
        const errorMsg =
          error?.error?.message || 'Failed to load material sub item details. Please try again.';
        this.showAlert(errorMsg);
        this.isLoading = false;
      },
    });
  }

  onDeleteSubItem(item: MaterialSubMas): void {
    // Set status to deleting IMMEDIATELY
    this.subModalTable.deleteStatus = 'deleting';
    this.subModalTable.deleteErrorMessage = '';

    this.materialService.deleteMaterialSubMas(item.id).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.subModalTable.deleteStatus = 'success';
        this.subModalTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        // Refresh data after modal auto-closes
        setTimeout(() => {
          this.loadDropdownData();
          this.loadMaterialSubForTable();
        }, 2500);
      },
      error: (error) => {
        const errorMsg =
          error?.error?.message ||
          error?.message ||
          'Failed to delete material sub item. Please try again.';

        this.subModalTable.deleteStatus = 'error';
        this.subModalTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      },
    });
  }

  openHeadModal(): void {
    this.isHeadModalOpen = true;
    this.cdr.detectChanges();

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = 'hidden';
    }
  }
  closeHeadModal(): void {
    this.isHeadModalOpen = false;

    this.loadDropdownData();

    this.cdr.detectChanges();

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }
  }

  onHeadModalSaved(): void {
    this.loadDropdownData();
    this.closeHeadModal();
  }

  // Add this helper method
  toTitleCase(value: string): string {
    if (!value) return '';
    return value
      .toLowerCase()
      .replace(/(^\s*\w|[\s.]+\w)/g, c => c.toUpperCase());
  }
}
