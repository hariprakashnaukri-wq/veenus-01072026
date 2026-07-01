import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgZone } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { forkJoin } from 'rxjs';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';

interface TransferMaterial {
  materialId: number;
  reqOrdDetId: number;
  materialName: string;
  unit: string;
  scaleId: number;
  stockQty: number;
  reqQty: number;
  trnsQty: number;
  balQty: number;
  remarks: string;
  reqDescription: string;
  selected: boolean;
}

interface TransferFormData {
  reqNo: string;
  reqDate: string;
  dueDate: string;
  projectName: string;
  siteName: string;
  projectID: number;
  siteID: number;
  reqOrdMasId: number;
}

@Component({
  selector: 'app-store-transfer-pending-view-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, AlertModalComponent, MrnAmendmentModalComponent],
  templateUrl: './store-transfer-pending-view-modal.html',
})
export class StoreTransferPendingViewModal implements OnChanges {
  @Input() isOpen = false;
  @Input() reqOrdMasId = 0;
  @Input() projectID = 0;
  @Input() projectName = '';
  @Input() siteName = '';

  @Output() closeModal = new EventEmitter<void>();

  formData: TransferFormData = {
    reqNo: '',
    reqDate: '',
    dueDate: '',
    projectName: '',
    siteName: '',
    projectID: 0,
    siteID: 0,
    reqOrdMasId: 0,
  };

  materials: TransferMaterial[] = [];
  loading = false;
  makeIndentLoading = false;
  error = '';
  showAlertModal = false;
  alertModalMessage = '';

