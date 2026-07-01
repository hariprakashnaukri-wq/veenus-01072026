
import { MRNApprovalReportservice } from './mrnapproval-reportservice'; import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, NgZone, OnInit, } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { generateMRNApprovalPDF } from './mrn-approval-pdf.service';
import { generateMRNApprovalExcel } from './mrn-approval-excel.service';

@Component({
  selector: 'app-mrnapproval-report',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    FormInputComponent,
  ],
  templateUrl: './mrnapproval-report.html',
})
export class MRNApprovalReport implements OnInit {

  // Form
  mrnapprovalreportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};

  validationErrors: { [key: string]: string } = {};

  // Date constraints
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;

  alertModalMessage: string = '';

  // Dropdown Data
  projectsLoading: boolean = false;

  originalProjects: any[] = [];

  projectOptions: SelectOption[] = [];

  sitesLoading: boolean = false;

  originalSites: any = [];

  siteOptions: SelectOption[] = [];

  materialHeadsLoading: boolean = false;

  originalMaterialHeads: any = [];

  materialHeadOptions: SelectOption[] = [];

  subHeadsLoading: boolean = false;

  originalSubHeads: any = [];

  subHeadOptions: SelectOption[] = [];

  materialOptions: SelectOption[] = [];

  originalMaterials: any[] = [];

  approvalTypeOptions: SelectOption[] = [];

  isGenerating: boolean = false;

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Material Request - Approval Detailed Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private mrnApprovalService: MRNApprovalReportservice,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchMaterialHeads();
    this.fetchSubHeads();
    this.fetchMaterials();
    this.fetchApprovalTypes();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initializeForm(): void {

    const today = this.getCurrentDate();

    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.mrnapprovalreportForm = this.fb.group({
      fromDate: [firstDayOfMonth, Validators.required],
      toDate: [today, Validators.required],
      projectName: [''],
      siteName: [''],
      materialHeadName: [''],
      materialSubHead: [''],
      materialId: [''],
      approvalType: [''],
      groupBy: ['project', Validators.required],
      exportFormat: ['pdf', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
      pdfFontSize: [10],
    });

    // Subscribe to value changes

    this.mrnapprovalreportForm.get('projectName')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.clearFieldError('projectName');
        this.onProjectChange(value);
      });

    this.mrnapprovalreportForm.get('siteName')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('siteName');
      });

    this.mrnapprovalreportForm.get('fromDate')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('fromDate');
      });

    this.mrnapprovalreportForm.get('toDate')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('toDate');
      });

    this.mrnapprovalreportForm.get('materialHeadName')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.clearFieldError('materialHeadName');
        this.onMaterialHeadChange(value);
      });

    this.mrnapprovalreportForm.get('materialSubHead')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('materialSubHead');
      });

    this.mrnapprovalreportForm.get('materialId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('materialId');
      });

    this.mrnapprovalreportForm.get('approvalType')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('approvalType');
      });

    this.mrnapprovalreportForm.get('groupBy')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.clearFieldError('groupBy');
      });

    this.mrnapprovalreportForm.get('exportFormat')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((format) => {
        this.cdr.detectChanges();
      });

  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();

      // Force detection after a small delay to ensure rendering
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);
    });
  }

  // Update hideAlert method:
  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.mrnApprovalService.getProjectsList().subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projectOptions = response.result.map((project: any) => ({
            value: project.projectName.trim(),
            label: project.projectName.trim(),
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching projects:', error);
        this.showAlert('Failed to load projects');
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(selectedProjectName: string): void {

    const name = selectedProjectName?.trim();

    // reset Site
    this.mrnapprovalreportForm.patchValue({ siteName: '' });
    this.siteOptions = [];

    if (name) {

      const project = this.originalProjects.find(
        (p) => p.projectName.trim().toLowerCase() === name.toLowerCase()
      );

      if (project) {
        this.fetchSites(project.id);
      }

    }
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.mrnApprovalService.getSitesByProject(projectId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSites = response.result;
          this.siteOptions = response.result.map((site: { siteId: number, siteName: string }) => ({
            value: site.siteId, // numeric ID
            label: site.siteName.trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching sites:', error),
      complete: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.mrnApprovalService.getMaterialHeadName().subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterialHeads = response.result;
          this.materialHeadOptions = response.result.map((head: any) => ({
            value: head.materialHeadName.trim(),
            label: head.materialHeadName.trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching material heads:', error),
      complete: () => {
        this.materialHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubHeads(): void {
    this.subHeadsLoading = true;
    this.mrnApprovalService.getMaterialSubHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead: { materialSubName: any; }) => ({
            value: subHead.materialSubName,
            label: subHead.materialSubName,
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching subheads:', error);
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubHeadsByHead(headId: number): void {
    this.subHeadsLoading = true;
    this.mrnApprovalService.getMaterialSubHeadName(headId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead: any) => ({
            value: subHead.materialSubName.trim(),
            label: subHead.materialSubName.trim(),
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching filtered subheads:', error);
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterials(): void {
    this.mrnApprovalService.getAllMaterials().subscribe({
      next: (res) => {
        if (res?.success) {
          this.originalMaterials = res.result;
          this.materialOptions = res.result.map((mat: any) => ({
            value: mat.id,
            label: mat.materialName
          }));
        }
      }
    });
  }

  fetchApprovalTypes(): void {
    this.mrnApprovalService.getApprovalTypes().subscribe({
      next: (res) => {
        if (res?.success) {
          this.approvalTypeOptions = res.result.map((type: any) => ({
            value: type.approvalType,
            label: type.approvalName
          }));
        }
      }
    });
  }

  onMaterialHeadChange(selectedHeadName: string): void {
    this.mrnapprovalreportForm.patchValue({ materialSubHead: '' }, { emitEvent: false });

    if (!selectedHeadName || selectedHeadName === '') {
      this.fetchSubHeads();
      return;
    }

    const head = this.originalMaterialHeads.find(
      (h: { materialHeadName: string; }) => h.materialHeadName.trim() === selectedHeadName.trim()
    );

    if (head) {
      this.fetchSubHeadsByHead(head.id);
    }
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
    const control = this.mrnapprovalreportForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return 'Required';
    }

    return '';
  }

  onGenerateReport(): void {

    this.mrnapprovalreportForm.markAllAsTouched();

    if (this.mrnapprovalreportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.mrnapprovalreportForm.getRawValue();

    if (new Date(formValue.fromDate) > new Date(formValue.toDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    // 🔹 Map Names → IDs
    const selectedProject = this.originalProjects.find(
      p => p.projectName.trim() === formValue.projectName?.trim()
    );

    const selectedSite = this.originalSites.find(
      (s: { siteName: string; }) => s.siteName?.trim() === formValue.siteName?.trim()
    );

    const selectedHead = this.originalMaterialHeads.find(
      (h: { materialHeadName: string; }) => h.materialHeadName?.trim() === formValue.materialHeadName?.trim()
    );

    const selectedSubHead = this.originalSubHeads.find(
      (sh: { materialSubName: string; }) => sh.materialSubName?.trim() === formValue.materialSubHead?.trim()
    );

    const payload = {
      reportType: 'P', // always use grouped response for both PDF and Excel
      fromDate: formValue.fromDate,
      toDate: formValue.toDate,
      projectId: selectedProject?.id || null,
      siteId: selectedSite?.id || null,
      materialId: formValue.materialId || null,
      materialHeadId: selectedHead?.id || null,
      materialSubId: selectedSubHead?.id || null,
      groupBy: formValue.groupBy,
      approvalType: formValue.approvalType
    };
    this.isGenerating = true;
    this.mrnApprovalService
      .getMRNApprovalReportData(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (res: any) => {
          if (!res?.success || !Array.isArray(res.result) || res.result.length === 0) {
            this.showAlert(res?.result || 'No data found for the selected criteria.');
            this.isGenerating = false;
            return;
          }

          // ── Map API Data ──────────────────────────────────────
          const rawData = res?.result || [];

const reportData: any = rawData.map((proj: any) => ({
  projectName: proj.projectName?.trim() || '',
  requestTypes: (proj.siteName || []).flatMap((site: any) =>
    (site.transfers || []).map((transfer: any) => ({
      siteName: site.siteName?.trim() || '',
      reqOrdNo: transfer.reqordNo?.trim() || '',
      reqOrdDate: transfer.reqOrdDate || '',
      approveStatus: transfer.approveType || '',
      remarks: transfer.remarks?.trim() || '',
      createdBy: transfer.createdBy?.trim() || '',
      materials: (transfer.materials || []).map((mat: any) => ({
        materialName: mat.materialName?.trim() || '',
        scaleName: mat.scaleName?.trim() || '',
        reqQty: mat.reqQty ?? 0,
        Qty: mat.qty ?? 0,
        approveStatus: transfer.approveType || '',
        approveTypeName: transfer.approveType || '',
      }))
    }))
  )
}));


          const siteLabel = this.siteOptions.find(o => o.value == formValue.siteName)?.label || '';
          const materialLabel = this.materialOptions.find(o => o.value == formValue.materialId)?.label || '';
          const approvalLabel = this.approvalTypeOptions.find(o => o.value === formValue.approvalType)?.label || '';

          const filters = {
            fromDate: formValue.fromDate
              ? new Date(formValue.fromDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
              : 'All',
            toDate: formValue.toDate
              ? new Date(formValue.toDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
              : 'All',
            projectName: formValue.projectName || '',
            siteName: siteLabel,
            materialHeadName: formValue.materialHeadName || '',
            materialSubHead: formValue.materialSubHead || '',
            materialName: materialLabel,
            approvalType: approvalLabel,
          };

          if (formValue.exportFormat === 'pdf') {
            try {
              await generateMRNApprovalPDF(reportData, filters, {
                orientation: formValue.pdfOrientation,
                pageSize: formValue.pdfPageSize,
                fontSize: formValue.pdfFontSize,
              });
            } finally {
              this.isGenerating = false;
            }
          }
          else if (formValue.exportFormat === 'excel') {
            try {
              await generateMRNApprovalExcel(reportData, filters);
            } catch (error) {
              console.error('Excel generation error:', error);
              this.showAlert('Error generating Excel');
            } finally {
              this.isGenerating = false;
            }
          }

        },

        error: (err) => {
          console.error(err);
          this.showAlert('Failed to generate report');
          this.isGenerating = false;
        }

      });
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private showFieldValidationErrors(): void {
    const controls = this.mrnapprovalreportForm.controls;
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

  onClear(): void {

    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1
    ).toISOString().split('T')[0];

    this.mrnapprovalreportForm.reset({
      fromDate: firstDayOfMonth,
      toDate: today,
      projectName: '',
      siteName: '',
      materialHeadName: '',
      materialSubHead: '',
      materialId: '',
      approvalType: '',
      groupBy: 'project',
      exportFormat: 'pdf',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
      pdfFontSize: 10
    });

    // Reset dependent dropdowns
    this.siteOptions = [];
    this.subHeadOptions = [];

    // Clear validation UI
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.scrollToTop();
  }


}


