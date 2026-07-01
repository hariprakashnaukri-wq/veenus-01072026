import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { DeleteModalComponent } from "../../../../shared/form/modal/delete-modal/delete-modal";

interface PaymentRequisition {
  id: number;
  MaterialPurOrdBillMasId: number;
  PurchaseOrdNo: string;
  Billno: string;
  Invoiceno: string;
  BillDate: string;
  ProjectName: string;
  SiteName: string;
  SupplierName: string;
  SupplierId: number;
  NetPayAmount: number;
  PaidAmt: number;
  Bal_Amt: number;
  ReqAmt: number;
  selected?: boolean;
}

@Component({
  selector: 'app-payment-requisition-view-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DeleteModalComponent],
  templateUrl: './payment-requisition-view-modal.html',
})
export class PaymentRequisitionViewModal implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() supplierId: number = 0;
  @Input() companyId: number = 0;
  @Input() projectId: number = 0;
  @Output() close = new EventEmitter<void>();
  @Output() itemsDeleted = new EventEmitter<void>();

  loading = false;
  error = '';
  deleting = false;
  deleteError = '';

  // Delete modal properties
  deleteModalOpen = false;
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage = '';
  pendingDeleteIds: number[] = [];

  requisitions: PaymentRequisition[] = [];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']) {
      if (this.isOpen) {
        this.resetModal();
        this.fetchRequisitionData();
      }
    }
  }

  fetchRequisitionData(): void {
    if (!this.supplierId || !this.companyId || !this.projectId) {
      this.error = 'Missing required parameters';
      return;
    }

    this.loading = true;
    this.error = '';
    this.requisitions = [];

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/GetByIdSupplierPaymentPendingAfterReq?supplierId=${this.supplierId}&companyId=${this.companyId}&projectId=${this.projectId}`
      )
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res?.result)) {
            this.requisitions = res.result.map((item: any) => ({
              ...item,
              selected: false,
            }));
          } else {
            this.requisitions = [];
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching requisition data', err);
          this.error = 'Failed to load requisition data';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.onClose();
    }
  }

  onClose(): void {
    this.close.emit();
    setTimeout(() => {
      this.resetModal();
      this.cdr.detectChanges();
    }, 300);
  }

  resetModal(): void {
    this.requisitions = [];
    this.error = '';
    this.deleteError = '';
    this.loading = false;
    this.deleting = false;
  }

  isAllSelected(): boolean {
    return (
      this.requisitions.length > 0 &&
      this.requisitions.every((req) => req.selected)
    );
  }

  toggleSelectAll(): void {
    const newState = !this.isAllSelected();
    this.requisitions.forEach((req) => (req.selected = newState));
  }

  onSelectionChange(): void {
    this.cdr.detectChanges();
  }

  getSelectedCount(): number {
    return this.requisitions.filter((req) => req.selected).length;
  }

  getSelectedIds(): number[] {
    return this.requisitions.filter((req) => req.selected).map((req) => req.id);
  }

  onSelectAndDelete(): void {
    const selectedIds = this.getSelectedIds();
    if (selectedIds.length === 0) return;

    this.pendingDeleteIds = selectedIds;
    this.deleteModalOpen = true;
  }

  confirmDelete(): void {
    this.deleteStatus = 'deleting';
    this.deleteItemsRecursively(this.pendingDeleteIds, 0);
  }

  closeDeleteModal(): void {
    this.deleteModalOpen = false;
    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
  }

  deleteSelectedItems(ids: number[]): void {
    this.deleting = true;
    this.deleteError = '';
    this.deleteItemsRecursively(ids, 0);
  }

  private deleteItemsRecursively(ids: number[], index: number): void {
    if (index >= ids.length) {
      this.deleteStatus = 'success';
      this.itemsDeleted.emit();
      this.fetchRequisitionData();
      return;
    }

    const reqId = ids[index];
    this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SupplierPaymentRequisition/DeleteSupplierPaymentPending?reqId=${reqId}`
    ).subscribe({
      next: (res) => {
        if (res?.success) {
          this.deleteItemsRecursively(ids, index + 1);
        } else {
          this.deleteStatus = 'error';
          this.deleteErrorMessage = res?.message || 'Failed to delete item';
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.deleteStatus = 'error';
        this.deleteErrorMessage = 'Failed to delete selected items';
        this.cdr.detectChanges();
      },
    });
  }

  formatCurrency(value: number): string {
    return (value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  formatDate(value: string): string {
    return value?.trim() || '-';
  }
}
