  import {
    ChangeDetectorRef,
    Component,
    NgZone,
    OnInit,
    CUSTOM_ELEMENTS_SCHEMA,
  } from '@angular/core';
  import { ActivatedRoute, Router } from '@angular/router';
  import { CommonModule } from '@angular/common';
  import {
    FormBuilder,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    Validators,
  } from '@angular/forms';
  import {
    SmartContainerConfig,
    SmartContainerComponent,
  } from '../../../../wrappers/container/container';
  import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
  import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
  import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
  import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
  import { AuthService } from '../../../../services/api/auth/auth.service';
  import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
  import { SubcontractorLabourAttendanceService } from './subcontractor-labour-attendance-service';

  // ─── Interfaces ──────────────────────────────────────────────────────────────
  export interface LabourDetail {
    LabourId: number;
    LabourNo: string;
    LabourName: string;
    CategoryId: number;
    CategoryName: string;
    Wages: number;
    SubContractorId: number;
    SubcontractName: string;
    Gender: string;
    LabourStatus: string;
  }

  export interface AttendanceRow {
    sno: number;
    labourId: number;
    labourName: string;
    categoryId: number;
    categoryName: string;
    status: string;
    wages: number | string;
    otHrs: number | string;
    remarks: string;
    // detail id for edit
    id?: number;
    nmrLabourAttendanceMasId?: number;
    siteId?: number;
  }

  @Component({
    selector: 'app-subcontractor-labour-attendance',
    standalone: true,
    imports: [
      CommonModule,
      ReactiveFormsModule,
      FormsModule,
      FormInputComponent,
      SmartContainerComponent,
      AlertModalComponent,
      ClearConfirmModalComponent,
    ],
    templateUrl: './subcontractor-labour-attendance.html',
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
  })
  export class SubcontractorLabourAttendanceComponent implements OnInit {
    // ─── Container Config ────────────────────────────────────────────────────
    get containerConfig(): SmartContainerConfig {
      const isApproveRevert = this.isApprovalMode || this.isRevertMode;
      return {
        breadcrumbPrefix: 'Daily Entries',
        breadcrumbSuffix: 'Subcontractor Labour Attendance',
        redirectURL: '/subcontractor-labour-attendance-list',
        rightButtonText: 'List',
        width: 'md',
        showRightButton: !isApproveRevert,
        hideCTA: isApproveRevert || this.isViewMode,
        skipValidation: true,
      };
    }

    // ─── Mode Flags ──────────────────────────────────────────────────────────
    isEditMode     = false;
    isViewMode     = false;
    isApprovalMode = false;
    isRevertMode   = false;
    isSaving   = false;
    isApproving = false;
    isReverting = false;
    updateId: number | null = null;

    // ─── Form ─────────────────────────────────────────────────────────────────
    form!: FormGroup;
    fieldErrors: Record<string, boolean> = {};
    validationErrors: Record<string, string> = {};

    // ─── Dropdown Options ─────────────────────────────────────────────────────
    projectOptions: SelectOption[] = [];
    siteOptions: SelectOption[] = [];
    subContractorOptions: SelectOption[] = [];
    statusOptions: SelectOption[] = [];

    typeOptions: SelectOption[] = [
      { value: 'N', label: 'NMR' },
      { value: 'R', label: 'Rate' },
    ];

    // ─── Labour Picker Table ──────────────────────────────────────────────────
    showLabourTable = false;
    labourList: LabourDetail[] = [];
    labourLoading = false;
    labourSearchText = '';

    get filteredLabourList(): LabourDetail[] {
      const q = this.labourSearchText.trim().toLowerCase();
      if (!q) return this.labourList;
      return this.labourList.filter(
        (l) =>
          l.LabourName.toLowerCase().includes(q) ||
          l.CategoryName.toLowerCase().includes(q)
      );
    }

    // ─── Attendance Rows Table ────────────────────────────────────────────────
    attendanceRows: AttendanceRow[] = [];

    // ─── Alert ────────────────────────────────────────────────────────────────
    showAlertModal = false;
    alertModalMessage = '';
    showClearConfirm = false;

    constructor(
      private fb: FormBuilder,
      private cdr: ChangeDetectorRef,
      private ngZone: NgZone,
      private route: ActivatedRoute,
      private router: Router,
      private successModalService: SuccessModalService,
      private navigationHistory: NavigationHistoryService,
      public authService: AuthService,
      private svc: SubcontractorLabourAttendanceService
    ) {}

    // ─── Lifecycle ────────────────────────────────────────────────────────────
    ngOnInit(): void {
      this.initForm();
      this.loadDropdowns();

      this.route.queryParams.subscribe((params) => {
        const id = Number(params['id'] || 0);
        const mode = (params['mode'] || '').toLowerCase().trim();

        this.isEditMode    = mode === 'edit';
        this.isViewMode    = mode === 'view';
        this.isApprovalMode = mode === 'approval';
        this.isRevertMode  = mode === 'revert';

        const needsLoad = this.isEditMode || this.isViewMode || this.isApprovalMode || this.isRevertMode;

        if (needsLoad && id > 0) {
          this.updateId = id;
          this.loadEditData(id);
        } else {
          this.fetchAutoNumber();
        }
      });
    }

    // ─── Form Init ────────────────────────────────────────────────────────────
    initForm(): void {
      this.form = this.fb.group({
        entryNo:        [{ value: '', disabled: true }],
        projectId:      ['', Validators.required],
        subContractorId:['', Validators.required],
        entryDate:      [this.today(), Validators.required],
        siteId:         ['', Validators.required],
        workType:       ['N', Validators.required],
        narration:      [''],
        preparedBy:     [{ value: this.authService.getEmployeeName(), disabled: true }],
      });

      this.form.get('projectId')?.valueChanges.subscribe((val) => {
        this.onProjectChange(val);
      });

      this.form.get('subContractorId')?.valueChanges.subscribe((val) => {
        this.onSubContractorChange(val);
      });
    }

    // ─── Fetch Auto Number ────────────────────────────────────────────────────
    fetchAutoNumber(): void {
      this.svc.getAutoNumber().subscribe({
        next: (res) => {
          if (res?.success && res?.entryAutoNo) {
            this.form.patchValue({ entryNo: res.entryAutoNo });
          }
          this.cdr.detectChanges();
        },
        error: () => this.cdr.detectChanges(),
      });
    }

    // ─── Load All Dropdowns ───────────────────────────────────────────────────
    loadDropdowns(): void {
      // Projects
      this.svc.getProjects().subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.projectOptions = res.result.map((p: any) => ({
              value: p.id.toString(),
              label: p.projectName,
            }));
          }
          this.cdr.detectChanges();
        },
      });

      // Attendance Status Types
      this.svc.getAttendanceTypes().subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.statusOptions = res.result.map((t: any) => ({
              value: t.type,
              label: t.name,
            }));
          }
          this.cdr.detectChanges();
        },
      });

    }

    // ─── Project Change → load sites + subcontractors ────────────────────────
    onProjectChange(projectId: string): void {
      // Reset dependent fields
      this.form.patchValue({ siteId: '', subContractorId: '' }, { emitEvent: false });
      this.siteOptions = [];
      this.subContractorOptions = [];
      // Reset labour picker and attendance table when project changes
      this.attendanceRows = [];
      this.labourList = [];
      this.showLabourTable = false;

      if (!projectId) return;

      const id = Number(projectId);

      // Load sites
      this.svc.getSitesByProject(id).subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.siteOptions = res.result.map((s: any) => ({
              value: s.id.toString(),
              label: s.siteName,
            }));
          }
          this.cdr.detectChanges();
        },
      });

      // Load subcontractors for this project
      this.svc.getSubContractorsByProject(id).subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.subContractorOptions = res.result.map((s: any) => ({
              value: s.id.toString(),
              label: s.subcontractorName || s.subContractorName || s.name,
            }));
          }
          this.cdr.detectChanges();
        },
      });
    }

    // ─── SubContractor Change → load labour picker table ─────────────────────
    onSubContractorChange(subcontractorId: string): void {
      this.attendanceRows = [];
      this.showLabourTable = false;
      this.labourList = [];
      this.labourSearchText = '';

      if (!subcontractorId || subcontractorId === '0') return;

      this.labourLoading = true;
      this.svc.getLabourCategoryDetails(Number(subcontractorId)).subscribe({
        next: (res) => {
          this.labourLoading = false;
          if (res?.success && Array.isArray(res.result)) {
            this.labourList = res.result;
            this.showLabourTable = true;
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.labourLoading = false;
          this.cdr.detectChanges();
        },
      });
    }

    // ─── Click Labour Row → add to attendance table ───────────────────────────
    addLabourToTable(labour: LabourDetail): void {
      // Prevent duplicate
      const exists = this.attendanceRows.find((r) => r.labourId === labour.LabourId);
      if (exists) {
        this.showAlert(`${labour.LabourName} is already added.`);
        return;
      }

      const siteId = Number(this.form.get('siteId')?.value || 0);
      const row: AttendanceRow = {
        sno: this.attendanceRows.length + 1,
        labourId: labour.LabourId,
        labourName: labour.LabourName,
        categoryId: labour.CategoryId,
        categoryName: labour.CategoryName,
        status: this.statusOptions.length ? this.statusOptions[0].value : 'P',
        wages: labour.Wages,
        otHrs: 0,
        remarks: '',
        siteId,
      };

      this.attendanceRows = [...this.attendanceRows, row];
      this.cdr.detectChanges();
    }

    // ─── Delete Row ───────────────────────────────────────────────────────────
    deleteRow(index: number): void {
      this.attendanceRows = this.attendanceRows
        .filter((_, i) => i !== index)
        .map((r, i) => ({ ...r, sno: i + 1 }));
      this.cdr.detectChanges();
    }

    // ─── Status label ─────────────────────────────────────────────────────────
    getStatusLabel(value: string): string {
      return this.statusOptions.find((s) => s.value === value)?.label || value;
    }

    // ─── Validation ───────────────────────────────────────────────────────────
    clearFieldError(field: string): void {
      delete this.fieldErrors[field];
      delete this.validationErrors[field];
    }

private showFieldValidationErrors(): void {
  const controls = this.form.controls;
  this.fieldErrors = {};
  this.validationErrors = {};
  Object.keys(controls).forEach((key) => {
    const control = controls[key];
    if (control.invalid) {                         
      this.fieldErrors[key] = true;
      this.validationErrors[key] = 'Required';
    }
  });
  this.cdr.detectChanges();
}
    private getLabel(field: string): string {
      const map: Record<string, string> = {
        projectId: 'Project Name',
        subContractorId: 'SubContractor Name',
        entryDate: 'Entry Date',
        siteId: 'Site Name',
        workType: 'Type',
      };
      return map[field] || field;
    }

    // ─── Save ─────────────────────────────────────────────────────────────────
    onSave(): void {
      if (this.isViewMode) return;

      this.form.markAllAsTouched();
      this.showFieldValidationErrors();

      const hasFieldErrors = Object.values(this.fieldErrors).some(Boolean);
      const hasTableError = this.attendanceRows.length === 0;

      if (hasFieldErrors || hasTableError) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  return;
      }

      this.isSaving = true;
      const payload = this.buildPayload();

      this.svc.saveOrUpdate(payload).subscribe({
        next: (res) => {
          this.isSaving = false;
          if (res?.success === true) {
            this.successModalService.show({
              message: res?.message || 'Subcontractor Labour Attendance saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/subcontractor-labour-attendance-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/subcontractor-labour-attendance-list',
            });
          } else {
            this.showAlert(res?.message || 'Save failed. Please try again.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isSaving = false;
           const msg = err?.error?.message || err?.error?.Message || err?.message || 'Save failed. Please try again.';
            this.showAlert(msg);
          this.cdr.detectChanges();
        },
      });
    }
onNarrationInput(event: Event): void {
  const input = event.target as HTMLTextAreaElement;
  const pos = input.selectionStart ?? 0;
  const titleCased = input.value.replace(/\b\w/g, (c) => c.toUpperCase());
  this.form.get('narration')?.setValue(titleCased, { emitEvent: false });
  input.setSelectionRange(pos, pos);
}
    // ─── Update ───────────────────────────────────────────────────────────────
    onUpdate(): void {
      if (this.isViewMode) return;

      this.form.markAllAsTouched();
      this.showFieldValidationErrors();

      const hasFieldErrors = Object.values(this.fieldErrors).some(Boolean);
      const hasTableError = this.attendanceRows.length === 0;

      if (hasFieldErrors || hasTableError) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
  return;
      }

      this.isSaving = true;
      const payload = { ...this.buildPayload(), id: this.updateId || 0 };

      this.svc.saveOrUpdate(payload).subscribe({
        next: (res) => {
          this.isSaving = false;
          if (res?.success === true) {
            this.successModalService.show({
              message: res?.message || 'Updated successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/subcontractor-labour-attendance-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/subcontractor-labour-attendance-list',
            });
          } else {
            this.showAlert(res?.message || 'Update failed. Please try again.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isSaving = false;
          this.showAlert(err?.error?.message || err?.message || 'Update failed. Please try again.');
          this.cdr.detectChanges();
        },
      });
    }

    // ─── Approve ──────────────────────────────────────────────────────────────
    onApprove(): void {
      if (!this.updateId) return;
      this.isApproving = true;
      this.cdr.detectChanges();

      const payload = this.buildPayload('Y');

      this.svc.saveOrUpdate(payload).subscribe({
        next: (res) => {
          this.isApproving = false;
          this.successModalService.show({
            message: res?.message || 'Attendance approved successfully.',
            autoRedirectUrl: '/subcontractor-labour-attendance-approval-list',
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isApproving = false;
          this.showAlert(err?.error?.message || 'Failed to approve. Please try again.');
          this.cdr.detectChanges();
        },
      });
    }

    // ─── Revert ───────────────────────────────────────────────────────────────
    onRevert(): void {
      if (!this.updateId) return;
      this.isReverting = true;
      this.cdr.detectChanges();

      const payload = this.buildPayload('N');

      this.svc.saveOrUpdate(payload).subscribe({
        next: (res) => {
          this.isReverting = false;
          this.successModalService.show({
            message: res?.message || 'Approval reverted successfully.',
            autoRedirectUrl: '/subcontractor-labour-attendance-approval-list',
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isReverting = false;
          this.showAlert(err?.error?.message || 'Failed to revert. Please try again.');
          this.cdr.detectChanges();
        },
      });
    }

    // ─── Build Payload ────────────────────────────────────────────────────────
    private buildPayload(approveStatus: string = 'N'): any {
      const v = this.form.getRawValue();
      const now = new Date().toISOString();

      return {
        id: this.updateId || 0,
        nmrLabourAttendanceNo: v.entryNo || '',
        nmrLabourAttendanceDate: v.entryDate,
        projectId: Number(v.projectId),
        siteId: Number(v.siteId),
        subContractorId: Number(v.subContractorId),
        billStatus: 'N',
        workType: v.workType,
        remarks: v.narration || '',
        createdBy: this.authService.getEmployeeId(),
        createdDt: now,
        approvedBy: approveStatus === 'Y' ? this.authService.getEmployeeId() : 0,
        approveStatus,
        approveDt: now,
        projectName: this.getLabelById(this.projectOptions, v.projectId),
        siteName: this.getLabelById(this.siteOptions, v.siteId),
        subContractorName: this.getLabelById(this.subContractorOptions, v.subContractorId),
        employeeName: this.authService.getEmployeeName(),
        approveByName: '',
        nmrLbrattendDetLink: this.attendanceRows.map((r) => ({
          id: r.id || 0,
          nmrLabourAttendanceMasId: r.nmrLabourAttendanceMasId || 0,
          nmrLabourInfoId: r.labourId,
          siteId: r.siteId || Number(v.siteId),
          status: r.status,
          wages: Number(r.wages) || 0,
          otHrs: Number(r.otHrs) || 0,
          advance: 0,
          remarks: r.remarks || '',
          busFare: 0,
          shift: 'D',
          otAmount: 0,
          nmrLabourCategoryId: r.categoryId,
          labourName: this.getLabelById(this.subContractorOptions, v.subContractorId),
        })),
      };
    }

    private getLabelById(options: SelectOption[], value: string): string {
      return options.find((o) => o.value === value)?.label || '';
    }

    // ─── Load Edit Data ───────────────────────────────────────────────────────
    loadEditData(id: number): void {
      const checkEdit = this.isEditMode || this.isApprovalMode || this.isRevertMode;
      this.svc.getById(id, checkEdit).subscribe({
        next: (res) => {
          if (!res?.success || !res?.result) {
            this.showAlert('Failed to load data');
            return;
          }
          const d = res.result;

          // Load sites + subcontractors for the saved project, then patch
          if (d.projectId) {
            Promise.all([
              this.svc.getSitesByProject(d.projectId).toPromise(),
              this.svc.getSubContractorsByProject(d.projectId).toPromise(),
            ]).then(([sr, scr]) => {
              if ((sr as any)?.success && Array.isArray((sr as any).result)) {
                this.siteOptions = (sr as any).result.map((s: any) => ({
                  value: s.id.toString(),
                  label: s.siteName,
                }));
              }
              if ((scr as any)?.success && Array.isArray((scr as any).result)) {
                this.subContractorOptions = (scr as any).result.map((s: any) => ({
                  value: s.id.toString(),
                  label: s.subcontractorName || s.subContractorName || s.name,
                }));
              }
              this.patchEditForm(d);
            });
          } else {
            this.patchEditForm(d);
          }

          // Load labour list for subcontractor
          if (d.subContractorId) {
            this.svc.getLabourCategoryDetails(d.subContractorId).subscribe({
              next: (lr) => {
                if (lr?.success && Array.isArray(lr.result)) {
                  this.labourList = lr.result;
                  this.showLabourTable = true;
                }
                this.cdr.detectChanges();
              },
            });
          }
        },
        error: () => this.showAlert('Failed to load record'),
      });
    }

    private patchEditForm(d: any): void {
      this.form.patchValue(
        {
          entryNo: d.nmrLabourAttendanceNo || '',
          projectId: d.projectId?.toString() || '',
          subContractorId: d.subContractorId?.toString() || '',
          entryDate: d.nmrLabourAttendanceDate?.split('T')[0] || this.today(),
          siteId: d.siteId?.toString() || '',
          workType: d.workType || 'N',
          narration: d.remarks || '',
        },
        { emitEvent: false }
      );

      // preparedBy is always disabled — use setValue directly so it is never skipped
      const preparedByValue =
        d.createdName || d.CreatedByName || d.createdByName || d.employeeName || '';
      this.form.get('preparedBy')?.setValue(preparedByValue, { emitEvent: false });

      if (Array.isArray(d.nmrLbrattendDetLink)) {
        this.attendanceRows = d.nmrLbrattendDetLink.map((r: any, i: number) => ({
          sno: i + 1,
          labourId: r.nmrLabourInfoId,
          labourName: r.labourName || '',
          categoryId: r.nmrLabourCategoryId,
          categoryName: r.categoryName || '',
          status: r.status || 'P',
          wages: r.wages,
          otHrs: r.otHrs,
          remarks: r.remarks || '',
          id: r.id || 0,
          nmrLabourAttendanceMasId: r.nmrLabourAttendanceMasId || 0,
          siteId: r.siteId || d.siteId,
        }));
      }

      if (this.isViewMode || this.isApprovalMode || this.isRevertMode) {
        this.form.disable({ emitEvent: false });
        if (this.isApprovalMode) {
          this.form.get('narration')?.enable({ emitEvent: false });
        }
      }

      this.cdr.detectChanges();
    }

    // ─── Navigation ───────────────────────────────────────────────────────────
    onCancel(): void {
      this.navigationHistory.goBack('/subcontractor-labour-attendance-list');
    }

    // ─── Clear / Reset ────────────────────────────────────────────────────────
    onClearClick(): void {
      this.showClearConfirm = true;
    }

    /** @deprecated use onClearClick */
    confirmClear(): void {
      this.onClearClick();
    }

    onClearConfirmed(): void {
      this.showClearConfirm = false;
      this.clearForm();
    }

    onClearCancelled(): void {
      this.showClearConfirm = false;
    }

    clearForm(): void {
      this.form.reset({
        entryNo: '',
        projectId: '',
        subContractorId: '',
        entryDate: this.today(),
        siteId: '',
        workType: 'N',
        narration: '',
        preparedBy: this.authService.getEmployeeName(),
      });
      this.attendanceRows = [];
      this.labourList = [];
      this.showLabourTable = false;
      this.siteOptions = [];
      this.fieldErrors = {};
      this.validationErrors = {};
      this.fetchAutoNumber();
      this.cdr.detectChanges();
    }

    // ─── Alert ────────────────────────────────────────────────────────────────
    showAlert(msg: string): void {
      this.ngZone.run(() => {
        this.alertModalMessage = msg;
        this.showAlertModal = true;
        this.cdr.detectChanges();
      });
    }

    onAlertClose(): void {
      this.showAlertModal = false;
      this.cdr.detectChanges();
    }

    // ─── Utility ──────────────────────────────────────────────────────────────
    today(): string {
      return new Date().toISOString().split('T')[0];
    }

    trackByLabourId(_: number, row: AttendanceRow): number {
      return row.labourId;
    }

    trackByLabourPickerId(_: number, item: LabourDetail): number {
      return item.LabourId;
    }
  }
