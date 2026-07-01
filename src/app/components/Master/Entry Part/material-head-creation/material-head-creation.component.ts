
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  Input,
  ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faHouseUser, faEdit, faTrash, faSave, faEraser } from '@fortawesome/free-solid-svg-icons';
import {
  MaterialHeadService,
  MaterialHeadResponse,
  MainCategoryResponse,
  MaterialHeadRequest,
  MainCategoryRequest,
} from './material-head-creation.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

interface MaterialHead {
  sno: number;
  id: number;
  materialHeadName: string;
  mainCategoryName: string;
  mainCategoryID: number;
  mainCategory?: string;
  isAsset?: boolean;
  active?: string;
}

interface MainCategory {
  sno: number;
  id: number;
  mainCategory: string;
  active?: string;
}

@Component({
  selector: 'app-material-head-creation',
  standalone: true,
  imports: [CommonModule, FormsModule, FormInputComponent, DataTableComponent, SmartContainerComponent, FontAwesomeModule, ClearConfirmModalComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './material-head-creation.component.html',
  styles: [
    `
     :host {
        display: block;
      }

      ::ng-deep app-data-table > div > div:first-child {
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
        align-items: flex-start !important;
      }

      ::ng-deep app-data-table > div > div:first-child > div:first-child {
        width: 100%;
        order: 1 !important;
      }

      ::ng-deep app-data-table > div > div:first-child > div:last-child {
        width: 100%;
        order: 2 !important;
        justify-content: flex-start !important;
      }

      ::ng-deep app-data-table > div > div:first-child > div:last-child > div {
        gap: 12px !important;
      }

      ::ng-deep app-data-table > div > div:first-child > div:last-child span {
        white-space: nowrap !important;
        min-width: fit-content !important;
      }

      ::ng-deep app-data-table > div > div:first-child > div:last-child input {
        max-width: 400px !important;
      }

    `,
  ],
})

export class MaterialHeadCreationComponent implements OnInit {
  @ViewChild('mainTable') mainTable!: DataTableComponent;
  @ViewChild('modalTable') modalTable!: DataTableComponent;
  @Input() isModal: boolean = false;
  @Input() isMobileList: boolean = false;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Material Head Creation',
    redirectURL: '',
    skipValidation: true,
    hideCTA: true,
    hideFormContainer: true, // NEW: Hide the form container wrapper
  };

  activeMobileTab: 'form' | 'list' = 'form';
  
  icons = {
    houseUser: faHouseUser,
    edit: faEdit,
    trash: faTrash,
    save: faSave,
    eraser: faEraser,
  };

  submitted = false;
  isLoading = false;
  isEditMode = false;
  editingId = 0;

  isMainCategoryModalOpen = false;

  formData = {
    materialHeadName: '',
    mainCategory: '',
    isTools: false,
    active: 'Y',
  };

  modalFormData = {
    materialHeadName: '',
    mainCategory: '',
    isTools: false,
    active: 'Y',
  };

  // Main Category Modal properties
  isEditingMainCategory = false;
  editingMainCategoryId = 0;
  mainCategories: MainCategory[] = [];
  showAlertModal: boolean = false;

  mainCategoryTableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'mainCategory', label: 'MAIN CATEGORY' },
    { key: 'active', label: 'ACTIVE' },
  ];

  mainCategoryOptions: SelectOption[] = [];

  tableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'materialHeadName', label: 'MATERIAL HEAD NAME', wrapText: true,align: 'center' },
    { key: 'mainCategoryName', label: 'MAIN CATEGORY NAME',align: 'center',wrapText: true},
    { key: 'active', label: 'ACTIVE', align: 'center' },
  ];

  materialHeads: MaterialHead[] = [];
  alertModalMessage: string = '';
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  modalValidationError: string = '';

  mainCategoryModalErrors: { [key: string]: string } = {};
  mainCategoryModalFieldErrors: { [key: string]: boolean } = {};
  mainCategoryModalErrorMessages: { [key: string]: string } = {};

  constructor(
    private materialHeadService: MaterialHeadService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit(): void {
    this.loadMainCategories();
    this.loadMaterialHeads();
  }

  loadMainCategories(): void {
    this.materialHeadService.getAllMainCategories().subscribe({
      next: (categories: MainCategoryResponse[]) => {
        this.mainCategoryOptions = categories.map((category) => ({
          value: category.id.toString(),
          label: category.categoryName,
        }));
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.showAlert('Failed to load main categories. Please try again.');
      },
    });
  }

  private validateForm(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let isValid = true;

    // Material Head Name validation
    if (!this.formData.materialHeadName || this.formData.materialHeadName.trim() === '') {
      this.fieldValidationErrors['materialHeadName'] = true;
      this.validationErrors['materialHeadName'] = 'Required';
      isValid = false;
    }

    // Main Category validation
    if (!this.formData.mainCategory || this.formData.mainCategory === '') {
      this.fieldValidationErrors['mainCategory'] = true;
      this.validationErrors['mainCategory'] = 'Required';
      isValid = false;
    }

    this.cdr.detectChanges();
    return isValid;
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  private validateModalForm(): boolean {
    // Reset
    this.mainCategoryModalFieldErrors = {};
    this.mainCategoryModalErrorMessages = {};

    let isValid = true;

    if (!this.modalFormData.mainCategory || this.modalFormData.mainCategory.trim() === '') {
      this.mainCategoryModalFieldErrors['mainCategory'] = true;
      this.mainCategoryModalErrorMessages['mainCategory'] = 'Required';
      isValid = false;
    }

    return isValid;
  }

  clearMainCategoryModalError(field: string): void {
    delete this.mainCategoryModalFieldErrors[field];
    delete this.mainCategoryModalErrorMessages[field];
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  loadMaterialHeads(): void {
    this.isLoading = true;
    this.materialHeadService.getAllMaterialHeads().subscribe({
      next: (response: MaterialHeadResponse[]) => {
        this.materialHeads = response.map((item, index) => ({
          sno: index + 1,
          id: item.id,
          materialHeadName: item.materialHeadName,
          mainCategoryName: item.mainCategoryName,
          mainCategoryID: item.mainCategoryID,
          isAsset: item.isAsset,
          active: item.active ? 'Active' : 'Inactive',
        }));
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  isFormValid(): boolean {
    return !!(this.formData.materialHeadName && this.formData.mainCategory);
  }

  clearModalError(): void {
    if (this.modalValidationError) {
      this.modalValidationError = '';
      this.cdr.detectChanges();
    }
  }

  onSubmit(): void {
    this.submitted = true;

    if (!this.validateForm()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const requestData: MaterialHeadRequest = {
      id: this.isEditMode ? this.editingId : 0,
      materialHeadName: this.formData.materialHeadName.trim(),
      mainCategoryID: parseInt(this.formData.mainCategory),
      isAsset: this.formData.isTools,
      active: this.formData.active === 'Y',
      mainCategoryName: this.getSelectedCategoryName(),
      createdDt: new Date().toISOString(),
      createdBy: 0,
    };

    this.isLoading = true;

    this.materialHeadService.addOrUpdateMaterialHead(requestData).subscribe({
      next: (response) => {
        // Check if response.success is false
        if (response.success === false) {
          const message = response?.result || response?.error?.message || 'An error occurred';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          this.isLoading = false;
          return;
        }
        // Use backend message directly
        const apiMessage = response?.message || 'Success!';
        // Reload table immediately after successful save
        this.loadMaterialHeads();

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            onCTA: () => {
              this.onClear();
            },
            autoHideDuration: 2000,
          });

          if (!this.isEditMode) this.onClear();
        });
        this.isLoading = false;
      },
      error: (err: any) => {
       const message = err?.error?.result || err?.error?.message || err?.message || 'An error occurred. Please try again.';
  this.isLoading = false;
  this.showAlert(message);
      },
    });
  }

  getSelectedCategoryName(): string {
    const selected = this.mainCategoryOptions.find(
      (opt) => opt.value === this.formData.mainCategory
    );
    return selected ? selected.label : '';
  }

  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.onClear();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  onClear(): void {
    this.formData = {
      materialHeadName: '',
      mainCategory: '',
      isTools: false,
      active: 'Y',
    };
    this.submitted = false;
    this.isEditMode = false;
    this.editingId = 0;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }

  onEdit(row: MaterialHead): void {
    this.isLoading = true;
    this.isEditMode = true;
    this.editingId = row.id;

    this.materialHeadService.getMaterialHeadById(row.id).subscribe({
      next: (response: MaterialHeadResponse) => {
        const matchingCategory = this.mainCategoryOptions.find(
          (opt) => opt.value === response.mainCategoryID?.toString()
        );

        this.ngZone.run(() => {
          this.formData.materialHeadName = response.materialHeadName?.trim() || '';
          this.formData.mainCategory = matchingCategory?.value || '';
          this.formData.isTools = !!response.isAsset;
          this.formData.active = response.active ? 'Y' : 'N';

          this.isLoading = false;
          this.cdr.detectChanges();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.isEditMode = false;
        this.editingId = 0;
      },
    });
  }

  onDelete(row: MaterialHead): void {
    // Set status to deleting IMMEDIATELY
    if (this.mainTable) {
      this.mainTable.deleteStatus = 'deleting';
      this.mainTable.deleteErrorMessage = '';
    }

    this.materialHeadService.deleteMaterialHead(row.id).subscribe({
      next: (response) => {
        if (response.success) {
          if (this.mainTable) {
            this.mainTable.deleteStatus = 'success';
          }
          this.onClear();
          // Refresh table after delay
          setTimeout(() => {
            this.loadMaterialHeads();
          }, 2500);
        } else {
          if (this.mainTable) {
            this.mainTable.deleteStatus = 'error';
            this.mainTable.deleteErrorMessage = response.message || 'Failed to delete material head.';
          }
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        if (this.mainTable) {
          this.mainTable.deleteStatus = 'error';
          this.mainTable.deleteErrorMessage = error?.error?.message || 'Failed to delete material head. Please try again.';
        }
        this.cdr.detectChanges();
      },
    });
  }

  loadMainCategoriesForTable(): void {
    this.materialHeadService.getAllMainCategoryMas().subscribe({
      next: (categories: MainCategoryResponse[]) => {
        this.mainCategories = categories.map((category, index) => ({
          sno: index + 1,
          id: category.id,
          mainCategory: category.categoryName,
          active: category.active?.toString() || 'Y',
        }));
        this.cdr.detectChanges();
      },
      error: (error) => { },
    });
  }

  onModalSubmit(): void {
    if (!this.validateModalForm()) {
      return;
    }
    const requestData: MainCategoryRequest = {
      id: this.isEditingMainCategory ? this.editingMainCategoryId : 0,
      categoryName: this.modalFormData.mainCategory.trim(),
       active: this.modalFormData.active,
      createdBy: 1,
      createdDt: new Date().toISOString(),
    };
    this.isLoading = true;
    this.materialHeadService.addOrUpdateMainCategory([requestData]).subscribe({
      next: (response) => {
        if (response.success === false) {
          const message = response?.result || response?.error?.message || 'An error occurred. Please try again.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          this.isLoading = false;
          return;
        }

        // Use backend message directly
        const apiMessage = response?.result || response?.message || 'Success!';

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            onCTA: () => { },
            autoHideDuration: 2000,
          });

          this.loadMainCategories();
          this.loadMainCategoriesForTable();
          this.clearModalForm();
        });
        this.isLoading = false;
      },
      error: (err: any) => {
        const message = err?.error?.result || err?.error?.message || err?.message || 'An error occurred. Please try again.';
  this.isLoading = false;
  this.showAlert(message);
      },
    });
  }

  openMainCategoryModal(): void {
    this.isMainCategoryModalOpen = true;
    this.loadMainCategoriesForTable();
    this.modalFormData.mainCategory = '';
    this.isEditingMainCategory = false;
    this.editingMainCategoryId = 0;
    this.cdr.detectChanges();

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = 'hidden';
    }
  }

  closeMainCategoryModal(): void {
    this.isMainCategoryModalOpen = false;
    this.modalFormData.mainCategory = '';
    this.isEditingMainCategory = false;
    this.editingMainCategoryId = 0;
    this.modalValidationError = '';

    // Reload main categories to reflect any changes made in the modal
    this.loadMainCategories();

    // Trigger GetMaterialHeadItem API
    this.materialHeadService.getMaterialHeadItem().subscribe({
      next: (response) => {
        this.cdr.detectChanges();
      },
      error: (error) => { },
    });

    this.cdr.detectChanges();

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }
  }

  showModalClearConfirm: boolean = false;

  onModalClearClick(): void {
    this.showModalClearConfirm = true;
  }

  onModalClearConfirmed(): void {
    this.showModalClearConfirm = false;
    this.clearModalForm();
  }

  onModalClearCancelled(): void {
    this.showModalClearConfirm = false;
  }

  clearModalForm(): void {
        this.modalFormData = {
        materialHeadName: '',
        mainCategory: '',
        isTools: false,
        active: 'Y',
    }
    this.modalFormData.mainCategory = '';
    this.mainCategoryModalFieldErrors = {};
    this.mainCategoryModalErrorMessages = {};
    this.isEditingMainCategory = false;
    this.editingMainCategoryId = 0;
    this.cdr.detectChanges();
  }

  onEditMainCategory(category: MainCategory): void {
    this.isLoading = true;

    this.materialHeadService.getMainCategoryById(category.id).subscribe({
      next: (response: MainCategoryResponse) => {
        this.isEditingMainCategory = true;
        this.editingMainCategoryId = category.id;

        // Clear any previous errors
        this.mainCategoryModalFieldErrors = {};
        this.mainCategoryModalErrorMessages = {};

        // Use setTimeout to defer assignment until next tick
        setTimeout(() => {
          this.modalFormData.mainCategory = response.categoryName;

          // Handle active status mapping
          const activeVal: any = response.active;
          this.modalFormData.active = (activeVal === 'Y' || activeVal === 'y' || activeVal === 'true' || activeVal === true || activeVal === 1) ? 'Y' : 'N';

          this.cdr.detectChanges();
        }, 10); // 10ms is enough

        this.isLoading = false;
      },
      error: (error) => {
        this.showAlert('Failed to load main category details.');
        this.isLoading = false;
      },
    });
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  onDeleteMainCategory(category: MainCategory): void {
    if (this.modalTable) {
      this.modalTable.deleteStatus = 'deleting';
      this.modalTable.deleteErrorMessage = '';
    }

    this.materialHeadService.deleteMainCategory(category.id).subscribe({
      next: (response) => {
        if (response.success) {
          if (this.modalTable) {
            this.modalTable.deleteStatus = 'success';
          }
          setTimeout(() => {
            this.loadMainCategories();
            this.loadMainCategoriesForTable();
          }, 2500);
        } else {
          if (this.modalTable) {
            this.modalTable.deleteStatus = 'error';
            this.modalTable.deleteErrorMessage = response.message || 'Failed to delete main category.';
          }
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        const errorMsg =
          error.error?.message ||
          error.message ||
          'Failed to delete main category. Please try again.';

        if (this.modalTable) {
          this.modalTable.deleteStatus = 'error';
          this.modalTable.deleteErrorMessage = errorMsg;
        }
        this.cdr.detectChanges();
      }
    });
  }

  toggleMainCategoryModalActive() {
    this.modalFormData.active = this.modalFormData.active === 'Y' ? 'N' : 'Y';
  }

  toggleActive(): void {
    this.formData.active = this.formData.active === 'Y' ? 'N' : 'Y';
  }

}
