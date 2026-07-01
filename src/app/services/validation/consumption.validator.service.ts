import { Injectable } from '@angular/core';
import { Consumption, ConsumptionMaterial } from '../../components/Materials/Entry-Part/consumption/consumption.interfaces';

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    invalidMaterialNames?: string[];
}

@Injectable({
    providedIn: 'root'
})
export class ConsumptionValidatorService {

    constructor() { }

    // Main form validation
    validateForm(consumption: Consumption): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        // Check for pending material inputs (entered but not added to table)
        const hasPendingMaterialInputs = this.hasPendingMaterialInputs(consumption);
        if (hasPendingMaterialInputs) {
            errors.push('Please add the material details');
        }

        // Check if materials table is empty
        if (consumption.materials.length === 0) {
            errors.push('Save not done without material');
        }

        const materialValidation = this.validateMaterials(consumption.materials);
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
    validateMaterials(materials: ConsumptionMaterial[]): ValidationResult {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        const invalidMaterials = materials.filter(m => {
            const qty = parseFloat(String(m.consumptionQty)) || 0;
            return qty <= 0;
        });

        if (invalidMaterials.length > 0) {
            errors.push(`Enter valid qty`);
            invalidMaterials.forEach(m => invalidMaterialNames.push(m.materialName));
        }

        return {
            isValid: invalidMaterials.length === 0,
            errors,
            invalidMaterialNames
        };
    }

    // Check if material already exists in table
    isMaterialDuplicate(materialName: string, materials: ConsumptionMaterial[]): boolean {
        const normalized = (materialName || '').trim().toLowerCase();
        return materials.some(m => (m.materialName || '').trim().toLowerCase() === normalized);
    }

    // Check for pending material inputs in the form fields
    hasPendingMaterialInputs(consumption: Consumption): boolean {
        const qty = parseFloat(String(consumption.consumptionQty)) || 0;
        return !!(
            (consumption.materialName && consumption.materialName.trim() !== '') ||
            (qty > 0)
        );
    }

    // Validate material before adding to table
    validateMaterialBeforeAdd(consumption: Consumption): { isValid: boolean; error?: string; errorField?: string } {
        if (!consumption.materialName) {
            return { isValid: false, error: 'Select Material Name' };
        }

        const qty = parseFloat(String(consumption.consumptionQty)) || 0;
        if (qty <= 0) {
            // Allow 0? usually no for consumption
            return { isValid: false, error: 'Qty is required', errorField: 'qty' };
        }

        if (this.isMaterialDuplicate(consumption.materialName, consumption.materials)) {
            const selectedLabel = (consumption.materialName || '').trim();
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

    // Project and Site validation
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
