import { Injectable } from '@angular/core';
import { MaterialReturnItem } from '../../components/Materials/Entry-Part/material-return/material-return.interfaces';

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    invalidMaterialNames?: string[];
}

@Injectable({
    providedIn: 'root'
})
export class MaterialReturnValidatorService {

    constructor() { }

    validateMaterials(materials: MaterialReturnItem[]): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        const invalidMaterials = materials.filter(m => {
            const qty = parseFloat(String(m.returnQty)) || 0;
            return qty <= 0;
        });

        if (invalidMaterials.length > 0) {
            errors.push('Enter valid qty');
            invalidMaterials.forEach(m => invalidMaterialNames.push(m.materialName));
        }

        // Validate return qty does not exceed stock qty
        const overStockMaterials = materials.filter(m => {
            const qty = parseFloat(String(m.returnQty)) || 0;
            return qty > (m.stockQty || 0);
        });

        if (overStockMaterials.length > 0) {
            errors.push('Return Qty cannot be greater than Stock Qty');
            overStockMaterials.forEach(m => {
                if (!invalidMaterialNames.includes(m.materialName)) {
                    invalidMaterialNames.push(m.materialName);
                }
            });
        }

        return {
            isValid: errors.length === 0,
            errors,
            invalidMaterialNames
        };
    }

    isMaterialDuplicate(materialName: string, grnNo: string, materials: MaterialReturnItem[]): boolean {
        const normalizedName = (materialName || '').trim().toLowerCase();
        const normalizedGrn = (grnNo || '').trim().toLowerCase();
        return materials.some(m =>
            (m.materialName || '').trim().toLowerCase() === normalizedName &&
            (m.grnNo || '').trim().toLowerCase() === normalizedGrn
        );
    }

    validateMaterialBeforeAdd(data: {
        materialName: string;
        grnNo: string;
        returnQty: number;
        stockQty: number;
        materials: MaterialReturnItem[];
    }): { isValid: boolean; error?: string; errorField?: string } {
        if (!data.materialName) {
            return { isValid: false, error: 'Select Item Name' };
        }

        if (!data.grnNo) {
            return { isValid: false, error: 'Select GRN No' };
        }

        const qty = data.returnQty || 0;
        if (qty <= 0) {
            return { isValid: false, error: 'Qty is required', errorField: 'qty' };
        }

        if (qty > (data.stockQty || 0)) {
            return { isValid: false, error: 'Return Qty cannot be greater than Stock Qty', errorField: 'qty' };
        }

        if (this.isMaterialDuplicate(data.materialName, data.grnNo, data.materials)) {
            return { isValid: false, error: `${data.materialName} with GRN ${data.grnNo} is already added in the table.` };
        }

        return { isValid: true };
    }

    blockNonNumeric(event: KeyboardEvent): void {
        const controlKeys = new Set([
            'Backspace', 'Tab', 'Enter', 'Escape',
            'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete'
        ]);
        if (controlKeys.has(event.key)) return;
        if (event.ctrlKey || event.metaKey) return;
        const isDigit = /^[0-9]$/.test(event.key);
        if (isDigit) return;
        const isDot = event.key === '.';
        if (isDot) {
            const input = event.target as HTMLInputElement;
            if (input && input.value.indexOf('.') === -1) return;
        }
        event.preventDefault();
    }
}
