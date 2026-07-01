import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransferAcknowledgementService } from '../../../Materials/Entry-Part/transfer-acknowledgement/transfer-acknowledgement.service';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';

@Component({
  selector: 'app-transfer-acknowledgement-difference-model',
  standalone: true,
  imports: [CommonModule, FormsModule, MrnAmendmentModalComponent],
  templateUrl: './transfer-acknowledgement-difference-model.html',
})

export class TransferAcknowledgementDifferenceModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() transId: number = 0;

  @Output() closeModal = new EventEmitter<void>();

  @Output() refreshList = new EventEmitter<void>();

  private amendmentPerformed = false;

  headerData: any = {};
  materials: any[] = [];
  loading = false;
  error = '';
  accepting = false;

  // Amendment modal state
  showAmendmentModal: boolean = false;
  selectedAmendmentCount: number = 0;
  amendmentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage: string = '';

  constructor(
    private ackService: TransferAcknowledgementService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true && this.transId > 0) {
      this.loadData();
    }
  }

  private loadData(): void {
    this.loading = true;
    this.error = '';
    this.materials = [];
    this.headerData = {};

    this.ackService.getByIdTransferDiff(this.transId).subscribe({
      next: (response: any) => {
        this.ngZone.run(() => {
          console.log('getByIdTransferDiff response:', response);

          let rawItems: any[] = [];
          if (response && response.success && response.response) {
            rawItems = Array.isArray(response.response) ? response.response : [response.response];
          } else if (Array.isArray(response)) {
            rawItems = response;
          } else if (response?.data) {
            rawItems = Array.isArray(response.data) ? response.data : [response.data];
          } else if (response?.result) {
            rawItems = Array.isArray(response.result) ? response.result : [response.result];
          }

          if (rawItems.length === 0) {
            this.error = 'No transfer difference details found.';
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          const first = rawItems[0];
          this.headerData = {
            ackNo: (first.AcknowledgeNo || '').trim(),
            ackDate: this.formatDate(first.AckDate),
            fromProject: (first.FromProjectName || '').trim(),
            toProject: (first.ToProjectName || '').trim(),
            toSite: (first.ToSitename || '').trim(),
            transNo: (first.TransferNo || '').trim(),
            transferDate: this.formatDate(first.TransferDate),
          };
          this.materials = rawItems.map((item: any, index: number) => ({
            sno: index + 1,
            materialName: (item.Material || item.MaterialName || '').trim(),
            transQty: item.TransQty || 0,
            ackQty: item.AckQty || 0,
            differQty: item.DifferQty || 0,
            remarks: (item.Remarks || '').trim(),
            selected: false,
          }));
          this.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          console.error('getByIdTransferDiff error:', err);
          this.error = 'Failed to load transfer difference details. Please try again.';
          this.loading = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  isAllSelected(): boolean {
    if (this.materials.length === 0) return false;
    return this.materials.every(m => m.selected);
  }

  toggleSelectAll(): void {
    const allSelected = this.isAllSelected();
    this.materials.forEach(m => (m.selected = !allSelected));
    this.cdr.detectChanges();
  }

  onSelectionChange(): void {
    this.cdr.detectChanges();
  }

  getSelectedCount(): number {
    return this.materials.filter(m => m.selected).length;
  }

onAcceptance(): void {
  this.selectedAmendmentCount = this.materials.length;  
  this.amendmentStatus = 'idle';
  this.amendmentErrorMessage = '';
  this.showAmendmentModal = true;
  this.cdr.detectChanges();
}

  confirmAmendment(): void {
    this.amendmentStatus = 'deleting';
    this.accepting = true;
    this.cdr.detectChanges();

    this.ackService.acceptTransferDiff(this.transId).subscribe({
      next: (response: any) => {
        this.accepting = false;
        if (response && response.success) {
          this.amendmentStatus = 'success';
          this.amendmentPerformed = true;
        } else {
          this.amendmentStatus = 'error';
          this.amendmentErrorMessage = response?.message || 'Acceptance failed.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.accepting = false;
        this.amendmentStatus = 'error';
        this.amendmentErrorMessage = err?.error?.message || err?.message || 'Acceptance failed.';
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
      this.onClose();
    }
    this.cdr.detectChanges();
  }

  onClose(): void {
    this.isOpen = false;
    this.materials = [];
    this.headerData = {};
    this.error = '';
    this.accepting = false;
    this.showAmendmentModal = false;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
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

  formatDate(dateStr: string): string {
    if (!dateStr || dateStr === '0001-01-01') return '-';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const day = String(date.getDate()).padStart(2, '0');
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const year = date.getFullYear();
      return `${day} ${monthNames[date.getMonth()]} ${year}`;
    } catch (e) {
      return dateStr;
    }
  }
}
