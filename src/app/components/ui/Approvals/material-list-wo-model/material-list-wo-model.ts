import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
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
}

@Component({
    selector: 'app-material-list-wo-model',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './material-list-wo-model.html',
})
export class MaterialListWoModel implements OnChanges {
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
                        balQty: item.BalQty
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
