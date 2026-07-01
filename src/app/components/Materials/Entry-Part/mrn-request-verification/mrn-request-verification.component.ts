import {
  Component,
  OnInit,
  ChangeDetectorRef,
  NgZone,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  MaterialRequestVerificationService,
  MMatReqMasLink,
  MrnVerificationData,
} from './mrn-request.service';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import {
  PaginationService,
  PaginationState,
} from '../../../../services/ui/form/pagination.service';
import {
  EntryTableComponent,
  FieldValidationResult,
  TableAction,
  TableColumn,
} from '../../../../shared/form/entry-table/entry-table';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import { MaterialRequestService } from '../material-request/material-request.service';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { BalQtyVisibilityService } from '../../../../services/form/bal-qty-visibility.service';

@Component({
  selector: 'app-mrn-request-verification',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    FormInputComponent,
    SmartContainerComponent,
    EntryTableComponent,
    AlertModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './mrn-request-verification.component.html',
})
export class MrnRequestVerificationComponent implements OnInit {
  @ViewChild(EntryTableComponent) entryTable!: EntryTableComponent<MMatReqMasLink>;
  materialTableColumns: TableColumn<MMatReqMasLink>[] = [];
  // revert modal properties
  showRevertModal = false;
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage = '';
  revertDetails: { label: string; value: string }[] = [];
  // Snapshot of the full row state keyed by materialID
  private materialRowSnapshots: { [materialId: number]: Partial<MMatReqMasLink> } = {};
  verificationForm!: FormGroup;
  requestId: number | null = null;
  requestDetails: MrnVerificationData | null = null;
  loading = false;
  error = '';
  paginatedItems: MMatReqMasLink[] = [];
  redircetedFromPending: boolean = false;
  // Near other class properties
  private previousQtyValues: { [materialId: number]: number } = {};
  // Add this near previousQtyValues
  private originalQtyValues: { [materialId: number]: number } = {};
  // Success notification state
  showSuccessNotification = false;
  successNotificationTitle = '';
  successNotificationMessage = '';

