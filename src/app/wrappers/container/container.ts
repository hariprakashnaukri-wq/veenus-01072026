import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { FormGroup } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { HttpClient } from '@angular/common/http';

import { SuccessModalService } from '../../shared/form/modal/success-modal/SucessModalService';
import { BaseValidationService } from '../../services/validation/base-validation.service';
import { IconService } from '../../services/ui/icons/IconService.service';
import { environment } from '../../../environment/environment';

import { MenuStateService } from '../../services/api/common/interceptor.service';

export type ContainerWidth = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface SmartContainerConfig {
  breadcrumbPrefix: string;
  breadcrumbSuffix: string;
  redirectURL: string;
  rightButtonText?: string;
  listRoute?: string;
  successTitle?: string;
  successMessage?: string;
  updateSuccessTitle?: string;
  updateSuccessMessage?: string;
  isListScreen?: boolean;
  hideCTA?: boolean;
  showRightButton?: boolean;
  alwaysShowClear?: boolean;
  skipValidation?: boolean;
  hideFormContainer?: boolean;
  width?: ContainerWidth;
}

@Component({
  selector: 'app-smart-container',
  templateUrl: './container.html',
  imports: [CommonModule],
  standalone: true,
})
export class SmartContainerComponent {
  @Input() config!: SmartContainerConfig;
  @Input() form!: FormGroup;
  @Input() validationConfig: any;
  @Input() isEditMode: boolean = false;
  @Input() isPendingMode: boolean = false;

  @Output() onSave = new EventEmitter<any>();
  @Output() onCancel = new EventEmitter<void>();
  @Output() onClear = new EventEmitter<void>();

  // Validation state
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Module resolution
  private resolvedModuleNames: Map<string, string> = new Map(); // pathname → moduleName

  // Alert state
  alertModalMessage: string = '';
  showAlertModal: boolean = false;

  // Width configuration
  private widthClasses: Record<ContainerWidth, string> = {
    sm: 'max-w-3xl',
    md: 'max-w-7xl',
    lg: 'max-w-[1600px]',
    xl: 'max-w-[1920px]',
    full: 'max-w-full'
  };

  rightButtonIconMap: Record<string, string> = {
    'View List': 'fa-list',
    List: 'fa-list',
    'Add New': 'fa-plus',
    Create: 'fa-plus-circle',
    Back: 'fa-arrow-left',
    Home: 'fa-house-user',
  };

  constructor(
    private router: Router,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private iconService: IconService,
    private menuService: MenuStateService
  ) {
    this.resolveModuleNames();
  }


  private async resolveModuleNames(): Promise<void> {
    try {
      await this.menuService.waitForMenuData();

      const menuResponse = this.menuService.getMenuData();
      const modules = menuResponse?.data || [];

      if (modules.length === 0) {
        console.warn('⚠️ No modules found in MenuStateService');
        return;
      }

      const pathToModule = new Map<string, string>();

      for (const module of modules) {
        const moduleName = module.moduleName;

        for (const subModule of module.subModules || []) {
          for (const menuType of subModule.menuTypes || []) {
            for (const menu of menuType.menus || []) {
              if (menu.pathname &&
                menu.pathname !== '-' &&
                menu.pathname.trim() !== '') {

                const cleanPath = menu.pathname.trim().toLowerCase().replace(/^\/+/, '');
                pathToModule.set(cleanPath, moduleName);
              }
            }
          }
        }
      }

      this.resolvedModuleNames = pathToModule;
      this.cdr.detectChanges();

      console.log(`✅ Resolved ${pathToModule.size} paths to modules from MenuStateService`);

    } catch (err) {
      console.error('❌ Failed to resolve module names from MenuStateService', err);
    }
  }



