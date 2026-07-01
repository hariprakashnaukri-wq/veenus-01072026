import {
  ChangeDetectorRef,
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
  OnDestroy,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { Subject } from 'rxjs';
import { OpeningStockService } from '../../Entry-Part/opening-stock/opening-stock.service';
import { StockReportService } from './stock-report.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import {
  generateSiteWiseStockPDF,
  generateAbstractWiseStockPDF,
  generateMaterialWiseStockPDF,
  generateAssetAbstractPDF,
  generateAssetMaterialWisePDF,
  StockReportFilters,
  SiteWiseReportData,
  AbstractWiseReportData,
  MaterialWiseReportData,
  generateDateWiseStockPDF,
  DateWiseReportData,
} from './stock-report-pdf.service';
import { generateAssetMaterialsSiteWisePDF } from './stock-report-asset-sitewise-pdf.service';
import {
  generateSiteWiseStockExcel,
  generateAbstractWiseStockExcel,
  generateMaterialWiseStockExcel,
  generateAssetSiteWiseStockExcel,
  generateDateWiseStockExcel,
} from './stock-report-excel.service';


// ─── Domain Interfaces ───────────────────────────────────────────────────────

interface ProjectData {
  id: number;
  projectName: string;
}

interface SiteData {
  id: number;
  siteName: string;
}

interface MaterialHeadData {
  id: number;
  materialHeadName: string;
}

interface MaterialSubHeadData {
  id: number;
  materialSubName: string;
}

interface MaterialNameData {
  id: number;
  materialName: string;
}

// ─── Component ───────────────────────────────────────────────────────────────

