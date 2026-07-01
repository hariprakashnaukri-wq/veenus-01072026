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
import { AppConfigService } from '../../../../app-config.service';


interface MaterialReqMasLink {
  id: number;
  materialReqOrdMasid: number;
  materialID: number;
  qty: number;
  scaleID: number;
  siteID: number;
  approveStatus: string;
  approveType: string;
  refProjectId: number;
  reqQty: number;
  remarks: string;
  reqDescription: string;
  preApproveType: string;
  preApproveStatus: string;
  materialName: string;
  scaleName: string;
  refProjectName: string | null;
  selected?: boolean;
  lastSupplier?: string;
  lastRate?: number;
  reqDetId?: number;
  unitName?: string;
  poQty?: number;
  balQty?: number;
}

interface POFormData {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectID?: number;
  siteID?: number;
  projectName: string;
  siteName: string;
  reqRemarks: string;
  approveRemarks: string;
}

@Component({
  selector: 'app-pending-poview-model',
  standalone: true,
  imports: [CommonModule, FormsModule, MrnAmendmentModalComponent],
  templateUrl: './pending-poview-model.html',
})
export class PendingPOViewModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() reqMasId: number = 0;

  @Output() closeModal = new EventEmitter<void>();

  poFormData: Partial<POFormData> = {
    reqOrdNo: '',
    reqOrdDate: '',
    reqdueDate: '',
    projectName: '',
    siteName: '',
    reqRemarks: '',
    approveRemarks: '',
  };

  materials: MaterialReqMasLink[] = [];
  loading = false;
  error = '';

  private projectId: number = 0;
  private siteId: number = 0;

  // Amendment modal state
  showAmendmentModal = false;
  amendmentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage = '';
  selectedAmendmentCount = 0;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
private appConfigService:AppConfigService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true && this.reqMasId > 0) {
      this.loadPOData();
    }
  }


  private loadPOData(): void {
    this.loading = true;
    this.error = '';
    this.materials = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetPendingPoViewSub?reqMasId=${this.reqMasId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          const rawItems = Array.isArray(response)
            ? response
            : response?.data || response?.items || response?.result || [];

          if (!Array.isArray(rawItems) || rawItems.length === 0) {
            this.error = 'No pending purchase order items found.';
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          this.materials = rawItems.map((item: any) => ({
            id: item.id || 0,
            reqDetId: item.ReqDetId || 0,
            materialReqOrdMasid: this.reqMasId,
            materialID: item.Materialid || 0,
            qty: item.Qty || 0,
            scaleID: item.ScaleID || 0,
            siteID: item.siteID || 0,
            approveStatus: item.ApproveStatus || 'N',
            approveType: item.ApproveType || '',
            refProjectId: item.refProjectId || 0,
            reqQty: item.ReqQty || 0,
            remarks: item.remarks || '',
            reqDescription: item.Descption || item.description || '',
            preApproveType: '',
            preApproveStatus: '',
            materialName: item.MaterialName?.trim() || 'Unknown',
            scaleName: item.ScaleName?.trim() || 'N/A',
            refProjectName: null,
            selected: false,
            lastSupplier: (item.LastSupplierName || 'N/A').trim(),
            lastRate: Number(item.LastRate) || 0,
            unitName: item.ScaleName?.trim() || 'N/A',
            poQty: Number(item.PoQty) || 0,   // ← added
            balQty: Number(item.BalQty) || 0, // ← added
          }));

          if (rawItems.length > 0) {
            const first = rawItems[0];
            this.poFormData = {
              reqOrdNo: first.ReqOrdNo?.trim() || '',
              reqOrdDate: this.formatDate(first.ReqOrdDate || ''),
              reqdueDate: this.formatDate(first.ReqdueDate || ''),
              projectName: first.ProjectName || first.projectName || '',
              siteName: first.SiteName || first.siteName || '',
              reqRemarks: first.ReqRemarks || '',
              approveRemarks: first.ApproveRemarks || '-',
            };

            this.projectId = first.ProjectID || first.projectID || 0;
            this.siteId = first.SiteID || first.siteID || 0;
          }

          this.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (err: HttpErrorResponse) => {
        this.error = 'Failed to load pending PO items. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    if (dateStr.includes('T')) {
      return dateStr.split('T')[0];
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

  getSelectedMaterials(): MaterialReqMasLink[] {
    return this.materials.filter(m => m.selected);
  }

  onPrint(): void {
    window.print();
  }

  onPOGenerate(): void {
    const selected = this.getSelectedMaterials();
    if (selected.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const materialIds = selected.map(m => m.materialID).join(',');
    const url = `${this.appConfigService.baseHref}purchase-order?ReqMasId=${this.reqMasId}&ProjectIdValue=${this.projectId}&SiteIdValue=${this.siteId}&PoType=CR&MaterialId=${materialIds}&Type=0&From=PO`;

    window.location.href = url;
  }

  onMRNAmendment(): void {
    const selected = this.getSelectedMaterials();

    if (selected.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const payload = selected.map(material => ({
      qty: material.qty.toString(),
      reqOrdDetId: material.reqDetId?.toString() || '',
      reqOrdMasId: material.materialReqOrdMasid.toString()
    }));

    const validPayload = payload.filter(item =>
      item.reqOrdDetId && item.reqOrdMasId && item.qty !== '0'
    );

    if (validPayload.length === 0) {
      this.showAlert('No valid items selected for amendment');
      return;
    }

    this.selectedAmendmentCount = validPayload.length;
    this.showAmendmentModal = true;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
  }

  confirmAmendment(): void {
    this.amendmentStatus = 'deleting';
    this.amendmentErrorMessage = '';
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/SelectAndUpdateMRNAmendment`;

    this.http.put<any>(apiUrl, this.getAmendmentPayload()).subscribe({
      next: (res) => {
        const isSuccess =
          res?.success === true ||
          (res?.result && typeof res.result === 'string' && res.result.includes('Updated Successfully'));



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
        this.amendmentErrorMessage = err.error?.message || err.error?.result || 'Failed to update amendment';
        this.cdr.detectChanges();
      }
    });
  }

  private getAmendmentPayload() {
    const selected = this.getSelectedMaterials();
    return selected.map(material => ({
      qty: material.qty.toString(),
      reqOrdDetId: material.reqDetId?.toString() || '',
      reqOrdMasId: material.materialReqOrdMasid.toString()
    })).filter(item => item.reqOrdDetId && item.reqOrdMasId);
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

  onModification(): void {
    const selected = this.getSelectedMaterials();
    if (selected.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const detailIds = selected
      .map(m => m.reqDetId ?? 0)
      .filter(id => id > 0)
      .join(',');

    if (detailIds === '') {
      this.showAlert('No valid detail IDs found for the selected items');
      return;
    }

    const url = `${this.appConfigService.baseHref}mrn-approval-form?id=${this.reqMasId}&Appmasid=0&PurchaseType=CR&Mid=${detailIds}&Type=4`;
    window.location.href = url;
  }

  onClose(): void {
    this.isOpen = false;
    this.materials = [];
    this.poFormData = {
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

  // Keep your showAlert if used elsewhere, or remove if not needed
  showAlert(message: string): void {
    // Implement your alert logic here if still used
  }
}
