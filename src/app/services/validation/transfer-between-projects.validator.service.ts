import { Injectable } from '@angular/core';
import { TransferMaterial } from '../../components/Materials/Entry-Part/transfer-between-projects/transfer-between-projects.interfaces';

export interface ValidationResult {
    isValid: boolean;
    error?: string;
    errorField?: string;
    errors?: string[];
    invalidMaterialNames?: string[];
}

@Injectable({
    providedIn: 'root'
})
export class TransferBetweenProjectsValidatorService {

    constructor() { }

    validateProjectAndSite(
        fromProjectName: string,
        toProjectName: string,
        fromSiteName: string,
        originalFromProjects: any[],
        originalToProjects: any[],
        originalSites: any[]
    ): { isValid: boolean; error?: string; project?: any; toProject?: any; site?: any } {

        if (!fromProjectName) {
            return { isValid: false, error: 'From Project is required' };
        }
        if (!toProjectName) {
            return { isValid: false, error: 'To Project is required' };
        }
        if (!fromSiteName) {
            return { isValid: false, error: 'From Site is required' };
        }

        const fromProject = originalFromProjects.find(p => p.projectName === fromProjectName);
        if (!fromProject) {
            return { isValid: false, error: 'Invalid From Project selected' };
        }

        const toProject = originalToProjects.find(p => p.projectName === toProjectName);
        if (!toProject) {
            return { isValid: false, error: 'Invalid To Project selected' };
        }

        const site = originalSites.find(s => s.siteName === fromSiteName);
        if (!site) {
            return { isValid: false, error: 'Invalid From Site selected' };
        }

        if (fromProject.id === toProject.id) {
        }

        return { isValid: true, project: fromProject, toProject: toProject, site: site };
    }

    isMaterialDuplicate(materialName: string, materials: TransferMaterial[]): boolean {
        return materials.some(m => m.materialName.toLowerCase() === materialName.toLowerCase());
    }

    validateMaterialBeforeAdd(data: any): ValidationResult {
        const { materialName, materialStockQty, materialQty, materials } = data;

        if (!materialName) {
            return { isValid: false, error: 'Material name is required', errorField: 'materialName' };
        }

        if (this.isMaterialDuplicate(data.materialName, data.materials)) {
            return { isValid: false, error: 'Material Already Exists', errorField: 'materialName' };
        }

        //   if (materialQty <= 0) {
        //       return { isValid: false, error: 'Enter valid qty', errorField: 'qty' };
        //   }

        //   if (materialQty > materialStockQty) {
        //       return { isValid: false, error: 'Qty cannot be greater than Stock Qty', errorField: 'qty' };
        //   }

        return { isValid: true };
    }

    validateForm(data: any): { isValid: boolean; errors: string[]; invalidMaterialNames: string[] } {
        const errors: string[] = [];
        const invalidMaterialNames: string[] = [];

        if (!data.materials || data.materials.length === 0) {
            errors.push('Please add the material details');
            return { isValid: false, errors, invalidMaterialNames };
        }

        // Check if at least one row has valid transfer qty > 0
        const hasAtLeastOneValidQty = data.materials.some((m: TransferMaterial) => {
            return m.qty && Number(m.qty) > 0;
        });

        if (!hasAtLeastOneValidQty) {
            errors.push('Enter valid Transfer qty');
            // Mark all zero qty rows as invalid for red border
            data.materials.forEach((m: TransferMaterial) => {
                if (!m.qty || Number(m.qty) <= 0) {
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

    // Helper for input sanitization
    blockNonNumeric(event: KeyboardEvent): void {
        const allowedKeys = [
            'Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete', 'Enter', '.'
        ];
        if (allowedKeys.indexOf(event.key) !== -1) {
            return;
        }
        // Allow numbers
        if (!/^[0-9]$/.test(event.key)) {
            event.preventDefault();
        }
    }

    sanitizeDecimalInput(event: Event): string {
        const input = event.target as HTMLInputElement;
        let val = input.value.replace(/[^0-9.]/g, '');
        const parts = val.split('.');
        if (parts.length > 2) {
            val = parts[0] + '.' + parts.slice(1).join('');
        }
        if (val !== input.value) {
            input.value = val;
        }
        return val;
    }
}
