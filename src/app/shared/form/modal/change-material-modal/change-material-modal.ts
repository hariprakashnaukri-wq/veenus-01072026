import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormInputComponent } from '../../form-input/form-input';


@Component({
  selector: 'app-change-material-modal',
  standalone: true,
  imports: [CommonModule ,FormsModule, FormInputComponent],
  templateUrl: './change-material-modal.html',
})
export class ChangeMaterialModalComponent implements OnChanges, OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() currentMaterialName: string = '';
  @Input() materialRequestService: any;
  @Input() isAsset: boolean = false;

  @Output() onClose = new EventEmitter<void>();
  @Output() onUpdate = new EventEmitter<{
    oldMaterialName: string;
    newMaterialId: number;
    newMaterialName: string;
  }>();

  // UI State
  materialName: string = '';
  selectedMaterialId: number | null = null; // Stores only the ID for the dropdown

  // This stores the FULL material object just like the original
  selectedNewMaterial: { materialId: number; materialName: string } | null = null;

  // Options for the dropdown (FormInputComponent format)
  materialOptions: Array<{
    value: number;
    label: string;
    disabled?: boolean;
  }> = [];

  // Original internal material data (keeping both ID and name)
  private materialDataMap: Map<number, { materialId: number; materialName: string }> = new Map();

  materialsLoading: boolean = false;
  fieldValidationErrors: any = {};
  validationErrors: any = {};

  private hasLoadedOnce = false;

  constructor(public cdr: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      // Modal just opened - reset everything
      this.materialName = this.currentMaterialName || '';
      this.selectedMaterialId = null;
      this.selectedNewMaterial = null;
      this.fieldValidationErrors = {};
      this.validationErrors = {};

      // Only fetch if we don't have data yet (reset if isAsset changed)
      if (!this.hasLoadedOnce && !this.materialsLoading) {
        this.fetchAllMaterials();
        this.hasLoadedOnce = true;
      }

      this.cdr.detectChanges();
    }
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }

  fetchAllMaterials(): void {
    if (!this.materialRequestService) {
      console.error('materialRequestService is not provided');
      return;
    }

    if (this.materialsLoading) return;

    this.materialsLoading = true;
    this.cdr.detectChanges();

    const materialsObservable = this.materialRequestService.getMaterialsByRequestType
      ? this.materialRequestService.getMaterialsByRequestType(this.isAsset)
      : this.materialRequestService.getAllMaterials();

    materialsObservable.subscribe({
      next: (response: any) => {
        if (response.success && Array.isArray(response.result) && response.result.length > 0) {
          // Clear the map
          this.materialDataMap.clear();

          // Transform to dropdown options AND store full data in map
          this.materialOptions = response.result.map((material: any) => {
            const materialId = material.id || material.materialID || material.materialId || 0;
            const materialName = material.materialName || material.name || 'Unknown';

            // Store full material data in map (EXACTLY like original)
            this.materialDataMap.set(materialId, {
              materialId: materialId,
              materialName: materialName,
            });

            // Return dropdown option format
            return {
              value: materialId,
              label: materialName,
              disabled: false,
            };
          });

          console.log('Materials loaded:', this.materialOptions.length);
        } else {
          console.warn('No materials returned or invalid response', response);
          this.materialOptions = [];
          this.materialDataMap.clear();
        }

        this.materialsLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Error fetching materials:', error);
        this.materialsLoading = false;
        this.materialOptions = [];
        this.materialDataMap.clear();
        this.cdr.detectChanges();
      },
    });
  }

  onMaterialChange(materialId: any): void {
    // When dropdown value changes, update the full object (EXACTLY like original)
    if (materialId && this.materialDataMap.has(materialId)) {
      this.selectedNewMaterial = this.materialDataMap.get(materialId)!;
      this.selectedMaterialId = materialId;
    } else {
      this.selectedNewMaterial = null;
      this.selectedMaterialId = null;
    }

    // Clear validation errors
    this.clearFieldError('changedTo');
    this.cdr.detectChanges();
  }

  clearFieldError(field: string): void {
    delete this.fieldValidationErrors[field];
    delete this.validationErrors[field];
  }

  handleUpdate(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    // Validate - EXACTLY like original
    if (!this.selectedNewMaterial) {
      this.fieldValidationErrors['changedTo'] = true;
      this.validationErrors['changedTo'] = 'Please select a new material';
      this.cdr.detectChanges();
      return;
    }

    // Additional validation check
    if (!this.selectedNewMaterial.materialId || !this.selectedNewMaterial.materialName) {
      this.fieldValidationErrors['changedTo'] = true;
      this.validationErrors['changedTo'] = 'Invalid material selection';
      this.cdr.detectChanges();
      return;
    }

    // Emit EXACTLY like original - using the full object properties
    this.onUpdate.emit({
      oldMaterialName: this.materialName,
      newMaterialId: this.selectedNewMaterial.materialId,
      newMaterialName: this.selectedNewMaterial.materialName,
    });

    this.handleClose();
  }

  handleClose(): void {
    this.onClose.emit();
  }
}