  showAmendmentModal = false;
  amendmentModalStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true && this.reqOrdMasId > 0) {
      this.loadData();
    }
    if (changes['isOpen']?.currentValue === false) {
      this.reset();
    }
  }

  private loadData(): void {
    this.loading = true;
    this.error = '';
    this.materials = [];
    this.cdr.detectChanges();

    const headerUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetStoreTransferPendingById?id=${this.reqOrdMasId}`;
    const tableUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetStoreTransferPendingView?ReqOrdMasId=${this.reqOrdMasId}`;

    forkJoin({
      header: this.http.get<{ success: boolean; result: any }>(headerUrl),
      table: this.http.get<{ success: boolean; result: any[] }>(tableUrl),
    }).subscribe({
      next: ({ header, table }) => {
        if (!header.success || !header.result) {
          this.error = 'No data found for this transfer request.';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const d = header.result;

        this.formData = {
          reqNo: d.reqOrdNo || d.ReqOrdNo || '',
          reqDate: this.formatDate(d.reqOrdDate || d.ReqOrdDate || ''),
          dueDate: this.formatDate(d.reqdueDate || d.ReqdueDate || ''),
          projectName: (d.projectName || d.ProjectName || this.projectName || '').trim(),
          siteName: (d.siteName || d.SiteName || this.siteName || '').trim(),
          projectID: d.projectID || d.ProjectID || d.projectId || d.projectid || this.projectID || 0,
          siteID: d.siteID || d.SiteID || 0,
          reqOrdMasId: d.id || 0,
        };

        this.materials = (table.success && table.result ? table.result : []).map((item: any) => ({
          materialId: item.materialid || 0,
          reqOrdDetId: item.ReqOrdDetId || 0,
          materialName: item.MaterialName || '-',
          unit: item.ScaleName || '-',
          scaleId: item.ScaleID || 0,
          stockQty: Number(item.stkqty) || 0,
          reqQty: Number(item.reqQty) || 0,
          trnsQty: Number(item.tqty) || 0,
          balQty: Number(item.balqty) || 0,
          remarks: item.Remarks || '',
          reqDescription: '',
          selected: false,
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('loadData error:', err);
        this.error = 'Failed to load transfer details. Please try again.';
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

  isAllSelected(): boolean {
    return this.materials.length > 0 && this.materials.every(m => m.selected);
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

  onAmendment(): void {
    const selected = this.materials.filter(m => m.selected);
    if (selected.length === 0) return;
    this.amendmentModalStatus = 'idle';
    this.amendmentErrorMessage = '';
    this.showAmendmentModal = true;
    this.cdr.detectChanges();
  }

  onAmendmentConfirm(): void {
    const selected = this.materials.filter(m => m.selected);
    if (selected.length === 0) return;

    this.amendmentModalStatus = 'deleting';
    this.cdr.detectChanges();

    const payload = selected.map(m => ({
      qty: '0',
      // qty: m.reqQty.toString(),
      reqOrdDetId: m.reqOrdDetId.toString(),
      reqOrdMasId: this.formData.reqOrdMasId.toString(),
    }));

    const url = `${environment.apiBaseUrl}/api/StoreTransferPending/SelectAndUpdateMRNAmendment`;
    this.http.put<{ success: boolean; message?: string }>(url, payload).subscribe({
      next: (res) => {
        if (res?.success) {
          this.amendmentModalStatus = 'success';
        } else {
          this.amendmentModalStatus = 'error';
          this.amendmentErrorMessage = res?.message || 'Amendment failed.';
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.amendmentModalStatus = 'error';
        this.amendmentErrorMessage = err?.error?.message || 'Amendment failed. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  onAmendmentCancel(): void {
    this.showAmendmentModal = false;
    this.amendmentModalStatus = 'idle';
    this.cdr.detectChanges();
  }

  onAmendmentClose(): void {
    this.showAmendmentModal = false;
    this.amendmentModalStatus = 'idle';
    this.cdr.detectChanges();
  }

  onMakeIndent(): void {
    const selected = this.materials.filter(m => m.selected);
    if (selected.length === 0) return;

    this.makeIndentLoading = true;
    this.cdr.detectChanges();

    // effectiveProjectID: prefer formData (from API), then @Input fallback, then 0
    const effectiveProjectID = this.formData.projectID || this.projectID;

    const checks = selected.map(m =>
      this.http.get<any>(
        `${environment.apiBaseUrl}/api/StoreTransferPending/MakeIndentCheck?projectID=${effectiveProjectID}&materialId=${m.materialId}`
      )
    );

    forkJoin(checks).subscribe({
      next: (responses: any[]) => {
        this.makeIndentLoading = false;

        const failed = responses.find(r => !r.success);
        if (failed) {
          this.showAlert(failed.message || 'Indent check failed.');
          this.cdr.detectChanges();
          return;
        }

        // Read projectid from first MakeIndentCheck result — this is the authoritative source
        const firstResult = responses[0]?.result?.[0];
        console.log('[onMakeIndent] effectiveProjectID:', effectiveProjectID, 'firstResult:', firstResult, 'formData:', this.formData, '@Input projectID:', this.projectID, '@Input projectName:', this.projectName);
        const resolvedProjectID = firstResult?.projectid || effectiveProjectID;
        const resolvedProjectName = (firstResult?.ProjectName || this.formData.projectName || this.projectName || '').trim();
        const resolvedSiteName = (this.formData.siteName || this.siteName || '').trim();

        this.onClose();

        this.router.navigate(['/material-request'], {
          queryParams: {
            fromStoreTransfer: '1',
            projectID: resolvedProjectID,
            projectName: resolvedProjectName,
            siteName: resolvedSiteName,
            materialIds: selected.map(m => m.materialId).join(','),
            frompage: 'store-transfer-pending',
          },
        });
      },
      error: () => {
        this.makeIndentLoading = false;
        this.showAlert('Failed to verify indent eligibility. Please try again.');
        this.cdr.detectChanges();
      },
    });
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

  onClose(): void {
    this.reset();
    this.closeModal.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.onClose();
    }
  }

  private reset(): void {
    this.formData = { reqNo: '', reqDate: '', dueDate: '', projectName: '', siteName: '', projectID: 0, siteID: 0, reqOrdMasId: 0 };
    this.materials = [];
    this.error = '';
    this.loading = false;
    this.makeIndentLoading = false;
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.showAmendmentModal = false;
    this.amendmentModalStatus = 'idle';
    this.amendmentErrorMessage = '';
  }
}
