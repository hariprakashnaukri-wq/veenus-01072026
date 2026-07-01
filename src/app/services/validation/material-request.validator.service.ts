import { Injectable } from '@angular/core';
import { MaterialRequest, MaterialRequestItem } from '../../components/Materials/Entry-Part/material-request/material-request.interfaces';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  invalidMaterialNames?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class MaterialRequestValidatorService {

  constructor() { }

  // Main form validation
  validateForm(materialRequest: MaterialRequest): ValidationResult {
    const errors: string[] = [];
    const invalidMaterialNames: string[] = [];

    console.log(" materialRequest :",materialRequest);

    // Check for pending material inputs (entered but not added to table)
    const hasPendingMaterialInputs = this.hasPendingMaterialInputs(materialRequest);
    if (hasPendingMaterialInputs) {
      errors.push('Please add the material details');
    }

    // Check if materials table is empty
    if (materialRequest.materials.length === 0) {
      errors.push('Save not done without material');
    }

    const materialValidation = this.validateMaterials(materialRequest.materials);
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
  validateMaterials(materials: MaterialRequestItem[]): ValidationResult {
    const errors: string[] = [];
    const invalidMaterialNames: string[] = [];

    const invalidMaterials = materials.filter(m =>
      !m.qty || m.qty <= 0
    );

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
  isMaterialDuplicate(materialName: string, materials: MaterialRequestItem[]): boolean {
    const normalized = (materialName || '').trim().toLowerCase();
    return materials.some(m => (m.materialName || '').trim().toLowerCase() === normalized);
  }

  // Check for pending material inputs in the form fields
  hasPendingMaterialInputs(materialRequest: MaterialRequest): boolean {
    return !!(
      (materialRequest.materialName && materialRequest.materialName.trim() !== '') ||
      (materialRequest.qty && materialRequest.qty > 0)
    );
  }

  // Validate material before adding to table
  validateMaterialBeforeAdd(materialRequest: MaterialRequest): { isValid: boolean; error?: string } {
    if (!materialRequest.materialName) {
      return { isValid: false, error: 'Select Material Name' };
    }

    if (!materialRequest.qty && materialRequest.qty !== 0) {
      return { isValid: false, error: 'Quantity is required' };
    }

    if (this.isMaterialDuplicate(materialRequest.materialName, materialRequest.materials)) {
      const selectedLabel = (materialRequest.materialName || '').trim();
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

  // Project and Site validation whether user selected is available in db or not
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


  // Add this method to MaterialRequestValidatorService

validateMaterialTransfer(materialTransfer: any): ValidationResult {
  const errors: string[] = [];
  const invalidMaterialNames: string[] = [];

  console.log("materialTransfer:", materialTransfer);

  // Check if materials table is empty
  if (!materialTransfer.materials || materialTransfer.materials.length === 0) {
    errors.push('Save not done without material');
    return { isValid: false, errors, invalidMaterialNames };
  }

  // ✅ Check for transferQty instead of qty
  const invalidMaterials = materialTransfer.materials.filter((m: any) =>
    !m.transferQty || m.transferQty <= 0
  );

  if (invalidMaterials.length > 0) {
    errors.push('Enter valid transfer qty');
    invalidMaterials.forEach((m: any) => invalidMaterialNames.push(m.materialName));
  }

  // Check if transferQty exceeds stockQty
  const qtyExceedingStock = materialTransfer.materials.filter((m: any) =>
    (m.transferQty ?? 0) > (m.stockQty ?? 0)
  );

  if (qtyExceedingStock.length > 0) {
    errors.push('Some materials have transfer quantity exceeding stock quantity');
    qtyExceedingStock.forEach((m: any) => invalidMaterialNames.push(m.materialName));
  }

  return {
    isValid: errors.length === 0,
    errors,
    invalidMaterialNames
  };
}
}
