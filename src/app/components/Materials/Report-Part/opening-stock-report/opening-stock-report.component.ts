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
import { Router } from '@angular/router';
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
import ExcelJS from 'exceljs';
import { animate, style, transition, trigger } from '@angular/animations';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { generateOpeningStockPDF } from './opening-stock-pdf.service';
import { generateOpeningStockExcel } from './opening-stock-excel.service';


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

interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectId?: number;
  siteId?: number;
  materialHeadId?: number;
  materialSubHeadId?: number;
  groupBy: 'project' | 'site' | 'material';
}

@Component({
  selector: 'app-opening-stock-report',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormInputComponent,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent
  ],
  animations: [
    trigger('slideDown', [
      transition(':enter', [
        style({ height: 0, opacity: 0, overflow: 'hidden' }),
        animate('300ms ease-out', style({ height: '*', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ height: 0, opacity: 0, overflow: 'hidden' }))
      ])
    ])
  ],
  templateUrl: './opening-stock-report.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class OpeningStockReportComponent implements OnInit, OnDestroy {

  @ViewChild('fromDateInput', { static: false }) fromDateInput?: ElementRef<HTMLInputElement>;
  @ViewChild('toDateInput', { static: false }) toDateInput?: ElementRef<HTMLInputElement>;

  // Form
  reportForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Date constraints
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Dropdown Data
  projectsLoading: boolean = false;
  originalProjects: ProjectData[] = [];
  projectOptions: SelectOption[] = [];

  sitesLoading: boolean = false;
  originalSites: SiteData[] = [];
  siteOptions: SelectOption[] = [];

  materialHeadsLoading: boolean = false;
  originalMaterialHeads: MaterialHeadData[] = [];
  materialHeadOptions: SelectOption[] = [];

  subHeadsLoading: boolean = false;
  originalSubHeads: MaterialSubHeadData[] = [];
  subHeadOptions: SelectOption[] = [];

  // Report data
  reportData: any = null;
  isGenerating: boolean = false;

  // Export format
  exportFormat: 'pdf' | 'excel' = 'pdf';
  showFormatOptions: boolean = true;  // Change to true to show by default
  pdfOrientation: 'portrait' | 'landscape' = 'landscape';
  pdfPageSize: 'a4' | 'letter' | 'legal' = 'a4';
  pdfFontSize: number = 10;


  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Opening Stock Report',
    redirectURL: '/opening-stock-list',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private openingStockService: OpeningStockService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchMaterialHeads();
    this.fetchSubHeads();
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

    this.reportForm = this.fb.group({
      fromDate: [firstDayOfMonth, Validators.required],
      toDate: [today, Validators.required],
      projectName: [''],
      siteName: [''],
      materialHeadName: [''],
      materialSubHead: [''],
      groupBy: ['project', Validators.required],
      exportFormat: ['pdf', Validators.required],
    });

    // Subscribe to value changes
    this.reportForm.get('projectName')?.valueChanges.subscribe((value) => {
      this.clearFieldError('projectName');
      this.onProjectChange(value);
    });

    this.reportForm.get('fromDate')?.valueChanges.subscribe(() => {
      this.clearFieldError('fromDate');
    });

    this.reportForm.get('toDate')?.valueChanges.subscribe(() => {
      this.clearFieldError('toDate');
    });

    this.reportForm.get('materialHeadName')?.valueChanges.subscribe((value) => {
      this.onMaterialHeadChange(value);
    });

    this.reportForm.get('exportFormat')?.valueChanges.subscribe((format) => {
      this.exportFormat = format;
      // showFormatOptions is always true now, no need to toggle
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
          this.siteOptions = response.result.map((site) => ({
            value: site.siteName.trim(),
            label: site.siteName.trim(),
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching sites:', error);
      },
      complete: () => {
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.openingStockService.getMaterialHeadName().subscribe({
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
    this.openingStockService.getMaterialSubHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead) => ({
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
      error: (error) => {
        console.error('Error fetching filtered subheads:', error);
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(selectedProjectName: string): void {
    const name = selectedProjectName?.trim();
    this.reportForm.patchValue({ siteName: '' });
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

  onMaterialHeadChange(selectedHeadName: string): void {
    this.reportForm.patchValue({ materialSubHead: '' }, { emitEvent: false });

    if (!selectedHeadName || selectedHeadName === '') {
      this.fetchSubHeads();
      return;
    }

    const head = this.originalMaterialHeads.find(
      (h) => h.materialHeadName.trim() === selectedHeadName.trim()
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
    const control = this.reportForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return 'Required';
    }

    return '';
  }


  onGenerateReport(): void {
    this.reportForm.markAllAsTouched();
    if (this.reportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.reportForm.getRawValue();

    // Date validation
    if (new Date(formValue.fromDate) > new Date(formValue.toDate)) {
      this.ngZone.run(() => {
        this.showAlert('From Date cannot be greater than To Date');
      });
      return;
    }

    const project = this.originalProjects.find(
      p => p.projectName.trim().toLowerCase() === (formValue.projectName || '').trim().toLowerCase()
    );


    // Build filters object with IDs
    const filters: ReportFilters = {
      fromDate: formValue.fromDate,
      toDate: formValue.toDate,
      groupBy: formValue.groupBy,
      ...(project ? { projectId: project.id } : {}),
    };

    // Optional filters
    if (formValue.siteName) {
      const site = this.originalSites.find(
        s => s.siteName.trim().toLowerCase() === (formValue.siteName || '').trim().toLowerCase()
      );
      if (site) filters.siteId = site.id;
    }

    if (formValue.materialHeadName) {
      const head = this.originalMaterialHeads.find(
        h => h.materialHeadName.trim().toLowerCase() === (formValue.materialHeadName || '').trim().toLowerCase()
      );
      if (head) filters.materialHeadId = head.id;
    }

    if (formValue.materialSubHead) {
      const sub = this.originalSubHeads.find(
        sh => sh.materialSubName.trim().toLowerCase() === (formValue.materialSubHead || '').trim().toLowerCase()
      );
      if (sub) filters.materialSubHeadId = sub.id;
    }

    this.isGenerating = true;
    this.exportFormat = formValue.exportFormat;

    this.openingStockService
      .getAllOpeningStockReport(
        filters.fromDate,
        filters.toDate,
        filters.groupBy,
        filters.projectId,
        undefined,
        filters.siteId,
        filters.materialHeadId,
        filters.materialSubHeadId
      )
      .subscribe({
        next: (response) => {
          this.ngZone.run(() => {
            if (!response || response.success === false) {
              this.showAlert(response?.result || 'No data found for the selected filters');
              this.isGenerating = false;
              this.cdr.detectChanges();
              return;
            }

            const hasData = (response.result?.projects?.length ?? 0) > 0;

            if (hasData) {
              this.reportData = response.result; // { projects, netTotalQty, netTotalAmount }
              this.generateDocument();
            } else {
              this.showAlert('No data found for the selected filters');
              this.isGenerating = false;
            }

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
        }
      });
  }

  fetchReportData(filters: ReportFilters): void {
    this.isGenerating = true;

    this.openingStockService
      .getAllOpeningStockReport(filters.fromDate, filters.toDate, filters.groupBy)
      .subscribe({
        next: (response) => {
          if (response && response.length > 0) {
            this.reportData = response;
            this.generateDocument();
          } else {
            this.showAlert('No data found for the selected filters');
            this.isGenerating = false;
          }
        },
        error: (error) => {
          console.error('Error fetching report data:', error);
          this.showAlert('Failed to fetch report data. Please try again.');
          this.isGenerating = false;
        },
      });
  }

  generateDocument(): void {
    if (!this.reportData || !(this.reportData.projects?.length > 0)) {
      this.ngZone.run(() => {
        this.showAlert('No data available to export');
        this.isGenerating = false;
        this.cdr.detectChanges();
      });
      return;
    }

    const filters = this.getFiltersData();

    if (this.exportFormat === 'pdf') {
      generateOpeningStockPDF(this.reportData, filters, {
        orientation: this.pdfOrientation,
        pageSize: this.pdfPageSize,
        fontSize: this.pdfFontSize,
      }).finally(() => {
        this.isGenerating = false;
        this.cdr.detectChanges();
      });
    } else {
      generateOpeningStockExcel(this.reportData, filters)
        .catch((error) => {
          console.error('Error generating Excel:', error);
          this.ngZone.run(() => {
            this.showAlert('Error generating Excel. Please try again.');
          });
        })
        .finally(() => {
          this.isGenerating = false;
          this.cdr.detectChanges();
        });
    }
  }

  private async generateExcelInNewTab(reportData: any[], filters: any): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Opening Stock', {
      properties: { defaultColWidth: 15, defaultRowHeight: 18 }
    });

    const formatDate = (dateString: string): string => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    };

    // ─── Filters – exact 3 rows you want (no title) ───
    let rowNum = 1

    // ─── Headers – blue background ───
    const headerRow = ws.getRow(rowNum);
    headerRow.values = [
      'S.No', 'Project', 'Site', 'Stock No', 'Date',
      'Material', 'Unit', 'Qty', 'Rate', 'Amount', 'Remarks'
    ];

    headerRow.eachCell((cell: any, colNumber: any) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } }; // blue-500
      cell.alignment = { horizontal: colNumber >= 8 && colNumber <= 10 ? 'right' : 'center', vertical: 'middle' };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    });
    rowNum++;

    // ─── Data rows ───
    let sno = 1;
    let grandTotalQty = 0;
    let grandTotalAmount = 0;

    reportData.forEach((proj: any) => {
      const projectName = proj.projectName?.trim() || 'Unknown';

      (proj.sites || []).forEach((site: any) => {
        const siteName = site.siteName?.trim() || 'All Sites';

        (site.openStocks || []).forEach((stock: any) => {
          const stockNo = stock.opStockNo?.trim() || '';
          const entryDate = formatDate(stock.entryDt);
          const remarks = stock.remarks || '';

          (stock.materials || []).forEach((mat: any) => {
            const qty = Number(mat.opStockQty) || 0;
            const rate = Number(mat.rate) || 0;
            const amount = Number(mat.amount) || 0;

            const dataRow = ws.addRow([
              sno++,
              projectName,
              siteName,
              stockNo,
              entryDate,
              mat.materialName?.trim() || '',
              mat.scaleName?.trim() || '',
              qty,
              rate,
              amount,
              remarks
            ]);

            // Right align numbers
            dataRow.getCell(8).alignment = { horizontal: 'right' };
            dataRow.getCell(9).alignment = { horizontal: 'right' };
            dataRow.getCell(10).alignment = { horizontal: 'right' };

            grandTotalQty += qty;
            grandTotalAmount += amount;
          });
        });
      });
    });

    // ─── Grand Total ───
    const totalRow = ws.addRow([
      'GRAND TOTAL', '', '', '', '', '', '',
      grandTotalQty,
      '',
      grandTotalAmount,
      ''
    ]);

    totalRow.getCell(1).font = { bold: true };
    totalRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1D5DB' } };
    totalRow.getCell(1).alignment = { horizontal: 'right' };

    totalRow.getCell(8).font = { bold: true };
    totalRow.getCell(10).font = { bold: true };

    ws.mergeCells(`A${totalRow.number}:G${totalRow.number}`);

    // ─── Column widths ───
    ws.columns = [
      { width: 8 },   // S.No
      { width: 30 },  // Project
      { width: 25 },  // Site
      { width: 20 },  // Stock No
      { width: 16 },  // Date
      { width: 45 },  // Material
      { width: 15 },  // Unit
      { width: 14 },  // Qty
      { width: 14 },  // Rate
      { width: 18 },  // Amount
      { width: 40 }   // Remarks
    ];

    // Generate & open in new tab
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }

  private getFiltersData(): any {
    const formValue = this.reportForm.getRawValue();
    return {
      fromDate: formValue.fromDate,
      toDate: formValue.toDate,
      projectName: formValue.projectName,
      siteName: formValue.siteName || 'All Sites',
      materialHeadName: formValue.materialHeadName || 'All Material Heads',
      materialSubHead: formValue.materialSubHead || 'All SubHeads',
      groupBy: formValue.groupBy,
    };
  }

  private downloadFile(filePath: string, fileName: string): void {
    // Create a temporary anchor element to trigger download
    const link = document.createElement('a');
    link.href = filePath;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  openDatePicker(type: 'from' | 'to'): void {
    const inputElement =
      type === 'from'
        ? this.fromDateInput?.nativeElement
        : this.toDateInput?.nativeElement;

    if (!inputElement) return;

    if (typeof (inputElement as any).showPicker === 'function') {
      try {
        (inputElement as any).showPicker();
      } catch (error) {
        inputElement.focus();
      }
    } else {
      inputElement.focus();
    }
  }

  onClear(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm.patchValue({
      fromDate: firstDayOfMonth,
      toDate: today,
      projectName: '',
      siteName: '',
      materialHeadName: '',
      materialSubHead: '',
      groupBy: 'project',
      exportFormat: 'pdf',
    });

    this.siteOptions = [];
    this.reportData = null;
    this.scrollToTop();
  }

  handleRedirect(): void {
    this.router.navigate(['/opening-stock-list']);
  }

}
