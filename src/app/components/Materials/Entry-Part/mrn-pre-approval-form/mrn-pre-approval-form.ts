import {
  Component,
  type OnInit,
  ChangeDetectorRef,
  NgZone,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
  Input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import type { HttpErrorResponse } from '@angular/common/http';
import { MaterialRequestPreApproval } from './mrn-form.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { PaginationService } from '../../../../services/ui/form/pagination.service';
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
} from './mrn-pre-approval-interface';
import { MaterialRequestService } from '../material-request/material-request.service';
import {
  EntryTableComponent,
  TableColumn,
  TableAction,
} from '../../../../shared/form/entry-table/entry-table';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { EntryFormModal } from "../../../../shared/form/entry-form-modal/entry-form-modal";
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
    AlertModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './mrn-pre-approval-form.html',
})
export class MrnPreApprovalRequestComponent implements OnInit {
  @ViewChild('addedItemsTable') addedItemsTable!: EntryTableComponent<MaterialItem>;
  @ViewChild('existingItemsTable') existingItemsTable!: EntryTableComponent<ExistingMaterialItem>;
  @Input() showRequired: boolean = false;
  @Input() validationError?: string = '';
  @Input() validation?: boolean = false;
  @Input() showValidationError: boolean = false;
  requestId: number | null = null;
  requestDetails: PreApprovalData | null = null;
  redircetedFromPending: boolean = false;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  loading = false;
  isSaving = false;
  error = '';
  showAddItemModal: boolean = false;
  private originalSavedQty: { [materialId: number]: number } = {};
  private existingItemSnapshots: { [materialId: number]: Partial<ExistingMaterialItem> } = {};
  private qtyAlertTimeout: any = null;
  private lastQtyAlertTime = 0;
  showVerifiedBy: boolean = false;
  approvalConfig: ApprovalConfig | null = null;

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
    approvedBy: '',
    verifiedBy: '',
    preparedBy: '',
    approveNo: '',
    approveDate: '',
  };

  // Dropdowns
  materialSubItems: MaterialSubItem[] = [];
  materialSubHeads: MaterialSubHead[] = [];
  approvalTypes: ApprovalType[] = [];
  projects: Project[] = [];
  transferProjects: TransferProject[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  transferProjectsMap: Map<number, TransferProject[]> = new Map();
  showBalQty: boolean = false;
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

  addedItemsPaginationService!: PaginationService;
  existingItemsPaginationService!: PaginationService;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'MRN Pre-Approval',
    redirectURL: '/mrn-pre-approval-list',
    rightButtonText: 'List',
    isListScreen: true,
    showRightButton: true,
    width: 'lg',
  };

  icons = {
    trash: faTrash,
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private preApprovalService: MaterialRequestPreApproval,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService,
    private ngZone: NgZone,
    public paginationService: PaginationService,
    public materialRequestService: MaterialRequestService,
    public entryPartApiServices: EntryPartApiServices,
    public authService: AuthService,
    private balQtyVisibility: BalQtyVisibilityService,
    private approvalWorkflowService: ApprovalWorkflowService,
  ) {
    this.addedItemsPaginationService = new PaginationService();
    this.existingItemsPaginationService = new PaginationService();
  }

  ngOnInit(): void {
    this.approvalWorkflowService.getApprovalConfig().subscribe({
      next: (config: ApprovalConfig) => {
        this.approvalConfig = config;
        this.showVerifiedBy = config?.isVerification || false;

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

    this.loadDropdowns();
    this.generateApproveDetails();

    this.addedItemsPaginationService.initialize(0, 10);
    this.existingItemsPaginationService.initialize(0, 10);

    this.addedItemsPaginationService.state$.subscribe(() => {
      this.addedItems = [...this.addedItems];
      this.cdr.detectChanges();
    });

    this.existingItemsPaginationService.state$.subscribe(() => {
      this.existingItems = [...this.existingItems];
      this.cdr.detectChanges();
    });

    this.route.queryParams.subscribe((params) => {
      this.requestId = params['id'] ? +params['id'] : null;
      const state = history.state || {};

      this.redircetedFromPending =
        params['from']?.toLowerCase().trim() === 'mrn-pre-approval-pending';

      if (this.redircetedFromPending) {
        this.containerConfig = {
          ...this.containerConfig,
          redirectURL: '/mrn-pre-approval-pending',
          showRightButton: false,
        };
      }

      if (this.requestId) {
        setTimeout(() => {
          this.loadRequestDetails(this.requestId!);
        }, 100);
      } else {
        this.error = 'No request ID provided';
      }
    });
  }

  private updateColumnVisibility(): void {
    this.addedItemsColumns = this.addedItemsColumns.map((col) =>
      col.field === 'balQty' ? { ...col, hidden: !this.showBalQty } : col,
    );
    this.existingItemsColumns = this.existingItemsColumns.map((col) =>
      col.field === 'BalQty' ? { ...col, hidden: !this.showBalQty } : col,
    );
  }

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

  onAddItemModalBackdropClick(event: MouseEvent): void {
    this.closeAddItemModal();
  }

  onAddItemFromModal(): void {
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
      this.showAlert(
        'This material already exists in the existing items list. Please select a different material.',
      );
      return;
    }

    if (this.isMaterialExistInNewItem(this.newItem.materialId!)) {
      this.showAlert(
        'This material already exists in the new items list. Please select a different material.',
      );
      return;
    }

    const subHead = this.materialSubItems.find((x) => x.id === this.newItem.materialSubItemId);
    const item = this.materialSubHeads.find((x) => x.id === this.newItem.materialId);
    const project = this.projects.find((x) => x.id === this.newItem.transferProjectId);

    const itemToAdd: MaterialItem = {
      materialSubItemId: this.newItem.materialSubItemId,
      materialId: this.newItem.materialId!,
      materialName: item?.materialName || '',
      materialSubItemName: subHead?.materialSubName || '',
      description: this.newItem.description || '',
      unit: this.newItem.unit || '',
      scaleId: this.newItem.scaleId ?? 0,
      qty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      reqQty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      balQty: this.newItem.balQty || 0,
      approvalType: this.newItem.approvalType || '',
      transferProjectId: this.newItem.transferProjectId || 0,
      transferProjectName: project?.projectName || '',
      remarks: this.newItem.remarks || '',
    };

    this.addedItems = [...this.addedItems, itemToAdd];
    this.addedItemsPaginationService.updateTotalItems(this.addedItems.length);

    this.showAddItemModal = false;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.resetNewItem();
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


  onNewItemQtyChange(value: string | number): void {
    let qty = typeof value === 'string' ? parseFloat(value) : (value ?? 0);
    if (isNaN(qty)) qty = 0;
    qty = Math.max(0, qty);

    const bal = this.showBalQty
      ? (this.newItem.balQty ?? this.materialBalanceQty ?? 0)
      : (this.newItem.stockQty ?? 0);

    delete this.validationErrors['qty'];
    this.fieldValidationErrors['qty'] = false;

    if (!this.newItem.materialId) {
      this.newItem.qty = qty;
      this.cdr.detectChanges();
      return;
    }

    // ✅ Only block on zero balance when showBalQty is true
    if (this.showBalQty && bal <= 0) {
      this.newItem.qty = 0;
      this.fieldValidationErrors['qty'] = true;
      if (!this.lastQtyAlertTime || Date.now() - this.lastQtyAlertTime > 5000) {
        this.showAlert(`No balance available for this material. Quantity set to 0.`);
        this.lastQtyAlertTime = Date.now();
      }
      this.cdr.detectChanges();
      return;
    }

    // ✅ Only cap at bal when showBalQty is true
    if (this.showBalQty && qty > bal) {
      this.fieldValidationErrors['qty'] = true;
      const now = Date.now();
      if (now - this.lastQtyAlertTime > 2000) {
        if (this.qtyAlertTimeout) clearTimeout(this.qtyAlertTimeout);
        this.qtyAlertTimeout = setTimeout(() => {
          this.showAlert(
            `Quantity cannot exceed available balance (${bal.toFixed(2)}). Quantity set to 0.`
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

    this.newItem.qty = qty;
    this.cdr.detectChanges();
  }

  // Add these methods to your component
  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    this.cdr.detectChanges();
  }

  private showFieldValidationErrors(fields: string[]): void {
    fields.forEach((field) => {
      this.fieldValidationErrors[field] = true;
    });

    // Auto-clear after 5 seconds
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
      materialReqOrdDetId: item.materialReqOrdDetId,
    };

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
        existingItem.materialReqOrdDetId !== item.materialReqOrdDetId,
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

    const projectId = this.requestDetails?.ProjectID || 0;
    const siteId = this.requestDetails?.SiteID || 0;

    if (!projectId || !siteId) {
      this.showAlert('No project/site associated with this request.');
      return;
    }

    const existingSnapshot = this.existingItemSnapshots[event.newMaterialId];
    if (existingSnapshot) {
      // Restore full row from snapshot
      item.Materialid = existingSnapshot.Materialid!;
      item.MaterialName = existingSnapshot.MaterialName!;
      item.qty = existingSnapshot.qty!;
      item.BalQty = existingSnapshot.BalQty!;
      item.StockQty = existingSnapshot.StockQty ?? 0;
      item.ScaleName = existingSnapshot.ScaleName!;
      item.ScaleID = existingSnapshot.ScaleID ?? 0;
      item.Description = existingSnapshot.Description ?? '';
      item.remarks = existingSnapshot.remarks ?? '';
      item.app_type = existingSnapshot.app_type!;
      item.RefProjectId = existingSnapshot.RefProjectId!;
      item.Ref_ProjectName = existingSnapshot.Ref_ProjectName ?? '';
      item.materialReqOrdDetId = existingSnapshot.materialReqOrdDetId!;

      this.originalSavedQty[event.newMaterialId] = Number(existingSnapshot.qty) || 0;

      this.existingItems = [...this.existingItems];
      this.cdr.detectChanges();
      return;
    }

    const oldScaleName = item.ScaleName;
    const oldBalQty = item.BalQty;
    const oldStockQty = item.StockQty; // ← ADD: Save old stock qty too
    const oldQty = item.qty;
    const oldMaterialId = item.Materialid;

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
          item.StockQty = oldStockQty; // ← RESTORE
          item.qty = oldQty;
          item.Materialid = oldMaterialId;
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
        item.StockQty = stock;
        item.ScaleName =
          balResp?.result?.scaleName?.trim() || balResp?.result?.ScaleName?.trim() || '';
        item.app_type = item.app_type || 'P';
        item.RefProjectId = 0;
        item.Ref_ProjectName = '';
        this.originalSavedQty[event.newMaterialId] = 0;

        this.existingItems = [...this.existingItems];
        this.cdr.detectChanges();
      },
      error: () => {
        item.ScaleName = oldScaleName;
        item.BalQty = oldBalQty;
        item.StockQty = oldStockQty; // ← RESTORE
        item.qty = oldQty;
        item.Materialid = oldMaterialId;
        this.showAlert(
          `Failed to fetch ${this.showBalQty ? 'balance' : 'stock'} for "${event.newMaterialName}". Please try again.`,
        );
        this.existingItems = [...this.existingItems];
        this.cdr.detectChanges();
      },
    });
  }

  addedItemsActions: TableAction[] = [
    {
      action: 'stock',
      label: 'Stock List',
      stockList: true,
      materialIdField: 'materialId',
    },
    {
      action: 'delete',
      label: 'Delete',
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

  addedItemsColumns: TableColumn<MaterialItem>[] = [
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
    // ────────────────────────────────────────────────
    // For added items (MaterialItem)
    // ────────────────────────────────────────────────
    // In addedItemsColumns - qty column
    {
      header: 'QTY',
      field: 'qty',
      width: '8%',
      type: 'text',
      editable: true,
      textAlign: 'right',
      required: true,
      placeholder: '0.00',
      renderer: (item, value) => {
        const num = parseFloat(String(value ?? 0));
        return isNaN(num) ? '0.00' : num.toFixed(2);
      },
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
                  const currentVal = htmlInput.value.trim();
                  const placeholder = htmlInput.placeholder?.trim();
                  const isNumericValue =
                    currentVal === '' || currentVal === '-' || /^\d*\.?\d*$/.test(currentVal);
                  const isQtyPlaceholder = placeholder === '0.00';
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
      width: '12%',
      type: 'dropdown',
      editable: true,
      required: true,
      options: [],
    },
    {
      header: 'TRANSFER FROM PROJECT',
      field: 'transferProjectId',
      width: '12%',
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

  existingItemsColumns: TableColumn<ExistingMaterialItem>[] = [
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
      width: '14%',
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
      hidden: true, // ← ADD
      textAlign: 'right',
      renderer: (item, value) => (value ?? 0).toFixed(2),
    },
    // ────────────────────────────────────────────────
    // For existing items (ExistingMaterialItem)
    // ────────────────────────────────────────────────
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
      renderer: (item, value) => {
        const num = parseFloat(String(value ?? 0));
        return isNaN(num) ? '0.00' : num.toFixed(2);
      },
      validator: (item: ExistingMaterialItem, value: any) => {
        const num = parseFloat(String(value ?? 0));
        if (isNaN(num) || num <= 0) {
          return { isValid: false, message: 'Quantity must be greater than 0' };
        }
        return { isValid: true };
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
                  const currentVal = htmlInput.value.trim();
                  const placeholder = htmlInput.placeholder?.trim();
                  const isNumericValue =
                    currentVal === '' || currentVal === '-' || /^\d*\.?\d*$/.test(currentVal);
                  const isQtyPlaceholder = placeholder === '0.00';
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

        const num = isNaN(parsed) ? 0 : Math.max(0, parsed);
        const matId = item.Materialid ?? 0;

        if (this.showBalQty) {
          const bal = item.BalQty ?? 0;
          if (bal <= 0) {
            item.qty = 0;
            this.showAlert(
              `No balance available for "${item.MaterialName}". Quantity forced to 0.`,
            );
            this.cdr.detectChanges();
            return newValue;
          }
          if (num > bal) {
            const original = this.originalSavedQty[matId] ?? 0;
            item.qty = original;
            this.showAlert(
              `Quantity cannot exceed balance (${bal.toFixed(2)}) for "${item.MaterialName}". Reverted to original value (${original.toFixed(2)}).`,
            );
            setTimeout(() => {
              this.cdr.detectChanges();
            }, 0);
            item.qty = original;
            return String(original.toFixed(2));
          }
        }

        item.qty = num;
        return newValue;
      },
    },
    {
      header: 'APPROVAL',
      field: 'app_type',
      width: '12%',
      type: 'dropdown',
      editable: true,
      required: true,
      options: [], // Will be populated dynamically
    },
    {
      header: 'TRANSFER FROM PROJECT',
      field: 'RefProjectId',
      width: '12%',
      type: 'dropdown',
      editable: true,
      disabled: (item) => item.app_type !== 'T',
      required: (item) => item.app_type === 'T',
      options: (item: ExistingMaterialItem) =>
        this.getTransferProjectOptionsForMaterial(item.Materialid),
      // options: [], // Will be populated dynamically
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

  onApprovalChange(materialId: number, approvalType: string): void {
    if (!materialId) {
      this.showAlert('Error fetching the materialId');
      return;
    }

    if (approvalType === 'T') {
      this.fetchProjectByApproval(materialId);
    } else {
      const addedProjectCol = this.addedItemsColumns.find((c) => c.field === 'transferProjectId');
      if (addedProjectCol) {
        addedProjectCol.options = [{ value: undefined, label: '--SELECT--' }];
      }

      const existingProjectCol = this.existingItemsColumns.find((c) => c.field === 'RefProjectId');
      if (existingProjectCol) {
        existingProjectCol.options = [{ value: undefined, label: '--SELECT--' }];
      }
      this.cdr.detectChanges();
    }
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
    this.preApprovalService.getScaleNameById(materialId).subscribe({
      next: (response) => {
        if (response.success) {
          this.newItem.unit = response.unitName || '';
          this.newItem.scaleId = response.id || '';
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
            this.newItem.stockQty = Number(balResp.result.stockQty ?? 0); // ← ADD THIS
          } else {
            this.showAlert(balResp?.result || 'Failed to load balance');
            balance = 0;
          }

          this.newItem.balQty = balance;
          this.materialBalanceQty = balance;
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.showAlert(err?.error?.result || 'Error fetching balance');
          this.newItem.balQty = 0;
          this.materialBalanceQty = 0;
          this.cdr.markForCheck();
        },
      });
    } else {
      this.materialBalanceQty = 0;
      this.newItem.balQty = 0;
    }

    this.cdr.detectChanges();
  }

  onExistingItemLoad(): void {
    this.existingItems.forEach((item) => {
      item.RefProjectId = Number(item.RefProjectId) || 0;

      if (item.app_type !== 'T') {
        item.RefProjectId = 0;
        item.Ref_ProjectName = '';
      }
    });
    this.cdr.detectChanges();
  }

  onRefreshMaterialNames(): void {
    this.loading = true;

    this.preApprovalService.getAllMaterialHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.materialSubHeads = response.result || [];
          this.newItem.materialId = undefined;
          this.newItem.unit = '';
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
      stockQty: 0, // ← ADD THIS
      scaleId: undefined,
    };

    this.materialBalanceQty = 0;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }

  getTransferProjectOptions(): SelectOption[] {
    if (!this.transferProjects?.length) {
      return [{ value: undefined, label: '-- SELECT --', disabled: true }];
    }

    return [
      ...this.transferProjects.map((p) => ({
        value: p.projectId,
        label: p.projectName,
        disabled: false,
      })),
    ];
  }

  onExistingTransferProjectChange(item: ExistingMaterialItem, projectId: any): void {
    const numericId = Number(projectId) || 0;
    item.RefProjectId = numericId;

    const projects = this.transferProjectsMap.get(item.Materialid) || [];
    const selected = projects.find((p) => p.projectId === numericId);
    item.Ref_ProjectName = selected ? selected.projectName : '';
    this.cdr.detectChanges();
  }

  loadDropdowns(): void {
    this.preApprovalService.getMaterialSubItem().subscribe({
      next: (response) => {
        if (response.success) {
          this.materialSubItems = response.result;
        }
      },
      error: (error) => console.error('Error loading material sub items:', error),
    });

    this.preApprovalService.getApprovalDropDown().subscribe({
      next: (response) => {
        if (response.success) {
          this.approvalTypes = response.result;

          // Populate dropdown options for tables
          const approvalOptions = this.approvalTypes.map((type) => ({
            value: type.approvalType,
            label: type.approvalName,
          }));

          // Update columns
          const addedApprovalCol = this.addedItemsColumns.find((c) => c.field === 'approvalType');
          if (addedApprovalCol)
            addedApprovalCol.options = [{ value: '', label: '--Select--' }, ...approvalOptions];

          const existingApprovalCol = this.existingItemsColumns.find((c) => c.field === 'app_type');
          if (existingApprovalCol)
            existingApprovalCol.options = [{ value: '', label: '--Select--' }, ...approvalOptions];
        }
      },
      error: (error) => console.error('Error loading approval types:', error),
    });
  }

  fetchProjectByApproval(materialID: number): void {
    this.loading = true;
    const currentProjectId = this.requestDetails?.ProjectID || 0;

    if (!currentProjectId) {
      this.showAlert('No project associated with this request.');
      this.loading = false;
      this.autoChangeToPOForTransferItems(materialID);
      this.cdr.detectChanges();
      return;
    }

    this.preApprovalService.getTransferProject(materialID, currentProjectId).subscribe({
      next: (response) => {
        this.loading = false;

        if (response.success && Array.isArray(response.result) && response.result.length > 0) {
          const projects: TransferProject[] = response.result.map((p: any) => ({
            projectId: p.ProjectId,
            projectName: p.ProjectName?.trim() || '',
          }));
          this.transferProjectsMap.set(materialID, projects);
          this.cdr.detectChanges();
        } else {
          this.showAlert('No transfer projects available. Approval type changed to PO.');
          this.autoChangeToPOForTransferItems(materialID);
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.loading = false;
        this.showAlert('Failed to load transfer projects. Approval type changed to PO.');
        this.autoChangeToPOForTransferItems(materialID);
        this.cdr.detectChanges();
      },
    });
  }

  getColumnOptions(col: TableColumn<any>, item: any): { value: any; label: string }[] {
    if (typeof col.options === 'function') {
      return col.options(item);
    }
    return col.options || [];
  }

  getTransferProjectOptionsForMaterial(materialId: number): SelectOption[] {
    const projects = this.transferProjectsMap.get(materialId);
    if (!projects || projects.length === 0) {
      return [{ value: undefined, label: '-- SELECT --', disabled: true }];
    }
    return [
      { value: undefined, label: '--SELECT--' },
      ...projects.map((p) => ({
        value: p.projectId,
        label: p.projectName,
        disabled: false,
      })),
      
    ];
  }

  getTransferProjectOptionsForMaterialModel(materialId: number): SelectOption[] {
    const projects = this.transferProjectsMap.get(materialId);
    if (!projects || projects.length === 0) {
      return [{ value: undefined, label: '-- SELECT --', disabled: true }];
    }
    return [
      ...projects.map((p) => ({
        value: p.projectId,
        label: p.projectName,
        disabled: false,
      })),
    ];
  }

  private autoChangeToPOForTransferItems(materialID: number): void {
    // For added items
    this.addedItems.forEach((item) => {
      if (item.materialId === materialID && item.approvalType === 'T') {
        item.approvalType = 'P';
        item.transferProjectId = 0;
        item.transferProjectName = '';
      }
    });

    // For existing items
    this.existingItems.forEach((item) => {
      if (item.Materialid === materialID && item.app_type === 'T') {
        item.app_type = 'P';
        item.RefProjectId = 0;
        item.Ref_ProjectName = '';
      }
    });

    // For new item row (if applicable)
    if (this.newItem.materialId === materialID && this.newItem.approvalType === 'T') {
      this.newItem.approvalType = 'P';
      this.newItem.transferProjectId = 0;
      this.newItem.transferProjectName = '';
    }
  }

  onAddedItemAction(event: { action: string; item: MaterialItem }): void {
    switch (event.action) {
      case 'delete':
        const index = this.addedItems.indexOf(event.item);
        if (index > -1) {
          this.addedItems.splice(index, 1);
          this.addedItemsPaginationService.updateTotalItems(this.addedItems.length);
          this.cdr.detectChanges();
        }
        break;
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

  onExistingItemAction(event: { action: string; item: ExistingMaterialItem }): void {
    switch (event.action) {
      case 'stock':
        break;
    }
  }

  onExistingItemValueChange(event: {
    item: ExistingMaterialItem;
    field: string;
    value: any;
  }): void {
    if (event.field === 'app_type') {
      this.onExistingApprovalTypeChange(event.item);
    } else if (event.field === 'RefProjectId') {
      this.onExistingTransferProjectChange(event.item, event.value);
    }
    this.cdr.detectChanges();
  }

  onAddedItemApprovalTypeChange(item: MaterialItem): void {
    if (item.approvalType !== 'T') {
      item.transferProjectId = undefined;
      item.transferProjectName = '';
    } else if (item.materialId) {
      this.fetchProjectByApproval(item.materialId);
    }
    this.cdr.detectChanges();
  }

  onAddedItemTransferProjectChange(item: MaterialItem, projectId: any): void {
    const numericId = Number(projectId) || 0;
    item.transferProjectId = numericId;

    const projects = this.transferProjectsMap.get(item.materialId!) || [];
    const selected = projects.find((p) => p.projectId === numericId);
    item.transferProjectName = selected ? selected.projectName : '';
    this.cdr.detectChanges();
  }

  onMaterialSubItemChange(subItemId: number): void {
    if (!subItemId) {
      this.materialSubHeads = [];
      this.newItem.materialId = undefined;
      return;
    }

    this.preApprovalService.getMaterialSubHeadName(subItemId).subscribe({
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
      // ✅ Set to undefined for placeholder display
      this.newItem.transferProjectId = undefined;
      this.newItem.transferProjectName = '';
    } else if (approvalType === 'T' && this.newItem.materialId) {
      // Fetch projects when approval type is Transfer
      this.onApprovalChange(this.newItem.materialId, approvalType);
    }
  }

  onExistingApprovalTypeChange(item: ExistingMaterialItem): void {
    if (item.app_type !== 'T') {
      // Clear ONLY when user manually changes AWAY from T
      item.RefProjectId = undefined as any;
      item.Ref_ProjectName = '';
    } else if (item.Materialid) {
      // Always call API when user selects T
      this.fetchProjectByApproval(item.Materialid);
    }
    this.cdr.detectChanges();
  }

  isTransferProjectDisabled(): boolean {
    return this.newItem.approvalType !== 'T';
  }

  loadRequestDetails(id: number): void {
    this.loading = true;
    this.error = '';

    this.preApprovalService.getToBeApproveById(id).subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.requestDetails = response.result;
          this.populateForm(response.result);
          this.existingItems = response.result.mMatReqMasLink || [];

          this.existingItemSnapshots = {};
          this.existingItems.forEach((item) => {
            this.existingItemSnapshots[item.Materialid] = {
              Materialid: item.Materialid,
              MaterialName: item.MaterialName,
              qty: item.qty,
              BalQty: item.BalQty,
              ScaleName: item.ScaleName,
              ScaleID: item.ScaleID,
              Description: item.Description,
              remarks: item.remarks,
              app_type: item.app_type,
              RefProjectId: item.RefProjectId,
              Ref_ProjectName: item.Ref_ProjectName,
              materialReqOrdDetId: item.materialReqOrdDetId,
            };
          });

          this.originalSavedQty = {};

          console.group('INITIAL SAVED QTY FROM API');
          this.existingItems.forEach((item, index) => {
            const qty = Number(item.qty) || 0;
            const matId = item.Materialid;

            if (matId && qty > 0) {
              this.originalSavedQty[matId] = qty;
              console.log(`Row ${index + 1} | MatID ${matId} → saved fallback = ${qty}`);
              item.qty = qty.toFixed(2) as any;
            }
          });
          console.groupEnd();

          this.existingItems.forEach((item) => {
            if (!item.app_type || item.app_type === 'N' || item.app_type.trim() === '') {
              item.app_type = 'P';
            }

            item.RefProjectId = Number(item.RefProjectId) || 0;
            if (item.app_type !== 'T') {
              item.RefProjectId = 0;
              item.Ref_ProjectName = '';
            }
          });

          this.onExistingItemLoad();

          console.log('Loading existing items:', this.existingItems.length);
          this.existingItemsPaginationService.updateTotalItems(this.existingItems.length);

          this.cdr.detectChanges();
        } else {
          this.error = 'Failed to load request details';
        }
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

  private formatDateForPayload(dateValue: string | null | undefined): string {
    if (!dateValue) return '';
    return dateValue.split('T')[0];
  }

  private formatDateForInput(dateValue: string | Date | null | undefined): string {
    if (!dateValue) return '';

    let date: Date;

    if (typeof dateValue === 'string') {
      // Handle both "2026-02-16T00:00:00" and already clean "2026-02-16"
      date = new Date(dateValue);
    } else if (dateValue instanceof Date) {
      date = dateValue;
    } else {
      return '';
    }

    if (isNaN(date.getTime())) return '';

    // Always return yyyy-mm-dd in local timezone (safe for <input type="date">)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private populateForm(data: PreApprovalData): void {
    this.formModel.reqOrdNo = data.ReqOrdNo?.trim() || '';
    this.formModel.reqOrdDate = this.formatDateForInput(data.ReqOrdDate) || '';
    this.formModel.projectName = data.ProjectName || '';
    this.formModel.dueDate = this.formatDateForInput(data.ReqdueDate) || '';
    this.formModel.siteName = data.SiteName?.trim() || '';
    this.formModel.approveID = data.materialReqOrdMasId || 0;
    this.formModel.requestRemarks = data.ReqRemarks?.trim() || '';
    this.formModel.approvalRemarks = data.ApproveRemarks || '';
    this.formModel.approveNo = this.formModel.approveNo;
    this.formModel.siteName = data.SiteName?.trim() || '';

    // ← ADD THESE
    this.formModel.preparedBy = (data as any).CreatedName?.trim() || '';
    this.formModel.verifiedBy = (data as any).VerifyName?.trim() || '';
    this.formModel.approvedBy = this.authService.getEmployeeName(); // Pre Approved By = logged-in user
  }

  isMaterialAlreadyExists(materialId: number): boolean {
    return this.existingItems.some((item) => item.Materialid === materialId);
  }

  isMaterialExistInNewItem(materialId: number): boolean {
    return this.addedItems.some((item) => item.materialId === materialId);
  }

  onAddItem(): void {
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
      this.showAlert(
        'This material already exists in the existing items list. Please select a different material.',
      );
      return;
    }

    if (this.isMaterialExistInNewItem(this.newItem.materialId!)) {
      this.showAlert(
        'This material already exists in the new items list. Please select a different material.',
      );
      return;
    }

    const subHead = this.materialSubItems.find((x) => x.id === this.newItem.materialSubItemId);
    const item = this.materialSubHeads.find((x) => x.id === this.newItem.materialId);
    const project = this.projects.find((x) => x.id === this.newItem.transferProjectId);

    const itemToAdd: MaterialItem = {
      materialSubItemId: this.newItem.materialSubItemId,
      materialId: this.newItem.materialId!,
      materialName: item?.materialName || '',
      materialSubItemName: subHead?.materialSubName || '',
      description: this.newItem.description || '',
      unit: this.newItem.unit || '',
      scaleId: this.newItem.scaleId ?? 0,
      qty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      reqQty: (Number(this.newItem.qty) || 0).toFixed(2) as any,
      balQty: this.newItem.balQty || 0,
      stockQty: this.newItem.stockQty || 0,
      approvalType: this.newItem.approvalType || '',
      transferProjectId: this.newItem.transferProjectId || 0,
      transferProjectName: project?.projectName || '',
      remarks: this.newItem.remarks || '',
    };

    this.addedItems = [...this.addedItems, itemToAdd];
    this.addedItemsPaginationService.updateTotalItems(this.addedItems.length);

    this.fieldValidationErrors = {};
    this.validationErrors = {};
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
      stockQty: 0, // ← ADD THIS
      scaleId: undefined,
    };

    this.materialBalanceQty = 0;
    this.cdr.detectChanges();
  }

  removeAddedItem(index: number): void {
    const state = this.addedItemsPaginationService.getCurrentState();
    const actualIndex = (state.currentPage - 1) * state.entriesPerPage + index;

    this.addedItems.splice(actualIndex, 1);

    this.addedItemsPaginationService.updateTotalItems(this.addedItems.length);

    this.cdr.detectChanges();
  }

  onReload(): void {
    if (this.requestId) {
      this.loadRequestDetails(this.requestId);
    }
  }

  onSave(): void {
    this.loading = false;

    if (!this.requestId) {
      this.error = 'Invalid request ID';
      return;
    }

    console.log('existingItems :', this.existingItems);
    console.log('newItem :', this.newItem);

    const validationMessages: string[] = [];

    // Validate added items table
    if (this.addedItems.length > 0 && this.addedItemsTable) {
      const isValid = this.addedItemsTable.validateAndNavigate();
      if (!isValid) {
        validationMessages.push('Please fill all required fields in Added Items');
      }
    }

    // Validate existing items table
    if (this.existingItems.length > 0 && this.existingItemsTable) {
      const isValid = this.existingItemsTable.validateAndNavigate();
      if (!isValid) {
        validationMessages.push('Please fill all required fields in Existing Items');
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

      if (!this.newItem.approvalType) {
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

    // Show all collected validation messages together
    if (validationMessages.length > 0) {
      this.showAlert(validationMessages.join('\n'));
      return;
    }

    if (this.addedItems.length === 0 && this.existingItems.length === 0) {
      this.showAlert('No items to save. Please add at least one item.');
      return;
    }

    // ← Validate existing items qty > 0
    const invalidExistingQty = this.existingItems.filter(
      (item) => !item.qty || Number(item.qty) <= 0,
    );

    if (invalidExistingQty.length > 0) {
      invalidExistingQty.forEach((item) => {
        (item as any)._invalidFields = { ...(item as any)._invalidFields, qty: true };
      });
      this.existingItems = [...this.existingItems];

      if (this.existingItemsTable) {
        this.existingItemsTable.validateAndNavigate();
      }

      this.showAlert(
        `Quantity must be greater than 0 for: ${invalidExistingQty.map((i) => i.MaterialName).join(', ')}`,
      );
      this.cdr.detectChanges();
      return;
    }

    // ← Validate added items qty > 0
    const invalidAddedQty = this.addedItems.filter((item) => !item.qty || Number(item.qty) <= 0);
    if (invalidAddedQty.length > 0) {
      invalidAddedQty.forEach((item) => {
        (item as any)._invalidFields = { ...(item as any)._invalidFields, qty: true };
      });
      this.addedItems = [...this.addedItems];

      if (this.addedItemsTable) {
        this.addedItemsTable.validateAndNavigate();
      }

      this.showAlert(
        `Quantity must be greater than 0 for: ${invalidAddedQty.map((i) => i.materialName).join(', ')}`,
      );
      this.cdr.detectChanges();
      return;
    }

    // Transfer project validation for added items
    const invalidAddedTransfers = this.addedItems.filter(
      (item) =>
        item.approvalType === 'T' && (!item.transferProjectId || item.transferProjectId === 0),
    );

    if (invalidAddedTransfers.length > 0) {
      this.showAlert('Transfer items require a Transfer Project. Please select one before saving.');
      if (this.addedItemsTable) {
        const firstInvalidIndex = this.addedItems.findIndex(
          (item) =>
            item.approvalType === 'T' && (!item.transferProjectId || item.transferProjectId === 0),
        );
        if (firstInvalidIndex !== -1) {
          const state = this.addedItemsPaginationService.getCurrentState();
          const page = Math.floor(firstInvalidIndex / state.entriesPerPage) + 1;
          this.addedItemsPaginationService.goToPage(page);
        }
      }
      this.loading = false;
      return;
    }

    // Transfer project validation for existing items
    const invalidExistingTransfers = this.existingItems.filter(
      (item) => item.app_type === 'T' && (!item.RefProjectId || item.RefProjectId === 0),
    );

    if (invalidExistingTransfers.length > 0) {
      this.showAlert('Transfer items require a Transfer Project. Please select one before saving.');
      if (this.existingItemsTable) {
        const firstInvalidIndex = this.existingItems.findIndex(
          (item) => item.app_type === 'T' && (!item.RefProjectId || item.RefProjectId === 0),
        );
        if (firstInvalidIndex !== -1) {
          const state = this.existingItemsPaginationService.getCurrentState();
          const page = Math.floor(firstInvalidIndex / state.entriesPerPage) + 1;
          this.existingItemsPaginationService.goToPage(page);
        }
      }
      this.loading = false;
      return;
    }

    this.isSaving = true;
    this.error = '';

    const payload = {
      id: this.requestId,
      reqOrdNo: (this.requestDetails?.ReqOrdNo || '').trim(),
      reqOrdDate: this.formatDateForPayload(this.requestDetails?.ReqOrdDate),
      reqdueDate: this.formatDateForPayload(this.formModel.dueDate),
      projectID: this.requestDetails?.ProjectID ?? 0,
      siteID: this.requestDetails?.SiteID ?? 0,
      reqRemarks: this.formModel.requestRemarks?.trim() || '',
      approveRemarks: this.formModel.approvalRemarks?.trim() || '',
      approveStatus: 'N',
      verifyBy: 1,
      verifyStatus: 'Y',
      requestType: (this.requestDetails?.RequestType || '').trim(),
      verifyDate: new Date().toISOString(),
      createdBy: this.authService.getEmployeeId(),
      createdDt: this.requestDetails?.CreatedDt || new Date().toISOString(),
      updatedDate: new Date().toISOString(),
      updatedBy: this.authService.getEmployeeId(),
      projectName: this.formModel.projectName?.trim() || '',
      fromProjectName: '',
      siteName: this.formModel.siteName?.trim() || '',
      createdName: this.formModel.preparedBy?.trim() || '',
      verifyName: 'string',
      approvedName: 'string',
      approveNo: this.formModel.approveNo || '',
      preApproveBy: 1,
      preApproveStatus: 'Y',
      preApproveDate: new Date().toISOString(),
      approvedBy: 1,
      approveDate: new Date().toISOString(),
      mMatReqMasLink: [
        ...this.existingItems.map((item) => ({
          id: item.materialReqOrdDetId,
          materialReqOrdMasid: this.requestId!,
          materialID: item.Materialid,
          qty: Number(item.qty) || 0,
          scaleID: item.ScaleID || 15,
          siteID: this.requestDetails?.SiteID ?? 0,
          approveStatus: 'N',
          approveType: 'N',
          refProjectId: item.app_type === 'T' ? Number(item.RefProjectId) || 0 : 0,
          reqQty: Number(item.req_qty) || 0,
          remarks: item.remarks?.trim() || '',
          reqDescription: item.Description?.trim() || '',
          preApproveType: this.normalizeApprovalType(item.app_type),
          preApproveStatus: 'Y',
          materialName: item.MaterialName?.trim() || '',
          scaleName: item.ScaleName?.trim() || '',
          refProjectName: item.app_type === 'T' ? item.Ref_ProjectName?.trim() || '' : '',
        })),
        ...this.addedItems.map((item) => ({
          id: 0,
          materialReqOrdMasid: this.requestId!,
          materialID: item.materialId!,
          qty: Number(item.qty) || 0,
          scaleID: item.scaleId,
          siteID: this.requestDetails?.SiteID ?? 0,
          approveStatus: 'N',
          approveType: 'N',
          refProjectId: item.approvalType === 'T' ? Number(item.transferProjectId) || 0 : 0,
          reqQty: Number(item.qty) || 0,
          remarks: item.remarks?.trim() || '',
          reqDescription: item.description?.trim() || '',
          preApproveType: this.normalizeApprovalType(item.approvalType),
          preApproveStatus: 'Y',
          materialName: item.materialName?.trim() || '',
          scaleName: item.unit?.trim() || '',
          refProjectName: item.approvalType === 'T' ? item.transferProjectName?.trim() || '' : '',
        })),
      ],
    };

    this.preApprovalService.updatePreApproval(payload).subscribe({
      next: (response) => {
        if (response.success) {
          if (this.addedItemsTable) {
            this.addedItemsTable.clearAllInvalid();
          }
          if (this.existingItemsTable) {
            this.existingItemsTable.clearAllInvalid();
          }

          this.displaySuccessNotification('Success', response.message);
          this.addedItems = [];
          this.loadRequestDetails(this.requestId!);
        } else {
          this.error = response.message || 'Failed to save pre-approval';
        }
        this.isSaving = false;
        this.loading = false;
      },
      error: (err: HttpErrorResponse) => {
        console.error(err);
        this.error = err.error?.message || 'Failed to save pre-approval';
        this.isSaving = false;
        this.loading = false;
      },
    });
  }

  private normalizeApprovalType(type: string | undefined): string {
    if (!type) {
      return '';
    }
    return type.trim().toUpperCase();
  }

  onClear(): void {
    this.addedItems = [];
    this.resetNewItem();

    this.addedItemsPaginationService.initialize(0, 10);

    this.cdr.detectChanges();
  }

  onCancel(): void {
    this.router.navigate([
      this.redircetedFromPending ? '/mrn-pre-approval-pending' : '/mrn-pre-approval-list',
    ]);
  }

  onExit(): void {
    this.router.navigate(['/mrn-pre-approval-list']);
  }

  private displaySuccessNotification(title: string, message: string): void {
    // Determine the correct redirect URL based on where user came from
    const redirectUrl = this.redircetedFromPending
      ? '/mrn-pre-approval-pending'
      : '/mrn-pre-approval-list';

    this.ngZone.run(() => {
      this.successModalService.show({
        // title: title,
        message: message,
        ctaText: 'Go to List',
        onCTA: () => {
          this.router.navigate([redirectUrl]);
        },
        autoHideDuration: 2000,
        autoRedirectUrl: redirectUrl, // ← this was missing/wrong in your code
      });
    });
  }

  getAddedItemsDisplaySerialNumber(index: number): number {
    const state = this.addedItemsPaginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  getExistingItemsDisplaySerialNumber(index: number): number {
    const state = this.existingItemsPaginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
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

  get isAsset(): boolean {
    return this.requestDetails?.RequestType?.trim() === 'CP';
  }
}