  // Add these properties after existing properties
  private invalidMaterialIds: Set<number> = new Set();
  showBalQty: boolean = false;
  // Alert Modal properties
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  balanceQuantities: { [materialId: number]: number } = {};
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'MRN Request Verification',
    redirectURL: '/mrn-verification-list',
    rightButtonText: 'List',
    isListScreen: true,
    showRightButton: true,
    width: 'lg',
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    public verificationService: MaterialRequestVerificationService,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService,
    private ngZone: NgZone,
    public paginationService: PaginationService,
    private entryPartApiServices: EntryPartApiServices,
    public materialRequestService: MaterialRequestService,
    private balQtyVisibility: BalQtyVisibilityService,
    private authService: AuthService,
  ) {
    this.initializeForm();
  }


  private getQtyLimit(stockQty: number, balQty: number): number {
    return this.showBalQty ? balQty : stockQty;
  }

  private updateTableColumns(): void {
    const balQtyColumn: TableColumn<MMatReqMasLink> = {
      header: 'BAL QTY',
      field: 'balQty',
      width: '12%',
      editable: false,
      type: 'number',
      textAlign: 'right',
      renderer: (item) => {
        if (item.balQty === undefined) return 'Loading...';
        if (item.balQty === null) return '-';
        return (item.balQty || 0).toFixed(2);
      },
    };

    const qtyColumn: TableColumn<MMatReqMasLink> = {
      header: 'QTY',
      field: 'qty',
      width: '12%',
      type: 'text',
      editable: true,
      disabled: () => this.isVerified,
      textAlign: 'right',
      required: true,
      renderer: (item, value) => {
        const num = parseFloat(String(value ?? 0));
        return isNaN(num) ? '0.00' : num.toFixed(2);
      },
      onChange: (item: MMatReqMasLink, newValue: any) => {
        const strVal = String(newValue ?? '');
        if (!strVal || strVal === '-' || strVal.endsWith('.') || strVal === '0.' || /^\.$/.test(strVal)) {
          item.qty = 0;
          this.invalidMaterialIds.add(item.materialID);
          setTimeout(() => this.forceInputValue(item, '0.00'), 0);
          return '0.00';
        }

        const num = parseFloat(strVal);
        if (isNaN(num)) return newValue;

        if (this.showBalQty) {
          const bal = item.balQty || 0;

          if (bal <= 0) {
            item.qty = 0;
            this.invalidMaterialIds.add(item.materialID);
            const revertVal = '0.00';
            setTimeout(() => {
              this.forceInputValue(item, revertVal);
              this.showAlert(`No balance available (${bal.toFixed(2)}) for "${item.materialName}". Quantity set to 0.`);
              this.cdr.detectChanges();
            }, 50);
            return revertVal;
          }

          if (num > bal) {
            const original = this.originalQtyValues[item.materialID] ?? 0;
            item.qty = original;
            this.invalidMaterialIds.add(item.materialID);
            const revertVal = original.toFixed(2);
            setTimeout(() => {
              this.forceInputValue(item, revertVal);
              this.showAlert(`Qty cannot exceed balance qty (${bal.toFixed(2)}) for "${item.materialName}". Reverted to ${revertVal}.`);
              this.cdr.detectChanges();
            }, 50);
            return revertVal;
          }
        }

        item.qty = num;
        this.invalidMaterialIds.delete(item.materialID);
        return newValue;
      },
      onBlur: (item: MMatReqMasLink, newValue: any) => {
        const num = parseFloat(String(newValue ?? '')) || 0;
        if (!this.showBalQty) {
          item.qty = num;
          setTimeout(() => {
            this.forceInputValue(item, num.toFixed(2));
            this.cdr.detectChanges();
          }, 0);
          return;
        }
        const bal = item.balQty || 0;
        if (num <= bal && bal > 0) {
          item.qty = num;
          setTimeout(() => {
            this.forceInputValue(item, num.toFixed(2));
            this.cdr.detectChanges();
          }, 0);
        }
      },
    };

    const baseColumns: TableColumn<MMatReqMasLink>[] = [
      { header: 'MATERIAL NAME', field: 'materialName', width: '20%', editable: false, textAlign: 'left' },
      { header: 'DESCRIPTION', field: 'reqDescription', placeholder: 'Enter Description', width: '18%', type: 'text', editable: true, disabled: () => this.isVerified, textAlign: 'left' },
      { header: 'UNIT', field: 'scaleName', width: '8%', editable: false, textAlign: 'center', renderer: (item) => item.scaleName || '-' },
      { header: 'STOCK QTY', field: 'stockQty', width: '12%', editable: false, type: 'number', textAlign: 'right', renderer: (item) => item.stockQty === undefined || item.stockQty === null ? '-' : (item.stockQty || 0).toFixed(2) },
      ...(this.showBalQty ? [balQtyColumn] : []),   // ← conditional
      qtyColumn,
      { header: 'REMARKS', field: 'remarks', placeholder: 'Enter Remarks', width: '18%', type: 'text', editable: true, disabled: () => this.isVerified, textAlign: 'left' },
    ];

    this.materialTableColumns = baseColumns;
  }

  tableActions: TableAction[] = [
    {
      action: 'openChangeMaterialModel',
      label: 'M.Change',
      changeMaterial: true,
      materialNameField: 'materialName',
    },
  ];


  private forceInputValue(item: MMatReqMasLink, value: string): void {
    const allRows = document.querySelectorAll('tr');
    allRows.forEach((row) => {
      if (row.textContent?.includes(item.materialName)) {
        const inputs = row.querySelectorAll('input[type="text"], input:not([type])');
        inputs.forEach((input) => {
          const currentVal = (input as HTMLInputElement).value;
          // Only target inputs whose current value looks numeric (qty field)
          if (!isNaN(parseFloat(currentVal)) && isFinite(Number(currentVal))) {
            (input as HTMLInputElement).value = value;
            input.dispatchEvent(new Event('change', { bubbles: false }));
            console.log('[forceInputValue] forced qty to:', value);
          }
        });
      }
    });
  }

  ngOnInit(): void {
    this.updateTableColumns();

    this.balQtyVisibility.getShowBalQty().subscribe(visible => {
      this.showBalQty = visible;
      this.updateTableColumns();
      this.cdr.detectChanges();
    });

    this.route.queryParams.subscribe((params) => {
      this.requestId = params['id'] ? +params['id'] : null;
      const state = history.state || {};

      this.redircetedFromPending = state?.from?.toLowerCase().trim() === 'mrn-verification-pending';

      if (this.redircetedFromPending) {
        this.containerConfig = {
          ...this.containerConfig,
          redirectURL: '/mrn-verification-pending',
          showRightButton: false,
        };
      }

      if (this.requestId) {
        this.loadRequestDetails(this.requestId);
      } else {
        this.error = 'No request ID provided';
      }
    });

    this.verificationForm.get('reqdueDate')?.valueChanges.subscribe((dueDateVal) => {
      this.validateDueDateRealTime(dueDateVal);
    });
  }

  private validateDueDateRealTime(dueDateVal: string): void {
    const reqDateVal = this.verificationForm.get('reqOrdDate')?.value
      || this.requestDetails?.reqOrdDate;

    if (!dueDateVal) {
      this.showAlert('Due Date is required.');
      return;
    }

    if (!reqDateVal) return;

    const reqDate = new Date(reqDateVal);
    const dueDate = new Date(dueDateVal);

    // Strip time for pure date comparison
    reqDate.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    if (isNaN(dueDate.getTime())) {
      this.showAlert('Due Date is invalid. Please enter a valid date.');
      return;
    }

    if (dueDate < reqDate) {
      this.showAlert(
        `Due Date (${this.formatDateDisplay(dueDateVal)}) cannot be before Request Date (${this.formatDateDisplay(reqDateVal)}). Please select a valid due date.`
      );
      // Revert to original due date
      this.verificationForm.get('reqdueDate')?.setValue(
        this.requestDetails?.reqdueDate || '',
        { emitEvent: false }
      );
    }


  }

  private formatDateDisplay(dateVal: string): string {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return dateVal;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }

  confirmVerify(): void {
    this.revertStatus = 'processing';

    const payload: MrnVerificationData = {
      ...this.requestDetails!,
      reqdueDate: this.verificationForm.get('reqdueDate')?.value || this.requestDetails!.reqdueDate,
      approvedBy: 0,
      verifyStatus: 'Y',
      verifyBy: this.authService.getEmployeeId(),
      verifyDate: new Date().toISOString(),
      updatedBy: this.authService.getEmployeeId(),
      updatedDate: new Date().toISOString(),
    };

    this.verificationService.updateReqOrdMas(this.requestDetails!.id, payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.entryTable.clearAllInvalid();
          this.revertStatus = 'success';
          this.revertMessage = res.message || 'Verified successfully';
          setTimeout(() => {
            this.closeRevertModal();
            this.loadRequestDetails(this.requestDetails!.id);
          }, 2500);
        } else {
          this.revertStatus = 'error';
          this.revertMessage = res.message || 'Verification failed';
        }
      },
      error: (err: HttpErrorResponse) => {
        this.revertStatus = 'error';
        this.revertMessage = err.error?.message || err.message || 'An error occurred';
      },
    });
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.revertDetails = [];
  }

  getRequestTypeLabel(requestType: string): string {
    const types: { [key: string]: string } = {
      PO: 'General Items',
      CP: 'Asset Materials',
      G: 'General Items',
      T: 'Transfer',
    };
    return types[requestType?.trim()] || requestType?.trim() || 'N/A';
  }


  private validateMaterialItems(): FieldValidationResult {
    if (!this.requestDetails?.mMatReqMasLink?.length) {
      return { isValid: false, error: 'No materials found.', invalidFields: [] };
    }

    const invalidFields: Array<{ item: MMatReqMasLink; fieldName: string; errorMessage?: string }> = [];
    let hasAutoCorrection = false;

    this.requestDetails.mMatReqMasLink.forEach((item) => {
      let qty = typeof item.qty === 'string' ? parseFloat(item.qty) : item.qty || 0;
      const limit = this.getQtyLimit(item.stockQty || 0, item.balQty || 0);
      const limitLabel = this.showBalQty ? 'balance' : 'stock';

      if (!qty || qty <= 0 || isNaN(qty)) {
        invalidFields.push({ item, fieldName: 'qty', errorMessage: 'Quantity must be greater than 0' });
      }

      if (this.showBalQty) {
        const bal = item.balQty || 0;
        if (qty > bal && bal > 0) {
          item.qty = bal;
          qty = bal;
          hasAutoCorrection = true;
          this.showAlert(`Quantity for "${item.materialName}" cannot exceed balance qty (${bal.toFixed(2)}). Auto-corrected.`);
          invalidFields.push({ item, fieldName: 'qty', errorMessage: `Qty corrected to balance (${bal.toFixed(2)})` });
        }
      }
    });

    if (hasAutoCorrection) this.refreshTable();

    if (invalidFields.length > 0) {
      return { isValid: false, error: `Please fix ${invalidFields.length} validation error(s)`, invalidFields };
    }

    return { isValid: true };
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    console.log('[hideAlert] called — closing modal');
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  isInvalidMaterial(materialId: number): boolean {
    return this.invalidMaterialIds.has(materialId);
  }

  onTableQtyChange(materialId: number): void {
    this.invalidMaterialIds.delete(materialId);
    this.cdr.detectChanges();
  }

  private loadMaterialUnitsAndEnsureBalances(): void {
    if (!this.requestDetails || !this.requestDetails.mMatReqMasLink?.length) {
      this.refreshTable();
      return;
    }

    let pendingRequests = this.requestDetails.mMatReqMasLink.length;

    this.requestDetails.mMatReqMasLink.forEach((item) => {
      item.balQty = Number(item.balQty ?? 0);
      item.stockQty = Number(item.stockQty ?? 0);
      item.scaleName = item.scaleName?.trim() || '-';
      this.balanceQuantities[item.materialID] = item.balQty;

      this.materialRowSnapshots[item.materialID] = {
        materialID: item.materialID,
        materialName: item.materialName,
        qty: item.qty,
        balQty: item.balQty,
        stockQty: item.stockQty,
        scaleName: item.scaleName,
        reqDescription: item.reqDescription,
        remarks: item.remarks,
      };

      pendingRequests--;
      if (pendingRequests === 0) {
        this.refreshTable();
      }
    });

    if (pendingRequests === 0) {
      this.refreshTable();
    }
  }


  private refreshTable(): void {
    this.requestDetails!.mMatReqMasLink = [...this.requestDetails!.mMatReqMasLink];
    this.updatePagination();
  }

  // Add this method after ngOnInit
  private updatePagination(): void {
    const items = this.requestDetails?.mMatReqMasLink || [];
    this.paginationService.updateTotalItems(items.length);
    this.paginatedItems = this.paginationService.getPaginatedData(items);
    this.cdr.detectChanges();
  }

  onTableAction(event: { action: string; item: MMatReqMasLink }): void {
    if (event.action === 'delete') {
      if (this.requestDetails && this.requestDetails.mMatReqMasLink) {
        const index = this.requestDetails.mMatReqMasLink.findIndex((x) => x.id === event.item.id);
        if (index !== -1) {
          this.requestDetails.mMatReqMasLink.splice(index, 1);
          this.paginationService.updateTotalItems(this.requestDetails.mMatReqMasLink.length);
          this.cdr.detectChanges();
        }
      }
    }
  }



  handleMaterialUpdateFromTable(event: {
    item: MMatReqMasLink;
    oldMaterialName: string;
    newMaterialId: number;
    newMaterialName: string;
  }): void {
    if (!this.requestDetails) return;

    const item = event.item;

    // ────────────────────────────────────────────────────────────────
    // 1. Check if attempting to change to the SAME material
    // ────────────────────────────────────────────────────────────────
    if (item.materialID === event.newMaterialId) {
      setTimeout(() => {
        this.ngZone.run(() => {
          this.alertModalMessage = `"${event.newMaterialName}" is already the current material. Please select a different material.`;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
      }, 120);

      item.materialName = event.oldMaterialName;

      const snapshot = this.materialRowSnapshots[item.materialID];
      if (snapshot) {
        item.qty = snapshot.qty ?? item.qty;
        item.balQty = snapshot.balQty ?? item.balQty;
        item.stockQty = snapshot.stockQty ?? item.stockQty;
        item.scaleName = snapshot.scaleName ?? item.scaleName;
        if (snapshot.reqDescription !== undefined) item.reqDescription = snapshot.reqDescription;
        if (snapshot.remarks !== undefined) item.remarks = snapshot.remarks;
      }

      this.finishMaterialChangeUpdate();
      setTimeout(() => {
        this.forceInputValue(item, (Number(item.qty) || 0).toFixed(2));
        this.cdr.detectChanges();
      }, 150);
      return;
    }

    // ────────────────────────────────────────────────────────────────
    // 2. Check for duplicate in other rows
    // ────────────────────────────────────────────────────────────────
    const isDuplicate = this.requestDetails.mMatReqMasLink.some(
      (m) => m.materialID === event.newMaterialId && m !== item
    );

    if (isDuplicate) {
      setTimeout(() => {
        this.ngZone.run(() => {
          this.alertModalMessage = `"${event.newMaterialName}" is already added. Please select a different material.`;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
      }, 120);

      item.materialName = event.oldMaterialName;

      const snapshot = this.materialRowSnapshots[item.materialID];
      if (snapshot) {
        item.qty = snapshot.qty ?? item.qty;
        item.balQty = snapshot.balQty ?? item.balQty;
        item.stockQty = snapshot.stockQty ?? item.stockQty;
        item.scaleName = snapshot.scaleName ?? item.scaleName;
        if (snapshot.reqDescription !== undefined) item.reqDescription = snapshot.reqDescription;
        if (snapshot.remarks !== undefined) item.remarks = snapshot.remarks;
      }

      this.finishMaterialChangeUpdate();
      setTimeout(() => {
        this.forceInputValue(item, (Number(item.qty) || 0).toFixed(2));
        this.cdr.detectChanges();
      }, 150);
      return;
    }

    // ────────────────────────────────────────────────────────────────
    // 3. No duplicate or same → proceed with change
    // ────────────────────────────────────────────────────────────────
    const freshSnapshot: Partial<MMatReqMasLink> = {
      materialID: item.materialID,
      materialName: item.materialName,
      qty: item.qty,
      balQty: item.balQty,
      stockQty: item.stockQty,
      scaleName: item.scaleName,
      reqDescription: item.reqDescription,
      remarks: item.remarks,
    };

    this.materialRowSnapshots[item.materialID] = freshSnapshot;

    const originalMaterialId = freshSnapshot.materialID!;
    const originalMaterialName = freshSnapshot.materialName!;
    const originalQty = freshSnapshot.qty!;
    const originalBalQty = freshSnapshot.balQty;
    const originalStockQty = freshSnapshot.stockQty;
    const originalScaleName = freshSnapshot.scaleName!;
    const originalReqDescription = freshSnapshot.reqDescription;
    const originalRemarks = freshSnapshot.remarks;

    const revertAndAlert = (alertMsg: string) => {
      item.materialID = originalMaterialId;
      item.materialName = originalMaterialName;
      item.qty = originalQty;
      item.balQty = originalBalQty;
      item.stockQty = originalStockQty;
      item.scaleName = originalScaleName;
      item.reqDescription = originalReqDescription!;
      item.remarks = originalRemarks!;

      this.materialRowSnapshots[originalMaterialId] = { ...freshSnapshot };
      delete this.materialRowSnapshots[event.newMaterialId];
      this.previousQtyValues[originalMaterialId] = Number(originalQty) || 0;
      this.originalQtyValues[originalMaterialId] = Number(originalQty) || 0;
      this.invalidMaterialIds.delete(event.newMaterialId);

      setTimeout(() => {
        this.ngZone.run(() => {
          this.alertModalMessage = alertMsg;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
      }, 120);

      this.finishMaterialChangeUpdate();
      setTimeout(() => {
        this.forceInputValue(item, (Number(originalQty) || 0).toFixed(2));
        this.cdr.detectChanges();
      }, 150);
    };

    const existingSnapshot = this.materialRowSnapshots[event.newMaterialId];

    if (existingSnapshot) {
      item.materialID = existingSnapshot.materialID!;
      item.materialName = existingSnapshot.materialName!;
      item.qty = existingSnapshot.qty!;
      item.balQty = existingSnapshot.balQty!;
      item.stockQty = existingSnapshot.stockQty;
      item.scaleName = existingSnapshot.scaleName!;
      if (existingSnapshot.reqDescription !== undefined) item.reqDescription = existingSnapshot.reqDescription;
      if (existingSnapshot.remarks !== undefined) item.remarks = existingSnapshot.remarks;

      this.previousQtyValues[event.newMaterialId] = Number(existingSnapshot.qty) || 0;
      this.originalQtyValues[event.newMaterialId] = Number(existingSnapshot.qty) || 0;
      this.invalidMaterialIds.delete(event.newMaterialId);

      this.finishMaterialChangeUpdate();
      setTimeout(() => {
        this.forceInputValue(item, (Number(existingSnapshot.qty) || 0).toFixed(2));
        this.cdr.detectChanges();
      }, 100);
      return;
    }

    // No snapshot — fetch from API
    item.materialID = event.newMaterialId;
    item.materialName = event.newMaterialName;
    item.qty = 0;
    item.balQty = undefined;
    item.stockQty = undefined;
    item.scaleName = 'Loading...';

    this.previousQtyValues[event.newMaterialId] = 0;
    this.originalQtyValues[event.newMaterialId] = 0;
    this.invalidMaterialIds.delete(event.newMaterialId);

    this.finishMaterialChangeUpdate();

    const projectId = this.requestDetails.projectID;
    const siteId = this.requestDetails.siteID;

    const applySuccessAndForceQty = (newBalQty: number, newStockQty: number, newScaleName: string) => {
      item.balQty = newBalQty;
      item.stockQty = newStockQty;
      item.scaleName = newScaleName;
      this.balanceQuantities[event.newMaterialId] = newBalQty;

      this.materialRowSnapshots[event.newMaterialId] = {
        materialID: event.newMaterialId,
        materialName: event.newMaterialName,
        qty: 0,
        balQty: newBalQty,
        stockQty: newStockQty,
        scaleName: newScaleName,
        reqDescription: item.reqDescription,
        remarks: item.remarks,
      };

      this.finishMaterialChangeUpdate();
      setTimeout(() => {
        this.forceInputValue(item, '0.00');
        this.cdr.detectChanges();
      }, 100);
    };

    this.verificationService.getStockNdBalQty(projectId, siteId, event.newMaterialId).subscribe({
      next: (resp) => {
        if (resp?.success && resp.result) {
          const newBalQty = Number(resp.result.balQty ?? 0);
          const newStockQty = Number(resp.result.stockQty ?? 0);
          const newScaleName = resp.result.scaleName?.trim() || '-';

          // ← use getQtyLimit instead of checking balQty alone
          const limit = this.getQtyLimit(newStockQty, newBalQty);
          const limitLabel = this.showBalQty ? 'balance' : 'stock';

          if (limit <= 0) {
            revertAndAlert(`No ${limitLabel} available for "${event.newMaterialName}". Material change reverted.`);
          } else {
            applySuccessAndForceQty(newBalQty, newStockQty, newScaleName);
          }
        } else {
          revertAndAlert(`No data returned for "${event.newMaterialName}". Material change reverted.`);
        }
      },
      error: (err) => {
        console.error('[API error] getStockNdBalQty failed:', err);
        revertAndAlert(`Failed to fetch data for "${event.newMaterialName}". Material change reverted.`);
      }
    });
  }


  // Helper to avoid code duplication
  private finishMaterialChangeUpdate(): void {
    this.requestDetails!.mMatReqMasLink = [...this.requestDetails!.mMatReqMasLink];
    this.updatePagination();
    this.cdr.detectChanges();
  }

  // Add this method
  onPaginationChange(state: PaginationState): void {
    this.paginatedItems = this.paginationService.getPaginatedData(
      this.requestDetails?.mMatReqMasLink || [],
    );
    this.cdr.detectChanges();
  }

  // Add this helper method
  getDisplaySerialNumber(index: number): number {
    const state = this.paginationService.getCurrentState();
    return (state.currentPage - 1) * state.entriesPerPage + index + 1;
  }

  private initializeForm(): void {
    this.verificationForm = this.fb.group({
      // Header Information - All disabled (readonly)
      reqOrdNo: [{ value: '', disabled: true }],
      reqOrdDate: [{ value: '', disabled: true }],
      requestType: [{ value: '', disabled: true }],
      reqdueDate: [''],
      projectName: [{ value: '', disabled: true }],
      siteName: [{ value: '', disabled: true }],

      // Footer Information
      verificationRemarks: [''], // Editable until verified
      verifyBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
      createdBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });
  }

  loadRequestDetails(id: number): void {
    this.loading = true;
    this.error = '';

    this.verificationService.getVerifiedById(id).subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.requestDetails = response.result;
          this.populateForm(this.requestDetails);

          // this.originalQtyValues = {};
          // this.requestDetails.mMatReqMasLink?.forEach(item => {
          //   const q = Number(item.qty);
          //   if (!isNaN(q)) {
          //     this.originalQtyValues[item.materialID] = q;
          //   }
          // });

          this.originalQtyValues = {};
          this.materialRowSnapshots = {};
          this.requestDetails.mMatReqMasLink?.forEach(item => {

            const q = Number(item.qty);

            if (!isNaN(q)) {
              this.originalQtyValues[item.materialID] = q;
            }

            this.materialRowSnapshots[item.materialID] = {
              materialID: item.materialID,
              materialName: item.materialName,
              qty: item.qty,
              balQty: item.balQty,
              stockQty: item.stockQty,
              scaleName: item.scaleName,
              reqDescription: item.reqDescription,
              remarks: item.remarks,
            };

          });

          // Initialize pagination
          setTimeout(() => {
            this.updatePagination();

            this.loadMaterialUnitsAndEnsureBalances();
          }, 100);

          this.cdr.detectChanges();
        } else {
          this.error = 'Failed to load request details';
          this.cdr.detectChanges();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching request details:', error);
        this.error = 'Error loading request details';
        this.loading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private populateForm(data: MrnVerificationData): void {
    this.verificationForm.patchValue({
      reqOrdNo: data.reqOrdNo?.trim() || '',
      requestType: this.getRequestTypeLabel(data.requestType),
      reqOrdDate: data.reqOrdDate || '',
      reqdueDate: data.reqdueDate || '',
      projectName: data.projectName || '',
      siteName: data.siteName || '',
      verificationRemarks: data.reqRemarks || '',
      verifyBy: this.authService.getEmployeeName(),
      createdBy: data.createdName || '',
      balQty: data.balQty,
    });

    if (data.verifyStatus === 'Y') {
      this.verificationForm.get('verificationRemarks')?.disable();
      this.verificationForm.get('reqdueDate')?.disable();
    } else {
      this.verificationForm.get('verificationRemarks')?.enable();
      this.verificationForm.get('reqdueDate')?.enable();
    }
  }

  onVerify(): void {
    if (!this.requestDetails || this.requestDetails.verifyStatus === 'Y') {
      return;
    }

    const reqDateVal = this.requestDetails?.reqOrdDate;
    const dueDateVal = this.verificationForm.get('reqdueDate')?.value;

    if (!dueDateVal) {
      this.showAlert('Due Date is required before verifying.');
      return;
    }

    const reqDate = new Date(reqDateVal);
    const dueDate = new Date(dueDateVal);
    reqDate.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    if (isNaN(dueDate.getTime())) {
      this.showAlert('Due Date is invalid. Please enter a valid date.');
      return;
    }

    if (dueDate < reqDate) {
      this.showAlert(
        `Due Date (${this.formatDateDisplay(dueDateVal)}) must be after Request Date (${this.formatDateDisplay(reqDateVal)}). Please correct the due date before verifying.`
      );
      return;
    }

    const isValid = this.entryTable.validateAndNavigate(() => this.validateMaterialItems());

    if (!isValid) {
      this.showAlert('Please fill all required fields correctly');
      return;
    }

    this.loading = true;
    this.error = '';

    const updatedRemarks = this.verificationForm.get('verificationRemarks')?.value?.trim() || '';

    const verifyPayload: MrnVerificationData = {
      ...this.requestDetails,

      reqRemarks: updatedRemarks,
      reqdueDate: this.verificationForm.get('reqdueDate')?.value || this.requestDetails.reqdueDate,

      approvedBy: 0,
      verifyStatus: 'Y',
      verifyBy: this.authService.getEmployeeId(),
      verifyDate: new Date().toISOString(),
      updatedBy: this.authService.getEmployeeId(),
      updatedDate: new Date().toISOString(),
    };

    this.verificationService.updateReqOrdMas(this.requestDetails.id, verifyPayload).subscribe({
      next: (response) => {
        if (response.success) {
          this.entryTable.clearAllInvalid();
          this.displaySuccessNotification('Request Verified', response.message!);
          this.loadRequestDetails(this.requestDetails!.id);
        } else {
          this.error = response.message || 'Failed to verify request';
        }
      },
      error: (err: HttpErrorResponse) => {
        this.error = err.error?.message || 'Verification failed';
        console.error('Verification error:', err);
      },
      complete: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private displaySuccessNotification(title: string, message: string): void {
    const redirectUrl = this.redircetedFromPending
      ? '/mrn-verification-pending'
      : '/mrn-verification-list';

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

    this.successNotificationTitle = title;
    this.successNotificationMessage = message;
    this.showSuccessNotification = true;
    this.cdr.detectChanges();
  }

  onSuccessNotificationDismiss(): void {
    this.showSuccessNotification = false;
    this.successNotificationTitle = '';
    this.successNotificationMessage = '';
    this.cdr.detectChanges();
  }

  onSuccessNotificationGoToList(): void {
    this.showSuccessNotification = false;
    this.successNotificationTitle = '';
    this.successNotificationMessage = '';
    this.router.navigate(['/mrn-verification-list']);
  }

  onCancel(): void {
    this.router.navigate([this.redircetedFromPending ? '/mrn-verification-pending' : '/mrn-verification-list']);
  }

  get isVerified(): boolean {
    return this.requestDetails?.verifyStatus === 'Y';
  }

  get isAsset(): boolean {
    return this.requestDetails?.requestType?.trim() === 'CP';
  }

  get items(): MMatReqMasLink[] {
    return this.paginatedItems;
  }
}
