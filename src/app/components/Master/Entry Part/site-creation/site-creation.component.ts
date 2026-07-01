import {
  Component,
  OnInit,
  AfterViewInit,
  ChangeDetectorRef,
  NgZone,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SiteService } from './site.service';
import { CreateUpdateSiteDto } from './site-creation.interfaces';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

@Component({
  selector: 'app-site-creation',
  templateUrl: './site-creation.component.html',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, FormInputComponent, SmartContainerComponent, ClearConfirmModalComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class SiteCreationComponent implements OnInit {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Site Creation',
    redirectURL: '/site-creation-list',
    listRoute: '/site-creation-list',
    rightButtonText: 'List',
    skipValidation: true
  };

  siteForm!: FormGroup;

  // Dropdown raw data
  cities: any[] = [];
  workTypes: any[] = [];
  projects: any[] = [];
  projectWiseSites: any[] = [];

  // Formatted options for app-form-input
  projectOptions: SelectOption[] = [];
  cityOptions: SelectOption[] = [];
  workTypeOptions: SelectOption[] = [];

  siteStatuses: SelectOption[] = [
    { value: 'R', label: 'OnGoing' },
    { value: 'D', label: 'Dropped' },
    { value: 'C', label: 'Completed' },
  ];

  // Validation state (same as Project Creation)
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showAlertModal = false;
  alertModalMessage = '';

  isLoading = false;
  isEditMode = false;
  currentSiteId?: number;

  // Display values for 2 decimal formatting (company creation pattern)
  // displayContractValue: string = '0.00';
  // displayOpAmtRecd: string = '0.00';
  // displayOpAmtExp: string = '0.00';

  constructor(
    private fb: FormBuilder,
    private siteService: SiteService,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) { }
  ngOnInit(): void {
    this.initializeForm();
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;

      if (this.isEditMode && id) {
        this.currentSiteId = Number(id);

        // CRITICAL: Load dropdowns FIRST, then load site
        this.loadDropdownData().then(() => {
          this.fetchSiteById(this.currentSiteId!);
        });
      } else {
        this.loadDropdownData();
      }
    });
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

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  onCancel(): void {
    this.router.navigate(['/site-creation-list']);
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



  onClear(): void {
    this.clearForm();
  }

  handleRedirect(): void {
    this.router.navigate(['/site-creation-list']);
  }

  initializeForm(): void {
    this.siteForm = this.fb.group({
      siteName: ['', Validators.required],
      projectID: [null, Validators.required],
      startdate: [this.getCurrentDate(), Validators.required],
      typeofWorkID: [null, Validators.required],
      contractValue: [0.0, [Validators.required, Validators.min(0)]],
      cityID: [null, Validators.required],
      siteAddress: ['', Validators.required],
      nameofWork: ['', Validators.required],
      siteStatus: ['', Validators.required],
      opAmtRecd: [0.0, [Validators.required, Validators.min(0)]],
      opAmtExp: [0.0, [Validators.required, Validators.min(0)]],
      active: [true],
    });
  }

  loadDropdownData(): Promise<void> {
    return new Promise((resolve, reject) => {
      forkJoin({
        cities: this.siteService.getCity(),
        workTypes: this.siteService.getWorkType(),
        projects: this.siteService.getProjects(),
      }).subscribe({
        next: ({ cities, workTypes, projects }) => {
          this.cities = (cities.result || []).map((c: any) => ({
            id: c.id,
            name: c.cityName,
          }));

          this.workTypes = (workTypes.result || []).map((w: any) => ({
            id: w.id,
            name: w.buildingTypeName || w.name,
          }));

          this.projects = (projects.result || []).map((p: any) => ({
            id: p.id,
            name: p.projectName,
          }));

          // CRITICAL FIX: Convert all IDs to Number → matches backend response
          this.projectOptions = this.projects.map((p) => ({
            value: Number(p.id),
            label: p.name,
          }));

          this.cityOptions = this.cities.map((c) => ({
            value: Number(c.id),
            label: c.name,
          }));

          this.workTypeOptions = this.workTypes.map((w) => ({
            value: Number(w.id),
            label: w.name,
          }));

          resolve();
        },
        error: (err) => {
          this.alertModalMessage = 'Failed to load required data';
          this.showAlertModal = true;
          reject(err);
        },
      });
    });
  }

  fetchSiteById(id: number): void {
    this.isLoading = true;
    this.siteService.getSiteById(id).subscribe({
      next: (response: any) => {
        // Handle new response structure with result object
        let siteData = (response?.success && response?.result) ? response.result : response;

        if (!siteData) {
          this.isLoading = false;
          return;
        }

        // ──────────────────────────────────────────────────────────────
        // SMART ID RESOLUTION — Same as Project Creation (Critical!)
        // ──────────────────────────────────────────────────────────────
        const findIdByName = (options: any[], nameFromApi: string): number => {
          if (!nameFromApi || !options.length) return 0;
          const trimmedName = nameFromApi.trim();
          const match = options.find(
            (opt) => opt.name.trim().toLowerCase() === trimmedName.toLowerCase()
          );
          return match ? Number(match.id) : 0;
        };

        // Resolve Project ID
        const resolvedProjectID =
          siteData.projectID && siteData.projectID > 0
            ? Number(siteData.projectID)
            : findIdByName(this.projects, siteData.projectName || '');

        // Resolve City ID (this is the one that was breaking!)
        const resolvedCityID =
          siteData.cityID && siteData.cityID > 0
            ? Number(siteData.cityID)
            : findIdByName(this.cities, siteData.cityName || '');

        // Resolve Type of Work ID
        const resolvedWorkTypeID =
          siteData.buildingTypeId && siteData.buildingTypeId > 0
            ? Number(siteData.buildingTypeId)
            : findIdByName(this.workTypes, siteData.buildingTypeName || '');

        // ──────────────────────────────────────────────────────────────
        // Patch form with CORRECT IDs (guaranteed)
        // ──────────────────────────────────────────────────────────────
        requestAnimationFrame(() => {
          // Initialize display values with 2 decimal formatting
          const contractValue = Number(siteData.contractValue) || 0;
          const opAmtRecd = Number(siteData.opAmtRecd) || 0;
          const opAmtExp = Number(siteData.opAmtExp) || 0;

          // this.displayContractValue = contractValue.toFixed(2);
          // this.displayOpAmtRecd = opAmtRecd.toFixed(2);
          // this.displayOpAmtExp = opAmtExp.toFixed(2);

          this.siteForm.patchValue({
            siteName: (siteData.siteName || '').trim(),
            projectID: resolvedProjectID || null,
            startdate: siteData.startdate ? this.formatDateForInput(siteData.startdate) : '',
            typeofWorkID: resolvedWorkTypeID || null,
            contractValue: contractValue,
            cityID: resolvedCityID || null,
            siteAddress: (siteData.siteAddress || '').trim(),
            nameofWork: (siteData.nameofWork || '').trim(),
            siteStatus: siteData.siteStatus || 'R',
            opAmtRecd: opAmtRecd,
            opAmtExp: opAmtExp,
            active: siteData.active === 'Y' || siteData.active === true || siteData.active === 'y',
          });

          // Force Angular to recognize changes and update dropdowns
          this.cdr.detectChanges();
        });

        this.isLoading = false;
      },
      error: (err) => {
        this.alertModalMessage = 'Failed to load site data. Please try again.';
        this.showAlertModal = true;
        this.isLoading = false;
      },
    });
  }

  onSave(): void {
    if (this.siteForm.invalid) {
      this.siteForm.markAllAsTouched();
      this.showFieldValidationErrors();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    this.isLoading = true;
    const formValue = this.siteForm.value;
    const payload: CreateUpdateSiteDto = {
      id: this.isEditMode ? this.currentSiteId || 0 : 0,
      siteName: formValue.siteName.trim().replace(/\s+/g, ' '),
      projectID: +formValue.projectID,
      buildingTypeId: +formValue.typeofWorkID,
      contractValue: +formValue.contractValue,
      siteAddress: formValue.siteAddress.trim(),
      nameofWork: formValue.nameofWork.trim(),
      cityID: +formValue.cityID,
      siteStatus: formValue.siteStatus,
      startdate: formValue.startdate,
      opAmtRecd: +formValue.opAmtRecd,
      opAmtExp: +formValue.opAmtExp,
      active: formValue.active ? 'Y' : 'N',
      createdBy: 1,
      cityName: 'string',
      projectName: 'string',
      workTypeName: 'string',
      createdName: 'string',
      createdDt: new Date().toISOString(),
    };

    const apiCall = this.isEditMode
      ? this.siteService.saveSite(payload)
      : this.siteService.saveSite(payload);

    apiCall.subscribe({
      next: (response: any) => {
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
        const apiMessage = response?.message || (this.isEditMode ? 'Site Updated Successfully!' : 'Site Created Successfully!');
        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Site List',
            onCTA: () => this.router.navigate(['/site-creation-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/site-creation-list',
          });

          if (!this.isEditMode) this.clearForm();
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

  // Validation Methods (Required for app-form-input)
  showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(this.siteForm.controls).forEach((key) => {
      const control = this.siteForm.get(key);
      if (control?.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.siteForm.get(fieldName);
    if (!control?.errors || !control.touched) return '';
    return 'Required';
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  // Mirror ProjectCreation behavior: clear validation flags when field becomes valid,
  // otherwise gently hide errors while user types by marking untouched.
  onFieldInput(fieldName: string): void {
    const control = this.siteForm.get(fieldName);
    if (!control) return;

    if (control.valid) {
      if (this.fieldValidationErrors[fieldName]) this.fieldValidationErrors[fieldName] = false;
      if (this.validationErrors[fieldName]) delete this.validationErrors[fieldName];
    } else {
      // Hide the error while the user is typing
      control.markAsUntouched();
    }
  }

  clearForm(): void {
    // Preserve the current start date
    const currentStartDate = this.siteForm.get('startdate')?.value || this.getCurrentDate();

    // Reset display values
    // this.displayContractValue = '0.00';
    // this.displayOpAmtRecd = '0.00';
    // this.displayOpAmtExp = '0.00';

    this.siteForm.reset({
      active: true,
      contractValue: 0.0,
      opAmtRecd: 0.0,
      opAmtExp: 0.0,
      startdate: currentStartDate
    });

    this.fieldValidationErrors = {};
    this.validationErrors = {};
  }

  formatDateForInput(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  }

  // Cascading Dropdown Methods
  onProjectChange(projectId: number): void {
    console.log('Project changed:', projectId);

    if (!projectId) {
      this.projectWiseSites = [];
      this.siteForm.patchValue({
        cityID: null,
        siteAddress: '',
        typeofWorkID: null
      });
      return;
    }

    // Fetch sites for the selected project
    this.siteService.getProjectWiseSiteList(projectId).subscribe({
      next: (response) => {
        if (response.success && response.result && response.result.length > 0) {
          this.projectWiseSites = response.result;
          console.log('Project wise sites:', this.projectWiseSites);

          const firstSite = response.result[0];
          this.siteForm.patchValue({
            cityID: Number(firstSite.cityID),
            siteAddress: firstSite.siteAddress,
              typeofWorkID: Number(firstSite.buildingTypeId)
          });

          // Force change detection
          this.cdr.detectChanges();

          // Clear validation errors for these fields
          this.clearFieldError('cityID');
          this.clearFieldError('siteAddress');
            this.clearFieldError('typeofWorkID');

          console.log('Form values after auto-fill:', this.siteForm.value);
        } else {
          console.log('No sites found for this project');
          this.projectWiseSites = [];
        }
      },
      error: (err) => {
        console.error('Error fetching project-wise sites:', err);
        this.projectWiseSites = [];
      },
    });
  }

  // Add this property
  activeTab: 'basic' | 'contact' | 'financial' | 'bank' = 'basic';

  // Add these methods
  nextTab(): void {
    const tabs: Array<'basic' | 'contact' | 'financial' | 'bank'> = [
      'basic',
      'contact',
      'financial',
      'bank',
    ];
    const currentIndex = tabs.indexOf(this.activeTab);
    if (currentIndex < tabs.length - 1) {
      this.activeTab = tabs[currentIndex + 1];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  previousTab(): void {
    const tabs: Array<'basic' | 'contact' | 'financial' | 'bank'> = [
      'basic',
      'contact',
      'financial',
      'bank',
    ];
    const currentIndex = tabs.indexOf(this.activeTab);
    if (currentIndex > 0) {
      this.activeTab = tabs[currentIndex - 1];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  allowNumbersOnly(event: KeyboardEvent): boolean {
    // Basic number validation helper - keep if used elsewhere or remove
    // (This was used by the manual inputs, but might be useful utility)
    const controlKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (controlKeys.includes(event.key)) return true;
    if (event.key >= '0' && event.key <= '9') return true;
    if (event.key === '.') {
      const input = event.target as HTMLInputElement;
      return !(input.value && input.value.includes('.'));
    }
    event.preventDefault();
    return false;
  }

}
