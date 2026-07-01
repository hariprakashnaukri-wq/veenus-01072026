import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ActivatedRoute, Router } from '@angular/router';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { faSave, faEraser, faTimes } from '@fortawesome/free-solid-svg-icons';
import { TimeValue, TimePickerComponent } from '../../../../shared/form/app-time-picker/app-time-picker';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { StaffAttendanceService } from './staff-attendance.service';
import { Subject, takeUntil, forkJoin } from 'rxjs';

@Component({
  selector: 'app-staff-attendance',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    TimePickerComponent,
  ],
  templateUrl: './staff-attendance.html',
})
export class StaffAttendance implements OnInit, OnDestroy {
  icons = { save: faSave, clear: faEraser, exit: faTimes };

  entryForm!: FormGroup;
  isLoading = false;
  showAlertModal = false;
  alertModalMessage = '';
  showClearConfirm = false;

  staffOptions: { value: any; label: string }[] = [];
  projectOptions: { value: any; label: string }[] = [];
  punchTypeOptions: { value: any; label: string }[] = [];

  // UI state flags
  showPunchInProjectDropdown = true;
  showPunchOutProjectDropdown = true;
  showPunchInNapRemarks = false;
  showPunchOutNapRemarks = false;

  // Add these properties after the existing UI state flags
  punchInRemarksLabel = 'Punch In - NAP Remarks';
  punchOutRemarksLabel = 'Punch Out - NAP Remarks';

