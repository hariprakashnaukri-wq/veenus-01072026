import { Component, OnInit, ChangeDetectorRef, NgZone, CUSTOM_ELEMENTS_SCHEMA, HostListener } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormInputComponent, SelectOption } from '../../../shared/form/form-input/form-input';
import {
  UserCreationService,
  CompanyItem,
  ProjectItem,
} from './user-creation.service';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { getValidationMessage } from '../../../services/validation/common-validators';
import { DeleteModalComponent } from "../../../shared/form/modal/delete-modal/delete-modal";
import { AlertModalComponent } from "../../../shared/form/modal/alert-modal/alert-modal";
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
@Component({
  selector: 'app-user-creation',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    DeleteModalComponent,
    AlertModalComponent,
    ClearConfirmModalComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './user-creation.component.html',
  styleUrls: ['./user-creation.component.css']
})

export class UserCreationComponent implements OnInit {
  // Responsive tab state
  activeTab: number = 0;
  isLargeScreen: boolean = true;

  @HostListener('window:resize')
  onResize(): void {
    this.isLargeScreen = window.innerWidth >= 1024;
    this.cdr.detectChanges();
  }

  userForm!: FormGroup;
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'User Creation',
    redirectURL: '/admin/user-list',
    listRoute: '/admin/user-list',
    showRightButton: false,
    skipValidation: true,
    hideFormContainer: true,
    alwaysShowClear: true
  };

  // Dropdown options
  userTypeFilterOptions: SelectOption[] = [
    { value: 'Y', label: 'Active Users' },
    { value: 'N', label: 'Inactive Users' }
  ];

  userOptions: SelectOption[] = [];
  userTypeOptions: SelectOption[] = [
    { value: 'A', label: 'Admin' },
    { value: 'S', label: 'Site User' },
    { value: 'O', label: 'Office User' }
  ];

  menuTypeOptions: SelectOption[] = [];
  userGroupOptions: SelectOption[] = [];

  employeeOptions: SelectOption[] = [];
  androidActiveOptions: SelectOption[] = [
    { value: 'Y', label: 'Active' },
    { value: 'N', label: 'Inactive' }
  ];

  // Allocation data
  companyAllocations: Array<{ id: number, companyName: string, selected: boolean }> = [];
  projectAllocations: Array<{ id: number, projectName: string, selected: boolean }> = [];

  // UI state
  isEditMode: boolean = false;
  allCompaniesSelected: boolean = false;
  allProjectsSelected: boolean = false;
  currentUserId: number = 0;

  // Search functionality
  companySearchText: string = '';
  projectSearchText: string = '';

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Alert Modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Delete Confirm Modal
  showDeleteModal: boolean = false;
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage: string = '';

  private isResettingFilter = false;

  constructor(
    private fb: FormBuilder,
    private userCreationService: UserCreationService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.isLargeScreen = window.innerWidth >= 1024;
    this.initializeForm();
    this.loadUsers('Y'); // Load active users by default
    this.loadMenuTypes();
    this.loadUserGroups();
    this.loadEmployees();
    this.loadCompanies();
    this.loadProjects();

    // Subscribe to userTypeFilter changes
    this.userForm.get('userTypeFilter')?.valueChanges.subscribe(value => {
      if (this.isResettingFilter) return;
      if (value) {
        this.isResettingFilter = true;
        this.onClear();
        this.userForm.get('userTypeFilter')?.setValue(value, { emitEvent: false });
        this.isResettingFilter = false;
        this.loadUsers(value);
      }
    });

    // Clear restricted panel selections when user type changes
    this.userForm.get('userType')?.valueChanges.subscribe(userType => {
      if (userType === 'A' || userType === 'O') {
        this.projectAllocations = this.projectAllocations.map(p => ({ ...p, selected: false }));
        this.allProjectsSelected = false;
      } else if (userType === 'S') {
        this.companyAllocations = this.companyAllocations.map(c => ({ ...c, selected: false }));
        this.allCompaniesSelected = false;
      }
      this.cdr.detectChanges();
    });
  }

  initializeForm(): void {
    this.userForm = this.fb.group({
      userTypeFilter: ['Y'],
      selectedUserId: [null],
      userName: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', Validators.required],
      confirmPassword: ['', [Validators.required]],
      userType: [''],
      menuTypeId: [''],
      userGroupId: ['', Validators.required],
      employeeId: ['', Validators.required],
      androidActive: ['Y'],
      status: [true]
    }, { validators: this.passwordMatchValidator });
  }


  passwordMatchValidator(form: FormGroup): { [key: string]: boolean } | null {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    if (password !== confirmPassword) {
      return { 'passwordMismatch': true };
    }
    return null;
  }

  // Load data methods
  loadUsers(active: string = 'Y'): void {
    this.userCreationService.getUsers().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.userOptions = response.result.map(user => ({
            value: user.id,
            label: user.userName
          }));
        }
      },
      error: () => { }
    });
  }

  loadMenuTypes(): void {
    this.userCreationService.getMenuTypes().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.menuTypeOptions = response.result.map(menuType => ({
            value: menuType.id.toString(),
            label: menuType.menuTypeName
          }));
        }
      },
      error: (error) => { }
    });
  }

  loadUserGroups(): void {
    this.userCreationService.getUserGroups().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.userGroupOptions = response.result.map(group => ({
            value: group.id.toString(),
            label: group.userGroupName
          }));
        }
      },
      error: (error) => { }
    });
  }

  loadEmployees(): void {
    this.userCreationService.getEmployees().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.employeeOptions = response.result.map(employee => ({
            value: employee.id.toString(),
            label: employee.employeeName
          }));
        }
      },
      error: (error) => { }
    });
  }

  loadCompanies(): void {
    this.userCreationService.getCompanies().subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success && response.result) {
            this.companyAllocations = response.result.map(company => ({
              id: company.id,
              companyName: company.companyName,
              selected: false
            }));
          }
          this.cdr.detectChanges();
        });
      },

      error: (error) => { }
    });
  }

  loadProjects(): void {
    this.userCreationService.getProjects().subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success && response.result) {
            this.projectAllocations = response.result.map(project => ({
              id: project.id,
              projectName: project.projectName,
              selected: false
            }));
          }
          this.cdr.detectChanges();
        });
      },
      error: (error) => { }
    });
  }

  onList(): void {
    const selectedUserId = this.userForm.get('selectedUserId')?.value;

    if (!selectedUserId) {
      this.alertModalMessage = 'Please select a user first';
      this.showAlertModal = true;
      this.cdr.detectChanges();
      return;
    }

    this.userCreationService.getUserById(selectedUserId).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response.success && response.result && response.result.userRight && response.result.userRight.length > 0) {
            const userData = response.result.userRight[0];

            // Set edit mode and current user ID
            this.isEditMode = true;
            this.currentUserId = userData.id;

            // Populate form with user data
            this.userForm.patchValue({
              userName: userData.UserName,
              password: userData.UserPassword,
              confirmPassword: userData.UserPassword,
              userType: userData.UserType,
              // menuTypeId: userData.MenuTypeId || 0,
              menuTypeId: userData.MenuTypeId ? userData.MenuTypeId.toString() : '',
              userGroupId: userData.Group_Id ? userData.Group_Id.toString() : '',
              employeeId: userData.EmployeeID ? userData.EmployeeID.toString() : '',
              androidActive: userData.MobileActive,
              status: userData.Active === 'Y'
            });

            // Always reset all selections first before applying new user's data
            this.companyAllocations = this.companyAllocations.map(company => ({ ...company, selected: false }));
            this.projectAllocations = this.projectAllocations.map(project => ({ ...project, selected: false }));
            this.allCompaniesSelected = false;
            this.allProjectsSelected = false;

            // Mark companies as selected
            if (response.result.company_List && response.result.company_List.length > 0) {
              const companyIds = response.result.company_List.map((c: CompanyItem) => c.companyid);
              this.companyAllocations = this.companyAllocations.map(company => ({
                ...company,
                selected: companyIds.includes(company.id)
              }));
              this.allCompaniesSelected = this.companyAllocations.every(c => c.selected);
            }

            // Mark projects as selected
            if (response.result.project_List && response.result.project_List.length > 0) {
              const projectIds = response.result.project_List.map((p: ProjectItem) => p.projectid);
              this.projectAllocations = this.projectAllocations.map(project => ({
                ...project,
                selected: projectIds.includes(project.id)
              }));
              this.allProjectsSelected = this.projectAllocations.every(p => p.selected);
            }

            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        this.successModalService.show({
          title: 'Error',
          message: 'Error loading user details. Please try again.',
          ctaText: 'OK',
          onCTA: () => { },
          autoHideDuration: 3000,
        });
      }
    });
  }


  toggleStatus(): void {
    const currentStatus = this.userForm.get('status')?.value;
    this.userForm.patchValue({ status: !currentStatus });
  }

  toggleAllCompanies(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.allCompaniesSelected = checked;
    this.companyAllocations = this.companyAllocations.map(company => ({
      ...company,
      selected: checked
    }));
    this.cdr.detectChanges();
  }

  toggleAllProjects(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.allProjectsSelected = checked;
    this.projectAllocations = this.projectAllocations.map(project => ({
      ...project,
      selected: checked
    }));
    this.cdr.detectChanges();
  }

  onCompanySelectionChange(index: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.companyAllocations[index].selected = checked;

    // Update "Select All" checkbox
    this.allCompaniesSelected = this.companyAllocations.every(company => company.selected);
    this.cdr.detectChanges();
  }

  onProjectSelectionChange(index: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.projectAllocations[index].selected = checked;

    // Update "Select All" checkbox
    this.allProjectsSelected = this.projectAllocations.every(project => project.selected);
    this.cdr.detectChanges();
  }

  onSave(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.showFieldValidationErrors();

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const formData = this.userForm.value;
    const selectedCompanyIds = this.companyAllocations
      .filter(company => company.selected)
      .map(company => company.id);

    const selectedProjectIds = this.projectAllocations
      .filter(project => project.selected)
      .map(project => project.id);

    // User type allocation validation
    if ((formData.userType === 'A' || formData.userType === 'O') && selectedCompanyIds.length === 0) {
      this.alertModalMessage = 'Please select at least one Company for this User Type.';
      this.showAlertModal = true;
      this.cdr.detectChanges();
      return;
    }

    if (formData.userType === 'S' && selectedProjectIds.length === 0) {
      this.alertModalMessage = 'Please select at least one Project for this User Type.';
      this.showAlertModal = true;
      this.cdr.detectChanges();
      return;
    }

    const payload = {
      id: this.isEditMode ? this.currentUserId : 0,
      userName: formData.userName,
      userPassword: formData.password,
      userType: formData.userType || 0,

      // old
      // employeeID: formData.employeeId || 0,
      // userGroupID: formData.userGroupId || 0,
      // menuTypeID: formData.menuTypeId || 0,

      // updated
      employeeID: parseInt(formData.employeeId) || 0,
      userGroupID: parseInt(formData.userGroupId) || 0,
      menuTypeID: parseInt(formData.menuTypeId) || 0,

      companyID: selectedCompanyIds,
      projectID: selectedProjectIds,
      mobileActive: formData.androidActive,
      active: formData.status ? 'Y' : 'N',
      createdBy: 1,
      createdDt: new Date().toISOString()
    };

    const apiCall = this.isEditMode
      ? this.userCreationService.updateUser(payload)
      : this.userCreationService.createUser(payload);

    apiCall.subscribe({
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
        const apiMessage = response?.message || (this.isEditMode
          ? 'User Updated Successfully!'
          : 'User Created Successfully!');

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            onCTA: () => {
              // Stay on the same page
            },
            autoHideDuration: 2000,
          });

          this.onClear();  // Always clear form after save/update
          this.loadUsers();
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => {
        // Use backend error message directly
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';

        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    });
  }

  onClear(): void {
    this.userForm.reset({
      userTypeFilter: 'Y',
      selectedUserId: null,
      userName: '',
      password: '',
      confirmPassword: '',
      userType: '',
      menuTypeId: '',
      userGroupId: '',
      employeeId: '',
      androidActive: 'Y',
      status: true
    });

    // Clear validation errors
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    // Reset edit mode
    this.isEditMode = false;
    this.currentUserId = 0;

    // Reset allocations
    this.companyAllocations = this.companyAllocations.map(company => ({
      ...company,
      selected: false
    }));

    this.projectAllocations = this.projectAllocations.map(project => ({
      ...project,
      selected: false
    }));

    this.allCompaniesSelected = false;
    this.allProjectsSelected = false;

    // Clear search fields
    this.companySearchText = '';
    this.projectSearchText = '';

    this.cdr.detectChanges();
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.userForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    const errors = control.errors;

    // Check for form-level password mismatch error
    if (fieldName === 'confirmPassword' && this.userForm.errors?.['passwordMismatch']) {
      return 'Passwords do not match';
    }

    // Use common validator messages for password field
    if (fieldName === 'password') {
      return getValidationMessage(fieldName, errors);
    }

    // Return simple "Required" message for all other fields
    if (errors['required']) {
      return 'Required';
    }

    if (errors['minlength']) {
      return 'Required';
    }

    return '';
  }

  private showFieldValidationErrors(): void {
    const controls = this.userForm.controls;

    // Reset all error flags and messages
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    let hasErrors = false;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
        hasErrors = true;
      }
    });

    // Check for form-level password mismatch
    if (this.userForm.errors?.['passwordMismatch']) {
      this.fieldValidationErrors['confirmPassword'] = true;
      this.validationErrors['confirmPassword'] = 'Passwords do not match';
      hasErrors = true;
    }

    // Auto-clear red highlights and messages after 5 seconds
    if (hasErrors) {
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);
    }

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

  // Password Strength Indicator methods - Commented out for later use
  // getPasswordStrength(): number {
  //   const password = this.userForm.get('password')?.value || '';
  //   if (!password) return 0;

  //   let strength = 0;

  //   // Check each requirement
  //   if (password.length >= 8) strength++;
  //   if (/[A-Z]/.test(password)) strength++;
  //   if (/[a-z]/.test(password)) strength++;
  //   if (/\d/.test(password)) strength++;
  //   if (/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) strength++;

  //   // Return strength level (1=weak, 2=medium, 3=strong)
  //   if (strength <= 2) return 1; // Weak
  //   if (strength <= 4) return 2; // Medium
  //   return 3; // Strong
  // }

  // getPasswordStrengthText(): string {
  //   const strength = this.getPasswordStrength();
  //   if (strength === 1) return 'Weak Password';
  //   if (strength === 2) return 'Medium Password';
  //   return 'Strong Password';
  // }

  passwordsMatch(): boolean {
    const password = this.userForm.get('password')?.value;
    const confirmPassword = this.userForm.get('confirmPassword')?.value;
    return password === confirmPassword && password !== '' && confirmPassword !== '';
  }

  get isCompanyDisabled(): boolean {
    const userType = this.userForm.get('userType')?.value;
    return userType === 'S';
  }

  get isProjectDisabled(): boolean {
    const userType = this.userForm.get('userType')?.value;
    return userType === 'A' || userType === 'O';
  }

  // Filter and sort companies: selected first, then by search
  getFilteredCompanies(): Array<{ id: number, companyName: string, selected: boolean }> {
    let filtered = this.companyAllocations;

    // Apply search filter
    if (this.companySearchText.trim()) {
      const search = this.companySearchText.toLowerCase();
      filtered = filtered.filter(company =>
        company.companyName.toLowerCase().includes(search)
      );
    }

    // Sort: selected items first (alphabetically), unselected keep original order
    return filtered.sort((a, b) => {
      if (a.selected !== b.selected) return a.selected ? -1 : 1;
      if (a.selected && b.selected) return a.companyName.localeCompare(b.companyName);
      return 0;
    });
  }

  // Filter and sort projects: selected first, then by search
  getFilteredProjects(): Array<{ id: number, projectName: string, selected: boolean }> {
    let filtered = this.projectAllocations;

    // Apply search filter
    if (this.projectSearchText.trim()) {
      const search = this.projectSearchText.toLowerCase();
      filtered = filtered.filter(project =>
        project.projectName.toLowerCase().includes(search)
      );
    }

    // Sort: selected items first (alphabetically), unselected keep original order
    return filtered.sort((a, b) => {
      if (a.selected !== b.selected) return a.selected ? -1 : 1;
      if (a.selected && b.selected) return a.projectName.localeCompare(b.projectName);
      return 0;
    });
  }

  // Get selected count
  getSelectedCompaniesCount(): number {
    return this.companyAllocations.filter(c => c.selected).length;
  }

  getSelectedProjectsCount(): number {
    return this.projectAllocations.filter(p => p.selected).length;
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

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onDelete(): void {
    const userId = this.userForm.get('selectedUserId')?.value;
    if (!userId) {
      this.alertModalMessage = 'Please select a user to delete';
      this.showAlertModal = true;
      this.cdr.detectChanges();
      return;
    }

    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
    this.showDeleteModal = true;
    this.cdr.detectChanges();
  }

  confirmDelete(): void {
    const userId = this.userForm.get('selectedUserId')?.value;
    if (!userId) return;

    this.deleteStatus = 'deleting';
    this.cdr.detectChanges();

    this.userCreationService.deleteUser(userId).subscribe({
      next: (response: any) => {
        this.ngZone.run(() => {
          if (response.success === false) {
            const message = response?.message || 'An error occurred while deleting user.';
            this.deleteStatus = 'error';
            this.deleteErrorMessage = message;
            this.cdr.detectChanges();
            return;
          }

          this.deleteStatus = 'success';
          this.cdr.detectChanges();

          // Refresh list and clear form after modal auto-closes
          setTimeout(() => {
            this.loadUsers();
            this.onClear();
          }, 2700);  // matches your 2500–2700 ms delay pattern
        });
      },
      error: (err: any) => {
        this.ngZone.run(() => {
          const message = err?.error?.message || err?.message || 'An error occurred while deleting user.';
          this.deleteStatus = 'error';
          this.deleteErrorMessage = message;
          this.cdr.detectChanges();
        });
      }
    });
  }

  cancelDelete(): void {
    this.showDeleteModal = false;
    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }
}
