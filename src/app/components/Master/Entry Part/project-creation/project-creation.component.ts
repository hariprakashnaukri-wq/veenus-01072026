import {
  Component,
  OnInit,
  AfterViewInit,
  ElementRef,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProjectService } from './project.service';
import { CreateUpdateProjectDto } from './project-creation.interfaces';
import { gsap } from 'gsap';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { ChangeDetectorRef, NgZone } from '@angular/core';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ActivatedRoute } from '@angular/router';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { CommonValidators, getValidationMessage } from '../../../../services/validation/common-validators';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

gsap.registerPlugin();

@Component({
  selector: 'app-project-creation',
  templateUrl: './project-creation.component.html',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, FormInputComponent, SmartContainerComponent, ClearConfirmModalComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class ProjectCreationComponent implements OnInit, AfterViewInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Project Creation',
    redirectURL: '/project-creation-list',
    listRoute: '/project-creation-list',
    rightButtonText: 'List',
    skipValidation: true
  };

  projectForm!: FormGroup;
  companies: any[] = [];
  cities: any[] = [];
  workTypes: any[] = [];
  projectIncharges: any[] = [];

  // Formatted options for dropdowns
  companyOptions: SelectOption[] = [];
  cityOptions: SelectOption[] = [];
  workTypeOptions: SelectOption[] = [];
  projectInchargeOptions: SelectOption[] = [];

  // Validation state - SIMPLIFIED
  showAlertModal = false;
  alertModalMessage = '';

  uploadedImageFile: File | null = null;
  imagePreviewUrl = '';
  uploadedFileName = '';
  uploadedFileSize = 0;
  updateId: number | null = null;

  projectStatuses: SelectOption[] = [
    { value: 'R', label: 'OnGoing' },
    { value: 'D', label: 'Dropped' },
    { value: 'C', label: 'Completed' },
  ];
  
  isLoading = false;
  isEditMode = false;
  currentProjectId?: number;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private projectService: ProjectService,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdownData();

    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode && id) {
        this.updateId = Number(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        this.loadDropdownData().then(() => {
          this.loadProject(this.updateId!);
        });
      }
    });
  }

  handleRedirect(): void {
    this.router.navigate(['/project-creation-list']);
  }

  loadProject(id: number): void {
    this.isLoading = true;

    this.projectService.getProjectById(id).subscribe({
      next: (res) => {
        const data = res.success && res.result ? res.result : res;

        if (!data) {
          return;
        }

        // Helper: Find ID by name (case-insensitive, trimmed)
        const findIdByName = (options: any[], nameFromApi: string): number => {
          if (!nameFromApi) return 0;
          const trimmedName = nameFromApi.trim();
          const match = options.find(
            (opt) => opt.name.trim().toLowerCase() === trimmedName.toLowerCase()
          );
          return match ? match.id : 0;
        };

        // Reverse lookup missing IDs using names
        const resolvedCompanyID =
          data.companyID && data.companyID > 0
            ? data.companyID
            : findIdByName(this.companies, data.companyName);

        const resolvedCityID =
          data.cityID && data.cityID > 0 ? data.cityID : findIdByName(this.cities, data.cityName);

        const resolvedWorkTypeID =
          data.buildingTypeId && data.buildingTypeId > 0
            ? data.buildingTypeId
            : findIdByName(this.workTypes, data.buildingTypeName);

        // Now patch the form with resolved correct IDs
        this.projectForm.patchValue({
          projectName: data.projectName?.trim(),
          prefix: data.prefix?.trim().toUpperCase() || '',
          date: this.formatDateForInput(data.startingDate),
          companyID: resolvedCompanyID,
          projectInchargeID: data.projectInchargeID || 0,
          typeofWorkID: resolvedWorkTypeID,
          contactPerson: data.contactPerson,
          contactNo: data.contactNo,
          cityID: resolvedCityID,
          projectAddress: data.projectAddress,
          projectStatus: data.projectStatus,
          active: data.active === 'Y',
        });

        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
      },
    });
  }

  ngAfterViewInit(): void {
    this.animateFormEntrance();
  }

  initializeForm(): void {
    this.projectForm = this.fb.group({
      projectName: ['', Validators.required],
      prefix: ['', [Validators.required, Validators.maxLength(5), CommonValidators.prefix()]],
      date: [this.getCurrentDate(), Validators.required],
      companyID: [null, Validators.required],
      projectInchargeID: [null, Validators.required],
      typeofWorkID: [null, Validators.required],
      contactPerson: ['', Validators.required],
      contactNo: ['', [Validators.required]],
      cityID: [null, Validators.required],
      projectAddress: ['', Validators.required],
      projectStatus: ['R', Validators.required],
      active: [true],
    });

    // Auto-trim prefix + convert to uppercase as user types
    this.projectForm.get('prefix')?.valueChanges.subscribe((value) => {
      if (value && typeof value === 'string') {
        const trimmed = value.trim().toUpperCase();
        if (trimmed !== value) {
          this.projectForm.get('prefix')?.setValue(trimmed, { emitEvent: false });
        }
      }
    });
  }

 loadDropdownData(): Promise<void> {
    return new Promise((resolve, reject) => {
      forkJoin({
        companies: this.projectService.getCompany(),
        cities: this.projectService.getCity(),
        workTypes: this.projectService.getWorkType(),
        employees: this.projectService.getEmployee(),
      }).subscribe({
        next: ({ companies, cities, workTypes, employees }) => {
          this.companyOptions = (companies.result || []).map((c: any) => ({ value: c.id, label: c.companyName }));
          this.cityOptions = (cities.result || []).map((c: any) => ({ value: c.id, label: c.cityName }));
          this.workTypeOptions = (workTypes.result || []).map((w: any) => ({ value: w.id, label: w.buildingTypeName }));
          this.projectInchargeOptions = (employees.result || []).map((e: any) => ({ value: e.id, label: e.employeeName }));
          resolve();
        },
        error: reject,
      });
    });
  }


  getError(fieldName: string): string {
    const control = this.projectForm.get(fieldName);
    if (!control || !control.errors || !control.touched) {
      return '';
    }
    return getValidationMessage(fieldName, control.errors);
  }


 onSave(): void {
    this.projectForm.markAllAsTouched();

    if (this.projectForm.invalid) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.isLoading = true;

    const f = this.projectForm.value;

    const payload = {
      id: this.isEditMode && this.updateId ? this.updateId : 0,
      projectName: f.projectName.trim().replace(/\s+/g, ' '),

      prefix: f.prefix.trim().toUpperCase(),
      startingDate: f.date,
      companyID: +f.companyID,
      // projectInchargeID: +f.projectInchargeID,
      projectInchargeID: +f.projectInchargeID,
      buildingTypeId: +f.typeofWorkID,
      contactPerson: f.contactPerson.trim(),
      contactNo: f.contactNo.trim(),
      cityID: +f.cityID,
      projectAddress: f.projectAddress.trim(),
      projectStatus: f.projectStatus,
      active: f.active ? 'Y' : 'N',
      createdBy: 1,
      createdDt: new Date().toISOString(),
    };

    this.projectService.saveProject(payload).subscribe({
      next: (response) => {
        // Check if response.success is false
        if (response.success === false) {
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';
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
        const apiMessage = response?.message || 'Project Saved Successfully!';
        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Project List',
            onCTA: () => this.router.navigate(['/project-creation-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/project-creation-list',
          });
          this.isLoading = false;
        });
      },
      error: (err: any) => {
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.isLoading = false;
      },
    });
  }

  clearFieldError(fieldName: string): void {
    const control = this.projectForm.get(fieldName);

    // Only clear if the field is valid
    if (control && control.valid) {
      // Error will be cleared automatically when field is valid
    }
  }


 getCurrentDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  onClear(): void {
    this.animateClear();
    setTimeout(() => this.resetForm(), 300);
  }

  onCancel(): void {
    if (this.isEditMode) {
      const target = this.containerConfig?.listRoute || '/project-creation-list';
      this.router.navigate([target]);
      return;
    }
   this.resetForm();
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
  
  resetForm(): void {
    // Preserve the current date
    const currentDate = this.projectForm.get('date')?.value || this.getCurrentDate();

    this.projectForm.reset({
      active: true,
      date: currentDate
    });
    this.isEditMode = false;
    this.currentProjectId = undefined;
  }

  // Animation Methods (keep as is)
  animateFormEntrance(): void {
    gsap.from('.form-field', {
      duration: 0.6,
      opacity: 0,
      y: 30,
      stagger: 0.08,
      ease: 'power3.out',
    });
    gsap.from('.toggle-container', {
      duration: 0.5,
      opacity: 0,
      x: -20,
      delay: 0.5,
    });
  }

  animateFieldInteraction(): void {
    gsap.to('.form-field:focus-within', { scale: 1.01, duration: 0.2 });
  }

  animateSaveButton(): void {
    gsap.to('.save-btn', { scale: 0.95, duration: 0.1, yoyo: true, repeat: 1 });
  }

  animateClear(): void {
    gsap.to('.form-field', {
      opacity: 0.5,
      duration: 0.2,
      stagger: 0.03,
      yoyo: true,
      repeat: 1,
    });
  }

  animateSuccess(): void {
    gsap.fromTo(
      '.save-btn',
      { backgroundColor: '#10b981' },
      { backgroundColor: '#2563eb', duration: 0.6 }
    );
  }

  animateError(): void {
    gsap.to('.form-container', {
      x: -10,
      duration: 0.1,
      yoyo: true,
      repeat: 5,
    });
  }

  animateToggle(): void {
    gsap.to('.toggle-switch', {
      scale: 1.1,
      duration: 0.2,
      yoyo: true,
      repeat: 1,
    });
  }

  shakeInvalidFields(): void {
    gsap.to('.ng-invalid.ng-touched', {
      x: -5,
      duration: 0.1,
      yoyo: true,
      repeat: 5,
    });
  }

  formatDate(date: string): string {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${year}-${month}-${day}`;
  }

  formatDateForInput(date: string): string {
    return new Date(date).toISOString().split('T')[0];
  }
}
