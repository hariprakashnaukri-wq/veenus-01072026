import {
  Component,
  type OnInit,
  ChangeDetectorRef,
  NgZone,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import type { HttpErrorResponse } from '@angular/common/http';
import { MaterialRequestPreApproval } from './mrn-approval-form.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import {
  ApprovalType,
  ExistingMaterialItem,
  MaterialItem,
  MaterialSubHead,
  MaterialSubItem,
  PreApprovalData,
  Project,
  SelectOption,
  TransferProject,
} from './mrn-approval-form-interface';
import {
  EntryTableComponent,
  TableAction,
  TableColumn,
} from '../../../../shared/form/entry-table/entry-table';
import { PaginationService } from '../../../../services/ui/form/pagination.service';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import { MaterialRequestService } from '../material-request/material-request.service';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';
import { ApprovalConfig, ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';

@Component({
  selector: 'app-mrn-preapproval',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    SmartContainerComponent,
    FormInputComponent,
    EntryTableComponent,
    AlertModalComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './mrn-approval-form.html',
})
export class MrnFinalApprovalRequestComponent implements OnInit {
  @ViewChild('addedItemsTable') addedItemsTable!: EntryTableComponent<MaterialItem>;
  @ViewChild('existingItemsTable') existingItemsTable!: EntryTableComponent<ExistingMaterialItem>;
  requestId: number | null = null;
  redircetedFromPending: boolean = false;
  requestDetails: PreApprovalData | null = null;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  loading = false;
  isSaving = false; // ← ADD THIS
  error = '';
  private originalSavedQty: { [materialId: number]: number } = {};
  private qtyAlertTimeout: any = null;
  private lastQtyAlertTime = 0;
  showAddItemModal: boolean = false;
  private existingItemSnapshots: { [materialId: number]: Partial<ExistingMaterialItem> } = {};
  // Form Model
  formModel = {
    reqOrdNo: '',
    approveID: 0,
    reqOrdDate: '',
    projectName: '',
    dueDate: '',
    siteName: '',
    materialSubHeadName: '',
    requestRemarks: '',
    approvalRemarks: '',
    approvedBy: this.authService.getEmployeeName(),
    verifiedBy: this.authService.getEmployeeName(),
    preparedBy: this.authService.getEmployeeName(),
    approveNo: '',
    approveDate: '',
  };
  showBalQty: boolean = false;
  // Dropdowns
  materialSubItems: MaterialSubItem[] = [];
  materialSubHeads: MaterialSubHead[] = [];
  approvalTypes: ApprovalType[] = [];
  projects: Project[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  selectedDetailIds: number[] = [];
  transferProjects: TransferProject[] = [];
  transferProjectsMap: Map<number, TransferProject[]> = new Map(); // ← ADD THIS

  // New Item Entry
  newItem: MaterialItem = {
    materialSubItemId: undefined,
    materialId: undefined,
    description: '',
    approvalType: '',
    transferProjectId: undefined,
    qty: 0,
    unit: '',
    remarks: '',
    stockQty: 0,
  };

  // Material Items
  addedItems: MaterialItem[] = [];
  existingItems: ExistingMaterialItem[] = [];
  materialBalanceQty: number = 0;
  private previousApprovalTypes: Map<string, string> = new Map();

  showVerifiedBy: boolean = false;
  showPreapprovedBy: boolean = false;
  approvalConfig: ApprovalConfig | null = null;
  private allowedApprovalTypes: string[] = [];

  // Add this property
  private currentApprovalTypes: Map<string, string> = new Map();
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'MRN Final Approval',
    redirectURL: '/mrn-approval-list',
    rightButtonText: 'List',
    isListScreen: true,
    showRightButton: true,
    width: 'lg',
  };

  icons = {
    trash: faTrash,
  };

  // Add these properties to your class
  addedItemsPaginationService: PaginationService;
  existingItemsPaginationService: PaginationService;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ApprovalService: MaterialRequestPreApproval,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService,
    private ngZone: NgZone,
    public entryPartApiServices: EntryPartApiServices,
    public materialRequestService: MaterialRequestService, // ADD THIS
    private authService: AuthService,
    private balQtyVisibility: BalQtyVisibilityService,
    private approvalWorkflowService: ApprovalWorkflowService,
  ) {
    this.addedItemsPaginationService = new PaginationService();
    this.existingItemsPaginationService = new PaginationService();
  }

  // 2. Open modal
  openAddItemModal(): void {
    this.resetNewItem();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.showAddItemModal = true;
    this.cdr.detectChanges();
  }

  // 3. Close modal
  closeAddItemModal(): void {
    this.showAddItemModal = false;
    this.resetNewItem();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }

  // 4. Backdrop click
  onAddItemModalBackdropClick(event: MouseEvent): void {
    this.closeAddItemModal();
  }

  onAddItemFromModal(): void {
    // Reset validation errors
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const errors: string[] = [];

    if (!this.newItem.materialId) {
      this.validationErrors['materialName'] = 'Required';
      errors.push('materialName');
    }

    if (!this.newItem.qty || this.newItem.qty <= 0) {
      errors.push('qty');
    }

    if (!this.newItem.approvalType || this.newItem.approvalType.trim() === '') {
      this.validationErrors['approvalType'] = 'Required';
      errors.push('approvalType');
    }

    if (this.newItem.approvalType === 'T') {
      if (!this.newItem.transferProjectId || this.newItem.transferProjectId === 0) {
        this.validationErrors['transferProjectId'] = 'Required';
        errors.push('transferProjectId');
      }
    }

    if (errors.length > 0) {
      this.showFieldValidationErrors(errors);
      this.showAlert('Please fill all required fields');
      return;
    }


    // AFTER
    if (this.showBalQty) {
      const balLimit = this.newItem.balQty || 0;
      if (this.newItem.qty! > balLimit) {
        this.showAlert(
          `Approved Quantity (${this.newItem.qty}) cannot exceed Available Balance (${balLimit}). Please reduce the quantity.`,
        );
        return;
      }
    }

    if (this.isMaterialAlreadyExists(this.newItem.materialId!)) {
      this.showAlert('This material already exists in the existing items list.');
      return;
    }

    if (this.isMaterialExistInNewItem(this.newItem.materialId!)) {
      this.showAlert('This material already exists in the new items list.');
      return;
    }

    const subHead = this.materialSubItems.find((x) => x.id === this.newItem.materialSubItemId);
    const item = this.materialSubHeads.find((x) => x.id === this.newItem.materialId);
    const project = this.projects.find((x) => x.id === this.newItem.transferProjectId);

    const itemToAdd: MaterialItem = {
      ...this.newItem,
      materialId: this.newItem.materialId!,
      materialSubItemName: subHead?.materialSubName || '',
      materialName: item?.materialName || '',
      transferProjectName: project?.projectName || '',
      qty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      reqQty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      balQty: this.newItem.balQty || 0,
      stockQty: this.newItem.stockQty ?? 0,
    };

    this.addedItems = [...this.addedItems, itemToAdd];

    const itemKey = `added_${itemToAdd.materialId}`;
    if (itemToAdd.approvalType) {
      this.currentApprovalTypes.set(itemKey, itemToAdd.approvalType);
    }

    this.updateAddedItemsPagination();

    // ✅ Close modal on success
    this.showAddItemModal = false;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.resetNewItem();
    this.cdr.detectChanges();
  }

  addedItemsTableColumns: TableColumn<MaterialItem>[] = [
    {
      header: 'MATERIAL NAME',
      field: 'materialName',
      width: '16%',
      editable: false,
      textAlign: 'left',
    },
    {
      header: 'UNIT',
      field: 'unit',
      width: '6%',
      editable: false,
      textAlign: 'center',
    },
    {
      header: 'DESCRIPTION',
      field: 'description',
      width: '14%',
      type: 'text',
      editable: true,
      placeholder: 'Enter Description',
      textAlign: 'left',
    },
    {
      header: 'STOCK QTY',
      field: 'stockQty',
      width: '8%',
      type: 'number',
      editable: false,
      textAlign: 'right',
      renderer: (item, value) => (value ?? 0).toFixed(2),
    },
    {
      header: 'BAL QTY',
      field: 'balQty',
      width: '8%',
      type: 'number',
      editable: false,
      textAlign: 'right',
      hidden: true, // ← ADD
      renderer: (item, value) => (value ?? 0).toFixed(2),
    },
    {
      header: 'QTY',
      field: 'qty',
      width: '8%',
      type: 'text',
      editable: true,
      textAlign: 'right',
      required: true,
      placeholder: '0.00',
      onFocus: (item: MaterialItem) => {
        const val = parseFloat(String(item.qty ?? 0));
        if (!val || val === 0) {
          item.qty = '' as any;
          this.cdr.detectChanges();
        }
      },
      validator: (item: MaterialItem, value: any) => {
        const num = parseFloat(String(value ?? 0));
        if (isNaN(num) || num <= 0) {
          return { isValid: false, message: 'Quantity must be greater than 0' };
        }
        return { isValid: true };
      },
      renderer: (item, value) => {
        const num = parseFloat(String(value ?? 0));
        return isNaN(num) ? '0.00' : num.toFixed(2);
      },
      onChange: (item: MaterialItem, newValue: any) => {
        const strVal = String(newValue ?? '');

        if (
          !strVal ||
          strVal === '-' ||
          strVal.endsWith('.') ||
          strVal === '0.' ||
          /^\.$/.test(strVal)
        ) {
          item.qty = 0 as any;
          setTimeout(() => {
            const rows = document.querySelectorAll('tr');
            rows.forEach((row) => {
              if (row.textContent?.includes(item.materialName || '')) {
                const inputs = row.querySelectorAll('input[type="text"], input:not([type])');
                inputs.forEach((input) => {
                  const htmlInput = input as HTMLInputElement;
                  const isNumericValue =
                    /^\d*\.?\d*$/.test(htmlInput.value.trim()) || htmlInput.value.trim() === '';
                  const isQtyPlaceholder = htmlInput.placeholder?.trim() === '0.00';
                  if (isNumericValue && isQtyPlaceholder) {
                    htmlInput.value = '0.00';
                    htmlInput.dispatchEvent(new Event('input', { bubbles: true }));
                    htmlInput.dispatchEvent(new Event('change', { bubbles: true }));
                  }
                });
              }
            });
          }, 0);
          return '0.00';
        }

        const newQty = parseFloat(strVal) || 0;
        const materialName = item.materialName || '';

        if (this.showBalQty) {
          const balQty = item.balQty || 0;
          if (newQty > balQty && balQty > 0) {
            item.qty = 0 as any;
            this.showAlert(
              `Quantity (${newQty.toFixed(2)}) cannot exceed balance quantity (${balQty.toFixed(2)}) for "${materialName}". Quantity reset to 0.`,
            );
            this.cdr.detectChanges();
            return '0.00';
          }
        }

        item.qty = newQty as any;
        this.cdr.detectChanges();
        return newValue;
      },
    },
    {
      header: 'APPROVAL',
      field: 'approvalType',
      width: '10%',
      type: 'dropdown',
      editable: true,
      required: true,
      options: [{ value: undefined, label: '--SELECT--' }],
    },
    {
      header: 'TRANSFER FROM PROJECT',
      field: 'transferProjectId',
      width: '15%',
      type: 'dropdown',
      editable: true,
      disabled: (item) => item.approvalType !== 'T',
      required: (item) => item.approvalType === 'T',
      options: (item: MaterialItem) => this.getTransferProjectOptionsForMaterial(item.materialId!),
    },
    {
      header: 'REMARKS',
      field: 'remarks',
      width: '12%',
      type: 'text',
      editable: true,
      placeholder: 'Enter Remarks',
      textAlign: 'left',
    },
  ];

  existingItemsTableColumns: TableColumn<ExistingMaterialItem>[] = [
    {
      header: 'MATERIAL NAME',
      field: 'MaterialName',
      width: '16%',
      editable: false,
      textAlign: 'left',
    },
    {
      header: 'UNIT',
      field: 'ScaleName',
      width: '6%',
      editable: false,
      textAlign: 'center',
    },
    {
      header: 'DESCRIPTION',
      field: 'Description',
      width: '12%',
      type: 'text',
      editable: true,
      placeholder: 'Enter Description',
      textAlign: 'left',
    },
    {
      header: 'STOCK QTY',
      field: 'StockQty',
      width: '8%',
      type: 'number',
      editable: false,
      textAlign: 'right',
      renderer: (item, value) => (value ?? 0).toFixed(2),
    },
    {
      header: 'BAL QTY',
      field: 'BalQty',
      width: '8%',
      type: 'number',
      editable: false,
      textAlign: 'right',
      hidden: true, // ← ADD
      renderer: (item, value) => (value ?? 0).toFixed(2),
    },
    {
      header: 'QTY',
      field: 'qty',
      width: '8%',
      type: 'text',
      editable: true,
      textAlign: 'right',
      required: true,
      placeholder: '0.00',
      onFocus: (item: ExistingMaterialItem) => {
        const val = parseFloat(String(item.qty ?? 0));
        if (!val || val === 0) {
          item.qty = '' as any;
          this.cdr.detectChanges();
        }
      },
      validator: (item: ExistingMaterialItem, value: any) => {
        const num = parseFloat(String(value ?? 0));
        if (isNaN(num) || num <= 0) {
          return { isValid: false, message: 'Quantity must be greater than 0' };
        }
        return { isValid: true };
      },
      renderer: (item, value) => {
        const num = parseFloat(String(value ?? 0));
        return isNaN(num) ? '0.00' : num.toFixed(2);
      },
      onChange: (item: ExistingMaterialItem, newValue: any) => {
        const strVal = String(newValue ?? '');

        const parsed = parseFloat(strVal);
        if (!isNaN(parsed)) {
          item.qty = parsed as any;
        }

        if (
          !strVal ||
          strVal === '-' ||
          strVal.endsWith('.') ||
          strVal === '0.' ||
          /^\.$/.test(strVal)
        ) {
          item.qty = 0 as any;
          setTimeout(() => {
            const rows = document.querySelectorAll('tr');
            rows.forEach((row) => {
              if (row.textContent?.includes(item.MaterialName || '')) {
                const inputs = row.querySelectorAll('input[type="text"], input:not([type])');
                inputs.forEach((input) => {
                  const htmlInput = input as HTMLInputElement;
                  const isNumericValue =
                    /^\d*\.?\d*$/.test(htmlInput.value.trim()) || htmlInput.value.trim() === '';
                  const isQtyPlaceholder = htmlInput.placeholder?.trim() === '0.00';
                  if (isNumericValue && isQtyPlaceholder) {
                    htmlInput.value = '0.00';
                    htmlInput.dispatchEvent(new Event('input', { bubbles: true }));
                    htmlInput.dispatchEvent(new Event('change', { bubbles: true }));
                  }
                });
              }
            });
          }, 0);
          return '0.00';
        }

        const newQty = parseFloat(strVal) || 0;
        const matId = item.id ?? 0;

        if (this.showBalQty) {
          const bal = item.BalQty ?? 0;
          const original = this.originalSavedQty[matId] ?? item.qty ?? 0;

          if (bal <= 0) {
            item.qty = original;
            this.showAlert(
              `No balance available for "${item.MaterialName}". Quantity reverted to original.`,
            );
            this.cdr.detectChanges();
            return String(Number(original).toFixed(2));
          }

          if (newQty > bal) {
            item.qty = original;
            this.showAlert(
              `Quantity cannot exceed balance (${bal.toFixed(2)}) for "${item.MaterialName}". Reverted to original value ${Number(original).toFixed(2)}.`,
            );
            this.cdr.detectChanges();
            return String(Number(original).toFixed(2));
          }
        }

        item.qty = newQty;
        this.cdr.detectChanges();
        return newValue;
      },
    },
    {
      header: 'APPROVAL',
      field: 'app_type',
      width: '10%',
      type: 'dropdown',
      editable: true,
      required: true,
      options: [{ value: undefined, label: '--SELECT--' }],
    },
    {
      header: 'TRANSFER FROM PROJECT',
      field: 'RefProjectId',
      width: '15%',
      type: 'dropdown',
      editable: true,
      disabled: (item) => item.app_type !== 'T',
      required: (item) => item.app_type === 'T',
      options: (item: ExistingMaterialItem) =>
        this.getTransferProjectOptionsForMaterial(item.Materialid),
    },
    {
      header: 'REMARKS',
      field: 'remarks',
      width: '12%',
      type: 'text',
      editable: true,
      placeholder: 'Enter Remarks',
      textAlign: 'left',
    },
  ];

  existingItemsActions: TableAction[] = [
    {
      action: 'stock',
      label: 'Stock List',
      stockList: true,
      materialIdField: 'Materialid',
    },
    {
      action: 'openChangeMaterialModel',
      label: 'M.Change',
      changeMaterial: true,
      materialNameField: 'MaterialName',
    },
  ];

  addedItemsTableActions: TableAction[] = [
    {
      action: 'stock',
      label: 'Stock List',
      stockList: true,
      materialIdField: 'materialId',
    },
    { action: 'delete', label: 'Delete Item' },
  ];

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    this.cdr.detectChanges();
  }


  onNewItemQtyChange(value: string | number): void {
    let qty = typeof value === 'string' ? parseFloat(value) : (value ?? 0);
    if (isNaN(qty)) qty = 0;
    qty = Math.max(0, qty);

    delete this.validationErrors['qty'];
    this.fieldValidationErrors['qty'] = false;

    if (!this.newItem.materialId) {
      this.newItem.qty = qty;
      this.cdr.detectChanges();
      return;
    }

    // Only restrict when showBalQty is true
    if (this.showBalQty) {
      const bal = this.newItem.balQty ?? this.materialBalanceQty ?? 0;

      if (bal <= 0) {
        this.newItem.qty = 0;
        this.fieldValidationErrors['qty'] = true;
        if (!this.lastQtyAlertTime || Date.now() - this.lastQtyAlertTime > 5000) {
          this.showAlert(`No balance available for this material. Quantity set to 0.`);
          this.lastQtyAlertTime = Date.now();
        }
        this.cdr.detectChanges();
        return;
      }

      if (qty > bal) {
        this.fieldValidationErrors['qty'] = true;
        const now = Date.now();
        if (now - this.lastQtyAlertTime > 2000) {
          if (this.qtyAlertTimeout) clearTimeout(this.qtyAlertTimeout);
          this.qtyAlertTimeout = setTimeout(() => {
            this.showAlert(
              `Quantity cannot exceed available balance (${bal.toFixed(2)}). Quantity set to 0.`,
            );
            this.lastQtyAlertTime = Date.now();
          }, 300);
        }
        this.newItem.qty = 0;
        setTimeout(() => {
          delete this.validationErrors['qty'];
          this.fieldValidationErrors['qty'] = false;
          this.cdr.detectChanges();
        }, 1500);
        this.cdr.detectChanges();
        return;
      }
    }

    this.newItem.qty = qty;
    this.cdr.detectChanges();
  }

  private validateAndCorrectQty(
    item: MaterialItem | ExistingMaterialItem,
    newQty: number,
    oldQty: number,
  ): number {
    let balQty: number = 0;
    let materialName: string = '';

    if ('balQty' in item) {
      balQty = item.balQty || 0;
      materialName = item.materialName || '';
    } else {
      balQty = (item as ExistingMaterialItem).BalQty || 0;
      materialName = (item as ExistingMaterialItem).MaterialName || '';
    }

    if (newQty > balQty && balQty > 0) {
      this.showAlert(
        `Quantity (${newQty.toFixed(2)}) cannot exceed balance quantity (${balQty.toFixed(2)}) for "${materialName}". Value reverted to ${oldQty.toFixed(2)}.`,
      );
      return oldQty;
    }

    return newQty;
  }

  // For Added Items (MaterialItem)
  private validateAndCorrectQtyForAddedItem(
    item: MaterialItem,
    newQty: number,
    oldQty: number,
  ): number {
    const balQty = item.balQty || 0;
    const materialName = item.materialName || '';

    if (newQty > balQty && balQty > 0) {
      this.showAlert(
        `Quantity (${newQty.toFixed(2)}) cannot exceed balance quantity (${balQty.toFixed(2)}) for "${materialName}". Value reverted to ${oldQty.toFixed(2)}.`,
      );
      return oldQty; // Revert to old value
    }

    return newQty; // Return new value if valid
  }

  // For Existing Items (ExistingMaterialItem)
  private validateAndCorrectQtyForExistingItem(
    item: ExistingMaterialItem,
    newQty: number,
    oldQty: number,
  ): number {
    const balQty = item.BalQty || 0;
    const materialName = item.MaterialName || '';

    if (newQty > balQty && balQty > 0) {
      this.showAlert(
        `Quantity (${newQty.toFixed(2)}) cannot exceed balance quantity (${balQty.toFixed(2)}) for "${materialName}". Value reverted to ${oldQty.toFixed(2)}.`,
      );
      return oldQty; // Revert to old value
    }

    return newQty; // Return new value if valid
  }

  onApprovalChange(materialId: number, approvalType: string): void {
    if (!materialId) {
      this.showAlert('Error fetching the materialId');
      return;
    }

    console.log('existingProjectCol :', materialId);
    console.log('approvalType :', approvalType);

    if (approvalType === 'T') {
      this.fetchProjectByApproval(materialId);
    } else {
      // Clear transfer project options for non-Transfer types
      const addedProjectCol = this.addedItemsTableColumns.find(
        (c) => c.field === 'transferProjectId',
      );
      if (addedProjectCol) {
        addedProjectCol.options = [{ value: undefined, label: '--SELECT--' }];
      }

      const existingProjectCol = this.existingItemsTableColumns.find(
        (c) => c.field === 'RefProjectId',
      );
      if (existingProjectCol) {
        existingProjectCol.options = [{ value: undefined, label: '--SELECT--' }];
      }

      console.log('existingProjectCol :', existingProjectCol);
      console.log('existingProjectCol :', existingProjectCol);
      this.cdr.detectChanges();
    }
  }

  onAddedItemValueChange(event: { item: MaterialItem; field: string; value: any }): void {
    if (event.field === 'approvalType') {
      this.onAddedItemApprovalTypeChange(event.item);
    } else if (event.field === 'transferProjectId') {
      this.onAddedItemTransferProjectChange(event.item, event.value);
    }
    this.cdr.detectChanges();
  }

  onExistingItemValueChange(event: {
    item: ExistingMaterialItem;
    field: string;
    value: any;
  }): void {
    if (event.field === 'app_type') {
      this.onExistingApprovalTypeChange(event.item);
    } else if (event.field === 'RefProjectId') {
      this.onExistingTransferProjectChange(event.item, Number(event.value));
    }
    this.cdr.detectChanges();
  }

  onAddedItemApprovalTypeChange(item: MaterialItem): void {
    const itemKey = `added_${item.materialId}`;

    // ✅ Get what was stored BEFORE this change
    const previousValue = this.currentApprovalTypes.get(itemKey);

    // ✅ If changing TO 'T', store the previous value
    if (item.approvalType === 'T' && previousValue && previousValue !== 'T') {
      this.previousApprovalTypes.set(itemKey, previousValue);
      console.log(`Stored previous approval type for ${itemKey}: ${previousValue}`);
    }

    // ✅ Update current tracking
    if (item.approvalType) {
      this.currentApprovalTypes.set(itemKey, item.approvalType);
    }

    if (item.approvalType !== 'T') {
      item.transferProjectId = undefined;
      item.transferProjectName = '';
    } else if (item.approvalType === 'T' && item.materialId) {
      // Fetch projects for this material
      this.onApprovalChange(item.materialId, item.approvalType);
    }
    this.cdr.detectChanges();
  }

  onAddedItemTransferProjectChange(item: MaterialItem, projectId: any): void {
    item.transferProjectId = Number(projectId) || 0;

    const projects = this.transferProjectsMap.get(item.materialId!) || [];
    const selected = projects.find((p) => p.projectId === item.transferProjectId);

    if (!selected && item.transferProjectId !== 0) {
      this.showAlert(
        'Transfer project not found. Please select a valid transfer project from the list.',
      );
      item.transferProjectId = 0;
      item.transferProjectName = '';
    } else {
      item.transferProjectName = selected ? selected.projectName : '';
    }

    this.cdr.detectChanges();
  }

  private showFieldValidationErrors(fields: string[]): void {
    fields.forEach((field) => {
      this.fieldValidationErrors[field] = true;
    });

    setTimeout(() => {
      this.fieldValidationErrors = {};
      this.validationErrors = {};
      this.cdr.detectChanges();
    }, 5000);

    this.cdr.detectChanges();
  }

  handleMaterialUpdateFromTable(event: {
    item: ExistingMaterialItem;
    oldMaterialName: string;
    newMaterialId: number;
    newMaterialName: string;
  }): void {
    const item = event.item;

    // Snapshot current row BEFORE touching anything
    this.existingItemSnapshots[item.Materialid] = {
      id: item.id,
      Materialid: item.Materialid,
      MaterialName: item.MaterialName,
      qty: item.qty,
      BalQty: item.BalQty,
      ScaleName: item.ScaleName,
      ScaleID: item.ScaleID,
      StockQty: item.StockQty,
      Description: item.Description,
      remarks: item.remarks,
      app_type: item.app_type,
      RefProjectId: item.RefProjectId,
      Ref_ProjectName: item.Ref_ProjectName,
      SiteID: item.SiteID,
    };

    const oldScaleName = item.ScaleName;
    const oldBalQty = item.BalQty;
    const oldStockQty = item.StockQty; // ✅ ADD: Save old stock qty
    const oldQty = item.qty;
    const oldMaterialId = item.Materialid;
    const oldMaterialName = item.MaterialName;

    const projectId = this.requestDetails?.ProjectID || 0;
    const siteId = this.requestDetails?.SiteID || 0;

    // Block same material
    if (Number(item.Materialid) === Number(event.newMaterialId)) {
      this.showAlert(
        `"${event.newMaterialName}" is already the current material. Please select a different material.`,
      );
      return;
    }

    // Check duplicate in other existing rows
    const isDuplicateInExisting = this.existingItems.some(
      (existingItem) =>
        Number(existingItem.Materialid) === Number(event.newMaterialId) &&
        existingItem.id !== item.id,
    );
    if (isDuplicateInExisting) {
      this.showAlert(
        `Material "${event.newMaterialName}" already exists in the existing items list. Please select a different material.`,
      );
      return;
    }

    // Check duplicate in addedItems
    const isDuplicateInAdded = this.addedItems.some(
      (addedItem) => Number(addedItem.materialId) === Number(event.newMaterialId),
    );
    if (isDuplicateInAdded) {
      this.showAlert(
        `Material "${event.newMaterialName}" already exists in the newly added items list. Please select a different material.`,
      );
      return;
    }

    if (!projectId || !siteId) {
      this.showAlert('No project/site associated with this request.');
      return;
    }

    const existingSnapshot = this.existingItemSnapshots[event.newMaterialId];
    if (existingSnapshot) {
      item.id = existingSnapshot.id!;
      item.Materialid = existingSnapshot.Materialid!;
      item.MaterialName = existingSnapshot.MaterialName!;
      item.qty = existingSnapshot.qty!;
      item.BalQty = existingSnapshot.BalQty!;
      item.ScaleName = existingSnapshot.ScaleName ?? '';
      item.ScaleID = existingSnapshot.ScaleID ?? 0;
      item.Description = existingSnapshot.Description ?? '';
      item.remarks = existingSnapshot.remarks ?? '';
      item.app_type = existingSnapshot.app_type!;
      item.RefProjectId = existingSnapshot.RefProjectId ?? 0;
      item.Ref_ProjectName = existingSnapshot.Ref_ProjectName ?? '';
      item.SiteID = existingSnapshot.SiteID ?? 0;
      item.StockQty = existingSnapshot.StockQty ?? 0;

      this.originalSavedQty[item.id] = Number(existingSnapshot.qty) || 0;

      const itemKey = `existing_${item.Materialid}_${item.id}`;
      if (item.app_type) this.currentApprovalTypes.set(itemKey, item.app_type);

      this.existingItems = [...this.existingItems];
      this.cdr.detectChanges();
      return;
    }

    // No snapshot — fetch fresh data
    item.ScaleName = 'Loading...';
    this.cdr.detectChanges();

    this.entryPartApiServices.getStockNdBalQty(projectId, siteId, event.newMaterialId).subscribe({
      next: (balResp) => {
        // ✅ FIX: Check based on showBalQty flag
        const balance = balResp?.success ? Number(balResp.result.balQty || 0) : 0;
        const stock = balResp?.success ? Number(balResp.result.stockQty || 0) : 0;

        const availableQty = this.showBalQty ? balance : stock;
        const qtyLabel = this.showBalQty ? 'balance' : 'stock';

        if (availableQty <= 0) {
          item.ScaleName = oldScaleName;
          item.BalQty = oldBalQty;
          item.StockQty = oldStockQty; // ✅ RESTORE
          item.qty = oldQty;
          item.Materialid = oldMaterialId;
          item.MaterialName = oldMaterialName;
          this.showAlert(
            `Material "${event.newMaterialName}" has no available ${qtyLabel}. Please select a different material.`,
          );
          this.existingItems = [...this.existingItems];
          this.cdr.detectChanges();
          return;
        }

        item.Materialid = event.newMaterialId;
        item.MaterialName = event.newMaterialName;
        item.qty = 0;
        item.BalQty = balance;
        item.StockQty = stock; // ✅ SET stock
        item.app_type = item.app_type || 'P';
        item.RefProjectId = 0;
        item.Ref_ProjectName = '';
        this.originalSavedQty[item.id] = 0;
        item.ScaleName = balResp?.result?.scaleName || balResp?.result?.ScaleName || '';

        if (!item.ScaleName) {
          this.ApprovalService.getScaleNameById(event.newMaterialId).subscribe({
            next: (scaleResp) => {
              if (scaleResp.success) item.ScaleName = scaleResp.unitName || '';
              this.existingItems = [...this.existingItems];
              this.cdr.detectChanges();
            },
          });
        }

        this.existingItems = [...this.existingItems];
        this.cdr.detectChanges();
      },
      error: () => {
        item.ScaleName = oldScaleName;
        item.BalQty = oldBalQty;
        item.StockQty = oldStockQty; // ✅ RESTORE on error
        item.qty = oldQty;
        item.Materialid = oldMaterialId;
        item.MaterialName = oldMaterialName;
        this.showAlert(
          `Failed to fetch ${this.showBalQty ? 'balance' : 'stock'} for "${event.newMaterialName}". Please try again.`,
        );
        this.existingItems = [...this.existingItems];
        this.cdr.detectChanges();
      },
    });
  }

  ngOnInit(): void {
    this.approvalWorkflowService.getApprovalConfig().subscribe({
      next: (config: ApprovalConfig) => {
        this.approvalConfig = config;
        this.showVerifiedBy = config?.isVerification || false;
        this.showPreapprovedBy = config?.isPreApproval || false;

        console.log('Approval Config loaded:', config);

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load approval config:', err);
        this.showVerifiedBy = false;
        this.cdr.detectChanges();
      },
    });

    this.balQtyVisibility.getShowBalQty().subscribe((visible) => {
      this.showBalQty = visible;
      this.updateColumnVisibility();
      this.cdr.detectChanges();
    });

    this.addedItemsPaginationService.initialize(0, 10);
    this.existingItemsPaginationService.initialize(0, 10);

    this.loadDropdowns();

    this.ApprovalService.getApprovalDropDown().subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.approvalTypes = response.result;

          // 🔥 Dynamically extract approvalType codes (Q, W, C, T, P, O, etc.)
          this.allowedApprovalTypes = response.result
            .map((type: any) => type.approvalType?.trim().toUpperCase())
            .filter((code: any): code is string => !!code);

          console.log('Allowed Approval Types loaded:', this.allowedApprovalTypes);

          // Update table dropdown options
          const approvalOptions = [
            { value: '', label: '--SELECT--' },
            ...this.approvalTypes.map((type: any) => ({
              value: type.approvalType,
              label: type.approvalName,
            })),
          ];

          // Update Added Items Table
          const addedApprovalCol = this.addedItemsTableColumns.find(
            (col) => col.field === 'approvalType',
          );
          if (addedApprovalCol) {
            addedApprovalCol.options = approvalOptions;
          }

          // Update Existing Items Table
          const existingApprovalCol = this.existingItemsTableColumns.find(
            (col) => col.field === 'app_type',
          );
          if (existingApprovalCol) {
            existingApprovalCol.options = approvalOptions;
          }

          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading approval types:', error);
        this.allowedApprovalTypes = ['P', 'Q', 'W', 'C', 'T', 'O']; // safe fallback
      },
    });

    // ✅ KEEP THIS - Load projects for reference/display purposes only
    this.ApprovalService.getProjects().subscribe({
      next: (response) => {
        if (response.success) {
          this.projects = response.result;
          console.log('Projects loaded for reference:', this.projects);

          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading projects:', error),
    });

    this.route.queryParams.subscribe((params) => {
      this.requestId = params['id'] ? +params['id'] : null;
      const state = history.state || {};

      this.redircetedFromPending = params['from']?.toLowerCase().trim() === 'mrn-approval-pending';

      if (this.redircetedFromPending) {
        this.containerConfig = {
          ...this.containerConfig,
          redirectURL: '/mrn-approval-pending',
          showRightButton: false,
        };
      }

      // ✅ Check if coming from decision-pending → use different getById API
      const fromDecisionPending = params['from']?.toLowerCase().trim() === 'decision-pending';

      const midParam = params['Mid'];
      this.selectedDetailIds = midParam
        ? midParam
          .split(',')
          .map((id: any) => +id.trim())
          .filter((id: any) => !isNaN(id) && id > 0)
        : [];

      if (this.requestId) {
        setTimeout(() => {
          if (fromDecisionPending) {
            this.loadRequestDetailsFromDecision(this.requestId!);
          } else {
            this.loadRequestDetails(this.requestId!);
          }
        }, 100);
      } else {
        this.error = 'No request ID provided';
      }
    });
  }

  private updateColumnVisibility(): void {
    this.addedItemsTableColumns = this.addedItemsTableColumns.map((col) =>
      col.field === 'balQty' ? { ...col, hidden: !this.showBalQty } : col,
    );
    this.existingItemsTableColumns = this.existingItemsTableColumns.map((col) =>
      col.field === 'BalQty' ? { ...col, hidden: !this.showBalQty } : col,
    );
  }

  loadRequestDetailsFromDecision(id: number): void {
    this.loading = true;
    this.error = '';

    this.originalSavedQty = {};
    this.currentApprovalTypes.clear();
    this.previousApprovalTypes.clear();

    this.ApprovalService.getDecisionPendingById(id).subscribe({
      next: (response) => {
        if (!response?.success || !response.result) {
          this.error = 'Failed to load request details or invalid response';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const mas = response.result;
        let links = mas.mMatReqMasLink || [];

        if (this.selectedDetailIds.length > 0) {
          links = links.filter((link: any) => this.selectedDetailIds.includes(link.id));
        }

        // Map existing items — note: no siteID at item level in this response
        this.existingItems = links.map((link: any) => ({
          id: link.id,
          materialReqOrdDetId: link.id,
          Materialid: link.materialID,
          MaterialName: link.materialName || '',
          ScaleID: link.scaleID,
          ScaleName: link.scaleName?.trim() || '-',
          qty: Number(link.qty) || 0,
          req_qty: Number(link.reqQty) || 0,
          Description: link.reqDescription?.trim() || '',
          remarks: link.remarks?.trim() || '',
          app_type: link.preApproveType || link.approveType || 'P',
          RefProjectId: Number(link.refProjectId) || 0,
          Ref_ProjectName: link.refProjectName || '',
          BalQty: Number(link.balQty ?? 0),
          StockQty: Number(link.stockQty ?? 0),
          SiteID: mas.siteID, // ← use master siteID since item level is missing
          ProjectName: mas.projectName?.trim() || '',
        }));

        // ← Seed snapshots on load
        this.existingItemSnapshots = {};
        this.existingItems.forEach((item) => {
          this.existingItemSnapshots[item.Materialid] = {
            id: item.id,
            Materialid: item.Materialid,
            MaterialName: item.MaterialName,
            qty: item.qty,
            BalQty: item.BalQty,
            ScaleName: item.ScaleName,
            StockQty: item.StockQty,
            ScaleID: item.ScaleID,
            Description: item.Description,
            remarks: item.remarks,
            app_type: item.app_type,
            RefProjectId: item.RefProjectId,
            Ref_ProjectName: item.Ref_ProjectName,
            SiteID: item.SiteID,
          };

          if (item.id) {
            this.originalSavedQty[item.id] = Number(item.qty) || 0;
          }
          const itemKey = `existing_${item.Materialid}_${item.id}`;
          if (item.app_type) {
            this.currentApprovalTypes.set(itemKey, item.app_type);
          }
        });

        // Populate request details
        this.requestDetails = {
          ReqOrdNo: mas.reqOrdNo?.trim() || '',
          ReqOrdDate: mas.reqOrdDate || '',
          ProjectID: mas.projectID,
          SiteID: mas.siteID,
          SiteName: mas.siteName?.trim() || '',
          ProjectName: mas.projectName?.trim() || '',
          ReqdueDate: mas.reqdueDate || '',
          RequestType: '', // ← not available in this response
          CreatedBy: mas.createdBy,
          CreatedDt: mas.createdDt || '',
        };

        // Update form model
        this.formModel.reqOrdNo = mas.reqOrdNo?.trim() || '';
        this.formModel.reqOrdDate = this.safeFormatDateForInput(mas.reqOrdDate);
        this.formModel.projectName = mas.projectName?.trim() || '';
        this.formModel.dueDate = this.safeFormatDateForInput(mas.reqdueDate);
        this.formModel.siteName = mas.siteName?.trim() || '';
        this.formModel.requestRemarks = mas.reqRemarks?.trim() || '';
        this.formModel.approvalRemarks = ''; // ← not available in this response

        // Fix approval types
        this.existingItems.forEach((item) => {
          if (!item.app_type || item.app_type === 'N' || item.app_type.trim() === '') {
            item.app_type = 'P';
          }
          if (item.app_type !== 'T') {
            item.RefProjectId = 0;
            item.Ref_ProjectName = '';
          } else if (item.app_type === 'T' && item.Materialid) {
            this.fetchProjectByApproval(item.Materialid);
          }
        });

        this.existingItems = [...this.existingItems];
        this.updateExistingItemsPagination();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching decision pending details:', error);
        this.error = 'Error loading request details';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private updateAddedItemsPagination(): void {
    if (this.addedItems.length > 0) {
      this.addedItemsPaginationService.updateTotalItems(this.addedItems.length);
    } else {
      this.addedItemsPaginationService.updateTotalItems(0);
    }
    this.cdr.detectChanges();
  }

  private updateExistingItemsPagination(): void {
    if (this.existingItems.length > 0) {
      this.existingItemsPaginationService.updateTotalItems(this.existingItems.length);
    } else {
      this.existingItemsPaginationService.updateTotalItems(0);
    }
    this.cdr.detectChanges();
  }

  onAddedItemsAction(event: { action: string; item: MaterialItem }): void {
    if (event.action === 'delete') {
      const index = this.addedItems.findIndex((item) => item.materialId === event.item.materialId);
      if (index !== -1) {
        this.addedItems.splice(index, 1);
        this.updateAddedItemsPagination();
      }
    }
  }

  clearMaterialFields(): void {
    this.newItem = {
      materialSubItemId: undefined,
      materialId: undefined,
      description: '',
      approvalType: '',
      transferProjectId: undefined,
      qty: 0,
      unit: '',
      remarks: '',
      balQty: 0,
      stockQty: 0,
    };

    this.materialBalanceQty = 0;

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.cdr.detectChanges();
  }

  onMaterialNameChange(materialId: number): void {
    this.resetNewItem();

    // If no material selected → we're done
    if (!materialId) {
      this.cdr.detectChanges();
      return;
    }

    // Step 2: Set the new materialId
    this.newItem.materialId = materialId;

    // Step 3: Check duplicates (if duplicate → show alert & keep reset state)
    if (this.isMaterialAlreadyExists(materialId)) {
      this.showAlert('This material already exists in the existing items list.');
      this.newItem.materialId = undefined; // clear selection
      this.cdr.detectChanges();
      return;
    }

    if (this.addedItems.some((item) => item.materialId === materialId)) {
      this.showAlert('This material is already added in the new items list.');
      this.newItem.materialId = undefined;
      this.cdr.detectChanges();
      return;
    }

    // Step 4: Load Unit
    this.ApprovalService.getScaleNameById(materialId).subscribe({
      next: (response) => {
        if (response.success) {
          this.newItem.unit = response.unitName || '';
        } else {
          this.newItem.unit = '';
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading unit name:', error);
        this.newItem.unit = '';
        this.cdr.detectChanges();
      },
    });

    // Step 5: Fetch Balance Qty
    const projectId = this.requestDetails?.ProjectID || 0;
    const siteId = this.requestDetails?.SiteID || 0;

    if (projectId && siteId) {
      this.entryPartApiServices.getStockNdBalQty(projectId, siteId, materialId).subscribe({
        next: (balResp) => {
          let balance = 0;

          if (balResp?.success && balResp.result?.balQty !== undefined) {
            balance = Number(balResp.result.balQty);
          } else {
            this.showAlert(balResp?.result || 'Failed to load balance');
            balance = 0;
          }

          this.newItem.balQty = balance;
          this.materialBalanceQty = balance;
          this.newItem.stockQty = Number(balResp?.result?.stockQty ?? 0);

          // Qty remains 0 (already reset above)
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.showAlert(err?.error?.result || 'Error fetching balance');
          this.newItem.balQty = 0;
          this.newItem.stockQty = 0;
          this.materialBalanceQty = 0;
          this.cdr.markForCheck();
        },
      });
    } else {
      this.materialBalanceQty = 0;
      this.newItem.balQty = 0;
      this.newItem.stockQty = 0;
    }

    this.cdr.detectChanges();
  }

  // Helper method to avoid code duplication
  private clearNewItemSelection(): void {
    this.newItem.materialId = undefined;
    this.newItem.unit = '';
    this.newItem.balQty = 0;
    this.materialBalanceQty = 0;
    this.cdr.detectChanges();
  }

  onRefreshMaterialNames(): void {
    this.loading = true;

    this.ApprovalService.getAllMaterialHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.materialSubHeads = response.result || [];
          this.newItem.materialId = undefined;
          this.newItem.unit = '';
          // Removed alert, can add success message if needed
        } else {
          this.showAlert('Failed to load all materials');
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading all materials:', error);
        this.showAlert('Error loading all materials');
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  generateApproveDetails(): void {
    const now = new Date();
    this.formModel.approveNo = `APR-${now.getFullYear()}${(now.getMonth() + 1)
      .toString()
      .padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${now
        .getTime()
        .toString()
        .slice(-6)}`;
    this.formModel.approveDate = now.toISOString().split('T')[0];
  }

  getMaterialSubItemOptions(): SelectOption[] {
    return this.materialSubItems.map((item) => ({
      value: item.id,
      label: item.materialSubName,
      disabled: false,
    }));
  }

  getMaterialSubHeadOptions(): SelectOption[] {
    return this.materialSubHeads.map((item) => ({
      value: item.id,
      label: item.materialName,
      disabled: false,
    }));
  }

  getApprovalTypeOptions(): SelectOption[] {
    return this.approvalTypes.map((type) => ({
      value: type.approvalType,
      label: type.approvalName,
      disabled: false,
    }));
  }

  getProjectOptions(): SelectOption[] {
    return this.projects.map((project) => ({
      value: project.id,
      label: project.projectName,
      disabled: false,
    }));
  }

  getApprovalTypeName(approvalTypeCode: string): string {
    const found = this.approvalTypes.find((type) => type.approvalType === approvalTypeCode);
    return found ? found.approvalName : approvalTypeCode;
  }

  onExistingTransferProjectChange(item: ExistingMaterialItem, projectId: number): void {
    item.RefProjectId = Number(projectId) || 0;

    const projects = this.transferProjectsMap.get(item.Materialid) || [];
    const selected = projects.find((p) => p.projectId === item.RefProjectId);

    if (!selected && item.RefProjectId !== 0) {
      this.showAlert(
        'Transfer project not found. Please select a valid transfer project from the list.',
      );
      item.RefProjectId = 0;
      item.Ref_ProjectName = '';
    } else {
      item.Ref_ProjectName = selected ? selected.projectName : '';
    }

    this.cdr.detectChanges();
  }

  fetchProjectByApproval(materialID: number): void {
    this.loading = true;
    const currentProjectId = this.requestDetails?.ProjectID || 0;

    if (!currentProjectId) {
      this.showAlert('No project associated with this request. Cannot load transfer projects.');
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.ApprovalService.getTransferProject(materialID, currentProjectId).subscribe({
      next: (response) => {
        this.loading = false;

        if (response.success && Array.isArray(response.result) && response.result.length > 0) {
          const projects: TransferProject[] = response.result.map((p: any) => ({
            projectId: p.ProjectId,
            projectName: p.ProjectName?.trim() || '',
          }));

          // ← Store per materialID
          this.transferProjectsMap.set(materialID, projects);
          this.cdr.detectChanges();
        } else {
          this.showAlert('No transfer projects available. Approval type changed to PO.');

          // Auto-change added items
          this.addedItems.forEach((item) => {
            if (item.materialId === materialID && item.approvalType === 'T') {
              item.approvalType = 'P';
              item.transferProjectId = 0;
              item.transferProjectName = '';
            }
          });

          // Auto-change existing items
          this.existingItems.forEach((item) => {
            if (item.Materialid === materialID && item.app_type === 'T') {
              item.app_type = 'P';
              item.RefProjectId = 0;
              item.Ref_ProjectName = '';
            }
          });

          // Auto-change newItem
          if (this.newItem.materialId === materialID && this.newItem.approvalType === 'T') {
            this.newItem.approvalType = 'P';
            this.newItem.transferProjectId = 0;
            this.newItem.transferProjectName = '';
          }

          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        this.loading = false;
        this.showAlert('Failed to load transfer projects. Approval type changed to PO.');

        // Same auto-change logic on error
        this.addedItems.forEach((item) => {
          if (item.materialId === materialID && item.approvalType === 'T') {
            item.approvalType = 'P';
            item.transferProjectId = 0;
            item.transferProjectName = '';
          }
        });

        this.existingItems.forEach((item) => {
          if (item.Materialid === materialID && item.app_type === 'T') {
            item.app_type = 'P';
            item.RefProjectId = 0;
            item.Ref_ProjectName = '';
          }
        });

        if (this.newItem.materialId === materialID && this.newItem.approvalType === 'T') {
          this.newItem.approvalType = 'P';
          this.newItem.transferProjectId = 0;
          this.newItem.transferProjectName = '';
        }

        this.cdr.detectChanges();
      },
    });
  }

  getTransferProjectOptionsForMaterial(materialId: number): { value: any; label: string }[] {
    const projects = this.transferProjectsMap.get(materialId);
    if (!projects || projects.length === 0) {
      return [{ value: undefined, label: '-- SELECT --' }];
    }
    return [
      { value: undefined, label: '--SELECT--' },
      ...projects.map((p) => ({ value: p.projectId, label: p.projectName })),
    ];
  }

  loadDropdowns(): void {
    this.ApprovalService.getMaterialSubItem().subscribe({
      next: (response) => {
        if (response.success) {
          this.materialSubItems = response.result;
        }
      },
      error: (error) => console.error('Error loading material sub items:', error),
    });

    this.ApprovalService.getApprovalDropDown().subscribe({
      next: (response) => {
        if (response.success) {
          this.approvalTypes = response.result;
          this.allowedApprovalTypes = response.result
            .map((t: any) => t.approvalType?.trim().toUpperCase())
            .filter(Boolean);
        }
      },
      error: (error) => console.error('Error loading approval types:', error),
    });

    this.ApprovalService.getProjects().subscribe({
      next: (response) => {
        if (response.success) {
          this.projects = response.result;
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading projects:', error),
    });
  }

  onMaterialSubItemChange(subItemId: number): void {
    if (!subItemId) {
      this.materialSubHeads = [];
      this.newItem.materialId = undefined;
      return;
    }

    this.ApprovalService.getMaterialSubHeadName(subItemId).subscribe({
      next: (response) => {
        if (response.success) {
          this.materialSubHeads = response.result || [];
        } else {
          this.materialSubHeads = [];
        }
        this.newItem.materialId = undefined;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading material sub heads:', error);
        this.materialSubHeads = [];
        this.newItem.materialId = undefined;
        this.cdr.detectChanges();
      },
    });
  }

  onApprovalTypeChange(approvalType: string): void {
    if (approvalType !== 'T') {
      this.newItem.transferProjectId = undefined;
      this.newItem.transferProjectName = '';
    } else if (approvalType === 'T' && this.newItem.materialId) {
      this.onApprovalChange(this.newItem.materialId, approvalType);
    }
  }

  onExistingApprovalTypeChange(item: ExistingMaterialItem): void {
    const itemKey = `existing_${item.Materialid}_${item.id}`;

    const previousValue = this.currentApprovalTypes.get(itemKey);

    // ✅ If changing TO 'T', store the previous value
    if (item.app_type === 'T' && previousValue && previousValue !== 'T') {
      this.previousApprovalTypes.set(itemKey, previousValue);
      console.log(`Stored previous approval type for ${itemKey}: ${previousValue}`);
    }

    // ✅ Update current tracking
    if (item.app_type) {
      this.currentApprovalTypes.set(itemKey, item.app_type);
    }

    if (item.app_type !== 'T') {
      item.RefProjectId = undefined as any;
      item.Ref_ProjectName = '';
    } else if (item.app_type === 'T' && item.Materialid) {
      // Fetch projects for this material
      this.onApprovalChange(item.Materialid, item.app_type);
    }
    this.cdr.detectChanges();
  }

  isTransferProjectDisabled(): boolean {
    return this.newItem.approvalType !== 'T';
  }

  loadRequestDetails(id: number): void {
    this.loading = true;
    this.error = '';

    this.originalSavedQty = {};
    this.currentApprovalTypes.clear();
    this.previousApprovalTypes.clear();

    this.ApprovalService.getToBeApproveById(id).subscribe({
      next: (response) => {
        if (!response?.success || !response.result) {
          this.error = 'Failed to load request details or invalid response';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const mas = response.result;
        let links = mas.mMatReqMasLink || [];

        // Apply selected detail IDs filter if present
        if (this.selectedDetailIds.length > 0) {
          links = links.filter((link: any) => this.selectedDetailIds.includes(link.id));
          console.log(
            `Partial approval mode: Showing only ${links.length} selected materials ` +
            `(filtered by Mid: ${this.selectedDetailIds.join(',')})`,
          );
        } else {
          console.log(`Full approval mode: Showing all ${links.length} materials`);
        }

        // Map existing items
        this.existingItems = links.map((link: any) => ({
          id: link.id,
          materialReqOrdDetId: link.id,
          Materialid: link.materialID,
          MaterialName: link.materialName || '',
          ScaleID: link.scaleID,
          ScaleName: link.scaleName || '-',
          qty: Number(link.qty) || 0,
          req_qty: Number(link.reqQty) || 0,
          Description: link.reqDescription?.trim() || '',
          remarks: link.remarks?.trim() || '',
          app_type: link.preApproveType || link.approveType || 'P',
          RefProjectId: Number(link.refProjectId) || 0,
          Ref_ProjectName: link.refProjectName || '',
          BalQty: Number(link.balQty ?? 0),
          StockQty: Number(link.stockQty ?? 0),
          SiteID: link.siteID,
          ProjectName: mas.projectName || '',
          preApproveType: link.preApproveType || 'P', // ← ADD
          preApproveStatus: link.preApproveStatus || 'Y', // ← ADD
        }));

        // ← Seed snapshots on load
        this.existingItemSnapshots = {};
        this.existingItems.forEach((item) => {
          this.existingItemSnapshots[item.Materialid] = {
            id: item.id,
            Materialid: item.Materialid,
            MaterialName: item.MaterialName,
            qty: item.qty,
            BalQty: item.BalQty,
            StockQty: item.StockQty,
            ScaleName: item.ScaleName,
            ScaleID: item.ScaleID,
            Description: item.Description,
            remarks: item.remarks,
            app_type: item.app_type,
            RefProjectId: item.RefProjectId,
            Ref_ProjectName: item.Ref_ProjectName,
            SiteID: item.SiteID,
          };

          if (item.id) {
            this.originalSavedQty[item.id] = Number(item.qty) || 0;
          }

          const itemKey = `existing_${item.Materialid}_${item.id}`;
          if (item.app_type) {
            this.currentApprovalTypes.set(itemKey, item.app_type);
          }
        });

        // Populate request details
        this.requestDetails = {
          ReqOrdNo: mas.reqOrdNo?.trim() || '',
          ReqOrdDate: mas.reqOrdDate || '',
          ProjectID: mas.projectID,
          SiteID: mas.siteID,
          SiteName: mas.siteName || '',
          ProjectName: mas.projectName || '',
          ReqdueDate: mas.reqdueDate || '',
          RequestType: mas.requestType?.trim() || '',
          CreatedBy: mas.createdBy,
          CreatedDt: mas.createdDt || '',
        };

        console.log('requestDetails:', this.requestDetails);

        // Update form model
        this.formModel.reqOrdNo = mas.reqOrdNo?.trim() || '';
        this.formModel.reqOrdDate = this.formatDateForInput(mas.reqOrdDate);
        this.formModel.projectName = mas.projectName || '';
        this.formModel.dueDate = this.safeFormatDateForInput(mas.reqdueDate);
        this.formModel.siteName = mas.siteName?.trim() || '';
        this.formModel.requestRemarks = mas.reqRemarks?.trim() || '';
        this.formModel.approvalRemarks = mas.approveRemarks?.trim() || '';

        // Fix approval types & transfer projects
        this.existingItems.forEach((item) => {
          // Default to 'P' if invalid/empty
          if (!item.app_type || item.app_type === 'N' || item.app_type.trim() === '') {
            item.app_type = 'P';
          }

          // Clear transfer project if not 'T'
          if (item.app_type !== 'T') {
            item.RefProjectId = 0;
            item.Ref_ProjectName = '';
          }
          // Load transfer projects if needed
          else if (item.app_type === 'T' && item.Materialid) {
            this.fetchProjectByApproval(item.Materialid);
          }
        });

        // Refresh UI
        this.existingItems = [...this.existingItems];
        this.updateExistingItemsPagination();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching request details:', error);
        this.error = 'Error loading request details';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private formatDateForInput(dateValue: string | null | undefined): string {
    if (!dateValue) return '';
    return dateValue.split('T')[0];
  }

  private safeFormatDateForInput(date: any): string {
    if (!date) return '';

    // Already good format
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date;
    }

    try {
      const d = new Date(date);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch { }

    console.warn('Invalid date format received:', date);
    return '';
  }

  isMaterialAlreadyExists(materialId: number): boolean {
    return this.existingItems.some((item) => item.Materialid === materialId);
  }

  isMaterialExistInNewItem(materialId: number): boolean {
    return this.addedItems.some((item) => item.materialId === materialId);
  }

  onAddItem(): void {
    // Reset validation errors
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const errors: string[] = [];

    // ✅ STEP 1: Validate Material Name
    if (!this.newItem.materialId) {
      this.validationErrors['materialName'] = 'Required';
      errors.push('materialName');
    }

    // ✅ STEP 2: Validate Quantity
    if (!this.newItem.qty || this.newItem.qty <= 0) {
      // this.validationErrors['qty'] = 'Greater than 0';
      errors.push('qty');
    }

    // ✅ STEP 3: Validate Approval Type
    if (!this.newItem.approvalType || this.newItem.approvalType.trim() === '') {
      this.validationErrors['approvalType'] = 'Required';
      errors.push('approvalType');
    }

    // ✅ STEP 4: Validate Transfer Project when Approval Type is 'T'
    if (this.newItem.approvalType === 'T') {
      if (!this.newItem.transferProjectId || this.newItem.transferProjectId === 0) {
        this.validationErrors['transferProjectId'] = 'Required';
        errors.push('transferProjectId');
      }
    }

    // If there are validation errors, show them and return
    if (errors.length > 0) {
      this.showFieldValidationErrors(errors);
      this.showAlert('Please fill all required fields');
      return;
    }

    if (this.showBalQty && this.newItem.qty! > (this.newItem.balQty || 0)) {
      this.showAlert(
        `Approved Quantity (${this.newItem.qty}) cannot exceed Available Balance (${this.newItem.balQty || 0}). Please reduce the quantity.`,
      );
      return;
    }

    // ✅ STEP 6: Check for duplicates in existing items
    if (this.isMaterialAlreadyExists(this.newItem.materialId!)) {
      this.showAlert('This material already exists in the existing items list.');
      return;
    }

    if (this.isMaterialExistInNewItem(this.newItem.materialId!)) {
      this.showAlert('This material already exists in the new items list.');
      return;
    }

    const subHead = this.materialSubItems.find((x) => x.id === this.newItem.materialSubItemId);
    const item = this.materialSubHeads.find((x) => x.id === this.newItem.materialId);
    const project = this.projects.find((x) => x.id === this.newItem.transferProjectId);

    const itemToAdd: MaterialItem = {
      ...this.newItem,
      materialId: this.newItem.materialId!,
      materialSubItemName: subHead?.materialSubName || '',
      materialName: item?.materialName || '',
      transferProjectName: project?.projectName || '',
      qty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      reqQty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      balQty: this.newItem.balQty || 0,
      stockQty: this.newItem.stockQty ?? 0,
    };

    this.addedItems = [...this.addedItems, itemToAdd];

    // In onAddItem, after adding to addedItems array, add:
    const itemKey = `added_${itemToAdd.materialId}`;
    if (itemToAdd.approvalType) {
      this.currentApprovalTypes.set(itemKey, itemToAdd.approvalType);
    }

    this.updateAddedItemsPagination();
    this.resetNewItem();
    this.cdr.detectChanges();
  }

  resetNewItem(): void {
    this.newItem = {
      materialSubItemId: undefined,
      materialId: undefined,
      description: '',
      approvalType: '',
      transferProjectId: undefined,
      qty: 0,
      unit: '',
      remarks: '',
      balQty: 0,
      stockQty: 0, // ✅ ADD THIS
    };
    this.materialBalanceQty = 0;
    this.cdr.detectChanges();
  }

  onReload(): void {
    if (this.requestId) {
      this.loadRequestDetails(this.requestId);
    }
  }

  onExistingItemsAction(event: { action: string; item: ExistingMaterialItem }): void {
    const { action, item } = event;

    switch (action) {
      case 'stock':
        // Handled automatically by EntryTableComponent (opens stock modal)
        // No action needed here
        break;

      case 'openChangeMaterialModel':
        // Handled automatically by EntryTableComponent (opens change material modal)
        // The result will come through (materialUpdated)="handleMaterialUpdateFromTable($event)"
        // No action needed here
        break;

      default:
        console.warn('Unhandled action in existing items table:', action);
        break;
    }
  }

  onSave(): void {
    if (!this.requestId) {
      this.showAlert('Invalid request ID');
      return;
    }

    if (this.existingItems.length === 0 && this.addedItems.length === 0) {
      this.showAlert('No items to approve. Please add at least one material item.');
      return;
    }

    const validationMessages: string[] = [];

    // Validate added items table
    if (this.addedItems.length > 0 && this.addedItemsTable) {
      const valid = this.addedItemsTable.validateAndNavigate();
      if (!valid) {
        validationMessages.push('Please fix all required fields in Added Items');
      }
    }

    // Validate existing items table
    if (this.existingItems.length > 0 && this.existingItemsTable) {
      const valid = this.existingItemsTable.validateAndNavigate();
      if (!valid) {
        validationMessages.push('Please fix all required fields in Existing Items');
      }
    }

    // Validate new item form (only if partially filled)
    if (this.newItem.materialId || this.newItem.qty || this.newItem.approvalType) {
      const errors: string[] = [];

      if (!this.newItem.materialId) {
        this.fieldValidationErrors['materialName'] = true;
        this.validationErrors['materialName'] = 'Required';
        errors.push('materialName');
      }
      if (!this.newItem.qty || this.newItem.qty <= 0) {
        this.fieldValidationErrors['qty'] = true;
        this.validationErrors['qty'] = 'Required';
        errors.push('qty');
      }
      if (!this.newItem.approvalType || this.newItem.approvalType.trim() === '') {
        this.fieldValidationErrors['approvalType'] = true;
        this.validationErrors['approvalType'] = 'Required';
        errors.push('approvalType');
      }
      if (
        this.newItem.approvalType === 'T' &&
        (!this.newItem.transferProjectId || this.newItem.transferProjectId === 0)
      ) {
        this.fieldValidationErrors['transferProjectId'] = true;
        this.validationErrors['transferProjectId'] = 'Required';
        errors.push('transferProjectId');
      }

      if (errors.length > 0) {
        this.showFieldValidationErrors(errors);
        validationMessages.push('Please fill all required fields in the new item form');
        this.cdr.detectChanges();
      }
    }

    // Show all validation messages together and stop
    if (validationMessages.length > 0) {
      this.showAlert(validationMessages.join('\n'));
      return;
    }

    // Validate existing items qty > 0
    const invalidExistingQty = this.existingItems.filter(
      (item) => !item.qty || Number(item.qty) <= 0,
    );

    if (invalidExistingQty.length > 0) {
      this.existingItems = [...this.existingItems];
      if (this.existingItemsTable) {
        invalidExistingQty.forEach((item) => {
          this.existingItemsTable.markFieldAsInvalid(item, 'qty');
        });
        this.existingItemsTable.navigateToFirstInvalidPublic();
      }
      this.showAlert(
        `Quantity must be greater than 0 for: ${invalidExistingQty.map((i) => i.MaterialName).join(', ')}`,
      );
      this.cdr.detectChanges();
      return;
    }

    // Validate added items qty > 0
    const invalidAddedQty = this.addedItems.filter((item) => !item.qty || Number(item.qty) <= 0);

    if (invalidAddedQty.length > 0) {
      this.addedItems = [...this.addedItems];
      if (this.addedItemsTable) {
        invalidAddedQty.forEach((item) => {
          this.addedItemsTable.markFieldAsInvalid(item, 'qty');
        });
        this.addedItemsTable.navigateToFirstInvalidPublic();
      }
      this.showAlert(
        `Quantity must be greater than 0 for: ${invalidAddedQty.map((i) => i.materialName).join(', ')}`,
      );
      this.cdr.detectChanges();
      return;
    }

    // Transfer project validation for existing items
    const invalidExistingTransfers = this.existingItems.filter(
      (item) => item.app_type === 'T' && (!item.RefProjectId || item.RefProjectId === 0),
    );

    if (invalidExistingTransfers.length > 0) {
      this.existingItems = [...this.existingItems];
      if (this.existingItemsTable) {
        invalidExistingTransfers.forEach((item) => {
          this.existingItemsTable.markFieldAsInvalid(item, 'RefProjectId');
        });
        this.existingItemsTable.navigateToFirstInvalidPublic();
      }
      this.showAlert('Transfer items require a Transfer Project. Please select one before saving.');
      this.loading = false;
      return;
    }

    // Transfer project validation for added items
    const invalidAddedTransfers = this.addedItems.filter(
      (item) =>
        item.approvalType === 'T' && (!item.transferProjectId || item.transferProjectId === 0),
    );

    if (invalidAddedTransfers.length > 0) {
      this.addedItems = [...this.addedItems];
      if (this.addedItemsTable) {
        invalidAddedTransfers.forEach((item) => {
          this.addedItemsTable.markFieldAsInvalid(item, 'transferProjectId');
        });
        this.addedItemsTable.navigateToFirstInvalidPublic();
      }
      this.showAlert('Transfer items require a Transfer Project. Please select one before saving.');
      this.loading = false;
      return;
    }

    // Proceed with save
    this.isSaving = true;
    this.error = '';

    const uniqueExistingItems = this.existingItems.reduce((acc, item) => {
      if (!acc.find((x) => x.id === item.id)) acc.push(item);
      return acc;
    }, [] as ExistingMaterialItem[]);

    const now = new Date().toISOString();

    const payload = {
      id: this.requestId,
      reqOrdNo: (this.requestDetails?.ReqOrdNo || '').trim(),
      reqOrdDate: this.formatDateForPayload(this.requestDetails?.ReqOrdDate) || now.split('T')[0],

      reqdueDate: this.formatDateForPayload(this.formModel.dueDate) || now.split('T')[0],
      projectID: this.requestDetails?.ProjectID ?? 0,
      siteID: this.requestDetails?.SiteID ?? 0,
      reqRemarks: this.formModel.requestRemarks?.trim() || '',
      approveRemarks: this.formModel.approvalRemarks?.trim() || '',
      approveStatus: 'Y',
      verifyBy: 1,
      verifyStatus: 'Y',
      requestType: (this.requestDetails?.RequestType || '').trim(),
      verifyDate: now,
      createdBy: this.authService.getEmployeeId(),
      createdDt: this.requestDetails?.CreatedDt || now,
      updatedDate: now,
      updatedBy: this.authService.getEmployeeId(),
      projectName: this.formModel.projectName?.trim() || '',
      fromProjectName: '',
      siteName: this.formModel.siteName?.trim() || '',
      createdName: this.authService.getEmployeeName(),
      verifyName: this.authService.getEmployeeName(),
      approvedName: this.authService.getEmployeeName(),
      approveNo: this.formModel.approveNo?.trim() || '',
      preApproveBy: 1,
      preApproveStatus: 'Y',
      preApproveDate: now,
      approvedBy: 1,
      approveDate: now,
      mMatReqMasLink: [
        ...uniqueExistingItems.map((item) => ({
          id: item.id,
          materialReqOrdMasid: this.requestId!,
          materialID: item.Materialid,
          qty: Number(item.qty) || 0,
          scaleID: item.ScaleID || 15,
          siteID: item.SiteID || this.requestDetails?.SiteID || 0,
          // approveStatus: 'Y',
          // approveType: this.normalizeApprovalType(item.app_type),
          refProjectId: item.app_type === 'T' ? Number(item.RefProjectId) || 0 : 0,
          reqQty: Number(item.req_qty) || 0,
          remarks: item.remarks?.trim() || '',
          reqDescription: item.Description?.trim() || '',
          // preApproveType: this.normalizeApprovalType(item.app_type),
          // preApproveStatus: 'Y',
          materialName: item.MaterialName?.trim() || '',
          scaleName: item.ScaleName?.trim() || '',
          refProjectName: item.app_type === 'T' ? item.Ref_ProjectName?.trim() || '' : '',

          approveType: this.normalizeApprovalType(item.app_type),
          approveStatus: 'Y',
          preApproveType: (item as any).preApproveType,
          preApproveStatus: (item as any).preApproveStatus,
        })),
        ...this.addedItems.map((item) => {
          // Find the transfer project from the dynamic transferProjects array
          const transferProject = this.transferProjects.find(
            (p) => p.projectId === item.transferProjectId,
          );

          return {
            id: 0,
            materialReqOrdMasid: this.requestId!,
            materialID: item.materialId!,
            qty: Number(item.qty) || 0,
            scaleID: item.scaleId || 15,
            siteID: this.requestDetails?.SiteID ?? 0,
            approveStatus: 'Y',
            approveType: this.normalizeApprovalType(item.approvalType),
            refProjectId: item.approvalType === 'T' ? Number(item.transferProjectId) || 0 : 0,
            reqQty: Number(item.reqQty) || Number(item.qty) || 0,
            remarks: item.remarks?.trim() || '',
            reqDescription: item.description?.trim() || '',
            preApproveType: this.normalizeApprovalType(item.approvalType),
            preApproveStatus: 'Y',
            materialName: item.materialName?.trim() || '',
            scaleName: item.unit?.trim() || '',
            refProjectName:
              item.approvalType === 'T' && transferProject ? transferProject.projectName : '',
          };
        }),
      ],
    };

    this.ApprovalService.updatePreApproval(payload).subscribe({
      next: (response) => {
        this.isSaving = true;
        if (response.success) {
          this.addedItemsTable?.clearAllInvalid();
          this.existingItemsTable?.clearAllInvalid();
          this.displaySuccessNotification('Success', response.message);
          this.addedItems = [];
          this.updateAddedItemsPagination();
          setTimeout(() => {
            this.loadRequestDetails(this.requestId!);
          }, 500);
        } else {
          this.showAlert(response.message || response.result || 'Failed to save final approval');
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving = true;
        let errorMessage = 'Failed to save final approval';
        if (err.error) {
          errorMessage =
            typeof err.error === 'string'
              ? err.error
              : err.error.message || err.error.result || err.error.error || errorMessage;
        }
        this.showAlert(errorMessage);
      },
    });
  }

  //   onSave(): void {

  //     if (!this.requestId) {
  //       this.showAlert('Invalid request ID');
  //       return;
  //     }

  //     if (this.existingItems.length === 0 && this.addedItems.length === 0) {
  //       this.showAlert('No items to approve. Please add at least one material item.');
  //       return;
  //     }

  //     const validationMessages: string[] = [];

  //     // Validate added items table
  //     if (this.addedItems.length > 0 && this.addedItemsTable) {
  //       const valid = this.addedItemsTable.validateAndNavigate();
  //       if (!valid) {
  //         validationMessages.push('Please fix all required fields in Added Items');
  //       }
  //     }

  //     // Validate existing items table
  //     if (this.existingItems.length > 0 && this.existingItemsTable) {
  //       const valid = this.existingItemsTable.validateAndNavigate();
  //       if (!valid) {
  //         validationMessages.push('Please fix all required fields in Existing Items');
  //       }
  //     }

  //     // Validate new item form (only if partially filled)
  //     if (this.newItem.materialId || this.newItem.qty || this.newItem.approvalType) {
  //       const errors: string[] = [];

  //       if (!this.newItem.materialId) {
  //         this.fieldValidationErrors['materialName'] = true;
  //         this.validationErrors['materialName'] = 'Required';
  //         errors.push('materialName');
  //       }
  //       if (!this.newItem.qty || this.newItem.qty <= 0) {
  //         this.fieldValidationErrors['qty'] = true;
  //         this.validationErrors['qty'] = 'Required';
  //         errors.push('qty');
  //       }
  //       if (!this.newItem.approvalType || this.newItem.approvalType.trim() === '') {
  //         this.fieldValidationErrors['approvalType'] = true;
  //         this.validationErrors['approvalType'] = 'Required';
  //         errors.push('approvalType');
  //       }
  //       if (
  //         this.newItem.approvalType === 'T' &&
  //         (!this.newItem.transferProjectId || this.newItem.transferProjectId === 0)
  //       ) {
  //         this.fieldValidationErrors['transferProjectId'] = true;
  //         this.validationErrors['transferProjectId'] = 'Required';
  //         errors.push('transferProjectId');
  //       }

  //       if (errors.length > 0) {
  //         this.showFieldValidationErrors(errors);
  //         validationMessages.push('Please fill all required fields in the new item form');
  //         this.cdr.detectChanges();
  //       }
  //     }

  //     // Show all validation messages together and stop
  //     if (validationMessages.length > 0) {
  //       this.showAlert(validationMessages.join('\n'));
  //       return;
  //     }

  //     // ← Validate existing items qty > 0  (ADD THIS — mirrors pre-approval exactly)
  // const invalidExistingQty = this.existingItems.filter(
  //   (item) => !item.qty || Number(item.qty) <= 0
  // );

  // if (invalidExistingQty.length > 0) {
  //   invalidExistingQty.forEach(item => {
  //     (item as any)._invalidFields = { ...(item as any)._invalidFields, qty: true };
  //   });
  //   this.existingItems = [...this.existingItems];

  //   if (this.existingItemsTable) {
  //     this.existingItemsTable.validateAndNavigate();
  //   }

  //   this.showAlert(
  //     `Quantity must be greater than 0 for: ${invalidExistingQty.map(i => i.MaterialName).join(', ')}`
  //   );
  //   this.cdr.detectChanges();
  //   return;
  // }

  // // ← Validate added items qty > 0  (ADD THIS — mirrors pre-approval exactly)
  // const invalidAddedQty = this.addedItems.filter(
  //   (item) => !item.qty || Number(item.qty) <= 0
  // );

  // if (invalidAddedQty.length > 0) {
  //   invalidAddedQty.forEach(item => {
  //     (item as any)._invalidFields = { ...(item as any)._invalidFields, qty: true };
  //   });
  //   this.addedItems = [...this.addedItems];

  //   if (this.addedItemsTable) {
  //     this.addedItemsTable.validateAndNavigate();
  //   }

  //   this.showAlert(
  //     `Quantity must be greater than 0 for: ${invalidAddedQty.map(i => i.materialName).join(', ')}`
  //   );
  //   this.cdr.detectChanges();
  //   return;
  // }

  //     // Transfer project validation for added items
  //     const invalidAddedTransfers = this.addedItems.filter(
  //       (item) =>
  //         item.approvalType === 'T' && (!item.transferProjectId || item.transferProjectId === 0),
  //     );

  //     if (invalidAddedTransfers.length > 0) {
  //       this.showAlert('Transfer items require a Transfer Project. Please select one before saving.');
  //       if (this.addedItemsTable) {
  //         const firstInvalidIndex = this.addedItems.findIndex(
  //           (item) =>
  //             item.approvalType === 'T' && (!item.transferProjectId || item.transferProjectId === 0),
  //         );
  //         if (firstInvalidIndex !== -1) {
  //           const state = this.addedItemsPaginationService.getCurrentState();
  //           const page = Math.floor(firstInvalidIndex / state.entriesPerPage) + 1;
  //           this.addedItemsPaginationService.goToPage(page);
  //         }
  //       }
  //       this.loading = false;
  //       return;
  //     }

  //     // Transfer project validation for existing items
  //     const invalidExistingTransfers = this.existingItems.filter(
  //       (item) => item.app_type === 'T' && (!item.RefProjectId || item.RefProjectId === 0),
  //     );

  //     if (invalidExistingTransfers.length > 0) {
  //       this.showAlert('Transfer items require a Transfer Project. Please select one before saving.');
  //       if (this.existingItemsTable) {
  //         const firstInvalidIndex = this.existingItems.findIndex(
  //           (item) => item.app_type === 'T' && (!item.RefProjectId || item.RefProjectId === 0),
  //         );
  //         if (firstInvalidIndex !== -1) {
  //           const state = this.existingItemsPaginationService.getCurrentState();
  //           const page = Math.floor(firstInvalidIndex / state.entriesPerPage) + 1;
  //           this.existingItemsPaginationService.goToPage(page);
  //         }
  //       }
  //       this.loading = false;
  //       return;
  //     }

  //     // Proceed with save if all validations passed
  //     this.isSaving = true;
  //     this.error = '';

  //     const uniqueExistingItems = this.existingItems.reduce((acc, item) => {
  //       if (!acc.find((x) => x.id === item.id)) acc.push(item);
  //       return acc;
  //     }, [] as ExistingMaterialItem[]);

  //     const now = new Date().toISOString();

  //     const payload = {
  //       id: this.requestId,
  //       reqOrdNo: (this.requestDetails?.ReqOrdNo || '').trim(),
  //       reqOrdDate: this.formatDateForPayload(this.requestDetails?.ReqOrdDate) || now.split('T')[0],

  //       reqdueDate: this.formatDateForPayload(this.formModel.dueDate) || now.split('T')[0],
  //       projectID: this.requestDetails?.ProjectID ?? 0,
  //       siteID: this.requestDetails?.SiteID ?? 0,
  //       reqRemarks: this.formModel.requestRemarks?.trim() || '',
  //       approveRemarks: this.formModel.approvalRemarks?.trim() || '',
  //       approveStatus: 'Y',
  //       verifyBy: 1,
  //       verifyStatus: 'Y',
  //       requestType: (this.requestDetails?.RequestType || '').trim(),
  //       verifyDate: now,
  //       createdBy: this.authService.getEmployeeId(),
  //       createdDt: this.requestDetails?.CreatedDt || now,
  //       updatedDate: now,
  //       updatedBy: this.authService.getEmployeeId(),
  //       projectName: this.formModel.projectName?.trim() || '',
  //       fromProjectName: '',
  //       siteName: this.formModel.siteName?.trim() || '',
  //       createdName: this.authService.getEmployeeName(),
  //       verifyName: this.authService.getEmployeeName(),
  //       approvedName: this.authService.getEmployeeName(),
  //       approveNo: this.formModel.approveNo?.trim() || '',
  //       preApproveBy: 1,
  //       preApproveStatus: 'Y',
  //       preApproveDate: now,
  //       approvedBy: 1,
  //       approveDate: now,
  //       mMatReqMasLink: [
  //         ...uniqueExistingItems.map((item) => ({
  //           id: item.id,
  //           materialReqOrdMasid: this.requestId!,
  //           materialID: item.Materialid,
  //           qty: Number(item.qty) || 0,
  //           scaleID: item.ScaleID || 15,
  //           siteID: item.SiteID || this.requestDetails?.SiteID || 0,
  //           // approveStatus: 'Y',
  //           // approveType: this.normalizeApprovalType(item.app_type),
  //           refProjectId: item.app_type === 'T' ? Number(item.RefProjectId) || 0 : 0,
  //           reqQty: Number(item.req_qty) || 0,
  //           remarks: item.remarks?.trim() || '',
  //           reqDescription: item.Description?.trim() || '',
  //           // preApproveType: this.normalizeApprovalType(item.app_type),
  //           // preApproveStatus: 'Y',
  //           materialName: item.MaterialName?.trim() || '',
  //           scaleName: item.ScaleName?.trim() || '',
  //           refProjectName: item.app_type === 'T' ? item.Ref_ProjectName?.trim() || '' : '',

  //           approveType: this.normalizeApprovalType(item.app_type),
  //           approveStatus: 'Y',
  //           preApproveType: (item as any).preApproveType,
  //           preApproveStatus: (item as any).preApproveStatus,
  //         })),
  //         ...this.addedItems.map((item) => {
  //           // Find the transfer project from the dynamic transferProjects array
  //           const transferProject = this.transferProjects.find(
  //             (p) => p.projectId === item.transferProjectId,
  //           );

  //           return {
  //             id: 0,
  //             materialReqOrdMasid: this.requestId!,
  //             materialID: item.materialId!,
  //             qty: Number(item.qty) || 0,
  //             scaleID: item.scaleId || 15,
  //             siteID: this.requestDetails?.SiteID ?? 0,
  //             approveStatus: 'Y',
  //             approveType: this.normalizeApprovalType(item.approvalType),
  //             refProjectId: item.approvalType === 'T' ? Number(item.transferProjectId) || 0 : 0,
  //             reqQty: Number(item.reqQty) || Number(item.qty) || 0,
  //             remarks: item.remarks?.trim() || '',
  //             reqDescription: item.description?.trim() || '',
  //             preApproveType: this.normalizeApprovalType(item.approvalType),
  //             preApproveStatus: 'Y',
  //             materialName: item.materialName?.trim() || '',
  //             scaleName: item.unit?.trim() || '',
  //             // ✅ FIX: Get name from transferProjects, not from item.transferProjectName
  //             refProjectName:
  //               item.approvalType === 'T' && transferProject ? transferProject.projectName : '',
  //           };
  //         }),
  //       ],
  //     };

  //     this.ApprovalService.updatePreApproval(payload).subscribe({
  //       next: (response) => {
  //         this.isSaving = true;

  //         if (response.success) {
  //           // Clear validation highlights
  //           this.addedItemsTable?.clearAllInvalid();
  //           this.existingItemsTable?.clearAllInvalid();

  //           this.displaySuccessNotification('Success', response.result);
  //           this.addedItems = [];
  //           this.updateAddedItemsPagination();

  //           setTimeout(() => {
  //             this.loadRequestDetails(this.requestId!);
  //           }, 500);
  //         } else {
  //           this.showAlert(response.message || response.result || 'Failed to save final approval');
  //         }
  //       },
  //       error: (err: HttpErrorResponse) => {
  //         this.isSaving = true;
  //         let errorMessage = 'Failed to save final approval';
  //         if (err.error) {
  //           errorMessage =
  //             typeof err.error === 'string'
  //               ? err.error
  //               : err.error.message || err.error.result || err.error.error || errorMessage;
  //         }
  //         this.showAlert(errorMessage);
  //       },
  //     });
  //   }

  private formatDateForPayload(dateValue: string | null | undefined): string | null {
    if (!dateValue) return null;

    // Already yyyy-mm-dd ? → good
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // Try to parse other formats
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return null;

    return d.toISOString().split('T')[0];
  }

  private normalizeApprovalType(type: string | undefined): string {
    if (!type?.trim()) {
      return 'P';
    }

    const normalized = type.trim().toUpperCase();

    // Use dynamically loaded types from API
    if (this.allowedApprovalTypes.length > 0) {
      return this.allowedApprovalTypes.includes(normalized) ? normalized : 'P';
    }

    return normalized;
  }

  onClear(): void {
    this.addedItems = [];
    this.resetNewItem();
    this.cdr.detectChanges();
  }

  onCancel(): void {
    this.router.navigate([
      this.redircetedFromPending ? '/mrn-approval-pending' : '/mrn-approval-list',
    ]);
  }

  onExit(): void {
    this.router.navigate(['/mrn-approval-list']);
  }

  get isAsset(): boolean {
    return this.requestDetails?.RequestType?.trim() === 'CP';
  }

  private displaySuccessNotification(title: string, message: string): void {
    // Determine the correct redirect URL based on where user came from
    const redirectUrl = this.redircetedFromPending ? '/mrn-approval-pending' : '/mrn-approval-list';

    this.ngZone.run(() => {
      this.successModalService.show({
        // title: title,
        message: message,
        ctaText: 'Go to List',
        onCTA: () => {
          this.router.navigate([redirectUrl]);
        },
        autoHideDuration: 2000,
        autoRedirectUrl: redirectUrl,
      });
    });
  }

  get addedItemsCount(): number {
    return this.addedItems.length;
  }

  get existingItemsCount(): number {
    return this.existingItems.length;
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
}
