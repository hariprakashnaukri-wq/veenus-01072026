import {
  ChangeDetectorRef,
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { distinctUntilChanged } from 'rxjs';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { SubcontractorattendanceService } from './subcontractorattendance-service';
import { Subcontractorlistservice } from '../subcontractor-attendance-list/subcontractorlistservice';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

//  Interfaces ─
export interface AttendanceRow {
  id?: number;
  subContLabourMasId?: number;
  contractorName: string;
  categoryId: number;
  categoryName: string;
  nos: number;
  rate: number;
  extra: number;
  morOTHrs: number;
  morOTAmt: number;
  eveOTHrs: number;
  eveOTAmt: number;
  extraAmt: number;
  totalAmt: number;
  remarks: string;
}

@Component({
  selector: 'app-subcontractor-attendance',
  standalone: true,
  imports: [
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    ClearConfirmModalComponent,
  ],
  templateUrl: './subcontractor-attendance.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SubcontractorAttendanceComponent implements OnInit {

  icons = { trash: faTrash };
  showClearConfirm = false;
  subcontractorattendanceForm!: FormGroup;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Subcontractor Attendance',
    redirectURL: '/subcontractor-attendance-list',
    rightButtonText: 'List',
    width: 'full',
    hideCTA: true,
    showRightButton: true
  };

  isApprovalMode = false;
  isEditMode = false;
  isViewMode = false;


  // Dropdown Option
  private fromPage: string = 'subcontractor-attendance-list';
  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  categoryOptions: { value: string; label: string }[] = [];
  preparedByOptions: { value: string; label: string }[] = [];

  typeOptions = [
    { value: 'N', label: 'NMR' },
    { value: 'R', label: 'RATE ' },
  ];

  shiftOptions = [
    { value: 'D', label: 'Full Day (9 AM - 6 PM)' },
    { value: 'M', label: 'Half Morning (5 AM - 9 AM)' },
    { value: 'N', label: 'Half Night (6 PM - 10 PM)' },
    { value: 'F', label: 'Full Night (6 PM - 2 AM)' },
  ];

  // Date constraints

  maxDate = this.getCurrentDate();
  minDate = this.getYesterdayDate();

  // Loading flags
  projectsLoading = false;

  // Internal state
  private originalProjects: any[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];
  private originalCategories: { id: number; name: string; wages: number }[] = [];

  private currentCategoryId = 0;
  private currentCategoryWages = 0;

  // Row entry fields
  rowCategory = '';
  rowNos = '';
  rowRate = '';
  rowRemarks = '';
  rowExtra = '';
  rowMorOTHrs = '';
  rowMorOTAmt = '';
  rowEveOTHrs = '';
  rowEveOTAmt = '';
  rowExtraAmt = '';
  rowTotalAmt = '';

  // Table
  attendanceRows: AttendanceRow[] = [];
  private invalidRowIndices = new Set<number>();

  // Screen totals
  screenTotalLabours = 0;
  screenTotalAmount = 0;

  // Validation
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  rowValidationErrors: Record<string, string> = {};

  // Alert Modal
  showAlertModal = false;
  alertModalMessage = '';
  currentAttendanceId: number | null = null;
  isPreparedByDisabled = true;

  // Image Upload
  showImageModal = false;
  attendanceImages: { id: number; name: string; url: string }[] = [];
  attendanceImagesLoading = false;
  attendanceImagesError: string | null = null;
  newUploadedFiles: File[] = [];
  newUploadPreviews: string[] = [];
  deletingImageId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private authService: AuthService,
    private subcontractorattendanceService: SubcontractorattendanceService,
    private subcontractorattendancelistService: Subcontractorlistservice,
    private navigationHistory: NavigationHistoryService
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadProjects();

    this.subcontractorattendanceForm.get('projectName')?.valueChanges
      .pipe(distinctUntilChanged())
      .subscribe(val => this.onProjectChange(val));

    this.subcontractorattendanceForm.get('subContractorName')?.valueChanges
      .pipe(distinctUntilChanged())
      .subscribe(val => this.onSubContractorChange(val));

    this.route.queryParams.subscribe(params => {
      const id = Number(params['id'] || 0);
      const mode = (params['mode'] || '').toLowerCase().trim();

      this.fromPage = params['fromPage'] || params['from'] || 'subcontractor-attendance-list';

      this.isEditMode = mode === 'edit';
      this.isApprovalMode = mode === 'approve';
      this.isViewMode = mode === 'view';

      // Hide right button when coming from verify/approve screens
      const hideRightBtn = ['subcontractor-attendance-approval-pending', 'subcontractor-attendance-approval-list', 'subcontractor-nmr-bill-verification-pending', 'subcontractor-nmr-bill-approval-list'].includes(this.fromPage);

      this.containerConfig = {
        ...this.containerConfig,
        showRightButton: !hideRightBtn,
      };

      if (id > 0) {
        this.currentAttendanceId = id;
        this.loadAttendanceById(id);
      } else {
        this.generateAttendanceNo();
      }

      this.cdr.detectChanges();
    });
  }

  // Form Init ─

  initializeForm(): void {
    this.subcontractorattendanceForm = this.fb.group({
      attendanceNo: [{ value: '', disabled: true }],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      type: ['N', Validators.required],
      shift: ['D', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      generalRemarks: [''],
      //preparedBy: [this.authService.getEmployeeName() || 'VEENUS'],
      createdBy: [''],
      preparedBy: [{ value: this.authService.getEmployeeName() || 'VEENUS', disabled: true }],
      totalLabours: [{ value: '0', disabled: true }],
      totalAmount: [{ value: '0.00', disabled: true }],
    });
  }



  // Data Loading (Demo)

  generateAttendanceNo(): void {
    this.subcontractorattendanceService
      .generateAttendanceNo(
        0,
        'LabourAttendanceNo',
        'SubContLabourAttendMas',
        'SubContLabourAttendMas'
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.entryAutoNo) {
            this.subcontractorattendanceForm.patchValue({
              attendanceNo: res.entryAutoNo
            });
          } else {
            console.warn('Auto number generation returned invalid response');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Failed to generate attendance number', err);
          this.showAlert('Failed to generate Attendance Number');
        }
      });
  }

  // Load Projects ─
  loadProjects(): void {
    this.projectsLoading = true;
    this.subcontractorattendanceService.getProjects().subscribe({
      next: (projectsResponse) => {
        console.log('Projects API response:', projectsResponse);

        // Make sure we pick the 'result' array from API
        this.originalProjects = projectsResponse.result || [];

        // Map to dropdown options
        this.projectOptions = this.originalProjects.map((p: { projectName: any; }) => ({
          value: p.projectName,
          label: p.projectName
        }));

        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load projects', err);
        this.projectsLoading = false;
        this.showAlert('Failed to load projects');
      }
    });
  }

  // When a Project is Selected
  onProjectChange(selectedProjectName: string): void {
    // Reset downstream fields
    this.subcontractorattendanceForm.patchValue({ siteName: '', subContractorName: '' });
    this.siteOptions = [];
    this.subContractorOptions = [];
    this.categoryOptions = [];
    this.clearRowFields();
    this.attendanceRows = [];
    this.updateScreenTotals();
    this.clearFieldError('projectName');

    if (!selectedProjectName) return;

    // Find the project object
    const project = this.originalProjects.find(
      p => p.projectName.trim().toLowerCase() === selectedProjectName.trim().toLowerCase()
    );
    if (!project) return;

    // Load Sites for selected project
    this.subcontractorattendanceService.getSites(project.id).subscribe({
      next: (sitesResponse) => {
        console.log(sitesResponse);
        this.originalSites = sitesResponse.result || [];
        this.siteOptions = this.originalSites.map(s => ({
          value: s.siteName,
          label: s.siteName
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load sites', err);
        this.showAlert('Failed to load sites for selected project');
      }
    });

    // Load Subcontractors for selected project
    this.subcontractorattendanceService.getSubContractors(project.id).subscribe({
      next: (res) => {
        console.log(res);
        this.originalSubContractors = res?.result || res || [];
        this.subContractorOptions = this.originalSubContractors.map(s => ({
          value: s.subcontractorName,
          label: s.subcontractorName

        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load subcontractors', err);
        this.showAlert('Failed to load subcontractors for selected project');
      }
    });
  }

  // Date Helpers

  getCurrentDate(): string {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  getYesterdayDate(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  //calculation part

  onEntryFocus(field: string): void {
    const val = (this as any)[field];
    if (val === '0' || val === '0.00' || val === '0.0' || parseFloat(val) === 0) {
      (this as any)[field] = '';
      this.cdr.detectChanges();
    }
  }

  onEntryBlur(field: string): void {
    let val = parseFloat((this as any)[field]) || 0;

    // format decimal fields
    if (field === 'rowExtra' || field === 'rowExtraAmt') {
      (this as any)[field] = this.formatAmount(val);
    } else {
      (this as any)[field] = val.toString();
    }

    this.recalcRowTotal();
    this.cdr.detectChanges();
  }

  private getOneHrSalary(): number {
    const shift = this.subcontractorattendanceForm.get('shift')?.value || 'D';
    const wages = this.currentCategoryWages;
    if (!wages) return 0;

    // shift hours mapping
    const shiftHours: Record<string, number> = {
      'D': 8,   // Full Day = 8 hrs
      'F': 8,   // Full Night = 8 hrs
      'M': 4,   // Half Morning = 4 hrs
      'N': 4,   // Half Night = 4 hrs
    };

    const totalHrs = shiftHours[shift] || 8;
    const shiftRate = this.getShiftRate(wages, shift);
    return shiftRate / totalHrs;
  }

  onMorOTHrsChange(): void {
    const hrs = parseFloat(this.rowMorOTHrs) || 0;
    const oneHr = this.getOneHrSalary();
    // this.rowMorOTAmt = (hrs * oneHr).toFixed(2);
    this.rowMorOTAmt = this.formatAmount(hrs * oneHr);
    this.recalcRowTotal();
  }

  onEveOTHrsChange(): void {
    const hrs = parseFloat(this.rowEveOTHrs) || 0;
    const oneHr = this.getOneHrSalary();
    // this.rowEveOTAmt = (hrs * oneHr).toFixed(2);
    this.rowEveOTAmt = this.formatAmount(hrs * oneHr);
    this.recalcRowTotal();
  }

onSubContractorChange(selectedName: string): void {
  // Reset category and row fields
  this.categoryOptions = [];
  this.clearRowFields();           // ← Clears the "Add Row" input fields
  this.clearTableOnly();           // ← Clears the table rows (NEW)

  this.clearFieldError('subContractorName');

  if (!selectedName) return;

  console.log('Selected SubContractor:', selectedName);

  const sub = this.originalSubContractors.find(
    s => s.subcontractorName.trim().toLowerCase() === selectedName.trim().toLowerCase()
  );

  if (!sub) {
    console.warn('SubContractor not found!');
    return;
  }

  const projectName = this.subcontractorattendanceForm.get('projectName')?.value;
  const projectObj = this.originalProjects.find(
    p => p.projectName.trim().toLowerCase() === projectName?.trim().toLowerCase()
  );

  if (!projectObj) return;

  const projectId = projectObj.id;
  const subcontId = sub.id;

  // Load Categories
  this.subcontractorattendanceService.getCategories(projectId, subcontId).subscribe({
    next: (res) => {
      const cats = res?.result || [];

      this.originalCategories = cats.map((c: any) => ({
        id: c.id,
        name: c.labCategory,
        wages: c.rate
      }));

      this.categoryOptions = this.originalCategories.map(c => ({
        value: String(c.id),
        label: c.name
      }));

      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error('Failed to load categories', err);
      this.showAlert('Failed to load categories for selected subcontractor');
    }
  });
}

  // Shift & Category Logic
  onShiftChange(shift: string): void {
    // Recalculate rate if category already selected
    if (this.currentCategoryWages > 0) {
      this.rowRate = String(this.getShiftRate(this.currentCategoryWages, shift));
      this.recalcRowTotal();
    }
  }

  onCategoryChange(selectedCategoryId: string): void {
    this.rowValidationErrors['rowCategory'] = '';

    if (!selectedCategoryId) {
      this.rowRate = '';
      this.currentCategoryId = 0;
      this.currentCategoryWages = 0;
      return;
    }

    // Check duplicate
    const alreadyAdded = this.attendanceRows.some(r => String(r.categoryId) === selectedCategoryId);
    if (alreadyAdded) {
      this.showAlert('This category has already been added.');
      this.rowCategory = '';
      this.rowRate = '';
      this.cdr.detectChanges();
      return;
    }

    const cat = this.originalCategories.find(c => String(c.id) === selectedCategoryId);
    if (!cat) return;

    this.currentCategoryId = cat.id;
    this.currentCategoryWages = cat.wages;

    // Auto-fill rate based on current shift
    const shift = this.subcontractorattendanceForm.get('shift')?.value || 'D';
    //this.rowRate = String(this.getShiftRate(cat.wages, shift));
    this.rowRate = this.formatAmount(this.getShiftRate(cat.wages, shift));
    this.recalcRowTotal();
    this.cdr.detectChanges();
  }

  getShiftRate(wages: number, shift: string): number {
    // Full rate for Full Day (D) and Full Night (F), half rate for Half shifts (M, N)
    return (shift === 'D' || shift === 'F') ? wages : wages / 2;
  }

  // Row Total Calculation

  recalcRowTotal(): void {

    const nos = this.num(this.rowNos);
    const rate = this.num(this.rowRate);
    const extra = this.num(this.rowExtra);
    const extraAmt = this.num(this.rowExtraAmt);
    const morOTAmt = this.num(this.rowMorOTAmt);
    const eveOTAmt = this.num(this.rowEveOTAmt);

    const total =
      (nos * rate) +
      (nos * extra) +
      extraAmt +
      morOTAmt +
      eveOTAmt;

    this.rowTotalAmt = this.formatAmount(total);
  }

onTableMorOTHrsInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  const val = input.value;

  const hrs = parseFloat(val) || 0;
  this.attendanceRows[index].morOTHrs = hrs;

  const row = this.attendanceRows[index];
  if (hrs > 0 || (row.nos || 0) > 0 || (row.eveOTHrs || 0) > 0) {
    this.invalidRowIndices.delete(index);
  }

  const oneHr = this.getTableRowOneHrSalary(index);
  this.attendanceRows[index].morOTAmt = parseFloat(this.formatAmount(hrs * oneHr));
  this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
  this.updateScreenTotals();
  this.cdr.detectChanges();
}

onTableEveOTHrsInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  const val = input.value;

  const hrs = parseFloat(val) || 0;
  this.attendanceRows[index].eveOTHrs = hrs;

  const row = this.attendanceRows[index];
  if (hrs > 0 || (row.nos || 0) > 0 || (row.morOTHrs || 0) > 0) {
    this.invalidRowIndices.delete(index);
  }

  const oneHr = this.getTableRowOneHrSalary(index);
  this.attendanceRows[index].eveOTAmt = parseFloat(this.formatAmount(hrs * oneHr));
  this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
  this.updateScreenTotals();
  this.cdr.detectChanges();
}

  // One hr salary based on that row's own rate (not entry row's category)
  private getTableRowOneHrSalary(index: number): number {
    const row = this.attendanceRows[index];
    const shift = this.subcontractorattendanceForm.get('shift')?.value || 'D';
    const shiftHours: Record<string, number> = {
      'D': 8, 'F': 8, 'M': 4, 'N': 4,
    };
    const totalHrs = shiftHours[shift] || 8;
    return row.rate / totalHrs;
  }

  public calcRowTotal(row: AttendanceRow): number {

    return (
      (row.nos || 0) * (row.rate || 0) +
      (row.nos || 0) * (row.extra || 0) +
      (row.extraAmt || 0) +
      (row.morOTAmt || 0) +
      (row.eveOTAmt || 0)
    );

  }


  addRowToTable(): void {
    this.rowValidationErrors = {};

    if (!this.subcontractorattendanceForm.get('subContractorName')?.value) {
      this.showAlert('Please select a SubContractor before adding rows.');
      return;
    }

    if (!this.rowCategory) {
      this.rowValidationErrors['rowCategory'] = 'Required';
      this.showAlert('Please select a Category.');
      this.cdr.detectChanges();
      return;
    }

    const nos = parseFloat(this.rowNos) || 0;
    const morOT = parseFloat(this.rowMorOTHrs) || 0;
    const eveOT = parseFloat(this.rowEveOTHrs) || 0;

    // ← At least one of Nos, MOR OT Hrs, EVE OT Hrs must be > 0
    if (nos <= 0 && morOT <= 0 && eveOT <= 0) {
      this.showAlert('Please enter at least Nos, MOR OT Hrs, or EVE OT Hrs.');
      return;
    }

    const rate = parseFloat(this.rowRate);
    if (isNaN(rate) || rate <= 0) {
      this.showAlert('Rate must be greater than 0.');
      return;
    }

    const alreadyAdded = this.attendanceRows.some(r => String(r.categoryId) === this.rowCategory);
    if (alreadyAdded) {
      this.showAlert('This category is already added. Duplicate categories are not allowed.');
      return;
    }

    const cat = this.originalCategories.find(c => String(c.id) === this.rowCategory);
    const subName = this.subcontractorattendanceForm.get('subContractorName')?.value || '';

    const newRow: AttendanceRow = {
      contractorName: subName,
      categoryId: this.currentCategoryId,
      categoryName: cat?.name || '',
      nos,
      rate: parseFloat(rate.toFixed(2)),
      extra: parseFloat(this.rowExtra) || 0,
      morOTHrs: morOT,
      morOTAmt: parseFloat(this.rowMorOTAmt) || 0,
      eveOTHrs: eveOT,
      eveOTAmt: parseFloat(this.rowEveOTAmt) || 0,
      extraAmt: parseFloat(this.rowExtraAmt) || 0,
      totalAmt: 0,
      remarks: this.rowRemarks,
    };

    newRow.totalAmt = this.calcRowTotal(newRow);
    this.attendanceRows.push(newRow);
    this.invalidRowIndices.delete(this.attendanceRows.length - 1);
    this.updateScreenTotals();
    this.clearRowFields();
    this.cdr.detectChanges();
  }

  // Remove Row

  removeRow(index: number): void {
    this.attendanceRows.splice(index, 1);
    this.invalidRowIndices.delete(index);
    this.updateScreenTotals();
    this.cdr.detectChanges();
  }

  // Inline Table Editing ─

  onNumFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value);
    if (isNaN(val) || val === 0) {
      input.value = '';
    }
  }

  onNumBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    if (!input.value || input.value === '' || input.value === '.') {
      input.value = '0.00';
    }
  }


  // formatNosForDisplay(value: number | string): string {
  //   const num = parseFloat(String(value)) || 0;
  //   return num === 0 ? '0.00' : num.toString();
  // }

  formatNosForDisplay(value: number | string): string {
    return this.formatAmount(value);
  }

onTableNosInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  const val = input.value;

  const nosValue = parseFloat(val) || 0;
  this.attendanceRows[index].nos = nosValue;

  const row = this.attendanceRows[index];
  if (nosValue > 0 || (row.morOTHrs || 0) > 0 || (row.eveOTHrs || 0) > 0) {
    this.invalidRowIndices.delete(index);
  }

  this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
  this.updateScreenTotals();
  this.cdr.detectChanges();
}

onTableNosBlur(event: any, index: number): void {
  const input = event.target as HTMLInputElement;
  const val = parseFloat(input.value) || 0;

  this.attendanceRows[index].nos = val;
  input.value = this.formatAmount(val);  // format nicely only on blur

  this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
  this.updateScreenTotals();
  this.cdr.detectChanges();
}

  onTableRateBlur(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    this.attendanceRows[index].rate = val;
    input.value = val === 0 ? '0' : String(val);
    this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
    this.updateScreenTotals();
    this.cdr.detectChanges();
  }

  onTableFieldInput(event: Event, index: number, field: keyof AttendanceRow) {

    const input = event.target as HTMLInputElement;

    let val = input.value.replace(/[^\d.]/g, '');

    if (val.indexOf('.') !== -1) {
      val = val.substring(0, val.indexOf('.') + 3);
    }

    input.value = val;

    (this.attendanceRows[index] as any)[field] = parseFloat(val) || 0;

    const row = this.attendanceRows[index];
    row.totalAmt = this.calcRowTotal(row);

    this.updateScreenTotals();
  }

  onRowRateBlur(): void {
    const val = parseFloat(this.rowRate) || 0;
    this.rowRate = val === 0 ? '' : String(val);
    this.recalcRowTotal();
  }

  onTableDecimalBlur(event: any, index: number, field: keyof AttendanceRow) {

    const input = event.target as HTMLInputElement;

    let val = parseFloat(input.value);

    if (isNaN(val)) {
      val = 0;
    }

    // store number
    (this.attendanceRows[index] as any)[field] = val;

    // show formatted value
    input.value = this.formatAmount(val);

    const row = this.attendanceRows[index];
    row.totalAmt = this.calcRowTotal(row);

    this.updateScreenTotals();
  }

  isInvalidRow(index: number): boolean {
    return this.invalidRowIndices.has(index);
  }

  // Screen Totals

  // private updateScreenTotals(): void {

  //   this.screenTotalLabours =
  //     this.attendanceRows.reduce((sum, r) => sum + (r.nos || 0), 0);

  //   this.screenTotalAmount =
  //     this.attendanceRows.reduce((sum, r) => sum + (r.totalAmt || 0), 0);

  //   this.subcontractorattendanceForm.patchValue({
  //     totalLabours: this.screenTotalLabours,
  //     totalAmount: this.formatAmountWithComma(this.screenTotalAmount),
  //   });

  // }

  sanitizeNumericInput(val: string): number {
  let s = '';
  let hasDot = false;
  for (const ch of val) {
    if (ch >= '0' && ch <= '9') { s += ch; }
    else if (ch === '.' && !hasDot) { s += ch; hasDot = true; }
  }
  return s === '' ? 0 : +s;
}

onTableExtraInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  this.attendanceRows[index].extra = this.sanitizeNumericInput(input.value);
  this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
  this.updateScreenTotals();
}

onTableExtraAmtInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  this.attendanceRows[index].extraAmt = this.sanitizeNumericInput(input.value);
  this.attendanceRows[index].totalAmt = this.calcRowTotal(this.attendanceRows[index]);
  this.updateScreenTotals();
}

  public updateScreenTotals(): void {
    this.screenTotalLabours = this.attendanceRows.reduce((sum, r) => sum + (r.nos || 0), 0);
    this.screenTotalAmount = this.attendanceRows.reduce((sum, r) => sum + (r.totalAmt || 0), 0);

    this.subcontractorattendanceForm.patchValue({
      totalLabours: this.screenTotalLabours,
      totalAmount: this.formatAmount(this.screenTotalAmount),   // Better
    });
  }

  private num(val: any): number {
    return parseFloat(val) || 0;
  }

  formatAmountWithComma(value: number): string {
    return (value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }


// Clears ONLY the table rows (without affecting form or dropdowns)
private clearTableOnly(): void {
  this.attendanceRows = [];
  this.invalidRowIndices.clear();
  this.updateScreenTotals();
  this.cdr.detectChanges();
}
  // Clear Row Fields
  clearRowFields(): void {
    this.rowCategory = '';

    // Number fields
    this.rowNos = '';
    this.rowRate = '';
    this.rowExtra = '';
    this.rowMorOTHrs = '';
    this.rowEveOTHrs = '';

    // Amount fields
    this.rowMorOTAmt = '';
    this.rowEveOTAmt = '';
    this.rowExtraAmt = '';
    this.rowTotalAmt = '';

    this.rowRemarks = '';

    this.currentCategoryId = 0;
    this.currentCategoryWages = 0;
    this.rowValidationErrors = {};

    this.cdr.detectChanges();
  }

  clearEntryRow(): void {
    this.clearRowFields();
  }

  formatAmount(val: any): string {
    return Number(val || 0).toFixed(2);
  }


blockNonNumeric(event: KeyboardEvent): void {
  const controlKeys = new Set([
    'Backspace', 'Tab', 'Enter', 'Escape', 'End', 'Home',
    'ArrowLeft', 'ArrowRight', 'Delete', 'ArrowUp', 'ArrowDown',
  ]);
  if (controlKeys.has(event.key)) return;
  if (event.ctrlKey || event.metaKey) return;
  if (/^[0-9.]$/.test(event.key)) return; 
  event.preventDefault();
}

  private validateFormAndRows(): boolean {
    this.subcontractorattendanceForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.subcontractorattendanceForm.invalid) {
      this.showFieldValidationErrors();
      return false;
    }

    if (this.rowCategory || parseFloat(this.rowNos) > 0) {
      this.showAlert('Row details are entered but not added to the table.');
      return false;
    }

    if (this.attendanceRows.length === 0) {
      this.showAlert('Please add at least one attendance row.');
      return false;
    }

    this.invalidRowIndices.clear();

    this.attendanceRows.forEach((r, i) => {
      const morOT = r.morOTHrs || 0;
      const eveOT = r.eveOTHrs || 0;
      const nos = r.nos || 0;
      const rate = r.rate || 0;

      // ← at least one must be > 0
      if (nos <= 0 && morOT <= 0 && eveOT <= 0) {
        this.invalidRowIndices.add(i);
      }

      if (rate <= 0) {
        this.invalidRowIndices.add(i);
      }
    });

    if (this.invalidRowIndices.size > 0) {
      this.showAlert('Please enter at least Nos, MOR OT Hrs, or EVE OT Hrs.');
      this.cdr.detectChanges();
      return false;
    }

    return true;
  }

  goBack(): void {
    this.router.navigate([`/${this.fromPage}`]);
  }

  loadAttendanceById(id: number): void {

    const checkEdit = !this.isViewMode;

    this.subcontractorattendancelistService.getSubContLabAttById(id, checkEdit).subscribe({
      next: (res) => {
        // console.log(res);

        if (!res?.result) {
          this.showAlert('Attendance record not found');
          return;
        }

        // console.log(res);

        const data = res.result;

        this.currentAttendanceId = id;
        this.isEditMode = true;


        // 1️⃣ Patch master form fields
        this.subcontractorattendanceForm.patchValue({
          attendanceNo: data.labourAttendanceNo,
          projectName: data.projectName,
          type: data.workType || 'N',
          shift: data.workShift || 'D',
          date: data.labourAttendanceDate,
          createdBy: data.createdBy,
          generalRemarks: data.remarks || '',
          preparedBy: data.preparedBy || this.authService.getEmployeeName() || 'VEENUS',
          totalLabours: data.totNos || 0,
          totalAmount: data.totAmt || 0
        });

        // 2️⃣ Load Sites
        this.subcontractorattendanceService.getSites(data.projectId).subscribe(sitesRes => {
          this.originalSites = sitesRes.result || [];
          this.siteOptions = this.originalSites.map(s => ({ value: s.siteName, label: s.siteName }));
          this.subcontractorattendanceForm.patchValue({ siteName: data.siteName });

          // 3️⃣ Load Subcontractors
          this.subcontractorattendanceService.getSubContractors(data.projectId).subscribe(subsRes => {
            this.originalSubContractors = subsRes.result || subsRes || [];
            this.subContractorOptions = this.originalSubContractors.map(s => ({
              value: s.subcontractorName,
              label: s.subcontractorName
            }));
            this.subcontractorattendanceForm.patchValue({ subContractorName: data.subContractorName });

            const subObj = this.originalSubContractors.find(s => s.id === data.subcontractorId);
            if (!subObj) return;

            // 4️⃣ Load Categories for selected subcontractor
            this.subcontractorattendanceService.getCategories(data.projectId, subObj.id).subscribe(catsRes => {
              this.originalCategories = (catsRes.result || []).map((c: any) => ({
                id: c.id,
                name: c.labCategory,
                wages: c.rate
              }));
              this.categoryOptions = this.originalCategories.map(c => ({ value: String(c.id), label: c.name }));

              // 5️⃣ Map detail rows into table
              this.attendanceRows = (data.subContLabourAttendDetS || []).map((row: any) => {
                const catObj = this.originalCategories.find(c => c.id === row.labourCategoryId);
                return {
                  id: row.id,
                  contractorName: data.subContractorName,
                  categoryId: row.labourCategoryId,
                  categoryName: row.labourCategoryName || catObj?.name || '',
                  nos: row.nos || 0,
                  rate: row.rate || catObj?.wages || 0,
                  extra: row.extra || 0,
                  morOTHrs: row.morotHrs || 0,
                  morOTAmt: row.morotAmt || 0,
                  eveOTHrs: row.eveotHrs || 0,
                  eveOTAmt: row.eveotAmt || 0,
                  extraAmt: row.extraAmt || 0,
                  totalAmt: row.totalAmount || 0,
                  remarks: row.remarks || ''
                };
              });

              this.clearRowFields();

              this.updateScreenTotals();

              if (this.isViewMode) {
                this.subcontractorattendanceForm.disable();
              }

              this.cdr.detectChanges();

            });

          });

        });
      },
      error: (err) => {
        console.error('Failed to fetch attendance for edit:', err);
        if (err.status === 404) {
          this.showAlert('Attendance record not found.');
        } else {
          this.showAlert('Failed to load attendance for editing');
        }
      }
    });
  }

  formatToTitleCase(event: string): void {
    if (!event || typeof event !== 'string') {
      this.rowRemarks = '';
      return;
    }

    this.rowRemarks = event
      .toLowerCase()
      .replace(/(^\w|[\s.]+\w)/g, (c: string) => c.toUpperCase());
  }

  private buildFormData(isEdit: boolean, approveStatus = 'N'): FormData {
    const formValue = this.subcontractorattendanceForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName === formValue.projectName);
    const site = this.originalSites.find(s => s.siteName === formValue.siteName);
    const contractor = this.originalSubContractors.find(c => c.subcontractorName === formValue.subContractorName);
    const projectId = project?.id ?? 0;
    const siteId = site?.id ?? 0;
    const subContractorId = contractor?.id ?? 0;

    const fd = new FormData();

    this.newUploadedFiles.forEach(file => fd.append('DLRImg', file, file.name));

    fd.append('id', String(isEdit ? this.currentAttendanceId ?? 0 : 0));
    fd.append('labourAttendanceNo', formValue.attendanceNo ?? '');
    fd.append('labourAttendanceDate', formValue.date ?? '');
    fd.append('totNos', String(Number(formValue.totalLabours) || 0));
    fd.append('totAmt', String(this.screenTotalAmount));
    fd.append('remarks', formValue.generalRemarks ?? '');
    fd.append('createdBy', String(formValue.createdBy || this.authService.getEmployeeId() || 0));
    fd.append('createdDt', new Date().toISOString());
    fd.append('workType', formValue.type ?? 'N');
    fd.append('labourType', '0');
    fd.append('projectId', String(projectId));
    fd.append('companyId', '0');
    fd.append('approveStatus', approveStatus);
    fd.append('billStatus', 'N');
    fd.append('approvedBy', '0');
    fd.append('workShift', formValue.shift ?? 'D');
    fd.append('subcontractorId', String(subContractorId));
    fd.append('siteId', String(siteId));

    this.attendanceRows.forEach((row, i) => {
      const p = `subContLabourAttendDetS[${i}]`;
      fd.append(`${p}.id`, String(isEdit ? row.id ?? 0 : 0));
      fd.append(`${p}.subContLabourMasId`, String(isEdit ? this.currentAttendanceId ?? 0 : 0));
      fd.append(`${p}.siteId`, String(siteId));
      fd.append(`${p}.labourId`, String(subContractorId));
      fd.append(`${p}.labourCategoryId`, String(row.categoryId));
      fd.append(`${p}.nos`, String(row.nos));
      fd.append(`${p}.rate`, String(row.rate));
      fd.append(`${p}.otNos`, '0');
      fd.append(`${p}.otHrs`, '0');
      fd.append(`${p}.totalAmount`, String(row.totalAmt));
      fd.append(`${p}.remarks`, row.remarks ?? '');
      fd.append(`${p}.extra`, String(row.extra));
      fd.append(`${p}.shift`, formValue.shift ?? 'D');
      fd.append(`${p}.billStatus`, 'N');
      fd.append(`${p}.morotHrs`, String(row.morOTHrs));
      fd.append(`${p}.morotAmt`, String(row.morOTAmt));
      fd.append(`${p}.eveotHrs`, String(row.eveOTHrs));
      fd.append(`${p}.eveotAmt`, String(row.eveOTAmt));
      fd.append(`${p}.extraAmt`, String(row.extraAmt));
    });

    return fd;
  }

  onSave(): void {
    if (!this.validateFormAndRows()) return;
    const payload = this.buildFormData(false);

    this.subcontractorattendanceService.saveAttendance(payload).subscribe({
      next: (response: any) => {
        if (response?.success) {
          this.clearNewUploadedFiles();
          this.successModalService.show({
            message: response?.message,
            ctaText: 'Go to List Page',
            onCTA: () => this.router.navigate(['/subcontractor-attendance-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/subcontractor-attendance-list',
          });
        } else {
          this.showAlert(response?.message || 'Failed to add attendance');
        }
      },
      error: (err) => {
        this.showAlert(err?.error?.message || err?.message || 'Failed to add attendance');
      }
    });
  }

  onUpdate(): void {
    if (!this.validateFormAndRows()) return;
    const payload = this.buildFormData(true);

    this.subcontractorattendanceService.saveAttendance(payload).subscribe({
      next: (response: any) => {
        if (response?.success) {
          this.clearNewUploadedFiles();
          this.successModalService.show({
            message: response?.message,
            ctaText: 'Go Back',
            onCTA: () => this.router.navigate([`/${this.fromPage}`]),
            autoHideDuration: 2000,
            autoRedirectUrl: `/${this.fromPage}`,
          });
        } else {
          this.showAlert(response?.message || 'Failed to update attendance');
        }
      },
      error: (err) => {
        this.showAlert(err?.error?.message || err?.message || 'Failed to update attendance');
      }
    });
  }

  onApprove(): void {
    if (!this.currentAttendanceId) { this.showAlert('Invalid Attendance ID'); return; }
    const payload = this.buildFormData(true, 'Y');

    this.subcontractorattendanceService.saveAttendance(payload).subscribe({
      next: (response: any) => {
        if (response?.success) {
          this.clearNewUploadedFiles();
          this.successModalService.show({
            message: response?.message,
            ctaText: 'Go Back',
            onCTA: () => this.router.navigate([`/${this.fromPage}`]),
            autoHideDuration: 2000,
            autoRedirectUrl: `/${this.fromPage}`,
          });
        } else {
          this.showAlert(response?.message || 'Failed to approve attendance');
        }
      },
      error: (err) => {
        this.showAlert(err?.error?.message || err?.message || 'Failed to approve attendance');
      }
    });
  }

  // Image Upload Methods

  onImageFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    Array.from(input.files).forEach(file => {
      if (this.newUploadedFiles.some(f => f.name === file.name && f.size === file.size)) return;
      this.newUploadedFiles.push(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        this.newUploadPreviews.push(e.target?.result as string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    });
    input.value = '';
    this.cdr.detectChanges();
  }

  removeNewUploadedFile(index: number): void {
    this.newUploadedFiles.splice(index, 1);
    this.newUploadPreviews.splice(index, 1);
    this.cdr.detectChanges();
  }

  clearNewUploadedFiles(): void {
    this.newUploadedFiles = [];
    this.newUploadPreviews = [];
  }

  openImageModal(): void {
    if (!this.currentAttendanceId) {
      this.showAlert('Images are available only after saving the attendance.');
      return;
    }
    this.showImageModal = true;
    this.attendanceImages = [];
    this.attendanceImagesError = null;
    this.attendanceImagesLoading = true;
    this.subcontractorattendanceService.getDLRImages(this.currentAttendanceId).subscribe({
      next: (res: any) => {
        this.attendanceImages = Array.isArray(res) ? res : (res?.result ?? []);
        this.attendanceImagesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.attendanceImagesError = 'Failed to load images. Please try again.';
        this.attendanceImagesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeImageModal(): void {
    this.showImageModal = false;
    this.attendanceImages = [];
    this.attendanceImagesError = null;
  }

  deleteAttendanceImage(img: { id: number; name: string; url: string }, event: Event): void {
    event.stopPropagation();
    if (!confirm('Delete this image?')) return;
    this.deletingImageId = img.id;
    this.subcontractorattendanceService.deleteDLRImage(img.id).subscribe({
      next: () => {
        this.attendanceImages = this.attendanceImages.filter(i => i.id !== img.id);
        this.deletingImageId = null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.deletingImageId = null;
        this.showAlert('Failed to delete image. Please try again.');
      },
    });
  }

  openImageViewer(img: { id: number; name: string; url: string }): void {
    window.open(img.url, '_blank');
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  onCancel(): void {
    this.router.navigate([`/${this.fromPage}`]);
  }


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

  clearForm(): void {
    this.generateAttendanceNo();
    this.subcontractorattendanceForm.patchValue({
      projectName: '',
      siteName: '',
      subContractorName: '',
      type: 'N',
      shift: 'D',
      date: this.getCurrentDate(),
      generalRemarks: '',
      preparedBy: this.authService.getEmployeeName() || 'VEENUS',
    });
    this.subcontractorattendanceForm.markAsPristine();
    this.subcontractorattendanceForm.markAsUntouched();

    this.siteOptions = [];
    this.subContractorOptions = [];
    this.categoryOptions = [];
    this.attendanceRows = [];
    this.invalidRowIndices.clear();
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.clearRowFields();
    this.clearNewUploadedFiles();
    this.updateScreenTotals();
    this.cdr.detectChanges();
  }

  // Validation Helpers ─

  private showFieldValidationErrors(): void {
    const controls = this.subcontractorattendanceForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach(key => {
      const ctrl = controls[key];
      if (ctrl.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = 'Required';
      }
    });

    setTimeout(() => {
      this.fieldValidationErrors = {};
      this.validationErrors = {};
      this.cdr.detectChanges();
    }, 5000);

    this.cdr.detectChanges();
  }
  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  // Alert

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onExit(): void {
    this.navigationHistory.goBack();
  }


}
