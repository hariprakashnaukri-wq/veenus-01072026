import { ChangeDetectorRef, Component, ElementRef, NgZone, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MrnReposervice } from './mrn-reportservice';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ActivatedRoute, Router } from '@angular/router';
import { generateMrnExcelData } from './mrn-report-excel.service';
import { generateMrnReportPDF } from './mrn-report-pdf.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-mrn-report',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FontAwesomeModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './mrn-report.html',
})

export class MrnReport implements OnInit {

  mrnreportForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  maxDate: string = '';
  isGenerating = false;
  showAlertModal = false;
  alertModalMessage = '';
  projectsLoading = false;
  materialHeadsLoading = false;
  projectOptions: any[] = [];
  materialHeadOptions: any[] = [];

  sitesLoading = false;
  originalSites: any[] = [];
  siteOptions: any[] = [];

  headsLoading = false;
  originalHeads: any[] = [];
  headOptions: any[] = [];

  subHeadsLoading = false;
  originalSubHeads: any[] = [];
  subHeadOptions: any[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'MRN Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  mrnReportData: any[] = [];
  selectedProjectId: number | null = null;
  isMobileSession = false;
  selectedMaterialId: number | null = null;
  projectList: { id: number; projectName: string }[] = [];
  materialList: { id: number; materialName: string }[] = [];
  private today: string = '';
  private firstDayOfMonth: string = '';
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private mrnService: MrnReposervice,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
  ) { }

  ngOnInit(): void {
    this.today = this.getCurrentDate();
    const now = new Date();
    this.firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString().split('T')[0];
    this.maxDate = this.today;

    this.initializeForm();

    const qp = this.route.snapshot.queryParamMap;
    const isMobile = !!qp.get('access_token');
    this.isMobileSession = isMobile;

    if (isMobile) {
      const fromDate = qp.get('fromDate') ?? this.firstDayOfMonth;
      const toDate = qp.get('toDate') ?? this.today;

      // FIX 1: Use !== null check instead of truthiness so "0" is not skipped.
      // FIX 2: Treat 0 as null — mobile sends 0 to mean "All".
      // FIX 3: Use 'materialId' (capital I) to match the URL query param.
      const rawProjectId = qp.get('projectId') !== null ? Number(qp.get('projectId')) : null;
      const rawMaterialId = qp.get('materialId') !== null ? Number(qp.get('materialId')) : null;

      const projectId = rawProjectId === 0 ? null : rawProjectId;
      const materialId = rawMaterialId === 0 ? null : rawMaterialId;

      // FIX 4: Form field is 'materialid' (lowercase d) — must match initializeForm().
      this.mrnreportForm.patchValue({ fromDate, toDate, projectId, materialid: materialId });

      Promise.all([
        this.loadProjectsNamesAsync(),
        this.loadMaterialsNamesAsync(),
      ]).then(() => this.onGenerateReport());

    } else {
      this.loadProjectsNames();
      this.loadMaterialsNames();
      this.loadHeads();
      this.loadSubHeads();
    }
  }

