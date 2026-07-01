import { Injectable } from '@angular/core';
import { QtyRateFixingFormState, QtyRateFixingMaterial } from '../../components/Materials/Entry-Part/qty-rate-fixing/qty-rate-fixing.interfaces';


export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  invalidMaterialNames?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class QtyRateFixingValidatorService {
  constructor() { }

  // Main form validation
  validateForm(form: QtyRateFixingFormState): ValidationResult {
    const errors: string[] = [];
    const invalidMaterialNames: string[] = [];

    // Basic required fields validation
    if (!form.date) errors.push('Date is required');

    const hasPendingMaterialInputs = this.hasPendingMaterialInputs(form);
    if (hasPendingMaterialInputs) {
      if (form.isEditMode) {
        errors.push('update cannot be done without Material');
      } else {
        errors.push('Material details are entered but not added to the list');
      }
    }

    if (form.materials.length === 0) {
      if (form.isEditMode) {
        errors.push('Update not done without material');
      } else {
        errors.push('Save not done without material');
      }
    }
    const materialValidation = this.validateMaterials(form.materials);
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
  validateMaterials(materials: QtyRateFixingMaterial[]): ValidationResult {
    const errors: string[] = [];
    const invalidMaterialNames: string[] = [];

    const invalidMaterials = materials.filter(m =>
      !m.estimatedQty || m.estimatedQty <= 0
    );

    if (invalidMaterials.length > 0) {
      const materialNames = invalidMaterials.map(m => m.materialName).join(', ');
      errors.push(`Enter valid estimated qty`);
      invalidMaterials.forEach(m => invalidMaterialNames.push(m.materialName));
    }

    return {
      isValid: invalidMaterials.length === 0,
      errors,
      invalidMaterialNames
    };
  }

  // Check if material already exists in table
  isMaterialDuplicate(materialName: string, materials: QtyRateFixingMaterial[]): boolean {
    const normalized = (materialName || '').trim().toLowerCase();
    return materials.some(m => (m.materialName || '').trim().toLowerCase() === normalized);
  }

  // Check for pending material inputs in the form fields
  hasPendingMaterialInputs(form: QtyRateFixingFormState): boolean {
    return !!(
      (form.materialName && form.materialName.trim() !== '') ||
      (form.estimatedQty && form.estimatedQty > 0) ||
      (form.rateQty && form.rateQty > 0)
    );
  }

  // Validate material before adding to table
  validateMaterialBeforeAdd(form: QtyRateFixingFormState): { isValid: boolean; error?: string } {
    if (!form.materialName) {
      return { isValid: false, error: 'Select Material Name' };
    }

    if (!form.estimatedQty && form.estimatedQty !== 0) {
      return { isValid: false, error: 'estimated quantity is required.' };
    }

    if (this.isMaterialDuplicate(form.materialName, form.materials)) {
      const selectedLabel = (form.materialName || '').trim();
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

