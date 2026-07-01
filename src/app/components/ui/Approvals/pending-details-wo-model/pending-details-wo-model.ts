import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';

interface WoMaterial {
    workOrdDetId: number;
    workOrdMasID: number;
    materialid: number;
    materialName: string;
    scaleName: string;
    scaleID: number;
    qty: number;
    grnQty: number;
    balQty: number;
    selected?: boolean;
}

@Component({
    selector: 'app-pending-details-wo-model',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './pending-details-wo-model.html',
})
export class PendingDetailsWoModel implements OnChanges {
    @Input() isOpen: boolean = false;
    @Input() woId: number = 0;
    @Input() woData: any = null;
    @Output() closeModal = new EventEmitter<void>();

    materials: WoMaterial[] = [];
    loading = false;
    error = '';

    constructor(private http: HttpClient, private cdr: ChangeDetectorRef) { }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isOpen']?.currentValue === true && this.woId > 0) {
            this.loadMaterials();
        }
    }

    private loadMaterials(): void {
        this.loading = true;
        this.error = '';
        this.materials = [];

        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardWoPendingMaterialList?woId=${this.woId}`;

        this.http.get<any>(apiUrl).subscribe({
            next: (res) => {
                if (res.success && res.result) {
                    this.materials = res.result.map((item: any) => ({
                        workOrdDetId: item.WorkOrdDetId,
                        workOrdMasID: item.WorkOrdMasID,
                        materialid: item.Materialid,
                        materialName: item.MaterialName,
                        scaleName: item.ScaleName,
                        scaleID: item.ScaleID,
                        qty: item.Qty, // WO QTY
                        grnQty: item.GRNQty,
                        balQty: item.BalQty,
                        selected: false
                    }));
                } else {
                    this.error = 'No materials found.';
                }
                this.loading = false;
                this.cdr.detectChanges();
            },
            error: (err: HttpErrorResponse) => {
                this.error = 'Failed to load materials.';
                this.loading = false;
                this.cdr.detectChanges();
            }
        });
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

    onWoAmendment(): void {
        const selected = this.materials.filter(m => m.selected);
        if (selected.length === 0) {
            alert('Please select at least one material.');
            return;
        }
        // Action implementation not specified, show placeholder
        alert('WO Amendment flow selected. (Action to be implemented)');
    }

    onClose(): void {
        this.isOpen = false;
        this.materials = [];
        this.closeModal.emit();
    }

    onBackdropClick(event: MouseEvent): void {
        if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
            this.onClose();
        }
    }
}
