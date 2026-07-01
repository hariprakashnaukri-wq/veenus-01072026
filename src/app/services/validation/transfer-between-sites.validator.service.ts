import { Injectable } from '@angular/core';
import { TransferBetweenSites, TransferMaterial } from '../../components/Materials/Entry-Part/transfer-between-sites/transfer-between-sites.interfaces';

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    invalidMaterialNames?: string[];
}

@Injectable({
    providedIn: 'root'
})
export class TransferBetweenSitesValidatorService {

    constructor() { }

    // Main form validation
    validateForm(transfer: TransferBetweenSites): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        // Check for pending material inputs (entered but not added to table)
        const hasPendingMaterialInputs = this.hasPendingMaterialInputs(transfer);
        if (hasPendingMaterialInputs) {
            errors.push('Please add the material details');
        }

        // Check if materials table is empty
        if (transfer.materials.length === 0) {
            errors.push('Save not done without material');
        }

        const materialValidation = this.validateMaterials(transfer.materials);
        if (!materialValidation.isValid) {
            errors.push(...materialValidation.errors);
            invalidMaterialNames.push(...materialValidation.invalidMaterialNames || []);
        }

        return {
            isValid: errors.length === 0,
            errors,
            invalidMaterialNames
        };
    }

    // Validate individual materials in the table
    // Validation: At least one row must have valid qty > 0
    validateMaterials(materials: TransferMaterial[]): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        // Check if at least one row has valid transfer qty > 0
        const hasAtLeastOneValidQty = materials.some((m: TransferMaterial) => {
            return m.qty && Number(m.qty) > 0;
        });

        if (!hasAtLeastOneValidQty) {
            errors.push('Qty cannot be zero');
            // Mark all zero qty rows as invalid for red border
            materials.forEach((m: TransferMaterial) => {
                if (!m.qty || Number(m.qty) <= 0) {
                    invalidMaterialNames.push(m.materialName);
                }
            });
        }

        // Check for Qty > StockQty (this is still a hard validation)
        const excessiveQtyMaterials = materials.filter(m =>
            (m.qty || 0) > (m.materialStockQty || 0) && (m.materialStockQty || 0) > 0
        );

        if (excessiveQtyMaterials.length > 0) {
            errors.push(`Qty cannot be greater than Stock Qty`);
            excessiveQtyMaterials.forEach(m => {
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

    // Check if material already exists in table
    isMaterialDuplicate(materialName: string, materials: TransferMaterial[]): boolean {
        const normalized = (materialName || '').trim().toLowerCase();
        return materials.some(m => (m.materialName || '').trim().toLowerCase() === normalized);
    }

    // Check for pending material inputs in the form fields
    hasPendingMaterialInputs(transfer: TransferBetweenSites): boolean {
        return !!(
            (transfer.materialName && transfer.materialName.trim() !== '') ||
            (transfer.materialStockQty && transfer.materialStockQty > 0) ||
            (transfer.materialQty && transfer.materialQty > 0)
        );
    }

    // Validate material before adding to table
    validateMaterialBeforeAdd(transfer: TransferBetweenSites): { isValid: boolean; error?: string; errorField?: string } {
        if (!transfer.materialName) {
            return { isValid: false, error: 'Select Material Name', errorField: 'materialName' };
        }

        if (!transfer.materialStockQty && transfer.materialStockQty !== 0) {
            return { isValid: false, error: 'Stock quantity is required', errorField: 'stockQty' };
        }

        // Qty validation - required and should not be zero
        if (transfer.materialQty === undefined || transfer.materialQty === null || transfer.materialQty === 0) {
            return { isValid: false, error: 'Qty is required', errorField: 'qty' };
        }

        if (transfer.materialQty <= 0) {
            return { isValid: false, error: 'Enter valid qty', errorField: 'qty' };
        }

        if ((transfer.materialQty || 0) > (transfer.materialStockQty || 0)) {
            return { isValid: false, error: 'Qty cannot be greater than Stock Qty', errorField: 'qty' };
        }

        if (this.isMaterialDuplicate(transfer.materialName, transfer.materials)) {
            const selectedLabel = (transfer.materialName || '').trim();
            return { isValid: false, error: `${selectedLabel} is already added in the table.` };
        }

        return { isValid: true };
    }

    // Numeric input validation helpers
    blockNonNumeric(event: KeyboardEvent): void {
        const controlKeys = new Set([
            'Backspace', 'Tab', 'Enter', 'Escape',
            'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete'
        ]);
        if (controlKeys.has(event.key)) return;
        if (event.ctrlKey || event.metaKey) return; // allow copy/paste/select all
        const isDigit = /^[0-9]$/.test(event.key);
        if (isDigit) return;
        const isDot = event.key === '.';
        if (isDot) {
            const input = event.target as HTMLInputElement;
            if (input && input.value.indexOf('.') === -1) return; // allow single dot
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

    // Project and Site validation whether user slected is available in db or not
    validateProjectAndSite(
        projectName: string,
        siteName: string,
        originalProjects: any[],
        originalSites: any[]
    ): { isValid: boolean; project?: any; site?: any; error?: string } {
        const normalizedProjectName = (projectName || '').trim().toLowerCase();
        const normalizedSiteName = (siteName || '').trim().toLowerCase();

        const selectedProject = originalProjects.find(p =>
            (p.projectName || '').trim().toLowerCase() === normalizedProjectName
        );
        const selectedSite = originalSites.find(s =>
            (s.siteName || '').trim().toLowerCase() === normalizedSiteName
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
