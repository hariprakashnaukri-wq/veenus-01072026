import { Injectable } from '@angular/core';
import { AdjustmentMaterial } from '../../components/Materials/Entry-Part/material-transfer-adjustment/material-transfer-adjustment.interfaces';

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    invalidMaterialNames?: string[];
}

@Injectable({
    providedIn: 'root',
})
export class MaterialTransferAdjustmentValidatorService {
    constructor() {}

    validateForm(data: any): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        const hasPending = this.hasPendingMaterialInputs(data);
        if (hasPending) {
            errors.push('Please add the material details');
        }

        if (data.materials.length === 0) {
            errors.push('Save not done without material');
        }

        const materialValidation = this.validateMaterials(data.materials);
        if (!materialValidation.isValid) {
            errors.push(...materialValidation.errors);
            invalidMaterialNames.push(...(materialValidation.invalidMaterialNames || []));
        }

        return {
            isValid: errors.length === 0,
            errors,
            invalidMaterialNames,
        };
    }

    validateMaterials(materials: AdjustmentMaterial[]): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        const hasAtLeastOneValidQty = materials.some(
            (m) => m.qty && Number(m.qty) > 0
        );

        if (!hasAtLeastOneValidQty) {
            errors.push('Qty cannot be zero');
            materials.forEach((m) => {
                if (!m.qty || Number(m.qty) <= 0) {
                    invalidMaterialNames.push(m.fromMaterialName);
                }
            });
        }

        const excessiveQtyMaterials = materials.filter(
            (m) => (m.qty || 0) > (m.stockQty || 0) && (m.stockQty || 0) > 0
        );

        if (excessiveQtyMaterials.length > 0) {
            errors.push('Qty cannot be greater than Stock Qty');
            excessiveQtyMaterials.forEach((m) => {
                if (!invalidMaterialNames.includes(m.fromMaterialName)) {
                    invalidMaterialNames.push(m.fromMaterialName);
                }
            });
        }

        return {
            isValid: errors.length === 0,
            errors,
            invalidMaterialNames,
        };
    }

    isMaterialDuplicate(fromMaterialName: string, materials: AdjustmentMaterial[]): boolean {
        const normalized = (fromMaterialName || '').trim().toLowerCase();
        return materials.some(
            (m) => (m.fromMaterialName || '').trim().toLowerCase() === normalized
        );
    }

    hasPendingMaterialInputs(data: any): boolean {
        return !!(
            (data.fromMaterialName && data.fromMaterialName.trim() !== '') ||
            (data.materialStockQty && data.materialStockQty > 0) ||
            (data.materialQty && data.materialQty > 0)
        );
    }

    validateMaterialBeforeAdd(data: any): {
        isValid: boolean;
        error?: string;
        errorField?: string;
    } {
        if (!data.fromMaterialName) {
            return { isValid: false, error: 'Select From Item Name', errorField: 'fromMaterialName' };
        }

        if (!data.toMaterialName) {
            return { isValid: false, error: 'Select To Item Name', errorField: 'toMaterialName' };
        }

        if (data.materialQty === undefined || data.materialQty === null || data.materialQty === 0) {
            return { isValid: false, error: 'Qty is required', errorField: 'qty' };
        }

        if (data.materialQty <= 0) {
            return { isValid: false, error: 'Enter valid qty', errorField: 'qty' };
        }

        if ((data.materialQty || 0) > (data.materialStockQty || 0) && (data.materialStockQty || 0) > 0) {
            return { isValid: false, error: 'Qty cannot be greater than Stock Qty', errorField: 'qty' };
        }

        if (this.isMaterialDuplicate(data.fromMaterialName, data.materials)) {
            return {
                isValid: false,
                error: `${(data.fromMaterialName || '').trim()} is already added in the table.`,
            };
        }

        return { isValid: true };
    }

    blockNonNumeric(event: KeyboardEvent): void {
        const controlKeys = new Set([
            'Backspace', 'Tab', 'Enter', 'Escape',
            'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete',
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

    sanitizeDecimalInput(event: Event): string {
        const input = event.target as HTMLInputElement;
        if (!input) return '';

        let value = input.value || '';
        value = value.replace(/[^0-9.]/g, '');
        const parts = value.split('.');
        if (parts.length > 2) {
            value = parts[0] + '.' + parts.slice(1).join('');
        }

        if (input.value !== value) {
            input.value = value;
        }

        return value;
    }

    validateProjectAndSite(
        projectName: string,
        siteName: string,
        originalProjects: any[],
        originalSites: any[]
    ): { isValid: boolean; project?: any; site?: any; error?: string } {
        const normalizedProjectName = (projectName || '').trim().toLowerCase();
        const normalizedSiteName = (siteName || '').trim().toLowerCase();

        const selectedProject = originalProjects.find(
            (p) => (p.projectName || '').trim().toLowerCase() === normalizedProjectName
        );
        const selectedSite = originalSites.find(
            (s) => (s.siteName || '').trim().toLowerCase() === normalizedSiteName
        );

        if (!selectedProject) {
            return { isValid: false, error: 'Validation failed. Invalid Project selected' };
        }
        if (!selectedSite) {
            return { isValid: false, error: 'Validation failed. Invalid Site selected' };
        }

        return { isValid: true, project: selectedProject, site: selectedSite };
    }
}
