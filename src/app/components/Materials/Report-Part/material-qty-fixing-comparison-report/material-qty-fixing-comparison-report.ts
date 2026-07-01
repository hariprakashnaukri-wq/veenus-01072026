// src/app/components/Accounts/Voucher/material-qty-fixing-comparison/material-qty-fixing-comparison.component.ts
import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { MaterialQtyFixingComparisonService } from './material-qty-fixing-comparison.service';
import { generateMaterialQtyFixingComparisonPDF } from './material-qty-fixing-comparison-pdf.service';
import { generateMaterialQtyFixingComparisonExcel } from './material-qty-fixing-comparison-excel.service';

@Component({
  selector: 'app-material-qty-fixing-comparison',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './material-qty-fixing-comparison-report.html',
})
export class MaterialQtyFixingComparisonComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  projectsLoading: boolean = false;

  originalProjects: any[] = [];
  projectOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Material Qty Fixing Comparison',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: MaterialQtyFixingComparisonService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
  }

  initializeForm(): void {
    this.reportForm = this.fb.group({
      ProjectId: [null],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm.get('ProjectId')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ProjectId'));

    this.reportForm.get('ReportType')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService.getProjectsBasedOnUserAllocation()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];
          this.projectOptions = this.originalProjects.map((p: any) => ({
            value: p.id,
            label: p.projectName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching projects:', err),
        complete: () => {
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) this.fieldValidationErrors[fieldName] = false;
    if (this.validationErrors[fieldName]) delete this.validationErrors[fieldName];
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.reportForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';
    if (control.errors['required']) return 'Required';
    return '';
  }

  async onGenerateReport(): Promise<void> {
    this.reportForm.markAllAsTouched();
    if (this.reportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.reportForm.getRawValue();

    this.isGenerating = true;

    this.reportService.getMaterialQtyFixComparison(
      formValue.ProjectId || undefined,
    ).pipe(takeUntil(this.destroy$)).subscribe({
      next: async (reportData: any) => {
        this.isGenerating = false;

        if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
          const msg = typeof reportData?.result === 'string' ? reportData.result : 'No data found for the selected filters';
          this.showAlert(msg);
          return;
        }

        const projectLabel = this.originalProjects.find(p => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';

        const filters = {
          projectName: projectLabel,
        };

        if (formValue.ReportType === 'P') {
          await generateMaterialQtyFixingComparisonPDF(reportData.result, filters, {
            orientation: formValue.pdfOrientation || 'landscape',
            pageSize: formValue.pdfPageSize || 'a4',
            fontSize: 10,
          }).catch(() => this.showAlert('Error generating PDF'));
        } else {
          await generateMaterialQtyFixingComparisonExcel(reportData.result, filters)
            .catch(() => this.showAlert('Error generating Excel'));
        }
      },
      error: () => {
        this.isGenerating = false;
        this.showAlert('Failed to generate report. Please try again.');
      }
    });
  }

  onClear(): void {
    this.reportForm.reset({
      ProjectId: null,
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  private showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    Object.keys(this.reportForm.controls).forEach(key => {
      const ctrl = this.reportForm.get(key);
      if (ctrl?.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });
    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}