import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { environment } from '../../../../../environment/environment';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';


interface TransferRequestMaterial {
  detId: number;
  id: number;
  materialId: number;
  materialName: string;
  scaleId: number;
  unitName: string;
  appQty: number;     // Qty from JSON
  transferedQty: number; // TrQty from JSON
  stockQty: number;
  balQty: number;
  remarks: string;
  qtyPlus: number;    // For Qty++ column
  qtyMinus: number;   // For Qty-- column
  selected: boolean;
}

interface TransferRequestFormData {
  requestNo: string;
  requestDate: string;
  fromProjectId: number;
  fromProjectName: string;
  fromSiteId: number;
  siteName: string;
  toProjectId: number;
  toProjectName: string;
}

@Component({
  selector: 'app-pending-transferrequestview-model',
  standalone: true,
  imports: [CommonModule, FormsModule,MrnAmendmentModalComponent],
  templateUrl: './pending-transferrequestview-model.html',
})
export class PendingTransferRequestViewModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() reqId: number = 0;
  @Input() reqData: any = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() refreshList = new EventEmitter<void>();

  private amendmentPerformed = false;


  // Amendment modal state
  showAmendmentModal = false;
  amendmentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage = '';
  selectedAmendmentCount = 0;


  formData: TransferRequestFormData = {
    requestNo: '',
    requestDate: '',
    fromProjectId: 0,
    fromProjectName: '',
    fromSiteId: 0,
    siteName: '',
    toProjectId: 0,
    toProjectName: '',
  };

  materials: TransferRequestMaterial[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
        private successModalService: SuccessModalService,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    const isOpenChanged = changes['isOpen']?.currentValue === true;
    const reqIdChanged = changes['reqId'] && this.isOpen;

    if ((isOpenChanged || reqIdChanged) && this.reqId > 0) {
      this.loadTransferRequestData();
    }
  }

private loadTransferRequestData(): void {
    this.loading = true;
    this.error = '';
    this.materials = [];

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetMTRViewAndSearch?id=${this.reqId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result || response.result.length === 0) {
          this.loading = false;
          this.materials = [];
          this.refreshList.emit();
          this.closeModal.emit();
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;
        const header = data[0];

        this.formData = {
          requestNo: header.TransferNo,
          requestDate: this.formatDate(header.TransferEntryDate),
          fromProjectId: header.FromProjectId,
          fromProjectName: header.FromProjectName?.trim(),
          fromSiteId: header.FromSiteId,
          siteName: header.SiteName?.trim(),
          toProjectId: header.ToProjectId,
          toProjectName: header.ToProjectName?.trim(),
        };

        const seenDetIds = new Set<number>();
        const uniqueData = data.filter((item: any) => {
          if (seenDetIds.has(item.detId)) return false;
          seenDetIds.add(item.detId);
          return true;
        });

        this.materials = uniqueData.map((item: any, index: number) => ({
          detId: item.detId,
          id: item.id || index + 1,
          materialId: item.Materialid,
          materialName: item.MaterialName?.trim(),
          scaleId: item.ScaleID,
          unitName: item.ScaleName?.trim(),
          appQty: item.Qty || 0,
          transferedQty: item.TransQty || item.TransQty || 0,
          stockQty: item.StockQty || 0,
          balQty: item.balQty || 0,
          remarks: item.Remarks?.trim(),
          qtyPlus: 0,
          qtyMinus: 0,
          selected: false,
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load transfer request details.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }



  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    // Format: 29-Jan-2026
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'short' });
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  toggleSelectAll(): void {
    const allSelected = this.isAllSelected();
    this.materials.forEach(m => (m.selected = !allSelected));
    this.cdr.detectChanges();
  }

  isAllSelected(): boolean {
    if (this.materials.length === 0) return false;
    return this.materials.every(m => m.selected);
  }

  onSelectionChange(): void {
    this.cdr.detectChanges();
  }

  getSelectedCount(): number {
    return this.materials.filter(m => m.selected).length;
  }

  getSelectedMaterials(): TransferRequestMaterial[] {
    return this.materials.filter(m => m.selected);
  }

  onTransfer(): void {
    const selected = this.getSelectedMaterials();
    if (selected.length === 0) return;
    const detIds = selected.map(m => m.detId).join(',');
    this.router.navigate(['/transfer-between-projects'], {
      queryParams: { transferRequestId: this.reqId, detIds }
    });
    this.onClose();
  }

  onClose(): void {
    this.isOpen = false;
    this.materials = [];
    if (this.amendmentPerformed) {
      this.amendmentPerformed = false;
      this.refreshList.emit();
    }
    this.closeModal.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.onClose();
    }
  }


onAmendment(): void {
  const count = this.getSelectedCount();
  if (count === 0) return;

  this.selectedAmendmentCount = count;
  this.showAmendmentModal = true;
  this.amendmentStatus = 'idle';
  this.amendmentErrorMessage = '';
}


confirmAmendment(): void {
  this.amendmentErrorMessage = '';

  const selected = this.getSelectedMaterials();
  const payload = selected.map(m => ({ id: m.detId }));

  const amendmentUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/MTRAmendment`;

  this.http.put<any>(amendmentUrl, payload).subscribe({
    next: (response) => {
      if (response?.success) {
        this.amendmentPerformed = true;
        this.closeAmendmentModal();
        this.successModalService.show({
          message: response.message || 'Amendment submitted successfully.',
          ctaText: 'OK',
          onCTA: () => this.loadTransferRequestData(),
          autoHideDuration: 2000,
          autoRedirectUrl: undefined,
        });

        setTimeout(() => {
          this.loadTransferRequestData();
        }, 2000);

      } else {
        this.amendmentStatus = 'error';
        this.amendmentErrorMessage = response?.message || 'Amendment failed - unexpected response';
      }
    },
    error: (err) => {
      console.error('Amendment error:', err);
      this.amendmentStatus = 'error';
      this.amendmentErrorMessage = err.error?.message || 'Failed to submit amendment. Please try again.';
    }
  });
}

cancelAmendment(): void {
  this.closeAmendmentModal();
}

closeAmendmentModal(): void {
  this.showAmendmentModal = false;
  this.amendmentStatus = 'idle';
  this.amendmentErrorMessage = '';
  this.selectedAmendmentCount = 0;
}
}