  private loadProjectsNamesAsync(): Promise<void> {
    return new Promise(resolve => {
      this.mrnService.getProjectNames()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            if (res?.success) {
              this.projectList = res.result || [];
              this.projectOptions = this.projectList.map(p => ({
                label: p.projectName, value: p.id
              }));
            }
            resolve();
          },
          error: () => resolve(),
        });
    });
  }

  private loadMaterialsNamesAsync(): Promise<void> {
    return new Promise(resolve => {
      this.mrnService.getMaterialNames()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            if (res?.success) {
              this.materialList = res.result || [];
              this.materialHeadOptions = this.materialList.map(m => ({
                label: m.materialName, value: m.id
              }));
            }
            resolve();
          },
          error: () => resolve(),
        });
    });
  }

  initializeForm(): void {

    this.mrnreportForm = this.fb.group({
      fromDate: [this.firstDayOfMonth, Validators.required],
      toDate: [this.today, Validators.required],
      projectId: [null],
      siteName: [''],
      materialHeadName: [''],
      materialSubHead: [''],
      materialid: [null],
      exportFormat: ['pdf', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
      pdfFontSize: [10],
    });

    this.mrnreportForm.get('fromDate')?.valueChanges.subscribe(() => this.clearFieldError('fromDate'));
    this.mrnreportForm.get('toDate')?.valueChanges.subscribe(() => this.clearFieldError('toDate'));
    this.mrnreportForm.get('projectId')?.valueChanges.subscribe((val) => {
      this.clearFieldError('projectId');
      this.onProjectChange(val);
    });
    this.mrnreportForm.get('siteName')?.valueChanges.subscribe(() => this.clearFieldError('siteName'));
    this.mrnreportForm.get('materialHeadName')?.valueChanges.subscribe((val) => this.onHeadChange(val));
    this.mrnreportForm.get('materialSubHead')?.valueChanges.subscribe(() => this.clearFieldError('materialSubHead'));
    this.mrnreportForm.get('materialid')?.valueChanges.subscribe(() => this.clearFieldError('materialid'));

  }

  getCurrentDate(): string {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${today.getFullYear()}-${month}-${day}`;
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

  loadProjectsNames(): void {
    this.projectsLoading = true;
    this.mrnService
      .getProjectNames()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.projectList = res.result || [];
            this.projectOptions = this.projectList.map((p) => ({
              label: p.projectName,
              value: p.id
            }));
            this.mrnreportForm.patchValue({ projectId: this.selectedProjectId });
          }
          this.projectsLoading = false;
        },
        error: () => (this.projectsLoading = false),
      });
  }

  loadMaterialsNames(): void {
    this.materialHeadsLoading = true;
    this.mrnService
      .getMaterialNames()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.materialList = res.result || [];
            this.materialHeadOptions = this.materialList.map((m) => ({
              label: m.materialName,
              value: m.id
            }));
            this.mrnreportForm.patchValue({ materialid: this.selectedMaterialId });
          }
          this.materialHeadsLoading = false;
        },
        error: () => (this.materialHeadsLoading = false),
      });
  }

  onProjectChange(projectId: number | null): void {
    this.mrnreportForm.patchValue({ siteName: '' }, { emitEvent: false });
    this.siteOptions = [];
    this.originalSites = [];
    if (projectId) this.fetchSites(projectId);
  }

  onHeadChange(headName: string): void {
    this.mrnreportForm.patchValue({ materialSubHead: '' }, { emitEvent: false });
    this.subHeadOptions = [];
    this.originalSubHeads = [];

    if (!headName) {
      this.loadSubHeads();
      return;
    }
    const head = this.originalHeads.find((h: any) => h.materialHeadName?.trim() === headName.trim());
    if (head) this.loadSubHeadsByHead(head.id);
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.mrnService.getSitesByProject(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.originalSites = res.result || [];
            this.siteOptions = this.originalSites.map((s: any) => ({
              label: s.siteName?.trim() || '',
              value: s.siteName?.trim() || '',
            }));
          }
        },
        complete: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
      });
  }

  loadHeads(): void {
    this.headsLoading = true;
    this.mrnService.getMaterialHeads()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.originalHeads = res.result;
            this.headOptions = res.result.map((h: any) => ({
              label: h.materialHeadName?.trim() || '',
              value: h.materialHeadName?.trim() || '',
            }));
          }
        },
        complete: () => { this.headsLoading = false; this.cdr.detectChanges(); },
      });
  }

  loadSubHeads(): void {
    this.subHeadsLoading = true;
    this.mrnService.getMaterialSubHeads()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.originalSubHeads = res.result || [];
            this.subHeadOptions = this.originalSubHeads.map((sh: any) => ({
              label: sh.materialSubName?.trim() || '',
              value: sh.materialSubName?.trim() || '',
            }));
          }
        },
        complete: () => { this.subHeadsLoading = false; this.cdr.detectChanges(); },
      });
  }

  loadSubHeadsByHead(headId: number): void {
    this.subHeadsLoading = true;
    this.mrnService.getMaterialSubHeadsByHead(headId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.originalSubHeads = res.result;
            this.subHeadOptions = res.result.map((sh: any) => ({
              label: sh.materialSubName?.trim() || '',
              value: sh.materialSubName?.trim() || '',
            }));
          }
        },
        complete: () => { this.subHeadsLoading = false; this.cdr.detectChanges(); },
      });
  }

  clearFieldError(fieldName: string): void {
    this.fieldValidationErrors[fieldName] = false;
    delete this.validationErrors[fieldName];
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onGenerateReport(): void {

    this.mrnreportForm.markAllAsTouched();

    if (this.mrnreportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.mrnreportForm.getRawValue();


    if (new Date(formValue.fromDate) > new Date(formValue.toDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    const selectedSite = this.originalSites.find(
      (s: any) => s.siteName?.trim() === formValue.siteName?.trim()
    );
    const selectedHead = this.originalHeads.find(
      (h: any) => h.materialHeadName?.trim() === formValue.materialHeadName?.trim()
    );
    const selectedSubHead = this.originalSubHeads.find(
      (sh: any) => sh.materialSubName?.trim() === formValue.materialSubHead?.trim()
    );

    this.isGenerating = true;

    this.mrnService
      .getMrnReport(
        formValue.fromDate,
        formValue.toDate,
        formValue.projectId,
        formValue.materialid,
        selectedSite?.id || null,
        selectedHead?.id || null,
        selectedSubHead?.id || null,
      ).pipe(takeUntil(this.destroy$)).subscribe({

        next: async (res: any) => {
          if (!res?.success || !Array.isArray(res?.result) || res.result.length === 0) {
            this.showAlert(res?.result || 'No data found for the selected filters');
            this.isGenerating = false;
            return;
          }

          this.mrnReportData = res.result;

          const selectedProject = this.projectList.find(
            p => p.id === formValue.projectId
          );

          const selectedMaterial = this.materialList.find(
            m => m.id === formValue.materialid
          );

          const filters = {
            fromDate: formValue.fromDate
              ? new Date(formValue.fromDate).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
              : 'All',

            toDate: formValue.toDate
              ? new Date(formValue.toDate).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
              : 'All',

            projectName: selectedProject?.projectName || 'All',
            siteName: formValue.siteName || 'All',
            materialHeadName: formValue.materialHeadName || 'All',
            materialSubHead: formValue.materialSubHead || 'All',
            materialName: selectedMaterial?.materialName || 'All',
          };

          if (formValue.exportFormat === 'pdf') {
            try {
              console.log('[MRN] Starting PDF generation, isMobile:', !!sessionStorage.getItem('mobile_report_session'));
              await generateMrnReportPDF(this.mrnReportData, filters, {
                orientation: formValue.pdfOrientation,
                pageSize: formValue.pdfPageSize,
                fontSize: formValue.pdfFontSize,
              });
              console.log('[MRN] generateMrnReportPDF resolved ✅');
            } catch (err) {
              console.error('[MRN] generateMrnReportPDF threw ❌', err);
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else if (formValue.exportFormat === 'excel') {
            try {
              await generateMrnExcelData(this.mrnReportData, filters);
            } catch (error) {
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          }

          this.cdr.detectChanges();
        },
        error: (err) => {
          this.showAlert('Failed to generate report');
          this.isGenerating = false;
        },
      });
  }

  private showFieldValidationErrors(): void {
    const controls = this.mrnreportForm.controls;
    Object.keys(controls).forEach((key) => {
      if (controls[key].invalid && controls[key].touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = 'Required';
      }
    });
    this.cdr.detectChanges();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onClear(): void {
    this.mrnreportForm.reset({
      fromDate: this.firstDayOfMonth,
      toDate: this.today,
      projectId: null,
      siteName: '',
      materialHeadName: '',
      materialSubHead: '',
      materialid: null,
      exportFormat: 'pdf',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
      pdfFontSize: 10
    });

    this.siteOptions = [];
    this.originalSites = [];
    this.subHeadOptions = [];
    this.originalSubHeads = [];
    this.mrnReportData = [];
    this.scrollToTop();
    this.loadSubHeads();
  }

}
