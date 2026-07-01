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
import { MaterialRateListReportService } from './material-rate-list-report.service';
import { generateMaterialRateListPDF } from './material-rate-list-report-pdf.service';
import { generateMaterialRateListExcel } from './material-rate-list-report-excel.service';

@Component({
  selector: 'app-material-rate-list-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './material-rate-list-report.component.html',
})

export class MaterialRateListReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Loading flags
  materialHeadsLoading: boolean = false;

  // Dropdown data
  originalMaterialHeads: any[] = [];
  materialHeadOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Material Rate List Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: MaterialRateListReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchMaterialHeads();
  }

  initializeForm(): void {
    this.reportForm = this.fb.group({
      MaterialHeadID: [null],
      MaterialName: [''],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm
      .get('MaterialHeadID')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('MaterialHeadID'));

    this.reportForm
      .get('MaterialName')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('MaterialName'));

    this.reportForm
      .get('ReportType')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.reportService
      .getMaterialHeadItems()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterialHeads = res?.result ?? [];
          this.materialHeadOptions = this.originalMaterialHeads.map((h: any) => ({
            value: h.id,
            label: h.materialHeadName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching material heads:', err),
        complete: () => {
          this.materialHeadsLoading = false;
          this.cdr.detectChanges();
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
    const materialHeadId = formValue.MaterialHeadID ?? 0;
    const materialName = (formValue.MaterialName || '').trim();
    this.isGenerating = true;

    this.reportService
      .getMaterialLastRateReportList(materialHeadId, materialName || undefined)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;
          if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
            this.showAlert(reportData?.result || 'No data found for the selected filters');
            return;
          }

          const materialHeadLabel =
            this.originalMaterialHeads.find((h) => h.id === formValue.MaterialHeadID)
              ?.materialHeadName?.trim() || 'All';

          const filters = {
            materialHeadName: materialHeadLabel,
            materialName: materialName || 'All',
          };

          if (formValue.ReportType === 'P') {
            try {
              await generateMaterialRateListPDF(reportData.result, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
                fontSize: 10,
              });
            } catch (error) {
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateMaterialRateListExcel(reportData.result, filters);
            } catch (error) {
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          }
        },
        error: (error) => {
          this.isGenerating = false;
          this.showAlert('Failed to generate report. Please try again.');
        },
      });
  }

  onClear(): void {
    this.reportForm.reset({
      MaterialHeadID: null,
      MaterialName: '',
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

      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  private showFieldValidationErrors(): void {
    const controls = this.reportForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach((key) => {
      const control = controls[key];
      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });

    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