  getModuleDisplayName(): string {
    const currentUrl = this.router.url
      .split('?')[0]
      .replace(/^\/+/, '')
      .toLowerCase();

    const resolvedModule = this.resolvedModuleNames.get(currentUrl);

    if (resolvedModule) {
      return resolvedModule;
    }

    // Normalize URL: remove hyphens AND spaces for fuzzy matching
    const normalizedUrl = currentUrl.replace(/[-\s]/g, '');

    const prefix = this.config?.breadcrumbPrefix?.trim();
    if (prefix) {
      const liveMenuData = this.menuService.getMenuData();
      const matched = liveMenuData?.data?.find(
        (m: any) => m.moduleName.toLowerCase() === prefix.toLowerCase()
      );
      if (matched) {
        return matched.moduleName;
      }
    }

    if (
      currentUrl.includes('report') ||
      this.config?.breadcrumbSuffix?.toLowerCase().includes('report')
    ) {
      const reportParents = [
        'Materials',
        'Admin',
        'Project Planning',
        'Daily Entries',
        'Accounts',
        'Reports',
      ];

      for (const parent of reportParents) {
        // Normalize parent name the same way: remove hyphens and spaces
        const parentKey = parent.toLowerCase().replace(/[-\s]/g, '');
        if (normalizedUrl.includes(parentKey)) {
          return parent;
        }
      }
    }

    // Try to match any module name against the normalized URL
    const liveMenuData = this.menuService.getMenuData();
    if (liveMenuData?.data?.length) {
      for (const mod of liveMenuData.data) {
        const normalizedModuleName = mod.moduleName.toLowerCase().replace(/[-\s]/g, '');
        if (normalizedUrl.includes(normalizedModuleName)) {
          return mod.moduleName;
        }
      }
    }

    return prefix || 'Dashboard';
  }

  getModuleIcon(): string {
    const moduleName = this.getModuleDisplayName();
    return this.iconService.getModuleIcon(moduleName);
  }

  getContainerWidthClass(): string {
    const width = this.config?.width || 'md';
    return this.widthClasses[width];
  }

  getRightButtonIcon(): string | null {
    if (!this.config?.rightButtonText) return null;
    return this.rightButtonIconMap[this.config.rightButtonText] || null;
  }

  // ==================== Form Handling Methods ====================

  validateForm(): boolean {
    if (this.config?.skipValidation) {
      return true;
    }

    if (!this.validationConfig || !this.form) {
      return this.form ? this.form.valid : true;
    }

    const validation = BaseValidationService.validateForm(this.form, this.validationConfig);

    if (!validation.isValid) {
      this.validationErrors = validation.errors;
      this.fieldValidationErrors = validation.flags;

      BaseValidationService.autoClearErrors(
        this.validationErrors,
        this.fieldValidationErrors,
        5000,
        () => this.cdr.detectChanges()
      );

      this.cdr.detectChanges();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
    return true;
  }

  handleSave(): void {
    if (this.config?.skipValidation) {
      this.onSave.emit(this.form?.value || {});
      return;
    }

    if (!this.validateForm()) {
      return;
    }

    this.onSave.emit(this.form.value);
  }

  showSuccess(isUpdate: boolean = false, customTitle?: string): void {
    const title = customTitle || (isUpdate
      ? this.config.updateSuccessTitle || 'Updated Successfully!'
      : this.config.successTitle || 'Created Successfully!');

    const message = isUpdate
      ? this.config.updateSuccessMessage || 'Your changes have been saved.'
      : this.config.successMessage || 'Your data has been saved successfully.';

    this.successModalService.show({
      title,
      message,
      ctaText: `Go to ${this.config.breadcrumbSuffix} List`,
      onCTA: () => this.router.navigate([this.config.listRoute]),
      autoHideDuration: 2000,
      autoRedirectUrl: this.config.listRoute,
    });
  }

  handleRedirect(): void {
    if (this.config?.redirectURL) {
      this.router.navigate([this.config.redirectURL]);
    } else if (this.config?.listRoute) {
      // Fallback to listRoute if redirectURL is not provided
      this.router.navigate([this.config.listRoute]);
    } else {
      console.warn('No redirectURL or listRoute configured in SmartContainerConfig');
    }
  }

  handleBackendError(err: any, customMessages?: { [key: string]: string }): void {
    const backendMessage = err?.error?.value?.message?.toLowerCase() ||
      err?.error?.message?.toLowerCase() || '';

    let message = 'Something went wrong';

    if (customMessages) {
      for (const [key, value] of Object.entries(customMessages)) {
        if (backendMessage.includes(key.toLowerCase())) {
          message = value;
          break;
        }
      }
    }

    if (message === 'Something went wrong') {
      message = err?.error?.value?.message || err?.error?.message || message;
    }

    this.showError(message);
  }

  showError(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  handleCancel(): void {
    if (this.config?.alwaysShowClear) {
      this.handleClear();
    } else if (this.isEditMode || this.isPendingMode) {
      this.onCancel.emit();
    } else {
      this.handleClear();
    }
  }

  handleClear(): void {
    this.clearAllErrors();
    this.onClear.emit();
  }

  clearFieldError(fieldName: string): void {
    delete this.validationErrors[fieldName];
    delete this.fieldValidationErrors[fieldName];
    this.cdr.detectChanges();
  }

  clearAllErrors(): void {
    this.validationErrors = {};
    this.fieldValidationErrors = {};
    this.cdr.detectChanges();
  }

  dismissAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
