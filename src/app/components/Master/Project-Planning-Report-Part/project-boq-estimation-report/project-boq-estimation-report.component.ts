import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { ProjectBoqEstimationReportService } from './project-boq-estimation-report.service';
import { generateBoqEstimationPDF } from './project-boq-estimation-report-pdf.service';
import { generateBoqEstimationExcel } from './project-boq-estimation-report-excel.service';

@Component({
  selector: 'app-project-boq-estimation-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './project-boq-estimation-report.component.html',
})
export class ProjectBoqEstimationReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Alert
  showAlertModal  = false;
  alertModalMessage = '';

  // Loading flags
  projectsLoading    = false;
  sitesLoading       = false;
  boqMainHeadsLoading = false;
  boqHeadsLoading    = false;
  isGenerating       = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions:   any[] = [];

  originalSites: any[] = [];
  siteOptions:   any[] = [];

  originalBoqMainHeads: any[] = [];
  boqMainHeadOptions:   any[] = [];

  originalBoqHeads: any[] = [];
  boqHeadOptions:   any[] = [];

  reportTypeOptions = [
    { value: 'P', label: 'PDF'   },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters / Project Planning',
    breadcrumbSuffix: 'Project BOQ Estimation Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: ProjectBoqEstimationReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchBoqMainHeads();
  }

  initializeForm(): void {
    this.reportForm = this.fb.group({
      projectId:      [null, Validators.required],
      siteId:         [null, Validators.required],
      mainheadId:     [null],
      headId:         [null],
      reportType:     ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize:    ['a4'],
    });

    this.reportForm.get('projectId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((projectId: number) => {
        this.clearFieldError('projectId');
        this.onProjectChange(projectId);
      });

    ['siteId', 'mainheadId', 'headId', 'reportType'].forEach((field) => {
      this.reportForm.get(field)?.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService.getProjects()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];
          this.projectOptions   = this.originalProjects.map((p: any) => ({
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

  onProjectChange(projectId: number): void {
    this.reportForm.patchValue({ siteId: null, headId: null }, { emitEvent: false });
    this.siteOptions     = [];
    this.boqHeadOptions  = [];

    if (!projectId) return;
    this.fetchSites(projectId);
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.reportService.getSitesByProject(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalSites = res.result;
            this.siteOptions   = res.result.map((s: any) => ({
              value: s.id,
              label: s.siteName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching sites:', err),
        complete: () => {
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onSiteChange(siteId: number): void {
    this.reportForm.patchValue({ headId: null }, { emitEvent: false });
    this.boqHeadOptions = [];

    const projectId = this.reportForm.get('projectId')?.value;
    if (!projectId || !siteId) return;
    this.fetchBoqHeads(projectId, siteId);
  }

  fetchBoqMainHeads(): void {
    this.boqMainHeadsLoading = true;
    this.reportService.getBoqMainHeads()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalBoqMainHeads = res.result;
            this.boqMainHeadOptions   = res.result.map((m: any) => ({
              value: m.id,
              label: m.boqMainHeadName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching BOQ main heads:', err),
        complete: () => {
          this.boqMainHeadsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchBoqHeads(projectId: number, siteId: number): void {
    this.boqHeadsLoading = true;
    this.reportService.getBoqHeadItems(projectId, siteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalBoqHeads = res.result;
            this.boqHeadOptions   = res.result.map((h: any) => ({
              value: h.headId,
              label: h.headItemName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching BOQ heads:', err),
        complete: () => {
          this.boqHeadsLoading = false;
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
    this.isGenerating = true;

    this.reportService
      .getBoqEstimationReport(
        formValue.projectId,
        formValue.siteId,
        formValue.headId     || null,
        formValue.mainheadId || null,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (
            !reportData?.success ||
            !reportData?.result ||
            (Array.isArray(reportData.result) && reportData.result.length === 0)
          ) {
            this.showAlert(
              typeof reportData?.result === 'string'
                ? reportData.result
                : 'No data found for the selected filters',
            );
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.projectId)?.projectName?.trim() || '-';
          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.siteId)?.siteName?.trim() || '-';
          const mainHeadLabel =
            this.originalBoqMainHeads.find((m) => m.id === formValue.mainheadId)?.boqMainHeadName?.trim() || 'All';
          const headLabel =
            this.originalBoqHeads.find((h) => h.headId === formValue.headId)?.headItemName?.trim() || 'All';

          const filters = {
            projectName:    projectLabel,
            siteName:       siteLabel,
            boqMainHeadName: mainHeadLabel,
            boqHeadName:    headLabel,
          };

          if (formValue.reportType === 'P') {
            try {
              await generateBoqEstimationPDF(reportData.result, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize:    formValue.pdfPageSize    || 'a4',
                fontSize:    8,
              });
            } catch (error) {
              console.error('PDF generation error:', error);
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateBoqEstimationExcel(reportData.result, filters);
            } catch (error) {
              console.error('Excel generation error:', error);
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          }
        },
        error: (error) => {
          console.error('Error fetching report data:', error);
          this.isGenerating = false;
          this.showAlert('Failed to generate report. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  onClear(): void {
    this.reportForm.reset({
      projectId:      null,
      siteId:         null,
      mainheadId:     null,
      headId:         null,
      reportType:     'P',
      pdfOrientation: 'landscape',
      pdfPageSize:    'a4',
    });

    this.siteOptions    = [];
    this.boqHeadOptions = [];
    this.fieldValidationErrors = {};
    this.validationErrors      = {};

    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
     
      this.showAlertModal    = true;
      this.cdr.detectChanges();
      setTimeout(() => this.cdr.detectChanges(), 0);
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal    = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  private showFieldValidationErrors(): void {
    const controls = this.reportForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors      = {};

    Object.keys(controls).forEach((key) => {
      const control = controls[key];
      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key]      = this.getValidationErrorMessage(key);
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
