import { Component, OnInit, AfterViewInit, NgZone, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { MenuCreationService, User, UserGroup, MenuRight, UserMenuRightPayload } from './menu-creation.service';
import { FormInputComponent } from '../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-menu-creation',
  standalone: true,
  imports: [CommonModule, FormsModule, FormInputComponent, SmartContainerComponent, ClearConfirmModalComponent],
  templateUrl: './menu-creation.component.html',
  styleUrl: './menu-creation.component.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class MenuCreationComponent implements OnInit {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Menu Creation',
    redirectURL: '/admin/menu-list',
    listRoute: '/admin/menu-list',
    showRightButton: false,
    isListScreen: true, // Don't show default save/clear buttons
    skipValidation: true
  };

  users: User[] = [];
  userGroups: UserGroup[] = [];
  menuRights: MenuRight[] = [];
  filteredMenuRights: MenuRight[] = [];
  paginatedMenuRights: MenuRight[] = [];

  selectedUserType: string = 'Y';
  selectedUserId: string = '';
  selectedUserGroupId: string = '';
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  formValidated: boolean = false;
  isLoadingMenuRights: boolean = false;

  // Pagination & Search
  searchTerm: string = '';
  entriesPerPage: number = 10;
  currentPage: number = 1;

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  userOptions: { value: string; label: string }[] = [];
  userGroupOptions: { value: string; label: string }[] = [];
  usersLoading: boolean = false;
  userGroupsLoading: boolean = false;

  constructor(
    private menuCreationService: MenuCreationService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    private successModalService: SuccessModalService
  ) {}

  ngOnInit(): void {
    this.fetchUsers();
  }

  fetchUsers(): void {
    this.usersLoading = true;
    this.menuCreationService.getAllUsers().subscribe({
      next: (users: User[]) => {
        this.users = users;
        this.updateUserOptions();
        this.usersLoading = false;
        this.cdr.detectChanges();
        console.log('Users loaded:', this.users);
      },
      error: (err) => {
        console.error('Error fetching users:', err);
        this.showAlert('Failed to load users. Please try again.', 'danger');
        this.usersLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  fetchUserGroups(): void {
    this.userGroupsLoading = true;
    this.menuCreationService.getAllUserGroups().subscribe({
      next: (groups: UserGroup[]) => {
        this.userGroups = groups;
        this.userGroupOptions = groups.map(group => ({
          value: group.id.toString(),
          label: group.userGroupName.trim()
        }));
        this.userGroupsLoading = false;
        console.log('User groups loaded:', this.userGroups);
      },
      error: (err) => {
        console.error('Error fetching user groups:', err);
        this.showAlert('Failed to load user groups. Please try again.', 'danger');
        this.userGroupsLoading = false;
      }
    });
  }

  getFilteredUsers(): User[] {
    return this.users;
  }

  updateUserOptions(): void {
    const filteredUsers = this.getFilteredUsers();
    this.userOptions = filteredUsers.map(user => ({
      value: user.id.toString(),
      label: user.userName.trim()
    }));
  }

  onUserTypeChange(): void {
    this.selectedUserId = '';
    this.selectedUserGroupId = '';
    this.updateUserOptions();
  }

  onUserChange(value: string): void {
    console.log('User changed:', value);
    this.selectedUserId = value;

    if (!value) {
      this.selectedUserGroupId = '';
      this.userGroupOptions = [];
      return;
    }

    // Fetch user-specific user group
    const userId = parseInt(value);
    this.userGroupsLoading = true;
    this.menuCreationService.getUserWiseUserGroup(userId).subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          const userGroup = response.result;
          // Set the user group dropdown with the fetched user group
          this.userGroupOptions = [{
            value: userGroup.id.toString(),
            label: userGroup.userGroupName.trim()
          }];
          // Auto-select the user group
          this.selectedUserGroupId = userGroup.id.toString();
        } else {
          this.userGroupOptions = [];
          this.selectedUserGroupId = '';
        }
        this.userGroupsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching user-wise user group:', err);
        this.userGroupOptions = [];
        this.selectedUserGroupId = '';
        this.userGroupsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onUserGroupChange(value: string): void {
    console.log('User group changed:', value);
    this.selectedUserGroupId = value;
    this.cdr.detectChanges();
  }

  onList(): void {
    // Validate selected user
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    if (!this.selectedUserId) {
      this.fieldValidationErrors['selectedUser'] = true;
      this.validationErrors['selectedUser'] = 'Required';
      this.showAlert('Please select a user first.', 'danger');

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);

      return;
    }

    const userId = parseInt(this.selectedUserId);
    const groupId = this.selectedUserGroupId ? parseInt(this.selectedUserGroupId) : null;

    this.isLoadingMenuRights = true;
    this.menuRights = [];
    this.filteredMenuRights = [];
    this.paginatedMenuRights = [];
    this.searchTerm = '';
    this.currentPage = 1;

    this.cdr.detectChanges();

    this.menuCreationService.getUserMenuRights(userId, groupId).subscribe({
      next: (response) => {
        if (response && response.success && Array.isArray(response.result)) {
          this.menuRights = response.result.map((item) => {
            return {
              id: 0,
              userId: userId,
              menuId: item.MenuId,
              moduleName: (item.ModuleName || '').trim(),
              subModuleName: (item.SubModuleName || '').trim(),
              menuName: (item.MenuName || '').trim(),
              allowAdd: item.allowAdd || false,
              allowEdit: item.allowEdit || false,
              allowDelete: item.allowDelete || false,
              allowView: item.allowView || false,
              active: true,
              createdBy: 0,
              createdDt: new Date().toISOString()
            } as MenuRight;
          });

          // Initialize filtered data
          this.filteredMenuRights = [...this.menuRights];
          this.updatePagination();

          if (this.menuRights.length === 0) {
            this.showAlert('No menu rights found for this user.', 'danger');
          }
        } else {
          this.menuRights = [];
          this.filteredMenuRights = [];
          this.paginatedMenuRights = [];
          this.showAlert('No menu rights found for this user.', 'danger');
        }

        this.isLoadingMenuRights = false;
        this.formValidated = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching menu rights:', err);
        this.showAlert('Failed to load menu rights. Please try again.', 'danger');
        this.menuRights = [];
        this.filteredMenuRights = [];
        this.paginatedMenuRights = [];
        this.isLoadingMenuRights = false;
        this.cdr.detectChanges();
      }
    });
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

  // Check if all permissions of a specific type are selected
  isAllSelected(column: string): boolean {
    if (this.filteredMenuRights.length === 0) return false;

    const columnMap: { [key: string]: 'allowAdd' | 'allowEdit' | 'allowDelete' | 'allowView' } = {
      'A': 'allowAdd',
      'E': 'allowEdit',
      'D': 'allowDelete',
      'V': 'allowView'
    };

    const permission = columnMap[column];
    return permission ? this.filteredMenuRights.every(item => item[permission]) : false;
  }

  onPermissionChange(menuRight: MenuRight, permission: 'allowAdd' | 'allowEdit' | 'allowDelete'): void {
    menuRight[permission] = !menuRight[permission];
  }

  toggleAllColumn(column: string): void {
    const columnMap: { [key: string]: 'allowAdd' | 'allowEdit' | 'allowDelete' | 'allowView' } = {
      'A': 'allowAdd',
      'E': 'allowEdit',
      'D': 'allowDelete',
      'V': 'allowView'
    };

    const permission = columnMap[column];
    if (permission) {
      const allSelected = this.filteredMenuRights.every(item => item[permission]);
      this.filteredMenuRights.forEach(item => {
        item[permission] = !allSelected;
      });
      this.cdr.detectChanges();
    }
  }

  saveMenuRights(): void {
    this.formValidated = true;
    this.cdr.detectChanges();

    // Validate before saving
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let hasErrors = false;

    if (!this.selectedUserId) {
      this.fieldValidationErrors['selectedUser'] = true;
      this.validationErrors['selectedUser'] = 'select a user before saving';
      hasErrors = true;
    }

    if (this.menuRights.length === 0) {
      this.showAlert('No menu rights to save. Please click List first.', 'danger');
      return;
    }

    if (hasErrors) {
      this.showAlert('select a user before saving.', 'danger');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      // Auto-clear errors after 5 seconds
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);

      return;
    }

    const userId = parseInt(this.selectedUserId);

    // Filter: Only include menu items with at least one permission checked
    const checkedMenuRights = this.menuRights.filter(menu =>
      menu.allowAdd || menu.allowEdit || menu.allowDelete || menu.allowView
    );

    // Prepare payload - only send menus with at least one permission
    const payload: UserMenuRightPayload[] = checkedMenuRights.map(menu => ({
      id: menu.id,
      userId: userId,
      menuId: menu.menuId,
      allowAdd: menu.allowAdd,
      allowEdit: menu.allowEdit,
      allowDelete: menu.allowDelete,
      allowView: menu.allowView,
      active: menu.active,
      createdBy: menu.createdBy,
      createdDt: new Date().toISOString()
    }));

    this.menuCreationService.saveUserMenuRights(userId, payload).subscribe({
      next: (response: any) => {
        // Check if API returned success: false
        if (response.success === false) {
          // Show error modal with exact API message
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';

          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });

          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }

        // Use backend message directly
        const apiMessage = response?.message || 'Menu rights saved successfully!';

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            autoHideDuration: 2000,
          });
          this.formValidated = false;
          this.clearForm(); // Clear form after successful save
          console.log('Menu rights saved:', response);
        });
      },
      error: (err: any) => {
        // Use backend error message directly
        const message = err?.error?.message || err?.message || 'Error saving menu rights. Please try again.';

        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });

        console.error('Error saving menu rights:', err);

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    });
  }

    showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.clearForm();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  clearForm(): void {
    this.selectedUserType = 'Y';
    this.selectedUserId = '';
    this.selectedUserGroupId = '';
    this.menuRights = [];
    this.filteredMenuRights = [];
    this.paginatedMenuRights = [];
    this.searchTerm = '';
    this.currentPage = 1;
    this.formValidated = false;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.updateUserOptions();
  }



  private showAlert(message: string, type: 'success' | 'danger'): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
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
}
