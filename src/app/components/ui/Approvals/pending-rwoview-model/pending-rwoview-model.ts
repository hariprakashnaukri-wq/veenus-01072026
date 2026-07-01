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
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../../environment/environment';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';
import { AppConfigService } from '../../../../app-config.service';


interface MaterialReqMasLink {
  id: number;
  reqDetId: number;
  materialReqOrdMasid: number;
  materialID: number;
  woQty: number;                  // Already issued in Work Order → this goes to "PO QTY"
  balQty: number;                 // Remaining / Pending → this goes to "BAL APP QTY"
  reqQty: number;                 // Original requested quantity
  scaleID: number;
  scaleName: string;
  materialName: string;
  unitName?: string;
  reqDescription: string;
  remarks: string;
  lastSupplier: string;
  lastRate: number;

  // Optional fields
  siteID?: number;
  approveStatus?: string;
  approveType?: string;
  refProjectId?: number;
  preApproveType?: string;
  preApproveStatus?: string;

  selected?: boolean;
}

interface POFormData {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqDueDate: string;
  projectID?: number;
  siteID?: number;
  projectName: string;
  siteName: string;
  reqRemarks: string;
  approveRemarks: string;
}

@Component({
  selector: 'app-pending-rwoview-model',
  standalone: true,
  imports: [CommonModule, FormsModule, MrnAmendmentModalComponent],
  templateUrl: './pending-rwoview-model.html',
})
export class PendingRwoviewModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() reqMasId: number = 0;

  @Output() closeModal = new EventEmitter<void>();

  poFormData: Partial<POFormData> = {
    reqOrdNo: '',
    reqOrdDate: '',
    reqDueDate: '',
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

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialRentalWork/GetPendingView?reqMasId=${this.reqMasId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.materials = [];
        let rawItems: any[] = [];

        if (response?.success && response?.result) {
          // Case 1: result is array
          if (Array.isArray(response.result)) {
            rawItems = response.result;

            // console.log("Raw items loaded:", rawItems);
          }
          // Case 2: result is single object → wrap in array
          else if (typeof response.result === 'object' && response.result !== null) {
            rawItems = [response.result];
          }
        }

        if (rawItems.length === 0) {
          this.error = 'No pending purchase order items found.';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.materials = rawItems.map((item: any) => ({
          id: item.id || 0,
          reqDetId: item.ReqDetId || item.reqDetId || 0,
          materialReqOrdMasid: this.reqMasId,
          materialID: item.Materialid || item.materialid || 0,

          woQty: Number(item.WOQty || item.WoQty || 0),          // ← for PO QTY column
          balQty: Number(item.BalQty || item.balQty || 0),       // ← for BAL APP QTY column
          reqQty: Number(item.ReqQty || item.reqQty || item.Qty || 0),

          scaleID: item.ScaleID || item.scaleID || 0,
          scaleName: (item.ScaleName || item.scaleName || 'N/A').trim(),
          materialName: (item.MaterialName || item.materialName || 'Unknown').trim(),
          unitName: (item.ScaleName || item.scaleName || 'N/A').trim(),

          reqDescription: item.ReqDescription || item.reqDescription || item.Descption || item.description || '-',
          remarks: item.Remarks || item.remarks || '-',
          lastSupplier: (item.SupplierName || 'N/A').trim(),
          lastRate: Number(item.LastRate || item.lastRate || 0),

          approveStatus: item.ApproveStatus || 'N',
          selected: false,
        }));


        if (rawItems.length > 0) {
          const first = rawItems[0];

          console.log("First item keys:", Object.keys(first));
          console.log("First item full:", first);

          this.poFormData = {
            reqOrdNo: first.reqOrdNo || first.ReqOrdNo || first.REQORDNO || '',
            reqOrdDate: this.formatDate(first.reqOrdDate || first.ReqOrdDate || first.REQORDDATE || ''),
            reqDueDate: this.formatDate(first.reqDueDate || first.ReqDueDate || first.REQDuedate || ''),
            projectName: first.projectName || first.ProjectName || first.PROJECTNAME || '',
            siteName: first.siteName || first.SiteName || first.SITENAME || '',
            reqRemarks: first.remarks || first.ReqRemarks || first.REMARKS || '',
            approveRemarks: first.AppRemarks || first.ApproveRemarks || first.APPROVEREMARKS || '-',
          };

          this.projectId = Number(
            first.projectId ||
            first.ProjectId ||
            first.projectID ||
            first.ProjectID ||
            first.PROJECTID ||
            first.refProjectId ||
            first.RefProjectId ||
            first.REFPROJECTID ||
            first.project_id ||
            0
          );

          this.siteId = Number(
            first.siteId ||
            first.SiteId ||
            first.siteID ||
            first.SiteID ||
            first.SITEID ||
            first.site_id ||
            0
          );

          if (this.projectId === 0 && this.materials.length > 0) {
            this.projectId = this.materials[0].refProjectId || 0;
          }
        }

        this.loading = false;
        this.cdr.detectChanges();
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

    console.log("Navigating with →", {
      reqMasId: this.reqMasId,
      projectId: this.projectId,
      siteId: this.siteId,
      materialIds
    });

    const url = `${this.appConfigService.baseHref}rental-workorder?ReqMasId=${this.reqMasId}&ProjectIdValue=${this.projectId}&SiteIdValue=${this.siteId}&PoType=CR&MaterialId=${materialIds}&Type=0&From=RWO`;

    console.log("Generated URL:", url);

    window.location.href = url;
  }

  onMRNAmendment(): void {
    const selected = this.getSelectedMaterials();

    if (selected.length === 0) {
      this.showAlert('Please select at least one material');
      return;
    }

    const payload = selected.map(material => ({
      qty: material.balQty.toString(),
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
      qty: material.balQty.toString(),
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
      reqDueDate: '',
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
