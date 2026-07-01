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
} from '@angular/core';
import { NgZone } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../../environment/environment';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';
import { buildHtml, printQuote } from './pending-quote-print.service';

interface QuoteDetView {
  materialReqOrdMasId: number;
  materialReqOrdDetId: number;
  materialId: number;
  materialName: string;
  scaleId: number;
  scaleName: string;
  qty: number;
  remarks: string;
  reqDescription: string;
  supplierName: string;
  lastRate: number;
  selected?: boolean;
}

interface QuoteFormData {
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectName: string;
  siteName: string;
  reqRemarks: string;
  approveRemarks: string;
}

@Component({
  selector: 'app-pending-quoteview-model',
  standalone: true,
  imports: [CommonModule, FormsModule, MrnAmendmentModalComponent],
  templateUrl: './pending-quote-view-model.html',
})
export class PendingQuoteViewModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() reqMasId: number = 0;

  @Output() closeModal = new EventEmitter<void>();

  quoteFormData: Partial<QuoteFormData> = {
    reqOrdNo: '',
    reqOrdDate: '',
    reqdueDate: '',
    projectName: '',
    siteName: '',
    reqRemarks: '',
    approveRemarks: '',
  };

  materials: QuoteDetView[] = [];
  loading = false;
  error = '';

  // Amendment modal state
  showAmendmentModal = false;
  amendmentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage = '';
  selectedAmendmentCount = 0;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true && this.reqMasId > 0) {
      this.loadQuoteData();
    }
  }


  private loadQuoteData(): void {
    this.loading = true;
    this.error = '';
    this.materials = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetQuoteDetView?reqmasId=${this.reqMasId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          // Extract raw items safely
          const rawItems: any[] = Array.isArray(response)
            ? response
            : response?.result || response?.data || response?.items || [];

          if (!Array.isArray(rawItems) || rawItems.length === 0) {
            this.error = 'No quote items found for this request.';
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          // Map materials (detail rows)
          this.materials = rawItems.map((item: any) => ({
            materialReqOrdMasId: item.materialReqOrdMasId || this.reqMasId,
            materialReqOrdDetId: item.materialReqOrdDetId || item.reqDetId || 0,
            materialId: item.materialId || item.MaterialID || 0,
            materialName: item.materialName?.trim() || item.MaterialName?.trim() || 'Unknown',
            scaleId: item.scaleId || item.ScaleID || 0,
            scaleName: item.scaleName?.trim() || item.ScaleName?.trim() || 'N/A',
            qty: Number(item.qty) || Number(item.Qty) || 0,
            remarks: item.remarks || item.Remarks || '',
            reqDescription: item.reqDescription || item.Description || item.Descption || '',
            supplierName: item.supplierName?.trim() || item.SupplierName?.trim() || 'N/A',
            lastRate: Number(item.lastRate) || Number(item.LastRate) || 0,
            selected: false,
          }));

          // === FIXED: Extract header information more reliably ===
          if (rawItems.length > 0) {
            const first = rawItems[0];   // We still use first row as source for header (common pattern)

            this.quoteFormData = {
              reqOrdNo: first.reqOrdNo?.trim()
                || first.ReqOrdNo?.trim()
                || first.materialReqOrdNo?.trim()
                || '',

              reqOrdDate: this.formatDate(
                first.reqOrdDate || first.ReqOrdDate || first.reqOrderDate || ''
              ),

              reqdueDate: this.formatDate(
                first.reqdueDate || first.ReqDueDate || first.reqDueDate || first.dueDate || ''
              ),

              projectName: first.projectName?.trim()
                || first.ProjectName?.trim()
                || first.project?.trim()
                || '',

              siteName: first.siteName?.trim()
                || first.SiteName?.trim()
                || first.site?.trim()
                || '',

              reqRemarks: first.reqRemarks?.trim()
                || first.ReqRemarks?.trim()
                || first.remarks?.trim()
                || '',

              approveRemarks: first.approveRemarks?.trim()
                || first.ApproveRemarks?.trim()
                || first.appRemarks?.trim()
                || '-',
            };
          }

          this.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (err: HttpErrorResponse) => {
        console.error('Load Quote Data Error:', err);
        this.error = 'Failed to load quote details. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    if (dateStr.includes('T')) return dateStr.split('T')[0];
    return dateStr;
  }

  // ── Selection helpers ────────────────────────────────────────────

  toggleSelectAll(): void {
    const allSelected = this.isAllSelected();
    this.materials.forEach((m) => (m.selected = !allSelected));
    this.cdr.detectChanges();
  }

  isAllSelected(): boolean {
    if (this.materials.length === 0) return false;
    return this.materials.every((m) => m.selected);
  }

  onSelectionChange(): void {
    this.cdr.detectChanges();
  }

  getSelectedCount(): number {
    return this.materials.filter((m) => m.selected).length;
  }

  getSelectedMaterials(): QuoteDetView[] {
    return this.materials.filter((m) => m.selected);
  }

  // ── Actions ──────────────────────────────────────────────────────
  onPrint(): void {
    if (this.materials.length === 0) {
      this.error = 'No data available to print.';
      this.cdr.detectChanges();
      return;
    }

    // Convert your local data to the format expected by printQuote
    const printItems = this.materials.map((m) => ({
      materialReqOrdMasId: m.materialReqOrdMasId,
      materialReqOrdNo: this.quoteFormData.reqOrdNo || '—',
      reqOrdDate: this.quoteFormData.reqOrdDate || '—',
      reqDueDate: this.quoteFormData.reqdueDate || '—',
      siteName: this.quoteFormData.siteName || '—',
      projectName: this.quoteFormData.projectName || '—',

      // Material level fields
      materialId: m.materialId,
      materialName: m.materialName,
      scaleId: m.scaleId,
      scaleName: m.scaleName,
      qty: m.qty,
      remarks: m.remarks,
      materialReqOrdDetId: m.materialReqOrdDetId,
      reqDescription: m.reqDescription,
      supplierName: m.supplierName,
      lastRate: m.lastRate,
    }));

    // Open in NEW TAB instead of same tab
    const printUrl = this.generatePrintUrl(printItems);

    if (printUrl) {
      window.open(printUrl, '_blank');
    } else {
      this.error = 'Failed to generate print URL.';
      this.cdr.detectChanges();
    }
  }


  private generatePrintUrl(items: any[]): string | null {
    try {
      const html = buildHtml(items);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      return url;
    } catch (err) {
      console.error('Error generating print URL:', err);
      return null;
    }
  }


  onMRNAmendment(): void {
    const selected = this.getSelectedMaterials();
    if (selected.length === 0) return;

    this.selectedAmendmentCount = selected.length;
    this.showAmendmentModal = true;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
    this.cdr.detectChanges();
  }

  confirmAmendment(): void {
    this.amendmentStatus = 'deleting';
    this.amendmentErrorMessage = '';
    this.cdr.detectChanges();

    const payload = this.getAmendmentPayload();
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SelectAndUpdateMRNAmendment`;

    this.http.put<any>(apiUrl, payload).subscribe({
      next: (res) => {
        const isSuccess =
          res?.success === true ||
          (res?.result &&
            typeof res.result === 'string' &&
            res.result.includes('Updated Successfully'));

        if (isSuccess) {
          this.amendmentStatus = 'success';
          this.cdr.detectChanges();

          setTimeout(() => {
            this.closeAmendmentModal();
            this.onClose();
            setTimeout(() => window.location.reload(), 400);
          }, 2500);
        } else {
          this.amendmentStatus = 'error';
          this.amendmentErrorMessage = 'Update responded, but success not confirmed';
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.amendmentStatus = 'error';
        this.amendmentErrorMessage =
          err.error?.message || err.error?.result || 'Failed to update amendment';
        this.cdr.detectChanges();
      },
    });
  }

  private getAmendmentPayload() {
    return this.getSelectedMaterials()
      .map((m) => ({
        qty: m.qty.toString(),
        reqOrdDetId: m.materialReqOrdDetId?.toString() || '',
        reqOrdMasId: m.materialReqOrdMasId.toString(),
      }))
      .filter((item) => item.reqOrdDetId && item.reqOrdMasId);
  }

  cancelAmendment(): void {
    this.closeAmendmentModal();
  }

  closeAmendmentModal(): void {
    this.showAmendmentModal = false;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
    this.selectedAmendmentCount = 0;
    this.cdr.detectChanges();
  }

  /**
   * Change to PO — calls PUT /api/MaterialQuote/ChangeToPO
   * with an array of selected materialReqOrdDetId values.
   */
  onChangeToPO(): void {
    const selected = this.getSelectedMaterials();
    if (selected.length === 0) return;

    const ids = selected.map((m) => m.materialReqOrdDetId);
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/ChangeToPO`;

    this.http.put<any>(apiUrl, ids).subscribe({
      next: (res) => {
        const isSuccess =
          res?.success === true ||
          (res?.result &&
            typeof res.result === 'string' &&
            res.result.toLowerCase().includes('success'));

        if (isSuccess) {
          this.onClose();
          setTimeout(() => window.location.reload(), 400);
        } else {
          // surface error inline without a separate modal
          this.error = res?.result || res?.message || 'Change to PO failed. Please try again.';
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.error =
          err.error?.message || err.error?.result || 'Failed to change to PO. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // ── Modal lifecycle ──────────────────────────────────────────────

  onClose(): void {
    this.isOpen = false;
    this.materials = [];
    this.error = '';
    this.quoteFormData = {
      reqOrdNo: '',
      reqOrdDate: '',
      reqdueDate: '',
      projectName: '',
      siteName: '',
      reqRemarks: '',
      approveRemarks: '',
    };
    this.closeModal.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.onClose();
    }
  }
}
