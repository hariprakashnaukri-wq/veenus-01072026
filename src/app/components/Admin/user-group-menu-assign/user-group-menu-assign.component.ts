import { Component, OnInit, ChangeDetectorRef, NgZone, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormInputComponent } from '../../../shared/form/form-input/form-input';
import { UserGroupMenuAssignService, UserGroup, MenuRight, SaveUserGroupMenuRightsDto } from './user-group-menu-assign.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-user-group-menu-assign',
  standalone: true,
  imports: [CommonModule, FormsModule, FormInputComponent, SmartContainerComponent, ClearConfirmModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './user-group-menu-assign.component.html',
  styleUrl: './user-group-menu-assign.component.css'
})

export class UserGroupMenuAssignComponent implements OnInit {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'User Group Menu Assign',
    redirectURL: '/dashboard',
    listRoute: '/dashboard',
    showRightButton: false,
    skipValidation: true,
    hideCTA: true,
  };

  // Data
  userGroups: UserGroup[] = [];
  menuRights: MenuRight[] = [];
  filteredMenuRights: MenuRight[] = [];
  paginatedMenuRights: MenuRight[] = [];

  // Form State
  selectedUserGroupId: number | null = null;
  selectedUserGroupName: string = '';

  // Search & Pagination
  searchTerm: string = '';
  entriesPerPage: number = 10;
  currentPage: number = 1;

  // UI State
  loading: boolean = false;
  userGroupsLoading: boolean = false;

  // Alert
  alertMessage: string = '';
  alertType: 'success' | 'danger' | '' = '';

  // Alert Modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Validation
  formValidated: boolean = false;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Options for dropdown
  userGroupOptions: { value: string; label: string }[] = [];

  constructor(
    private userGroupMenuService: UserGroupMenuAssignService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService
  ) {}

  ngOnInit(): void {
    this.fetchUserGroups();
  }

  fetchUserGroups(): void {
    this.userGroupsLoading = true;

    this.userGroupMenuService.getUserGroups().subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success && response.result) {
            this.userGroups = response.result;
            this.userGroupOptions = this.userGroups.map(group => ({
              value: group.id.toString(),
              label: group.userGroupName.trim()
            }));
          }
          this.userGroupsLoading = false;
          this.cdr.detectChanges();
        });
      },
      error: (error) => {
        console.error('Error fetching user groups:', error);
        this.showAlert('Failed to load user groups. Please try again.', 'danger');
        this.userGroupsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onUserGroupChange(value: string): void {
    this.selectedUserGroupName = value;

    // Clear validation error when user selects a group
    this.clearFieldError('selectedUserGroup');

    if (!value) {
      this.selectedUserGroupId = null;
      this.menuRights = [];
      return;
    }


    let selectedGroup = this.userGroups.find(group =>
      group.userGroupName.trim() === value.trim()
    );

    if (!selectedGroup) {
      const numValue = parseInt(value);
      if (!isNaN(numValue)) {
        selectedGroup = this.userGroups.find(group => group.id === numValue);
      }
    }

    if (selectedGroup) {
      this.selectedUserGroupId = selectedGroup.id;
      this.loadMenuRights();
    } else {
      this.selectedUserGroupId = null;
    }

    this.cdr.detectChanges();
  }

  loadMenuRights(): void {
    if (!this.selectedUserGroupId) {
      this.showAlert('Please select a user group first.', 'danger');
      return;
    }
    this.loading = true;
    this.userGroupMenuService.loadUserGroupMenuRights(this.selectedUserGroupId).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success && response.result && Array.isArray(response.result)) {
            this.menuRights = response.result.map((item) => ({
              id: item.id,
              menuId: item.id,
              moduleName: (item.ModuleName || '').trim(),
              subModuleName: (item.SubModuleName || '').trim(),
              menuName: (item.MenuName || '').trim(),
              selected: item.Ctrl_rights || false,
            } as MenuRight));
          } else {
            this.menuRights = [];
          }
          this.filteredMenuRights = [...this.menuRights];
          this.updatePagination();
          this.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (error) => {
        console.error('Error fetching menu rights:', error);
        this.showAlert('Failed to load menu rights. Please try again.', 'danger');
        this.menuRights = [];
        this.filteredMenuRights = [];
        this.paginatedMenuRights = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

saveMenuRights(): void {
  this.formValidated = true;
  this.cdr.detectChanges();

  this.fieldValidationErrors = {};
  this.validationErrors = {};
  let hasErrors = false;

  if (!this.selectedUserGroupId || !this.selectedUserGroupName) {
    this.fieldValidationErrors['selectedUserGroup'] = true;
    this.validationErrors['selectedUserGroup'] = 'Required';
    hasErrors = true;
  }

  if (hasErrors) {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  if (!this.selectedUserGroupId) {
    return;
  }

  this.loading = true;

  // Prepare payload - only send checked menus (active: true)
  const payload: SaveUserGroupMenuRightsDto[] = this.menuRights
    .filter(menu => menu.selected === true)  // Only include checked menus
    .map(menu => ({
      id: menu.id || 0, // preserve API id if present, otherwise 0 for new
      groupId: this.selectedUserGroupId!,
      menuId: menu.menuId,
      active: true,  // Always true since we filtered for selected menus
      createdBy: 1, // TODO: Get from auth service
      createdDt: new Date().toISOString()
    }));

  console.log('Payload to save (only checked menus):', payload);

  this.userGroupMenuService.saveUserGroupMenuRights(payload).subscribe({
    next: (response: any) => {
      this.ngZone.run(() => {
        // Check if API returned success: false
        if (response.success === false) {
          // Show error modal
          const message = response?.message || 'An error occurred while saving menu rights.';
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();

          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          this.loading = false;
          return;
        }

        const apiMessage = response?.message || 'Menu rights saved successfully';

        this.successModalService.show({
          title: apiMessage,
          message: apiMessage,
          ctaText: 'Continue',
          onCTA: () => {
            // Clear form after user clicks "Continue"
            this.clearForm();
          },
          autoHideDuration: 2000,
        });

        // Clear form after auto-hide
        setTimeout(() => {
          this.clearForm();
        }, 2000);

        this.formValidated = false;
        this.loading = false;
        this.cdr.detectChanges();
      });
    },
    error: (err: any) => {
      // Use backend error message directly
      const message = err?.error?.message || err?.message || 'An error occurred while saving menu rights.';

      this.ngZone.run(() => {
        this.alertModalMessage = message;
        this.showAlertModal = true;
        this.cdr.detectChanges();
      });

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      this.loading = false;
      this.cdr.detectChanges();
    }
  });
}


  clearForm(): void {
    this.selectedUserGroupId = null;
    this.selectedUserGroupName = '';
    this.menuRights = [];
    this.filteredMenuRights = [];
    this.paginatedMenuRights = [];
    this.searchTerm = '';
    this.currentPage = 1;
    this.formValidated = false;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }

  // Search functionality
  onSearchChange(): void {
    if (!this.searchTerm) {
      this.filteredMenuRights = [...this.menuRights];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredMenuRights = this.menuRights.filter(
        (item) =>
          item.moduleName.toLowerCase().includes(term) ||
          item.subModuleName.toLowerCase().includes(term) ||
          item.menuName.toLowerCase().includes(term)
      );
    }
    this.currentPage = 1;
    this.updatePagination();
  }

  // Pagination methods
  onEntriesChange(): void {
    this.entriesPerPage = Number(this.entriesPerPage);
    this.currentPage = 1;
    this.updatePagination();
  }

  updatePagination(): void {
    const start = (this.currentPage - 1) * Number(this.entriesPerPage);
    const end = start + Number(this.entriesPerPage);
    this.paginatedMenuRights = [...this.filteredMenuRights.slice(start, end)];
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredMenuRights.length / this.entriesPerPage);
  }

  getPageNumbers(): (number | string)[] {
    const totalPages = this.getTotalPages();
    const pages: (number | string)[] = [];

    if (totalPages <= 3) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (this.currentPage === 1) {
        pages.push(1, 2, '...', totalPages);
      } else if (this.currentPage === totalPages) {
        pages.push(1, '...', totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', this.currentPage, '...', totalPages);
      }
    }

    return pages;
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


  isCurrentPage(page: number | string): boolean {
    return typeof page === 'number' && page === this.currentPage;
  }

  isEllipsis(page: number | string): boolean {
    return page === '...';
  }

  goToPage(page: number | string): void {
    if (typeof page === 'string') return;

    const totalPages = this.getTotalPages();
    if (page >= 1 && page <= totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  getStartIndex(): number {
    return this.filteredMenuRights.length === 0 ? 0 : (this.currentPage - 1) * this.entriesPerPage + 1;
  }

  getEndIndex(): number {
    const end = this.currentPage * this.entriesPerPage;
    return Math.min(end, this.filteredMenuRights.length);
  }

  // Checkbox selection for all filtered pages
  toggleSelectAll(event: any): void {
    const checked = event.target.checked;
    this.filteredMenuRights.forEach((item) => {
      item.selected = checked;
    });
    this.cdr.detectChanges();
  }

  isAllSelected(): boolean {
    return this.filteredMenuRights.length > 0 &&
           this.filteredMenuRights.every(item => item.selected);
  }

  private showAlert(message: string, type: 'success' | 'danger'): void {
    this.alertMessage = message;
    this.alertType = type;
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    this.cdr.detectChanges();
  }

  closeAlert(): void {
    this.alertMessage = '';
    this.alertType = '';
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    this.cdr.detectChanges();
  }

  onSave(): void {
    this.saveMenuRights();
  }

  onClear(): void {
    this.clearForm();
  }
}
