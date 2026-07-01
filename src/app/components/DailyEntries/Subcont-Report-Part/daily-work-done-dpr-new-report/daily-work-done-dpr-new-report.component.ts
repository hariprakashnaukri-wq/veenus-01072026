import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { SmartContainerConfig, SmartContainerComponent } from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { DailyWorkDoneDprNewReportService } from './daily-work-done-dpr-new-report.service';
import { generateDprNewReportPDF } from './daily-work-done-dpr-new-report-pdf.service';

@Component({
  selector: 'app-daily-work-done-dpr-new-report',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './daily-work-done-dpr-new-report.component.html',
})
export class DailyWorkDoneDprNewReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors:      { [key: string]: string }  = {};

  showAlertModal    = false;
  alertModalMessage = '';

  projectsLoading        = false;
  sitesLoading           = false;
  subContractorsLoading  = false;
  headItemsLoading       = false;
  subItemsLoading        = false;
  preparedByLoading      = false;
  isGenerating           = false;

  projectOptions:       any[] = [];
  siteOptions:          any[] = [];
  subContractorOptions: any[] = [];
  headItemOptions:      any[] = [];
  subItemOptions:       any[] = [];
  preparedByOptions:    any[] = [];

  private originalProjects:      any[] = [];
  private originalSubContractors:any[] = [];
  private originalHeadItems:     any[] = [];
  private originalSubItems:      any[] = [];
  private originalPreparedBy:    any[] = [];

  workTypeOptions = [
    { value: 'RAT', label: 'Rate Work' },
    { value: 'NMR', label: 'NMR Work' },
  ];

  groupByOptions = [
    { value: '1', label: 'Project' },
    { value: '2', label: 'Abstract' },
  ];

  pdfOrientationOptions = [
    { value: 'landscape', label: 'Landscape' },
    { value: 'portrait',  label: 'Portrait' },
  ];

  pdfPageSizeOptions = [
    { value: 'a3',     label: 'A3' },
    { value: 'a4',     label: 'A4' },
    { value: 'letter', label: 'Letter' },
    { value: 'legal',  label: 'Legal' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Daily Work Done - DPR Report',
    redirectURL:      '',
    rightButtonText:  '',
    isListScreen:     false,
    hideCTA:          true,
  };

  constructor(
    private fb:      FormBuilder,
    private service: DailyWorkDoneDprNewReportService,
    private cdr:     ChangeDetectorRef,
    private ngZone:  NgZone,
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadProjects();
    this.loadSubContractors();
    this.loadPreparedBy();
  }

  private getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  initForm(): void {
    const today = this.getCurrentDate();
    this.reportForm = this.fb.group({
      ProjectId:       [null],
      SiteId:          [null],
      SubContractorId: [null],
      HeadItemId:      [null],
      SubItemId:       [null],
      EmployeeId:      [null],
      FromDate:        [today, Validators.required],
      ToDate:          [today, Validators.required],
      WorkType:        [null],
      GroupBy:         ['1'],
      pdfOrientation:  ['landscape'],
      pdfPageSize:     ['a3'],
    });

    const fields = ['FromDate', 'ToDate'];
    fields.forEach(f => {
      this.reportForm.get(f)?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(f));
    });
  }

  // ── Loaders ───────────────────────────────────────────────────────────────
  loadProjects(): void {
    this.projectsLoading = true;
    this.service.getProjects().pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.originalProjects = res?.result ?? [];
        this.projectOptions   = this.originalProjects.map((p: any) => ({
          value: p.id, label: (p.projectName || '').trim(),
        }));
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.projectsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadSites(projectId: number): void {
    this.sitesLoading  = true;
    this.siteOptions   = [];
    this.reportForm.patchValue({ SiteId: null, HeadItemId: null, SubItemId: null });
    this.headItemOptions = [];
    this.subItemOptions  = [];
    this.service.getSitesByProject(projectId).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.siteOptions = (res?.result ?? []).map((s: any) => ({
          value: s.id, label: (s.siteName || '').trim(),
        }));
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadSubContractors(): void {
    this.subContractorsLoading = true;
    this.service.getSubContractors().pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        const raw = res?.result ?? res?.response ?? [];
        this.originalSubContractors = Array.isArray(raw) ? raw : [];
        this.subContractorOptions   = this.originalSubContractors.map((s: any) => ({
          value: s.id,
          label: (s.subContractorName || s.subcontractName || s.name || '').trim(),
        }));
        this.subContractorsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.subContractorsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadHeadItems(siteId: number): void {
    this.headItemsLoading = true;
    this.headItemOptions  = [];
    this.subItemOptions   = [];
    this.reportForm.patchValue({ HeadItemId: null, SubItemId: null });
    this.service.getHeadItems(siteId).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.originalHeadItems = res?.result ?? [];
        this.headItemOptions   = this.originalHeadItems.map((h: any) => ({
          value: h.id, label: (h.headItemName || '').trim(),
        }));
        this.headItemsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.headItemsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadSubItems(projectId: number, headItemId: number): void {
    this.subItemsLoading = true;
    this.subItemOptions  = [];
    this.reportForm.patchValue({ SubItemId: null });
    this.service.getSubItems(projectId, headItemId).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.originalSubItems = res?.result ?? [];
        this.subItemOptions   = this.originalSubItems.map((s: any) => ({
          value: s.id, label: (s.subItemName || '').trim(),
        }));
        this.subItemsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.subItemsLoading = false; this.cdr.detectChanges(); },
    });
  }

  loadPreparedBy(): void {
    this.preparedByLoading = true;
    this.service.getPreparedBy().pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.originalPreparedBy = res?.result ?? [];
        this.preparedByOptions  = this.originalPreparedBy.map((e: any) => ({
          value: e.id, label: (e.employeeName || '').trim(),
        }));
        this.preparedByLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.preparedByLoading = false; this.cdr.detectChanges(); },
    });
  }

  // ── Change handlers ───────────────────────────────────────────────────────
  onProjectChange(value: any): void {
    this.clearFieldError('ProjectId');
    if (value) this.loadSites(Number(value));
    else {
      this.siteOptions = []; this.headItemOptions = []; this.subItemOptions = [];
      this.reportForm.patchValue({ SiteId: null, HeadItemId: null, SubItemId: null });
    }
  }

  onSiteChange(value: any): void {
    this.clearFieldError('SiteId');
    if (value) this.loadHeadItems(Number(value));
    else {
      this.headItemOptions = []; this.subItemOptions = [];
      this.reportForm.patchValue({ HeadItemId: null, SubItemId: null });
    }
  }

  onHeadItemChange(value: any): void {
    this.clearFieldError('HeadItemId');
    const projectId = this.reportForm.get('ProjectId')?.value;
    if (value && projectId) this.loadSubItems(Number(projectId), Number(value));
    else {
      this.subItemOptions = [];
      this.reportForm.patchValue({ SubItemId: null });
    }
  }

  // ── Validation ─────────────────────────────────────────────────────────────
  clearFieldError(field: string): void {
    this.fieldValidationErrors[field] = false;
    delete this.validationErrors[field];
  }

  private validate(): boolean {
    this.reportForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors      = {};
    let valid = true;

    const fv = this.reportForm.getRawValue();
    if (!fv.FromDate) {
      this.fieldValidationErrors['FromDate'] = true;
      this.validationErrors['FromDate']      = 'Required';
      valid = false;
    }
    if (!fv.ToDate) {
      this.fieldValidationErrors['ToDate'] = true;
      this.validationErrors['ToDate']      = 'Required';
      valid = false;
    }
    return valid;
  }

  // ── Generate ───────────────────────────────────────────────────────────────
  async onGenerateReport(): Promise<void> {
    if (!this.validate()) return;

    const fv = this.reportForm.getRawValue();
    this.isGenerating = true;
    this.cdr.detectChanges();

    this.service.getDprNewReport({
      employeeId:      fv.EmployeeId      ?? 0,
      projectId:       fv.ProjectId       ?? 0,
      siteId:          fv.SiteId          ?? 0,
      headItemId:      fv.HeadItemId      ?? 0,
      subContractorId: fv.SubContractorId ?? 0,
      workType:        0,
      subItemId:       fv.SubItemId       ?? 0,
      fromDate:        fv.FromDate,
      toDate:          fv.ToDate,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: async (res: any) => {
        this.isGenerating = false;
        if (!res?.success || !res?.result?.length) {
          this.showAlert(res?.message || 'No Records Found');
          this.cdr.detectChanges();
          return;
        }

        const projectLabel  = this.originalProjects.find(p => p.id === fv.ProjectId)?.projectName?.trim() || 'All';
        const subContLabel  = this.originalSubContractors.find(s => s.id === fv.SubContractorId)
          ?.subContractorName?.trim() || 'All';
        const headItemLabel = this.originalHeadItems.find(h => h.id === fv.HeadItemId)?.headItemName?.trim() || 'All';
        const subItemLabel  = this.originalSubItems.find(s => s.id === fv.SubItemId)?.subItemName?.trim() || 'All';
        const empLabel      = this.originalPreparedBy.find(e => e.id === fv.EmployeeId)?.employeeName?.trim() || 'All';
        const wtLabel       = this.workTypeOptions.find(w => w.value === fv.WorkType)?.label || 'All';
        const gbLabel       = this.groupByOptions.find(g => g.value === fv.GroupBy)?.label || 'Project';

        try {
          await generateDprNewReportPDF(res.result, Number(res.netAmount) || 0, {
            projectName:       projectLabel,
            siteId:            fv.SiteId?.toString() || 'All',
            subContractorName: subContLabel,
            headItemName:      headItemLabel,
            subItemName:       subItemLabel,
            preparedByName:    empLabel,
            fromDate:          fv.FromDate,
            toDate:            fv.ToDate,
            workType:          wtLabel,
            groupBy:           gbLabel,
          }, {
            orientation: fv.pdfOrientation || 'landscape',
            pageSize:    fv.pdfPageSize    || 'a3',
            fontSize:    9,
          });
        } catch (err) {
          console.error('PDF generation error:', err);
          this.showAlert('Error generating report. Please try again.');
        } finally {
          this.isGenerating = false;
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.isGenerating = false;
        this.showAlert('Failed to generate report. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onClear(): void {
    const today = this.getCurrentDate();
    this.reportForm.reset({
      ProjectId:       null,
      SiteId:          null,
      SubContractorId: null,
      HeadItemId:      null,
      SubItemId:       null,
      EmployeeId:      null,
      FromDate:        today,
      ToDate:          today,
      WorkType:        null,
      GroupBy:         '1',
      pdfOrientation:  'landscape',
      pdfPageSize:     'a3',
    });
    this.siteOptions     = [];
    this.headItemOptions = [];
    this.subItemOptions  = [];
    this.fieldValidationErrors = {};
    this.validationErrors      = {};
    this.cdr.detectChanges();
  }

  showAlert(msg: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = msg;
      this.showAlertModal    = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal    = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
