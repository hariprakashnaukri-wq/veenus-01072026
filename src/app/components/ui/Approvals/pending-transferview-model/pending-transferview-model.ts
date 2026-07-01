import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
  NgZone,
  
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../../environment/environment';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';

interface TransferMaterial {
  id: number;
  reqDetId: number;
  materialName: string;
  unitName: string;
  qty: number;
  transQty: number;
  balQty: number;
  remarks: string;
  transferFrom: string;
  fromProjectId: number;
  qtyPlus: number;
  qtyMinus: number;
  selected: boolean;
}

interface TransferFormData {
  requestNo: string;
  requestDate: string;
  dueDate: string;
  projectName: string;
  siteName: string;
  approvedDate: string;
}

@Component({
  selector: 'app-pending-transferview-model',
  standalone: true,
  imports: [CommonModule, FormsModule, MrnAmendmentModalComponent],
  templateUrl: './pending-transferview-model.html',
})
export class PendingTransferViewModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() reqId: number = 0;
  @Input() reqData: any = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() transfer = new EventEmitter<number[]>();
  @Output() refreshList = new EventEmitter<void>();

  private amendmentPerformed = false;

  formData: TransferFormData = {
    requestNo: '',
    requestDate: '',
    dueDate: '',
    projectName: '',
    siteName: '',
    approvedDate: '',
  };

  materials: TransferMaterial[] = [];
  loading = false;
  error = '';

  // Amendment modal state
  showAmendmentModal: boolean = false;
  selectedAmendmentCount: number = 0;
  amendmentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage: string = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
     private ngZone: NgZone,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    const isOpenChanged = changes['isOpen']?.currentValue === true;
    const reqIdChanged = changes['reqId'] && this.isOpen;

    if ((isOpenChanged || reqIdChanged) && this.reqId > 0) {
      this.loadTransferData();
    }
  }


private loadTransferData(): void {
  this.loading = true;
  this.error = '';
  this.materials = [];
  this.cdr.detectChanges(); 

  const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/GetTransferDetails?reqMasId=${this.reqId}`;

  this.http.get<any>(apiUrl).subscribe({
    next: (response) => {
      this.ngZone.run(() => {
        const rawItems = response?.result || response?.data || response || [];

        if (!Array.isArray(rawItems) || rawItems.length === 0) {
          this.loading = false;
          this.materials = [];
          this.refreshList.emit();
          this.closeModal.emit();
          this.cdr.detectChanges();
          return;
        }

        const first = rawItems[0];
        this.formData = {
          requestNo: first.RequestNo?.trim() || '',
          requestDate: first.RequestDate || '',
          dueDate: first.ReqDueDate || '',
          projectName: first.ToprojectName?.trim() || '',
          siteName: first.SiteName?.trim() || '',
          approvedDate: first.Approvedate || '',
        };

        this.materials = rawItems.map((item: any, index: number) => ({
          id: index + 1,
          reqDetId: item.Reqdetid || 0,
          materialName: item.MaterialName?.trim() || 'Unknown',
          unitName: item.ScaleName?.trim() || 'Nos',
          qty: item.Qty || 0,
          transQty: item.TransQty,
          balQty: item.BalQty || 0,
          remarks: item.Remarks?.trim() || '',
          transferFrom: item.FromProjectName?.trim() || '',
          fromProjectId: item.FromProjectid || 0,
          qtyPlus: 0,
          qtyMinus: item.BalQty || 0,
          selected: false,
        }));

        this.loading = false;
        this.cdr.detectChanges();
      });
    },
    error: (err) => {
      this.ngZone.run(() => {
        console.error('Error loading transfer data:', err);
        this.error = 'Failed to load transfer details. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      });
    }
  });
}

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    if (dateStr.includes('T')) {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    }
    return dateStr;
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

  onClose(): void {
    this.isOpen = false;
    this.materials = [];
    this.formData = {
      requestNo: '',
      requestDate: '',
      dueDate: '',
      projectName: '',
      siteName: '',
      approvedDate: '',
    };
    if (this.amendmentPerformed) {
      this.amendmentPerformed = false;
      this.refreshList.emit();
    }
    this.closeModal.emit();
  }

  onTransfer(): void {
    const selectedDetIds = this.materials
      .filter(m => m.selected)
      .map(m => m.reqDetId);

    this.transfer.emit(selectedDetIds);
    this.onClose();
  }

  onAmendment(): void {
    const selected = this.materials.filter(m => m.selected);
    if (selected.length === 0) return;

    this.selectedAmendmentCount = selected.length;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
    this.showAmendmentModal = true;
    this.cdr.detectChanges();
  }

  confirmAmendment(): void {
    const selected = this.materials.filter(m => m.selected);
    if (selected.length === 0) return;

    this.amendmentStatus = 'deleting';
    this.cdr.detectChanges();

    const payload = selected.map(m => ({
      qty: String(m.qtyMinus),
      reqOrdDetId: String(m.reqDetId),
      reqOrdMasId: String(this.reqId),
    }));

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SelectAndUpdateMRNAmendment`;
    this.http.put<any>(apiUrl, payload).subscribe({
      next: (response) => {
        if (response?.success === false) {
          this.amendmentStatus = 'error';
          this.amendmentErrorMessage = response?.message || 'Amendment failed.';
        } else {
          this.amendmentStatus = 'success';
          this.amendmentPerformed = true;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.amendmentStatus = 'error';
        this.amendmentErrorMessage = err?.error?.message || err?.message || 'Amendment failed.';
        this.cdr.detectChanges();
      }
    });
  }

  cancelAmendment(): void {
    this.showAmendmentModal = false;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
    this.cdr.detectChanges();
  }

  closeAmendmentModal(): void {
    const wasSuccess = this.amendmentStatus === 'success';
    this.showAmendmentModal = false;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
    if (wasSuccess) {
      this.loadTransferData();
    }
    this.cdr.detectChanges();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.onClose();
    }
  }
}
