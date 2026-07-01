import { Component, OnInit, ChangeDetectorRef, NgZone, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormInputComponent } from "../../../../shared/form/form-input/form-input";
import { SubcontractorLabourRateFixingService } from './subcontractor-labour-rate-fixing.service';
import { Router, ActivatedRoute } from '@angular/router';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { CategoryRow, DeductionRow } from './subcontractor-labour-rate-fixing.service';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';

@Component({
  selector: 'app-subcontractor-labour-rate-fixing',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FormInputComponent,
    SmartContainerComponent,
    ClearConfirmModalComponent
  ],
  templateUrl: './subcontractor-labour-rate-fixing.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})

export class SubcontractorLabourRateFixing implements OnInit {
  rateFixingForm!: FormGroup;
  isViewMode = false;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'SubContractor Labour Rate Fixing',
    redirectURL: '/subcontractor-labour-rate-fixing-list',
    listRoute: '/subcontractor-labour-rate-fixing-list',
    rightButtonText: 'List',
    skipValidation: true,
    hideCTA: true,
  };

  // Category table data
  categoryRows: CategoryRow[] = [];

  // Deduction table data
  deductionRows: DeductionRow[] = [];

  // Dropdown options
  projectOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  categoryOptions: { value: string; label: string }[] = [];

  isEditMode = false;
  isLoading = false;
  editId: number | null = null;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Alert Modal
  showAlertModal = false;
  alertModalMessage = '';

  // Form fields
  newCategoryName: string = '';
  newWages: number = 0.00;

  // Display property for wages input (focus/blur handling)
  displayWages: string = '0.00';

  constructor(
    private fb: FormBuilder,
    private service: SubcontractorLabourRateFixingService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    private authService: AuthService,
    private navigationHistory: NavigationHistoryService,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.setDefaultDate();

    this.route.queryParams.subscribe(params => {
      this.isViewMode = params['mode'] === 'view';

      if (params['id']) {
        this.isEditMode = true;
        this.editId = +params['id'];
        this.loadRateFixingData(this.editId);
      } else {
        this.loadInitialData();
      }

      // Disable form if view mode
      if (this.isViewMode) {
        this.rateFixingForm.disable();
      }
    });
  }


  handleRedirect(): void {
    this.router.navigate(['/subcontractor-labour-rate-fixing-list']);
  }

  initializeForm(): void {
    this.rateFixingForm = this.fb.group({
      rateFixingNo: [''], // Auto-generated, not required for validation
      date: ['', Validators.required],
      projectName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      categoryName: [''],
      wages: [0.00],
      remarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });
  }

  setDefaultDate(): void {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    this.rateFixingForm.patchValue({ date: formattedDate });
  }

  loadInitialData(): void {
    this.loadAutoNumber();
    this.loadProjects();
    this.loadAddLess();
    this.loadLabourCategories();
  }

  loadAutoNumber(): void {
    const projectId = Number(this.rateFixingForm.get('projectName')?.value) || 0;

    this.service.getAutoNumber().subscribe({
      next: (response) => {
        const autoNo =
          (response as any)?.result ||
          (response as any)?.entryAutoNo ||
          (response as any)?.entryNo ||
          (response as any)?.response?.value;

        if ((response as any)?.success && autoNo) {
          this.ngZone.run(() => {
            this.rateFixingForm.get('rateFixingNo')?.setValue(String(autoNo).trim(), { emitEvent: false });
            this.rateFixingForm.get('rateFixingNo')?.updateValueAndValidity({ emitEvent: false });
            this.cdr.detectChanges();
          });
        }
      },
      error: (error: any) => {
        this.showAlert('Failed to load Rate Fixing Number');
      }
    });
  }
  private submitRateFixing(): void {
    const projectId = parseInt(this.rateFixingForm.value.projectName);
    const subContId = parseInt(this.rateFixingForm.value.subContractorName);

    // Get project and subcontractor names
    const projectName = this.projectOptions.find(p => p.value === this.rateFixingForm.value.projectName)?.label || '';
    const subContName = this.subContractorOptions.find(s => s.value === this.rateFixingForm.value.subContractorName)?.label || '';

    const payload = {
      id: this.editId || 0,
      entryNo: this.rateFixingForm.get('rateFixingNo')?.value || '',
      entryDate: this.rateFixingForm.value.date,
      subContID: subContId,
      projectID: projectId,
      remarks: this.rateFixingForm.value.remarks || '',
      createdBy: 1,
      createdName: this.authService.getEmployeeName(),
      active: 'Y',
      createdDt: new Date().toISOString(),
      appStatus: 'Y',
      approvedBY: 0,
      approvedDt: new Date().toISOString(),
      subContName: subContName,
      projectName: projectName,
      subContLabourCategoryRateFixLink: this.categoryRows
        .filter(row => row.categoryName)
        .map(row => ({
          id: row.id || 0,  // ← FIX: Include the id
          subContractLabourRateFixingMasID: row.subContractLabourRateFixingMasID || 0,  // ← FIX: Include this too
          subContID: subContId,
          labourCategoryID: row.labourCategoryID,
          labourCategoryName: row.categoryName,
          wages: row.wages,
          active: 'Y'
        })),
      subContLabourRateFixAddlessLink: this.deductionRows
        .filter(row => row.percentage > 0)
        .map(row => ({
          id: row.id || 0,
          subContractLabourRateFixingMasID: row.subContractLabourRateFixingMasID || this.editId || 0,
          addLessID: row.addLessID,
          addLessName: row.description,
          subContID: subContId,
          projectID: projectId,
          addLessType: (row.operator || 'Y').toUpperCase(),  // ← uppercase
          percentValue: row.percentage,
          active: 'Y'
        }))
    };


    this.isLoading = true;
    this.service.saveRateFixing(payload).subscribe({
      next: (response) => {
        this.isLoading = false;

        if (response.success === false) {
          const message = response?.message || 'An error occurred. Please try again.';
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

        const apiMessage = response?.message || (this.isEditMode
          ? 'Rate Fixing Updated Successfully!'
          : 'Rate Fixing Saved Successfully!');

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Rate Fixing List',
            onCTA: () => this.router.navigate(['/subcontractor-labour-rate-fixing-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/subcontractor-labour-rate-fixing-list',
          });

          if (!this.isEditMode) {
            this.onClear();
          }
        });
      },
      error: (err: any) => {
        this.isLoading = false;
        console.error('Save error:', err);  // ← Add this to debug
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

  loadProjects(): void {
    this.service.getProjects().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.projectOptions = [
            { value: '', label: '--Select--' },
            ...response.result.map(project => ({
              value: project.id.toString(),
              label: project.projectName
            }))
          ];
        }
      },
      error: (error: any) => {
        this.showAlert('Failed to load projects');
      }
    });
  }

  loadAddLess(callback?: () => void): void {
    this.service.getAddLess().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.deductionRows = response.result.map(item => ({
            addLessID: item.id,
            description: item.addLessName,
            operator: (item.addLessType || 'Y').toUpperCase(),
            percentage: 0.00
          }));

          // Trigger change detection to display the table
          this.cdr.detectChanges();

          // Execute callback if provided
          if (callback) {
            callback();
          }
        }
      },
      error: (error: any) => {
        // Execute callback even on error
        if (callback) {
          callback();
        }
      }
    });
  }
  loadLabourCategories(): void {
    this.service.getLabourCategories().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.categoryOptions = [
            { value: '', label: '--Select--' },
            ...response.result.map(category => ({
              value: category.id.toString(),
              label: category.labourCategoryName
            }))
          ];
        }
      },
      error: (error: any) => {
        this.showAlert('Failed to load categories');
      }
    });
  }

  loadSubContractors(projectId: number): void {
    if (!projectId) {
      this.subContractorOptions = [{ value: '', label: '--Select--' }];
      return;
    }

    this.service.getSubContractors(projectId).subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.subContractorOptions = [
            { value: '', label: '--Select--' },
            ...response.result.map(subCont => ({
              value: subCont.id.toString(),
              label: subCont.subContNam
            }))
          ];
        }
      },
      error: (error: any) => {
        this.showAlert('Failed to load subcontractors');
      }
    });
  }

  onProjectChange(projectId: string): void {
    // Clear validation error when user selects a value
    if (projectId) {
      delete this.fieldValidationErrors['projectName'];
      delete this.validationErrors['projectName'];
    }

    // Reset subcontractor when project changes
    this.rateFixingForm.patchValue({ subContractorName: '' });

    // Load subcontractors for the selected project
    if (projectId) {
      this.loadSubContractors(parseInt(projectId));
    } else {
      this.subContractorOptions = [{ value: '', label: '--Select--' }];
    }
  }

  clearFieldError(fieldName: string): void {
    delete this.fieldValidationErrors[fieldName];
    delete this.validationErrors[fieldName];
  }
  loadRateFixingData(id: number): void {
    this.isLoading = true;

    // Load edit data and all dropdown data in parallel using forkJoin
    forkJoin({
      rateFixing: this.service.getRateFixingById(id),
      projects: this.service.getProjects(),
      labourCategories: this.service.getLabourCategories(),
      addLess: this.service.getAddLess()
    }).subscribe({
      next: (responses) => {
        // Populate project dropdown
        if (responses.projects.success && responses.projects.result) {
          this.projectOptions = [
            { value: '', label: '--Select--' },
            ...responses.projects.result.map(project => ({
              value: project.id.toString(),
              label: project.projectName
            }))
          ];
        }

        // Populate labour category dropdown
        if (responses.labourCategories.success && responses.labourCategories.result) {
          this.categoryOptions = [
            { value: '', label: '--Select--' },
            ...responses.labourCategories.result.map(category => ({
              value: category.id.toString(),
              label: category.labourCategoryName
            }))
          ];
        }

        // Populate deduction rows from addLess
        if (responses.addLess.success && responses.addLess.result) {
          this.deductionRows = responses.addLess.result.map(item => ({
            addLessID: item.id,
            description: item.addLessName,
            operator: (item.addLessType || 'Y').toUpperCase(),
            percentage: 0.00
          }));
        }

        // Now apply edit data
        if (responses.rateFixing.success && responses.rateFixing.result) {
          const data = responses.rateFixing.result;

          // Load subcontractors for the project
          if (data.projectID) {
            this.service.getSubContractors(data.projectID).subscribe({
              next: (subResponse) => {
                if (subResponse.success && subResponse.result) {
                  this.subContractorOptions = [
                    { value: '', label: '--Select--' },
                    ...subResponse.result.map(subCont => ({
                      value: subCont.id.toString(),
                      label: subCont.subContNam
                    }))
                  ];
                }
                // Patch subcontractor value after options are loaded
                this.rateFixingForm.patchValue({
                  subContractorName: data.subContID?.toString()
                });
                this.cdr.detectChanges();
              }
            });
          }

          // Patch form values immediately (dropdowns are already populated)
          this.rateFixingForm.patchValue({
            rateFixingNo: data.entryNo?.trim(),
            date: data.entryDate ? data.entryDate.split('T')[0] : '',
            projectName: data.projectID?.toString(),
            subContractorName: data.subContID?.toString(),
            remarks: data.remarks?.trim(),
            preparedBy: this.authService.getEmployeeName()
          });

          // Apply saved deduction percentages
          if (data.subContLabourRateFixAddlessLink && data.subContLabourRateFixAddlessLink.length > 0) {
            data.subContLabourRateFixAddlessLink.forEach((ded: any) => {
              const row = this.deductionRows.find(r => r.description === ded.addLessName?.trim());
              if (row) {
                row.percentage = ded.percentValue || 0.00;
                row.id = ded.id;
                row.subContractLabourRateFixingMasID = ded.subContractLabourRateFixingMasID;
                row.operator = (ded.addLessType || 'Y').toUpperCase();
              }
            });
            this.deductionRows = [...this.deductionRows];
          }

          // Load category rows
          if (data.subContLabourCategoryRateFixLink && data.subContLabourCategoryRateFixLink.length > 0) {
            this.categoryRows = data.subContLabourCategoryRateFixLink.map((cat: any, index: number) => ({
              sno: index + 1,
              labourCategoryID: cat.labourCategoryID || 0,
              categoryName: cat.labourCategoryName?.trim(),
              wages: cat.wages || 0.00,
              id: cat.id,
              subContractLabourRateFixingMasID: cat.subContractLabourRateFixingMasID
            }));
          } else {
            this.categoryRows = [];
          }
        }

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.showAlert('Failed to load rate fixing data');
        this.isLoading = false;
      }
    });
  }

  // Check for duplicates when dropdown value changes
  onCategoryChange(categoryId: string): void {
    if (!categoryId) return;

    const exists = this.categoryRows.some(row => row.labourCategoryID.toString() === categoryId);
    if (exists) {
      this.showAlert('This category already exists in the table');
      // Clear the value
      setTimeout(() => {
        this.rateFixingForm.patchValue({ categoryName: '' });
      });
    } else {
      // Clear error if valid
      this.clearFieldError('categoryName');
    }
  }

  // Category table methods
  addCategoryRow(): void {
    const categoryValue = this.rateFixingForm.get('categoryName')?.value;
    const wages = this.rateFixingForm.get('wages')?.value || 0.00;

    if (!categoryValue) {
      this.showAlert('Please select a category name');
      return;
    }

    // Get the category details from options
    const selectedCategory = this.categoryOptions.find(opt => opt.value === categoryValue);
    if (!selectedCategory) {
      this.showAlert('Invalid category selected');
      return;
    }

    // Check if category already exists (Double check for safety)
    const exists = this.categoryRows.some(row => row.labourCategoryID.toString() === categoryValue);
    if (exists) {
      this.showAlert('This category already exists in the table');
      this.rateFixingForm.patchValue({ categoryName: '' });
      return;
    }

    // Check if wages are greater than zero
    if (wages <= 0) {
      this.showAlert('Wages must be greater than zero');
      return;
    }

    // Add the new row
    this.categoryRows.push({
      sno: this.categoryRows.length + 1,
      labourCategoryID: parseInt(categoryValue),
      categoryName: selectedCategory.label,
      wages: parseFloat(wages.toString()) || 0.00
    });

    // Clear validation errors since we now have categories
    this.clearFieldError('categoryName');

    // Reset form fields
    this.rateFixingForm.patchValue({
      categoryName: '',
      wages: 0.00
    });
    this.displayWages = '0.00';
  }


  deleteCategoryRow(index: number): void {
    this.categoryRows.splice(index, 1);

    // Renumber the rows
    this.categoryRows.forEach((row, idx) => {
      row.sno = idx + 1;
    });
  }


  // Percentage field handlers for deduction table
  onTablePercentageFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    // Clear if it's 0, 0.0, 0.00, etc.
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  onTablePercentageBlur(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // If empty or just 0, set to 0.00
    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      this.deductionRows[index].percentage = 0;
    } else {
      // Format to 2 decimals
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        this.deductionRows[index].percentage = parseFloat(num.toFixed(2));
      } else {
        input.value = '0.00';
        this.deductionRows[index].percentage = 0;
      }
    }
  }

  // Wages input field handlers (for new entry form)
  onFormWagesFocus(): void {
    if (this.displayWages === '0.00' || this.displayWages === '0') {
      this.displayWages = '';
    }
  }

  onFormWagesBlur(): void {
    let val = this.displayWages.trim();

    if (!val || val === '' || val === '0') {
      this.displayWages = '0.00';
      this.rateFixingForm.patchValue({ wages: 0 });
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        this.displayWages = num.toFixed(2);
        this.rateFixingForm.patchValue({ wages: parseFloat(num.toFixed(2)) });
      } else {
        this.displayWages = '0.00';
        this.rateFixingForm.patchValue({ wages: 0 });
      }
    }
  }

  onFormWagesInput(event: any): void {
    this.displayWages = event.target.value;
  }

  // Wages field handlers for table (Opening Stock pattern)
  onTableWagesFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    // Clear if it's 0, 0.0, 0.00, etc.
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  onTableWagesBlur(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // If empty or just 0, set to 0.00
    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      this.categoryRows[index].wages = 0;
    } else {
      // Format to 2 decimals
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        this.categoryRows[index].wages = parseFloat(num.toFixed(2));
      } else {
        input.value = '0.00';
        this.categoryRows[index].wages = 0;
      }
    }
  }

  sanitizeDecimalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Tab', 'Delete', 'ArrowLeft', 'ArrowRight', '.'];
    const key = event.key;

    if (allowedKeys.includes(key)) {
      return;
    }

    if (key === '.' && (event.target as HTMLInputElement).value.includes('.')) {
      event.preventDefault();
      return;
    }

    if (!/^\d$/.test(key)) {
      event.preventDefault();
    }
  }
  onSave(): void {
    let hasError = false;

    // 1. Validate Form Fields (Project, SubContractor, etc.)
    this.rateFixingForm.markAllAsTouched();

    Object.keys(this.rateFixingForm.controls).forEach(key => {
      const control = this.rateFixingForm.get(key);
      if (control?.invalid) {
        if (key !== 'categoryName' && key !== 'wages') {
          this.fieldValidationErrors[key] = true;
          this.validationErrors[key] = 'Required';
          hasError = true;
        }
      }
    });

    // 2. Validate Category Rows
    if (this.categoryRows.length === 0) {
      const pendingCategory = this.rateFixingForm.get('categoryName')?.value;
      const pendingWages = this.rateFixingForm.get('wages')?.value;

      // If user has selected a category but not added it to the table
      if (pendingCategory) {
        this.showAlert('Please click the "Add" button to add the category to the list');
        hasError = true;
      } else {
        // If nothing selected, show required error
        this.fieldValidationErrors['categoryName'] = true;
        this.validationErrors['categoryName'] = 'Required';
        this.rateFixingForm.get('categoryName')?.markAsTouched();
        hasError = true;
      }
    } else {
      delete this.fieldValidationErrors['categoryName'];
      delete this.validationErrors['categoryName'];
    }

    if (hasError) {
      this.cdr.detectChanges();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const existingEntryNo = (this.rateFixingForm.get('rateFixingNo')?.value || '').toString().trim();

    if (!existingEntryNo) {
      const projectId = Number(this.rateFixingForm.get('projectName')?.value) || 0;
      this.service.getAutoNumber().subscribe({
        next: (response) => {
          const autoNo =
            (response as any)?.result ||
            (response as any)?.entryAutoNo ||
            (response as any)?.entryNo ||
            (response as any)?.response?.value;

          if ((response as any)?.success && autoNo) {
            this.rateFixingForm.get('rateFixingNo')?.setValue(String(autoNo).trim(), { emitEvent: false });
            this.rateFixingForm.get('rateFixingNo')?.updateValueAndValidity({ emitEvent: false });
            this.cdr.detectChanges();
          }
          this.submitRateFixing();
        },
        error: (error) => {
          this.showAlert('Failed to load Rate Fixing Number');
        }
      });
      return;
    }
    this.submitRateFixing();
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
    this.rateFixingForm.reset();
    this.categoryRows = [];
    this.deductionRows.forEach(row => row.percentage = 0.00);
    this.subContractorOptions = [{ value: '', label: '--Select--' }];
    this.fieldValidationErrors = {}; // Clear validation errors
    this.validationErrors = {}; // Clear validation messages
    this.displayWages = '0.00';
    this.setDefaultDate();
    this.loadAutoNumber();
    this.rateFixingForm.patchValue({
      preparedBy: this.authService.getEmployeeName()
    });
  }


  onCancel(): void {
    this.router.navigate(['/subcontractor-labour-rate-fixing-list']);
  }

  onExit(): void {
    this.navigationHistory.goBack();
  }

  // Field validation helpers
  isFieldInvalid(fieldName: string): boolean {
    const field = this.rateFixingForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  // Alert Modal helpers
  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }
}