  private hasPunchedIn = false;
  private currentRecordId = 0;
  private refreshInterval: any;
  private isPunchOutTouched = false;
  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Attendance',
    breadcrumbSuffix: 'Staff Attendance',
    redirectURL: '/staff-attendance-list',
    rightButtonText: 'List',
    hideCTA: true,
    showRightButton: true,
  };

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private authService: AuthService,
    private attendanceService: StaffAttendanceService,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdowns();
    this.startTimeRefresh();
    this.setupFormListeners();

    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe((params) => {
        if (params['id'] && params['edit'] === '1') {
          this.loadForEdit(Number(params['id']));
        }
      });
  }

  private loadForEdit(id: number): void {
    this.isLoading = true;
    this.attendanceService
      .getById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {

          console.log('Record fetched for edit:', res);
          this.isLoading = false;
          if (!res?.success || !res?.result) {
            this.showAlert('Failed to load record for editing.');
            return;
          }

          const d = res.result;
          this.currentRecordId = d.id || id;
          this.hasPunchedIn = !!(d.outDate && d.outTime);

          if (d.outStatus || d.outLocId || d.outTime) {
            this.isPunchOutTouched = true;
          }

          const inTime24 = this.formatTo24Hour(d.inTime || '');
          const outTime24 = this.formatTo24Hour(d.outTime || '');

          const inStatus = d.inStatus ||
            (d.punchinOndutyStatus === 'Y' ? 'OD' : (d.inLocid ? 'A' : null));
          const outStatus = d.outStatus ||
            (d.punchoutOndutyStatus === 'Y' ? 'OD' : (d.outLocId ? 'A' : null));

          this.updatePunchInUI(inStatus);
          this.updatePunchOutUI(outStatus);

          this.entryForm.patchValue({
            punchInNo: d.punchNo || '',
            staffName: d.employeeName || null,
            punchInStatus: inStatus,
            projectInLocation: d.inLocid || null,
            projectInLocationText: d.onPinInAddress && d.onPinInAddress !== '-' ? d.onPinInAddress : '',
            punchInDate: d.inDate ? d.inDate.substring(0, 10) : this.getCurrentDate(),
            punchInTime: inTime24 || this.getCurrentTime24h(),
            punchInNapRemarks: d.inNAPRemarks && d.inNAPRemarks !== '-' ? d.inNAPRemarks : '',
            punchOutStatus: outStatus,
            projectOutLocation: d.outLocId || null,
            projectOutLocationText: d.onPinOutAddress && d.onPinOutAddress !== '-' ? d.onPinOutAddress : '',
            punchOutDate: d.outDate ? d.outDate.substring(0, 10) : this.getCurrentDate(),
            punchOutTime: outTime24 || '',
            punchOutNapRemarks: d.outNAPRemarks && d.outNAPRemarks !== '-' ? d.outNAPRemarks : '',
            todayTask: d.toDayTask && d.toDayTask !== '-' ? d.toDayTask : '',
            tomorrowTask: d.tomorrowTask && d.tomorrowTask !== '-' ? d.tomorrowTask : '',
            remarks: d.remarks && d.remarks !== '-' ? d.remarks : '',
          });

          if (this.isPunchOutTouched) {
            this.enableTaskFields();
          }

          if (this.hasPunchedIn) {
            this.disablePunchInFields();
          }

          this.cdr.detectChanges();
        },
        error: () => {
          this.isLoading = false;
          this.showAlert('Failed to load record for editing.');
          this.cdr.detectChanges();
        },
      });
  }

  private initializeForm(): void {
    const currentTime = this.getCurrentTime24h();

    this.entryForm = this.fb.group({
      punchInNo: [{ value: '', disabled: true }],
      staffName: [null, Validators.required],
      punchInStatus: [null, Validators.required],
      projectInLocation: [null],
      projectInLocationText: [''],
      punchInDate: [this.getCurrentDate(), Validators.required],
      punchInTime: [currentTime, Validators.required],
      punchInNapRemarks: [''],
      punchOutStatus: [null],
      projectOutLocation: [null],
      projectOutLocationText: [''],
      punchOutDate: [this.getCurrentDate()],
      punchOutTime: [''],
      punchOutNapRemarks: [''],
      todayTask: [''],
      tomorrowTask: [''],
      remarks: [''],
    });

    this.disableTaskFields();
  }

  private setupFormListeners(): void {
    // Listen to Punch In Status changes
    this.entryForm.get('punchInStatus')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.updatePunchInUI(value);
      });

    // Listen to Punch Out Status changes
    this.entryForm.get('punchOutStatus')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.updatePunchOutUI(value);
        // Check if value is not null/empty to enable task fields
        if (value) {
          if (!this.isPunchOutTouched) {
            this.isPunchOutTouched = true;
            this.enableTaskFields();
          }
        }
      });

    // Listen to Project Out Location dropdown changes
    this.entryForm.get('projectOutLocation')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        if (value) {
          if (!this.isPunchOutTouched) {
            this.isPunchOutTouched = true;
            this.enableTaskFields();
          }
        }
      });

    // Listen to Project Out Location text input changes
    this.entryForm.get('projectOutLocationText')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        if (value && value.trim() !== '') {
          if (!this.isPunchOutTouched) {
            this.isPunchOutTouched = true;
            this.enableTaskFields();
          }
        }
      });

    // Listen to Punch Out Date changes
    this.entryForm.get('punchOutDate')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        if (value) {
          if (!this.isPunchOutTouched) {
            this.isPunchOutTouched = true;
            this.enableTaskFields();
          }
        }
      });

    // Listen to Punch Out Time changes
    this.entryForm.get('punchOutTime')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        if (value) {
          if (!this.isPunchOutTouched) {
            this.isPunchOutTouched = true;
            this.enableTaskFields();
          }
        }
      });
  }

  private updatePunchInUI(statusValue: string): void {
    const isODorNA = statusValue === 'OD' || statusValue === 'NA';

    this.showPunchInProjectDropdown = !isODorNA;
    this.showPunchInNapRemarks = isODorNA;

    // Set the label based on status
    if (statusValue === 'OD') {
      this.punchInRemarksLabel = 'Punch In - OnDuty Remarks';
    } else if (statusValue === 'NA') {
      this.punchInRemarksLabel = 'Punch In - NAP Remarks';
    } else {
      this.punchInRemarksLabel = 'Punch In - NAP Remarks';
    }

    if (isODorNA) {
      // Show text input, hide dropdown
      this.entryForm.get('projectInLocation')?.clearValidators();
      this.entryForm.get('projectInLocation')?.setValue(null);
      this.entryForm.get('projectInLocation')?.disable();

      this.entryForm.get('projectInLocationText')?.setValidators([Validators.required]);
      this.entryForm.get('projectInLocationText')?.enable();

      // Clear NAP remarks if status changed away from OD/NA
      if (!isODorNA) {
        this.entryForm.get('punchInNapRemarks')?.setValue('');
      }
    } else {
      // Show dropdown, hide text input
      this.entryForm.get('projectInLocationText')?.clearValidators();
      this.entryForm.get('projectInLocationText')?.setValue('');
      this.entryForm.get('projectInLocationText')?.disable();

      this.entryForm.get('projectInLocation')?.setValidators([Validators.required]);
      this.entryForm.get('projectInLocation')?.enable();

      // Clear NAP remarks when not OD/NA
      this.entryForm.get('punchInNapRemarks')?.setValue('');
    }

    this.entryForm.get('projectInLocation')?.updateValueAndValidity();
    this.entryForm.get('projectInLocationText')?.updateValueAndValidity();

    this.cdr.detectChanges();
  }

  private updatePunchOutUI(statusValue: string): void {
    const isODorNA = statusValue === 'OD' || statusValue === 'NA';

    this.showPunchOutProjectDropdown = !isODorNA;
    this.showPunchOutNapRemarks = isODorNA;

    // Set the label based on status
    if (statusValue === 'OD') {
      this.punchOutRemarksLabel = 'Punch Out - OnDuty Remarks';
    } else if (statusValue === 'NA') {
      this.punchOutRemarksLabel = 'Punch Out - NAP Remarks';
    } else {
      this.punchOutRemarksLabel = 'Punch Out - NAP Remarks';
    }

    if (isODorNA) {
      // Show text input, hide dropdown
      this.entryForm.get('projectOutLocation')?.clearValidators();
      this.entryForm.get('projectOutLocation')?.setValue(null);
      this.entryForm.get('projectOutLocation')?.disable();

      this.entryForm.get('projectOutLocationText')?.clearValidators();
      this.entryForm.get('projectOutLocationText')?.enable();
    } else {
      // Show dropdown, hide text input
      this.entryForm.get('projectOutLocationText')?.clearValidators();
      this.entryForm.get('projectOutLocationText')?.setValue('');
      this.entryForm.get('projectOutLocationText')?.disable();

      this.entryForm.get('projectOutLocation')?.clearValidators();
      this.entryForm.get('projectOutLocation')?.enable();

      // Clear NAP remarks when not OD/NA
      this.entryForm.get('punchOutNapRemarks')?.setValue('');
    }

    this.entryForm.get('projectOutLocation')?.updateValueAndValidity();
    this.entryForm.get('projectOutLocationText')?.updateValueAndValidity();

    this.cdr.detectChanges();
  }

  private enableTaskFields(): void {
    this.entryForm.get('todayTask')?.enable();
    this.entryForm.get('tomorrowTask')?.enable();
    this.cdr.detectChanges();
  }

  private disableTaskFields(): void {
    this.entryForm.get('todayTask')?.disable();
    this.entryForm.get('tomorrowTask')?.disable();
    this.cdr.detectChanges();
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.entryForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  private loadDropdowns(): void {
    forkJoin({
      autoNo: this.attendanceService.getAutoNo(),
      staff: this.attendanceService.getStaffNames(),
      projects: this.attendanceService.getProjects(),
      punchTypes: this.attendanceService.getPunchTypes(),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ autoNo, staff, projects, punchTypes }) => {
          if (autoNo?.entryAutoNo) {
            this.entryForm.patchValue({ punchInNo: autoNo.entryAutoNo });
          }

          this.staffOptions = (staff?.result ?? []).map((s: any) => ({
            value: s.id,
            label: (s.employeeName || '').trim(),
          }));

          this.projectOptions = (projects?.result ?? []).map((p: any) => ({
            value: p.ProjectId,
            label: (p.ProjectName || '').trim(),
          }));

          // Filter only active punch types (active === 'Y')
          this.punchTypeOptions = (punchTypes?.result ?? [])
            .filter((t: any) => t.active === 'Y')
            .map((t: any) => ({
              value: (t.punchinandOutValues || '').trim(),
              label: (t.punchinandOutType || '').trim(),
            }));

          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading dropdowns:', err);
          this.showAlert('Failed to load form data. Please refresh.');
        },
      });
  }

  private startTimeRefresh(): void {
    this.refreshInterval = setInterval(() => {
      if (!this.hasPunchedIn) {
        this.updateCurrentTime();
      }
    }, 30000);
  }

  private updateCurrentTime(): void {
    const t = this.getCurrentTime24h();
    this.entryForm.patchValue({ punchInTime: t });
  }


  private formatTo12Hour(time24: string): string {
    if (!time24) return '';

    const [hourStr, minuteStr, secondStr] = time24.split(':');

    let hour = parseInt(hourStr, 10);
    const minute = minuteStr || '00';
    const second = secondStr || '00';

    const period = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;

    return `${String(hour).padStart(2, '0')}:${minute}:${second} ${period}`;
  }

  private formatTo24Hour(timeInput: string): string {
    if (!timeInput) return '';

    // Already 24-hour format
    if (
      !timeInput.toUpperCase().includes('AM') &&
      !timeInput.toUpperCase().includes('PM')
    ) {
      const [hour = '00', minute = '00', second = '00'] = timeInput.split(':');

      return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}:${second.padStart(2, '0')}`;
    }

    // Convert 12h to 24h
    const [time, period] = timeInput.split(' ');
    let [hour, minute, second] = time.split(':').map(Number);

    second = second || 0;

    if (period?.toUpperCase() === 'PM' && hour !== 12) hour += 12;
    if (period?.toUpperCase() === 'AM' && hour === 12) hour = 0;

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
  }



  // ─── Save ──────────────────────────────────────────────────────────────────
  onSave(): void {


    console.log('=== SAVE STARTED ===');

    this.entryForm.markAllAsTouched();
    if (this.entryForm.invalid) {
      this.showAlert('Please fill all mandatory fields.');
      return;
    }

    const fv = this.entryForm.getRawValue();
    console.log('Form Raw Values:', fv);

    // === TIME VALIDATION (Fixed) ===
    if (fv.punchOutTime && fv.punchOutTime.trim() !== '' && fv.punchInTime) {
      console.log('Validating punch out time...');
      console.log('Comparing (24h):',
        this.formatTo24Hour(fv.punchInTime),
        'vs',
        this.formatTo24Hour(fv.punchOutTime));

      const isValid = this.isPunchOutTimeValid(fv.punchInTime, fv.punchOutTime);
      console.log('Time validation result:', isValid);

      if (!isValid) {
        this.showAlert('Punch Out Time must be later than Punch In Time.');
        return;
      }
    }

    const createdBy = this.authService.getEmployeeId?.() || 0;

    // Determine locations...
    let punchInLocationId = 0;
    let punchInAddress = '';
    if (this.showPunchInProjectDropdown) {
      punchInLocationId = fv.projectInLocation || 0;
    } else {
      punchInAddress = fv.projectInLocationText || '';
    }

    let punchOutLocationId = 0;
    let punchOutAddress = '';
    if (this.showPunchOutProjectDropdown) {
      punchOutLocationId = fv.projectOutLocation || 0;
    } else {
      punchOutAddress = fv.projectOutLocationText || '';
    }


    const payload: any = {
      id: this.currentRecordId,
      punchNo: fv.punchInNo,
      entryType: 'M',
      employeeId: fv.staffName,
      inLocid: punchInLocationId,
      inDate: fv.punchInDate,
      inTime: this.formatTo12Hour(fv.punchInTime),
      inImageName: '',
      inImagePath: '',
      inNAPRemarks: fv.punchInStatus === 'NA' ? fv.punchInNapRemarks || '' : '',
      inStatus: fv.punchInStatus,
      outLocId: punchOutLocationId,
      outDate: fv.punchOutDate || '',
      outTime: this.formatTo12Hour(fv.punchOutTime),
      outImageName: '',
      outImagePath: '',
      outNAPRemarks: fv.punchOutStatus === 'NA' ? fv.punchOutNapRemarks || '' : '',
      outStatus: fv.punchOutStatus || '',
      onDutyRemarks: (fv.punchInStatus === 'OD' ? fv.punchInNapRemarks || '' : '') ||
        (fv.punchOutStatus === 'OD' ? fv.punchOutNapRemarks || '' : ''),
      oldPunchInOutDateTime: '',
      toDayTask: fv.todayTask || '',
      tomorrowTask: fv.tomorrowTask || '',
      remarks: fv.remarks || '',
      onPinInAddress: punchInAddress,
      onPinOutAddress: punchOutAddress,
      createdBy,
      createdDt: new Date().toISOString(),
      verifyBy: 0,
      verifyStatus: '',
      verifyDate: new Date().toISOString(),
      approvedBy: 0,
      approveStatus: '',
      approveDate: new Date().toISOString(),
      nextDayStatus: 'N'
    };

    console.log('Payload to send:', payload);
    this.isLoading = true;

    this.attendanceService.saveOrUpdate(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          console.log('Save response:', res);
          this.isLoading = false;

          if (!this.hasPunchedIn) {
            this.hasPunchedIn = true;
            if (res?.result?.id) {
              this.currentRecordId = res.result.id;
            }

            this.ngZone.run(() => {
              this.successModalService.show({
                message: 'Punch In saved successfully',
                ctaText: 'OK',
                onCTA: () => this.router.navigate(['/staff-attendance-list']),
                autoRedirectUrl: '/staff-attendance-list',
                autoHideDuration: 2000,
              });
            });

            this.disablePunchInFields();
          } else {
            this.ngZone.run(() => {
              this.successModalService.show({
                message: 'Punch Out and Attendance saved successfully',
                ctaText: 'OK',
                onCTA: () => { },
                autoHideDuration: 2000,
              });
            });
          }

          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Save error:', err);
          this.isLoading = false;
          this.showAlert('Failed to save attendance. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  private isPunchOutTimeValid(punchInTime: string, punchOutTime: string): boolean {
    if (!punchInTime || !punchOutTime) return true;

    const toMinutes = (timeStr: string): number => {
      const cleanTime = this.formatTo24Hour(timeStr);
      const [h, m] = cleanTime.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };

    return toMinutes(punchOutTime) > toMinutes(punchInTime);
  }

  private disablePunchInFields(): void {
    ['punchInNo', 'staffName', 'punchInStatus', 'projectInLocation', 'projectInLocationText', 'punchInDate', 'punchInTime', 'punchInNapRemarks'].forEach((f) =>
      this.entryForm.get(f)?.disable(),
    );
    this.cdr.detectChanges();
  }

  onPunchInTimeChange(timeValue: TimeValue): void {
    this.entryForm.patchValue({ punchInTime: timeValue.value24h });
  }

  onPunchOutTimeChange(timeValue: TimeValue): void {
    this.entryForm.patchValue({ punchOutTime: timeValue.value24h });
  }

  // ─── Clear ─────────────────────────────────────────────────────────────────
  onClearClick(): void {
    this.showClearConfirm = true;
  }


  onClearConfirmed(): void {
    const t = this.getCurrentTime24h();
    this.entryForm.reset({
      punchInNo: this.entryForm.get('punchInNo')?.value || '',
      staffName: null,
      punchInStatus: null,
      projectInLocation: null,
      projectInLocationText: '',
      punchInDate: this.getCurrentDate(),
      punchInTime: t,
      punchInNapRemarks: '',
      punchOutStatus: null,
      projectOutLocation: null,
      projectOutLocationText: '',
      punchOutDate: this.getCurrentDate(),
      punchOutTime: '',
      punchOutNapRemarks: '',
      todayTask: '',
      tomorrowTask: '',
      remarks: '',
    });

    this.hasPunchedIn = false;
    this.currentRecordId = 0;
    this.isPunchOutTouched = false;
    this.showClearConfirm = false;

    // Reset UI state
    this.showPunchInProjectDropdown = true;
    this.showPunchOutProjectDropdown = true;
    this.showPunchInNapRemarks = false;
    this.showPunchOutNapRemarks = false;

    // Enable punch in fields
    ['punchInNo', 'staffName', 'punchInStatus', 'projectInLocation', 'punchInDate', 'punchInTime'].forEach((f) =>
      this.entryForm.get(f)?.enable(),
    );

    // Disable task fields initially
    this.disableTaskFields();

    this.cdr.detectChanges();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }

  onExit(): void {
    this.router.navigate([this.containerConfig.redirectURL]);
  }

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

  private getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private getCurrentTime24h(): string {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
    this.destroy$.next();
    this.destroy$.complete();
  }
}