@Component({
  selector: 'app-stock-report',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  animations: [
    trigger('slideDown', [
      transition(':enter', [
        style({ height: 0, opacity: 0, overflow: 'hidden' }),
        animate('300ms ease-out', style({ height: '*', opacity: 1 })),
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ height: 0, opacity: 0, overflow: 'hidden' })),
      ]),
    ]),
  ],
  templateUrl: './stock-report.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class StockReportComponent implements OnInit, OnDestroy {

  @ViewChild('fromDateInput', { static: false }) fromDateInput?: ElementRef<HTMLInputElement>;
  @ViewChild('toDateInput', { static: false }) toDateInput?: ElementRef<HTMLInputElement>;

  // ── Form ──────────────────────────────────────────────────────────────────
  reportForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Add with other properties
  isMobileSession: boolean = false;

  // ── Date constraints ──────────────────────────────────────────────────────
  maxDate: string = this.getCurrentDate();

  // ── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // ── Project dropdown ──────────────────────────────────────────────────────
  projectsLoading: boolean = false;
  originalProjects: ProjectData[] = [];
  projectOptions: SelectOption[] = [];

  // ── Site dropdown ─────────────────────────────────────────────────────────
  sitesLoading: boolean = false;
  originalSites: SiteData[] = [];
  siteOptions: SelectOption[] = [];

  // ── Material Head dropdown ────────────────────────────────────────────────
  materialHeadsLoading: boolean = false;
  originalMaterialHeads: MaterialHeadData[] = [];
  materialHeadOptions: SelectOption[] = [];

  // ── Material SubItem dropdown ─────────────────────────────────────────────
  subHeadsLoading: boolean = false;
  originalSubHeads: MaterialSubHeadData[] = [];
  subHeadOptions: SelectOption[] = [];

  // ── Material Name dropdown ────────────────────────────────────────────────
  materialNamesLoading: boolean = false;
  originalMaterialNames: MaterialNameData[] = [];
  materialNameOptions: SelectOption[] = [];

  // ── Request Type options ──────────────────────────────────────────────────
  requestTypeOptions: SelectOption[] = [
    { value: 'PO', label: 'GENERAL ITEMS' },
    { value: 'CP', label: 'ASSET MATERIALS' },
  ];

  groupByOptions: SelectOption[] = [
    { value: 'A', label: 'Current Stock' },
    { value: 'D', label: 'Date Wise' },
    { value: 'M', label: 'Material Wise' },
    { value: 'S', label: 'Site Wise' },
  ];

  // ── Report Type options ───────────────────────────────────────────────────
  reportTypeOptions: SelectOption[] = [
    { value: '1', label: 'Display All Transaction' },
    { value: '2', label: 'Display Available Stock Qty' },
  ];

  // ── Report state ──────────────────────────────────────────────────────────
  reportData: any = null;
  isGenerating: boolean = false;


  // ── showDatefilter ──────────────────────────────────────────────────────────
  showDateFilter: boolean = true;

  // ── Export format ─────────────────────────────────────────────────────────
  exportFormat: 'pdf' | 'excel' = 'pdf';
  pdfOrientation: 'portrait' | 'landscape' = 'landscape';
  pdfPageSize: 'a4' | 'a3' | 'letter' | 'legal' = 'a4';
  pdfFontSize: number = 9;
  // Feedback flag: true when a Site-Wise report auto-upgraded A4 → A3
  pageSizeAutoUpgraded: boolean = false;

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Stock Report',
    redirectURL: '/opening-stock-list',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private openingStockService: OpeningStockService,
    private stockReportService: StockReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,  // ← ADD THIS
  ) { }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────


  ngOnInit(): void {
    this.initializeForm();

    const qp = this.route.snapshot.queryParamMap; // inject ActivatedRoute first (see below)
    const isMobile = !!qp.get('access_token');
    this.isMobileSession = isMobile;

    if (isMobile) {
      const today = this.getCurrentDate();
      const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString().split('T')[0];

      const fromDate = qp.get('fromDate') ?? firstDayOfMonth;
      const toDate = qp.get('toDate') ?? today;
      const projectName = qp.get('projectName') ?? '';
      const siteName = qp.get('siteName') ?? '';
      const requestType = qp.get('requestType') ?? 'PO';
      const groupBy = qp.get('groupBy') ?? 'A';
      const reportType = qp.get('reportType') ?? '1';
      const exportFormat = qp.get('exportFormat') ?? 'pdf';

      this.reportForm.patchValue({ fromDate, toDate, projectName, siteName, requestType, groupBy, reportType, exportFormat });

      Promise.all([
        this.fetchProjectsAsync(),
        this.fetchMaterialHeadsAsync(),
        this.fetchSubHeadsAsync(),
        this.fetchAllMaterialsAsync(),
      ]).then(() => this.onGenerateReport());

    } else {
      this.fetchProjects();
      this.fetchMaterialHeads();
      this.fetchSubHeads();
      this.fetchAllMaterials();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Form Setup ────────────────────────────────────────────────────────────

  initializeForm(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      projectName: [''],
      siteName: [''],
      requestType: ['PO', Validators.required],
      materialHeadName: [''],
      materialSubItem: [''],
      materialName: [''],
      fromDate: [firstDayOfMonth, Validators.required],
      toDate: [today, Validators.required],
      groupBy: ['A', Validators.required],
      reportType: ['1', Validators.required],
      exportFormat: ['pdf', Validators.required],
    });

    // ── Watchers ──────────────────────────────────────────────────────────

    this.reportForm.get('requestType')?.valueChanges.subscribe((val) => {
      this.reportForm.patchValue(
        { materialHeadName: '', materialSubItem: '', materialName: '' },
        { emitEvent: false },
      );
      this.materialHeadOptions = [];
      this.subHeadOptions = [];
      this.materialNameOptions = [];
      this.originalMaterialHeads = [];
      this.originalSubHeads = [];
      this.originalMaterialNames = [];
      this.fetchMaterialHeads();
      this.fetchSubHeads();
      this.fetchAllMaterials();
    });

    this.reportForm.get('projectName')?.valueChanges.subscribe(value => {
      this.clearFieldError('projectName');
      this.onProjectChange(value);
    });

    this.reportForm.get('siteName')?.valueChanges.subscribe(() => {
      this.clearFieldError('siteName');
    });

    this.reportForm.get('fromDate')?.valueChanges.subscribe(() => this.clearFieldError('fromDate'));
    this.reportForm.get('toDate')?.valueChanges.subscribe(() => this.clearFieldError('toDate'));

    this.reportForm.get('materialHeadName')?.valueChanges.subscribe(value => {
      this.onMaterialHeadChange(value);
    });

    this.reportForm.get('materialSubItem')?.valueChanges.subscribe(value => {
      this.onMaterialSubItemChange(value);
    });

    this.reportForm.get('materialName')?.valueChanges.subscribe(() => {
      this.clearFieldError('materialName');
    });

    this.reportForm.get('exportFormat')?.valueChanges.subscribe(format => {
      this.exportFormat = format;
      this.cdr.detectChanges();
    });

    // ── GroupBy watcher — toggle required validators for Material Wise ────

    this.reportForm.get('groupBy')?.valueChanges.subscribe(value => {

      // console.log("groupBy data:", value);

      if (value === "A" || value === "S") {
        this.showDateFilter = false;
      } else {
        this.showDateFilter = true;
      }

      const projectCtrl = this.reportForm.get('projectName');
      const siteCtrl = this.reportForm.get('siteName');
      const materialCtrl = this.reportForm.get('materialName');

      if (value === 'M') {
        projectCtrl?.setValidators([Validators.required]);
        siteCtrl?.setValidators([Validators.required]);
        materialCtrl?.setValidators([Validators.required]);
      } else {
        projectCtrl?.clearValidators();
        siteCtrl?.clearValidators();
        materialCtrl?.clearValidators();
      }

      projectCtrl?.updateValueAndValidity();
      siteCtrl?.updateValueAndValidity();
      materialCtrl?.updateValueAndValidity();
      this.cdr.detectChanges();
    });

    this.reportForm.get('groupBy')?.setValue(
      this.reportForm.get('groupBy')?.value,
      { emitEvent: true }
    );
  }

  private fetchProjectsAsync(): Promise<void> {
    return new Promise(resolve => {
      this.openingStockService.getProjectsList().subscribe({
        next: (response) => {
          if (response) {
            this.originalProjects = response.result;
            this.projectOptions = response.result.map((p: any) => ({
              value: p.projectName.trim(), label: p.projectName.trim(),
            }));
          }
          resolve();
        },
        error: () => resolve(),
      });
    });
  }

  private fetchMaterialHeadsAsync(): Promise<void> {
    return new Promise(resolve => {
      this.stockReportService.getMaterialHeadsByRequestType().subscribe({
        next: (response) => {
          if (response?.success && response.result) {
            this.originalMaterialHeads = response.result;
            this.materialHeadOptions = response.result.map((h: any) => ({
              value: h.headName.trim(), label: h.headName.trim(),
            }));
          }
          resolve();
        },
        error: () => resolve(),
      });
    });
  }

  private fetchSubHeadsAsync(): Promise<void> {
    return new Promise(resolve => {
      this.openingStockService.getMaterialSubHeads().subscribe({
        next: (response) => {
          if (response?.success) {
            this.originalSubHeads = response.result;
            this.subHeadOptions = response.result.map((sh: any) => ({
              value: sh.materialSubName, label: sh.materialSubName,
            }));
          }
          resolve();
        },
        error: () => resolve(),
      });
    });
  }

  private fetchAllMaterialsAsync(): Promise<void> {
    return new Promise(resolve => {
      this.openingStockService.getAllMaterials().subscribe({
        next: (response) => {
          if (response?.success) {
            const arr: any[] = response.result?.value?.response ?? response.result ?? [];
            this.originalMaterialNames = arr;
            this.materialNameOptions = arr.map((m: any) => ({
              value: m.materialName?.trim() || '', label: m.materialName?.trim() || '',
            }));
          }
          resolve();
        },
        error: () => resolve(),
      });
    });
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  getCurrentDate(): string {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
      setTimeout(() => this.cdr.detectChanges(), 0);
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  // ─── Dropdown Data Fetching ────────────────────────────────────────────────

  fetchProjects(): void {
    this.projectsLoading = true;
    this.openingStockService.getProjectsList().subscribe({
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

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.openingStockService.getSitesByProject(projectId).subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSites = response.result;
          this.siteOptions = response.result.map((site: SiteData) => ({
            value: site.siteName.trim(),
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
    this.stockReportService.getMaterialHeadsByRequestType().subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterialHeads = response.result;
          this.materialHeadOptions = response.result.map((head: any) => ({
            value: head.headName.trim(),
            label: head.headName.trim(),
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
    this.openingStockService.getMaterialSubHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead: MaterialSubHeadData) => ({
            value: subHead.materialSubName,
            label: subHead.materialSubName,
          }));
        }
      },
      error: (error) => console.error('Error fetching subheads:', error),
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubHeadsByHead(headId: number): void {
    this.subHeadsLoading = true;
    this.openingStockService.getMaterialSubHeadName(headId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead: any) => ({
            value: subHead.materialSubName.trim(),
            label: subHead.materialSubName.trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching filtered subheads:', error),
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ── Material Name fetching — mirrors opening-stock flow ──────────────────

  fetchAllMaterials(): void {
    this.materialNamesLoading = true;
    this.openingStockService.getAllMaterials().subscribe({
      next: (response) => {
        if (response?.success) {
          const arr: any[] = response.result?.value?.response ?? response.result ?? [];
          this.originalMaterialNames = arr;
          this.materialNameOptions = arr.map((m: any) => ({
            value: m.materialName?.trim() || '',
            label: m.materialName?.trim() || '',
          }));
        }
      },
      error: (err) => console.error('Error fetching all materials:', err),
      complete: () => {
        this.materialNamesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialsByHead(headId: number): void {
    this.materialNamesLoading = true;
    this.openingStockService.getMaterialByHead(headId.toString()).subscribe({
      next: (response) => {
        if (response?.success) {
          const arr: any[] = response.result?.value?.response ?? response.result ?? [];
          this.originalMaterialNames = arr;
          this.materialNameOptions = arr.map((m: any) => ({
            value: m.materialName?.trim() || '',
            label: m.materialName?.trim() || '',
          }));
        }
      },
      error: (err) => console.error('Error fetching materials by head:', err),
      complete: () => {
        this.materialNamesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialsBySubHead(subHeadId: number): void {
    this.materialNamesLoading = true;
    this.openingStockService.getMaterialsBySubHead(subHeadId).subscribe({
      next: (response) => {
        if (response?.success) {
          const arr: any[] = response.result ?? [];
          this.originalMaterialNames = arr;
          this.materialNameOptions = arr.map((m: any) => ({
            value: m.materialName?.trim() || '',
            label: m.materialName?.trim() || '',
          }));
        }
      },
      error: (err) => console.error('Error fetching materials by subhead:', err),
      complete: () => {
        this.materialNamesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Dropdown Change Handlers ──────────────────────────────────────────────

  onProjectChange(selectedProjectName: string): void {
    const name = selectedProjectName?.trim();
    this.reportForm.patchValue({ siteName: '' });
    this.siteOptions = [];

    if (name) {
      const project = this.originalProjects.find(
        p => p.projectName.trim().toLowerCase() === name.toLowerCase()
      );
      if (project) this.fetchSites(project.id);
    }
  }

  onMaterialHeadChange(selectedHeadName: string): void {
    // Reset dependent fields
    this.reportForm.patchValue({ materialSubItem: '', materialName: '' }, { emitEvent: false });
    this.materialNameOptions = [];
    this.originalMaterialNames = [];

    if (!selectedHeadName || selectedHeadName === '') {
      this.fetchSubHeads();
      this.fetchAllMaterials();
      return;
    }

    const head = this.originalMaterialHeads.find(
      (h: any) => h.headName.trim() === selectedHeadName.trim()
    );
    if (head) {
      this.fetchSubHeadsByHead(head.id);
      this.fetchMaterialsByHead(head.id); // reload Material Name options filtered by head
    }
  }

  onMaterialSubItemChange(selectedSubItemName: string): void {
    // Reset material name when subitem changes
    this.reportForm.patchValue({ materialName: '' }, { emitEvent: false });
    this.materialNameOptions = [];
    this.originalMaterialNames = [];

    if (!selectedSubItemName || selectedSubItemName === '') {
      // Fall back to head-filtered or all materials
      const headName = this.reportForm.get('materialHeadName')?.value;
      const head = headName ? this.originalMaterialHeads.find(
        h => h.materialHeadName.trim() === headName.trim()
      ) : null;

      if (head) {
        this.fetchMaterialsByHead(head.id);
      } else {
        this.fetchAllMaterials();
      }
      return;
    }

    const sub = this.originalSubHeads.find(
      sh => sh.materialSubName.trim() === selectedSubItemName.trim()
    );
    if (sub) {
      this.fetchMaterialsBySubHead(sub.id); // reload Material Name options filtered by subhead
    }
  }

  // ─── Validation ────────────────────────────────────────────────────────────

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) this.fieldValidationErrors[fieldName] = false;
    if (this.validationErrors[fieldName]) delete this.validationErrors[fieldName];
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.reportForm.get(fieldName);
    if (!control?.errors || !control.touched) return '';
    if (control.errors['required']) return 'Required';
    return '';
  }

  private showFieldValidationErrors(): void {
    const controls = this.reportForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach(key => {
      const control = controls[key];
      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });

    this.cdr.detectChanges();
  }

  // ─── Report Generation ─────────────────────────────────────────────────────

  onGenerateReport(): void {
    this.reportForm.markAllAsTouched();
    if (this.reportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const fv = this.reportForm.getRawValue();

    // Date validation
    if (new Date(fv.fromDate) > new Date(fv.toDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    // Resolve IDs for the API call
    const project = this.originalProjects.find(
      p => p.projectName.trim().toLowerCase() === (fv.projectName || '').trim().toLowerCase()
    );
    const site = this.originalSites.find(
      s => s.siteName.trim().toLowerCase() === (fv.siteName || '').trim().toLowerCase()
    );
    const head = this.originalMaterialHeads.find(
      (h: any) => h.headName.trim().toLowerCase() === (fv.materialHeadName || '').trim().toLowerCase()
    );
    const sub = this.originalSubHeads.find(
      sh => sh.materialSubName.trim().toLowerCase() === (fv.materialSubItem || '').trim().toLowerCase()
    );
    const material = this.originalMaterialNames.find(
      m => m.materialName.trim().toLowerCase() === (fv.materialName || '').trim().toLowerCase()
    );

    this.isGenerating = true;
    this.exportFormat = fv.exportFormat;

    // ── API call: GetStockReport ──────────────────────────────────────────
    this.stockReportService
      .getStockReport(
        project?.id,
        site?.id,
        fv.groupBy,
        head?.id,
        sub?.id,
        material?.id,
        fv.reportType,
        fv.fromDate,
        fv.toDate,
        fv.requestType,
      )
      .subscribe({
        next: (response) => {
          this.ngZone.run(() => {

            const result = response?.result;

            if (
              !response ||
              response.success === false ||
              result == null ||
              typeof result === 'string' ||
              (Array.isArray(result) && result.length === 0)
            ) {
              const message =
                response?.message ||
                (typeof result === 'string' ? result : 'No data found for the selected filters');

              this.showAlert(message);
              this.isGenerating = false;
              this.cdr.detectChanges();
              return;
            }


            this.reportData = response.result;
            this.generateDocument(fv);
            this.cdr.detectChanges();
          });
        },
        error: (err) => {
          this.ngZone.run(() => {
            console.error('Report fetch failed', err);
            this.showAlert('Failed to load report data. Please try again.');
            this.isGenerating = false;
            this.cdr.detectChanges();
          });
        },
      });
  }

  generateDocument(fv: any): void {
    if (!this.reportData) {
      this.showAlert('No data available to export');
      this.isGenerating = false;
      return;
    }

    const filters: StockReportFilters = {
      fromDate: fv.fromDate,
      toDate: fv.toDate,
      projectName: fv.projectName || 'All',
      siteName: fv.siteName || 'All',
      materialHeadName: fv.materialHeadName || 'All',
      materialSubItem: fv.materialSubItem || 'All',
      materialName: fv.materialName || 'All',
      groupBy: fv.groupBy,
      requestType: this.requestTypeOptions.find(o => o.value === fv.requestType)?.label || fv.requestType || 'All',
      reportType: this.getReportTypeLabel(fv.reportType),
    };

    const pdfConfig = {
      orientation: this.pdfOrientation,
      pageSize: this.pdfPageSize,
      fontSize: this.pdfFontSize,
    };

    const groupBy: 'S' | 'A' | 'M' | 'D' = fv.groupBy;

    if (this.exportFormat === 'pdf') {
      this.generatePDF(groupBy, filters, pdfConfig);
    } else {
      this.generateExcel(groupBy, filters);
    }
  }

  // ── Route to the correct PDF generator by GroupBy + Request Type ──────────────────
  private generatePDF(
    groupBy: 'S' | 'A' | 'M' | 'D',
    filters: StockReportFilters,
    pdfConfig: any,
  ): void {
    let pdfPromise: Promise<void>;

    const requestType = this.reportForm.get('requestType')?.value || 'PO';

    if (groupBy === 'S') {
      if (requestType === 'CP') {
        pdfPromise = generateAssetMaterialsSiteWisePDF(this.reportData, filters, pdfConfig);
      } else {
        pdfPromise = generateSiteWiseStockPDF(
          this.reportData as SiteWiseReportData,
          filters,
          pdfConfig,
        ).then((result) => {
          if (result?.autoUpgraded) {
            this.ngZone.run(() => {
              this.pageSizeAutoUpgraded = true;
              this.alertModalMessage = 'Page size was automatically upgraded to A3 to fit all site columns.';
              this.showAlertModal = true;
              this.cdr.detectChanges();
            });
          }
        });
      }
    } else if (groupBy === 'A') {
      pdfPromise = requestType === 'CP'
        ? generateAssetAbstractPDF(this.reportData as AbstractWiseReportData, filters, pdfConfig)
        : generateAbstractWiseStockPDF(this.reportData as AbstractWiseReportData, filters, pdfConfig);
    } else if (groupBy === 'M') {
      pdfPromise = requestType === 'CP'
        ? generateAssetMaterialWisePDF(this.reportData as MaterialWiseReportData, filters, pdfConfig)
        : generateMaterialWiseStockPDF(this.reportData as MaterialWiseReportData, filters, pdfConfig);
    } else if (groupBy === 'D') {
      pdfPromise = generateDateWiseStockPDF(
        this.reportData as DateWiseReportData,
        filters,
        pdfConfig,
      );
    } else {
      this.showAlert('Unknown Group By type');
      this.isGenerating = false;
      return;
    }

    pdfPromise
      .catch(err => {
        console.error('PDF generation error:', err);
        this.ngZone.run(() => this.showAlert('Error generating PDF. Please try again.'));
      })
      .finally(() => {
        this.isGenerating = false;
        this.cdr.detectChanges();
      });
  }

  // ── Route to the correct Excel generator by GroupBy type ────────────────

  private generateExcel(groupBy: 'S' | 'A' | 'M' | 'D', filters: StockReportFilters): void {
    let excelPromise: Promise<void>;

    const requestType = this.reportForm.get('requestType')?.value || 'PO';

    switch (groupBy) {
      case 'S':
        excelPromise = requestType === 'CP'
          ? generateAssetSiteWiseStockExcel(this.reportData, filters)
          : generateSiteWiseStockExcel(this.reportData as SiteWiseReportData, filters);
        break;
      case 'A':
        excelPromise = generateAbstractWiseStockExcel(
          this.reportData as AbstractWiseReportData,
          filters,
        );
        break;
      case 'M':
        excelPromise = generateMaterialWiseStockExcel(
          this.reportData as MaterialWiseReportData,
          filters,
        );
        break;
      case 'D':
        excelPromise = generateDateWiseStockExcel(
          this.reportData as DateWiseReportData,
          filters,
        );
        break;
      default:
        this.showAlert('Unknown Group By type');
        this.isGenerating = false;
        return;
    }

    excelPromise
      .catch(err => {
        console.error('Excel generation error:', err);
        this.ngZone.run(() => this.showAlert('Error generating Excel. Please try again.'));
      })
      .finally(() => {
        this.isGenerating = false;
        this.cdr.detectChanges();
      });
  }

  // ─── Utility ───────────────────────────────────────────────────────────────

  private getReportTypeLabel(value: string): string {
    const found = this.reportTypeOptions.find(opt => opt.value === value);
    return found?.label || value;
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  onClear(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm.patchValue({
      projectName: '',
      siteName: '',
      requestType: 'PO',
      materialHeadName: '',
      materialSubItem: '',
      materialName: '',
      fromDate: firstDayOfMonth,
      toDate: today,
      groupBy: 'A',
      reportType: '1',
      exportFormat: 'pdf',
    });

    this.siteOptions = [];
    this.reportData = null;
    this.scrollToTop();
  }
}
