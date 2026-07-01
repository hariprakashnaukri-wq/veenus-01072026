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
import { environment } from '../../../../../environment/environment';
import { MrnAmendmentModalComponent } from '../mrn-amendment-modal-component/mrn-amendment-modal-component';

interface InwardMaterial {
  id: number;
  purOrdMasId: number;
  purOrdDetId: number;
  materialId: number;
  materialName: string;
  unitId: number;
  unitName: string;
  poQty: number;
  grnQty: number;
  balQty: number;
  rate: number;
  selected?: boolean;
  // Additional fields from API
  supplierId: number;
  projectId: number;
  siteId: number;
  purchaseType: string;
}

interface InwardFormData {
  poNo: string;
  poDate: string;
  projectName: string;
  siteName: string;
  supplierName: string;
  remarks?: string;
}

@Component({
  selector: 'app-pending-inwardview-model',
  standalone: true,
  imports: [CommonModule, FormsModule, MrnAmendmentModalComponent],
  templateUrl: './pending-inwardview-model.html',
})
export class PendingInwardViewModel implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() poId: number = 0;
  @Input() poData: any = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() selectAndAmend = new EventEmitter<any>();
  @Output() amendmentSuccess = new EventEmitter<void>();

  formData: InwardFormData = {
    poNo: '',
    poDate: '',
    projectName: '',
    siteName: '',
    supplierName: '',
    remarks: "",
  };

  materials: InwardMaterial[] = [];
  loading = false;
  saving = false;
  error = '';

  // Amendment modal state
  showAmendmentModal = false;
  amendmentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  amendmentErrorMessage = '';
  selectedAmendmentCount = 0;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    const isOpenChanged = changes['isOpen']?.currentValue === true;
    const poIdChanged = changes['poId'] && this.isOpen;

    if ((isOpenChanged || poIdChanged) && this.poId > 0) {
      this.loadInwardData();
    }
  }

  private loadInwardData(): void {
    this.loading = true;
    this.error = '';
    this.materials = [];

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardPendingById?PoId=${this.poId}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        const rawItems = response?.result || response || [];

        // console.log("rawItems :", rawItems);

        if (!Array.isArray(rawItems) || rawItems.length === 0) {
          this.error = 'No pending inward items found.';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        const first = rawItems[0];
        console.log("first :", first);

        this.formData = {
          poNo: first.PurchaseOrdNo?.trim(),
          poDate: this.formatDate(this.poData?.Pur_ord_date1 || this.poData?.PurchaseOrdDate || ''),
          projectName: this.poData?.ProjectName || '',
          siteName: this.poData?.SiteName || '',
          supplierName: this.poData?.SupplierName || '',
          remarks: first.Remarks || first.remarks || '',
        };

        // Map API response to materials array
        this.materials = rawItems.map((item: any, index: number) => {
          const poQty = item.poqty || 0;
          const balQty = item.balqty || 0;
          const grnQty = item.grnqty !== undefined ? item.grnqty : (poQty - balQty);

          return {
            id: index + 1,
            purOrdMasId: item.PurOrdMasId || 0,
            purOrdDetId: item.PurOrdDetId || 0,
            materialId: item.MaterialId || 0,
            materialName: item.MaterialName?.trim(),
            unitId: item.UnitId || 0,
            unitName: item.UnitName?.trim() ,
            poQty: poQty,
            grnQty: grnQty,
            balQty: balQty,
            rate: item.rate || 0,
            selected: false,
            supplierId: item.supplierid || 0,
            projectId: item.projectid || 0,
            siteId: item.siteid || 0,
            purchaseType: item.PurchaseType,
          };
        });

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading inward data:', err);
        this.error = 'Failed to load pending inward items. Please try again.';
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

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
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

  getSelectedMaterials(): InwardMaterial[] {
    return this.materials.filter(m => m.selected);
  }

  onSelectAndAmend(): void {
    const selected = this.getSelectedMaterials();
    if (selected.length === 0) {
      return;
    }

    this.selectedAmendmentCount = selected.length;
    this.showAmendmentModal = true;
    this.amendmentStatus = 'idle';
    this.amendmentErrorMessage = '';
  }

  confirmAmendment(): void {
    this.amendmentStatus = 'deleting';
    this.amendmentErrorMessage = '';
    this.cdr.detectChanges();

    const selected = this.getSelectedMaterials();
    const firstItem = selected[0];

    const payload = {
      purOrdOId: firstItem.purOrdMasId,
      woOrdId: 0,
      amdDate: this.getCurrentDate(),
      projectId: firstItem.projectId,
      siteId: firstItem.siteId,
      amdType: 'Q',
      inwardType: this.poData?.inw_type || 'P',
      inwardAmdsaveDetLink: selected.map(item => ({
        purDetId: item.purOrdDetId,
        workOrdDetId: 0,
        materialid: item.materialId,
        scaleid: item.unitId,
        addQty: 0,
        lessQty: item.balQty,
      }))
    };

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/SaveSelectItemAndPoAmd`;

    this.http.post<any>(apiUrl, payload).subscribe({
      next: (response) => {
        if (response && response.success) {
          this.amendmentStatus = 'success';
          this.cdr.detectChanges();

          setTimeout(() => {
            this.closeAmendmentModal();
            this.onClose();
            this.amendmentSuccess.emit();
          }, 2500)
        } else {
          this.amendmentStatus = 'error';
          this.amendmentErrorMessage = response?.message || 'Failed to save PO Amendment';
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Error saving PO Amendment:', err);
        this.amendmentStatus = 'error';
        this.amendmentErrorMessage = err.error?.message || err.error?.result || 'Failed to save PO Amendment';
        this.cdr.detectChanges();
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
    this.cdr.detectChanges();
  }

  onClose(): void {
    this.isOpen = false;
    this.materials = [];
    this.formData = {
      poNo: '',
      poDate: '',
      projectName: '',
      siteName: '',
      supplierName: '',
    };
    this.closeModal.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.onClose();
    }
  }
}
