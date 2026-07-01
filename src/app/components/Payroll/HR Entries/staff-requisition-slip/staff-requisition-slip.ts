import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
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
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface RequisitionType {
  id: number;
  requisitionTypeValue: string;
  requisitionType: string;
}

interface StaffOption {
  id: number;
  staffName: string;
}

@Component({
  selector: 'app-staff-requisition-slip',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './staff-requisition-slip.html',
  styles: [`
    :host ::ng-deep app-form-input input:disabled,
    :host ::ng-deep app-form-input select:disabled,
    :host ::ng-deep app-form-input textarea:disabled,
    :host ::ng-deep app-form-input .form-input-disabled {
      color: #111827 !important;
      -webkit-text-fill-color: #111827 !important;
      opacity: 1 !important;
    }
  `],
})
export class StaffRequisitionSlip implements OnInit {

  requisitionForm!: FormGroup;
  isViewMode = false;
  isEditMode = false;
  isApproveMode = false;
  isVerifyMode = false;
  private fromPage = '';
  private updateId: number | null = null;
  private companyId: number = 0;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'HR',
    breadcrumbSuffix: 'Leave and Permission Information',
    redirectURL: '/staff-requisition-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Dropdown Options ─────────────────────────────────────────────────────

  staffOptions: { value: string; label: string }[] = [];
  projectOptions: { value: string; label: string }[] = [];
  requisitionTypeOptions: RequisitionType[] = [];

  private originalStaff: StaffOption[] = [];
  private originalProjects: { id: number; projectName: string }[] = [];
  private staffMap = new Map<string, number>();   // staffName → id
  private projectMap = new Map<string, number>(); // projectName → id

  // ─── Selected Type ────────────────────────────────────────────────────────
  // 'L' = Leave, 'C' = Compensate Leave, 'O' = On Duty, 'P' = Permission
  selectedTypeValue: string = 'L';

  // ─── Computed / Informational ─────────────────────────────────────────────
  totalDays: number = 1;
  requiredHrs: number = 0;
  requiredMins: number = 0;
  totalHrs: number = 0;
  previousLeaveTaken: string = '';       // informational; API on hold
  previousPermissionTaken: string = '';  // informational; API on hold

  selectedStaffId: number = 0;
  selectedProjectId: number = 0;

  // ─── UI State ─────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  isLoading = false;
  showClearConfirm = false;
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};
  maxDate = this.getCurrentDate();
  minDate = this.getCurrentDate();

  // ─── Getters — section visibility ─────────────────────────────────────────

  get isLeaveSection(): boolean {
    return this.selectedTypeValue === 'L' || this.selectedTypeValue === 'C';
  }

  get isOnDutyPermissionSection(): boolean {
    return this.selectedTypeValue === 'O' || this.selectedTypeValue === 'P';
  }

  get showPreviousLeave(): boolean {
    return this.selectedTypeValue === 'L';
  }

  get showPreviousPermission(): boolean {
    return this.selectedTypeValue === 'P';
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private navigationHistory: NavigationHistoryService,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadStaffOptions();
    this.loadProjects();
    this.loadRequisitionTypes();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;
      const id = Number(snap['id'] || params['id'] || state?.id || 0);
      const mode = (snap['mode'] || params['mode'] || state?.mode || '').toLowerCase().trim();

      this.fromPage = snap['fromPage'] || params['fromPage'] || state?.fromPage || '';
      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isApproveMode = mode === 'approve';
      this.isVerifyMode = mode === 'verify';

      if ((this.isEditMode || this.isViewMode || this.isApproveMode || this.isVerifyMode) && id > 0) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateRequisitionNo();
        const loggedInName = this.getLoggedInUser();
        this.requisitionForm.patchValue({ staffName: loggedInName });
      }

      if (this.isViewMode) {
        this.requisitionForm.disable();
      }

      if (this.isViewMode) {
        this.requisitionForm.disable();
      }

      this.cdr.detectChanges();
    });

    // Watch date changes for leave section
    this.requisitionForm.get('leaveFromDate')?.valueChanges.subscribe(() => this.recalculateTotalDays());
    this.requisitionForm.get('leaveToDate')?.valueChanges.subscribe(() => this.recalculateTotalDays());

    // Watch time changes for on duty/permission section
    this.requisitionForm.get('timeFrom')?.valueChanges.subscribe(() => this.recalculateTotalHrs());
    this.requisitionForm.get('timeTo')?.valueChanges.subscribe(() => this.recalculateTotalHrs());
  }

  // ─── Form Init ────────────────────────────────────────────────────────────

  initializeForm(): void {
    const today = this.getCurrentDate();
    this.requisitionForm = this.fb.group({
      requisitionNo: [{ value: '', disabled: true }],
      requisitionDate: [today, Validators.required],
      staffName: ['', Validators.required],
      location: ['', Validators.required],
      // Leave fields
      leaveReason: [''],
      leaveFromDate: [today],
      leaveToDate: [today],
      // On Duty / Permission fields
      dutyDate: [today],
      dutyReason: [''],
      timeFrom: [''],
      timeTo: [''],
    });
  }

  // ─── API Loaders ──────────────────────────────────────────────────────────

  generateRequisitionNo(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber` +
      `?fieldName=RequisitionNo&tableName=StaffRequisitionSlip&formName=StaffRequisitionSlip`
    ).subscribe({
      next: (res) => {
        if (res.success && res.entryAutoNo) {
          this.requisitionForm.patchValue({ requisitionNo: res.entryAutoNo });
          this.cdr.detectChanges();
        }
      },
      error: () => {
        const yr = new Date().getFullYear();
        this.requisitionForm.patchValue({ requisitionNo: `SRS/${String(yr).slice(2)}-${String(yr + 1).slice(2)}/00001` });
        this.cdr.detectChanges();
      },
    });
  }

  loadStaffOptions(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/StaffRequisition/GetStaffDd`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalStaff = res.result;
          this.staffOptions = res.result.map((s: StaffOption) => {
            this.staffMap.set(s.staffName, s.id);
            return { value: s.staffName, label: s.staffName };
          });
          // Set logged-in user as default
          const loggedInName = this.getLoggedInUser();
          const matched = this.staffOptions.find(s => s.label === loggedInName);
          if (matched) {
            this.requisitionForm.patchValue({ staffName: loggedInName });
            this.selectedStaffId = this.staffMap.get(loggedInName) || 0;
          }
        }
        this.cdr.detectChanges();
      },
      error: () => this.showAlert('Failed to load staff list.'),
    });
  }

  loadProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
          this.projectOptions = this.originalProjects.map((p) => ({ value: p.projectName, label: p.projectName }));
          this.originalProjects.forEach(p => this.projectMap.set(p.projectName, p.id));
        }
        this.cdr.detectChanges();
      },
      error: () => this.showAlert('Failed to load projects.'),
    });
  }

  loadRequisitionTypes(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/StaffRequisition/GetStaffReqType`).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.requisitionTypeOptions = res.result;
        }
        this.cdr.detectChanges();
      },
      error: () => this.showAlert('Failed to load requisition types.'),
    });
  }

  // ─── Change Handlers ──────────────────────────────────────────────────────

  onStaffChange(staffName: string): void {
    this.clearFieldError('staffName');
    this.selectedStaffId = this.staffMap.get(staffName) || 0;
    // TODO: Load previous leave / permission taken from API when available
    this.cdr.detectChanges();
  }

  onLocationChange(locationName: string): void {
    this.clearFieldError('location');
    this.selectedProjectId = this.projectMap.get(locationName) || 0;
    this.cdr.detectChanges();
  }

  onTypeChange(typeValue: string): void {
    this.selectedTypeValue = typeValue;
    this.clearFieldError('requisitionType');

    // Reset section-specific fields when switching
    const today = this.getCurrentDate();
    this.requisitionForm.patchValue({
      leaveReason: '',
      leaveFromDate: today,
      leaveToDate: today,
      dutyDate: today,
      dutyReason: '',
      timeFrom: '',
      timeTo: '',
    });

    this.totalDays = 1;
    this.requiredHrs = 0;
    this.requiredMins = 0;
    this.totalHrs = 0;
    this.cdr.detectChanges();
  }

  // ─── Calculations ─────────────────────────────────────────────────────────

  recalculateTotalDays(): void {
    const fromVal = this.requisitionForm.get('leaveFromDate')?.value;
    const toVal = this.requisitionForm.get('leaveToDate')?.value;

    if (!fromVal || !toVal) { this.totalDays = 0; return; }

    const from = new Date(fromVal);
    const to = new Date(toVal);

    if (isNaN(from.getTime()) || isNaN(to.getTime())) { this.totalDays = 0; return; }

    const diff = Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    this.totalDays = diff >= 0 ? diff + 1 : 0;
    this.cdr.detectChanges();
  }

  recalculateTotalHrs(): void {
    const fromVal = this.requisitionForm.get('timeFrom')?.value;
    const toVal = this.requisitionForm.get('timeTo')?.value;

    if (!fromVal || !toVal) {
      this.requiredHrs = 0; this.requiredMins = 0; this.totalHrs = 0;
      this.cdr.detectChanges();
      return;
    }

    const [fH, fM] = fromVal.split(':').map(Number);
    const [tH, tM] = toVal.split(':').map(Number);

    if (isNaN(fH) || isNaN(fM) || isNaN(tH) || isNaN(tM)) {
      this.requiredHrs = 0; this.requiredMins = 0; this.totalHrs = 0;
      this.cdr.detectChanges();
      return;
    }

    const totalMinutes = (tH * 60 + tM) - (fH * 60 + fM);
    if (totalMinutes <= 0) {
      this.requiredHrs = 0; this.requiredMins = 0; this.totalHrs = 0;
      this.cdr.detectChanges();
      return;
    }

    this.requiredHrs = Math.floor(totalMinutes / 60);
    this.requiredMins = totalMinutes % 60;
    this.totalHrs = parseFloat((totalMinutes / 60).toFixed(2));
    this.cdr.detectChanges();
  }

  // ─── Edit / View ──────────────────────────────────────────────────────────
  loadEditData(id: number): void {

    const checkEdit = this.isEditMode;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/GetStaffRequisitionSlipById?id=${id}&CheckEdit=${checkEdit}`
    ).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          const d = res.result;

          this.selectedStaffId = d.staffId || 0;
          this.selectedProjectId = d.projectId || 0;
          this.selectedTypeValue = d.requisitionType || 'L';

          // Patch everything except staffName and location first
          this.requisitionForm.patchValue({
            requisitionNo: d.requisitionNo,
            requisitionDate: d.entryDate?.substring(0, 10),
            leaveReason: d.leaveReason || '',
            leaveFromDate: d.leaveFromDate?.substring(0, 10) || this.getCurrentDate(),
            leaveToDate: d.leaveToDate?.substring(0, 10) || this.getCurrentDate(),
            dutyDate: d.permissionFromDate?.substring(0, 10) || this.getCurrentDate(),
            dutyReason: d.permissionReason || '',
            timeFrom: d.permissionFromTime?.replace(':', '').length > 1
              ? d.permissionFromTime?.substring(0, 5) : '',
            timeTo: d.permissionToTime?.replace(':', '').length > 1
              ? d.permissionToTime?.substring(0, 5) : '',
          });

          // Restore calculations
          if (this.isLeaveSection) {
            this.recalculateTotalDays();
            this.previousLeaveTaken = d.totalLeaveDays?.toString() || '';
          } else if (this.isOnDutyPermissionSection) {
            this.requiredHrs = d.permissionTimeHrs || 0;
            this.requiredMins = d.permissionTimeMins || 0;
            this.totalHrs = d.totalPermissionHours || 0;
            this.previousPermissionTaken = d.totalPermissionHours?.toString() || '';
          }

          // Patch staffName — reload dropdown if not yet populated
          const patchStaffName = () => {
            const matched = this.staffOptions.find(s => s.value === d.staffName);
            this.requisitionForm.patchValue({ staffName: matched ? matched.value : d.staffName });
            this.selectedStaffId = d.staffId || 0;
            this.cdr.detectChanges();
          };

          if (this.staffOptions.length > 0) {
            patchStaffName();
          } else {
            this.http.get<any>(`${environment.apiBaseUrl}/api/StaffRequisition/GetStaffDd`).subscribe({
              next: (staffRes) => {
                if (staffRes?.success && staffRes.result) {
                  this.originalStaff = staffRes.result;
                  this.staffOptions = staffRes.result.map((s: StaffOption) => {
                    this.staffMap.set(s.staffName, s.id);
                    return { value: s.staffName, label: s.staffName };
                  });
                }
                patchStaffName();
              },
              error: () => patchStaffName(),
            });
          }

          // Patch location — reload dropdown if not yet populated
          const patchLocation = () => {
            const matched = this.projectOptions.find(p => p.value === d.projectName);
            this.requisitionForm.patchValue({ location: matched ? matched.value : d.projectName });
            this.selectedProjectId = d.projectId || 0;
            this.cdr.detectChanges();
          };

          if (this.projectOptions.length > 0) {
            patchLocation();
          } else {
            this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
              next: (projRes) => {
                if (projRes?.success && projRes.result) {
                  this.originalProjects = projRes.result.map((p: any) => ({ id: p.id, projectName: p.projectName }));
                  this.projectOptions = this.originalProjects.map(p => ({ value: p.projectName, label: p.projectName }));
                  this.originalProjects.forEach(p => this.projectMap.set(p.projectName, p.id));
                }
                patchLocation();
              },
              error: () => patchLocation(),
            });
          }

          if (this.isViewMode) {
            this.requisitionForm.disable();
          }

          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load requisition data.'),
    });
  }

  // ─── Save / Update / Approve ──────────────────────────────────────────────

  onSave(): void {
    const payload = this.validateAndBuild();
    if (!payload) return;

    this.isLoading = true;
    this.http.post<any>(`${environment.apiBaseUrl}/api/StaffRequisition/AddStaffRequisitionSlip`, payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success !== false) {
          const redirectUrl = this.getRedirectUrl();
          this.ngZone.run(() => {
            this.successModalService.show({
              message: 'Staff Requisition Slip saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to save requisition.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.showAlert('Failed to save requisition. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onUpdate(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;

    this.isLoading = true;
    this.http.put<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/UpdateStaffRequisitionSlip?id=${this.updateId}`,
      payload
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success !== false) {
          const redirectUrl = this.getRedirectUrl();
          this.ngZone.run(() => {
            this.successModalService.show({
              message: 'Staff Requisition Slip updated successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to update requisition.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.showAlert('Failed to update requisition. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  onVerify(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;

    const now = new Date().toISOString();
    const empId = this.authService?.getEmployeeId?.() || 0;

    // First fetch latest data to preserve existing fields
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/GetStaffRequisitionSlipById?id=${this.updateId}&CheckEdit=false`
    ).subscribe({
      next: (res) => {
        if (!res.success || !res.result) {
          this.showAlert('Failed to fetch requisition data for verification.');
          return;
        }

        const verifyPayload = {
          ...(payload as any),
          // Preserve approve fields from getbyid — do NOT overwrite
          approvedBy: res.result.approvedBy || 0,
          approveStatus: res.result.approveStatus || 'N',
          approveDt: res.result.approveDt || null,
          // Set verify fields
          verifyBy: empId,
          verifyStatus: 'Y',
          verifyDt: now,
        };

        this.isLoading = true;
        this.http.put<any>(
          `${environment.apiBaseUrl}/api/StaffRequisition/UpdateStaffRequisitionSlip?id=${this.updateId}`,
          verifyPayload
        ).subscribe({
          next: (updateRes) => {
            this.isLoading = false;
            if (updateRes.success !== false) {
              const redirectUrl = this.getRedirectUrl();
              this.ngZone.run(() => {
                this.successModalService.show({
                  message: 'Staff Requisition Slip verified successfully!',
                  ctaText: 'Go Back',
                  onCTA: () => this.router.navigate([redirectUrl]),
                  autoHideDuration: 2000,
                  autoRedirectUrl: redirectUrl,
                });
              });
            } else {
              this.showAlert(updateRes.message || 'Failed to verify requisition.');
            }
            this.cdr.detectChanges();
          },
          error: () => {
            this.isLoading = false;
            this.showAlert('Failed to verify requisition. Please try again.');
            this.cdr.detectChanges();
          },
        });
      },
      error: () => this.showAlert('Failed to fetch requisition data.'),
    });
  }

  onApprove(): void {
    if (!this.updateId) return;
    const payload = this.validateAndBuild();
    if (!payload) return;

    const now = new Date().toISOString();
    const empId = this.authService?.getEmployeeId?.() || 0;

    // First fetch latest data to preserve existing verify fields
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/StaffRequisition/GetStaffRequisitionSlipById?id=${this.updateId}&CheckEdit=false`
    ).subscribe({
      next: (res) => {
        if (!res.success || !res.result) {
          this.showAlert('Failed to fetch requisition data for approval.');
          return;
        }

        const approvePayload = {
          ...(payload as any),
          // Preserve verify fields from getbyid — do NOT overwrite
          verifyBy: res.result.verifyBy || 0,
          verifyStatus: res.result.verifyStatus || 'N',
          verifyDt: res.result.verifyDt || null,
          // Set approve fields
          approvedBy: empId,
          approveStatus: 'Y',
          approveDt: now,
        };

        this.isLoading = true;
        this.http.put<any>(
          `${environment.apiBaseUrl}/api/StaffRequisition/UpdateStaffRequisitionSlip?id=${this.updateId}`,
          approvePayload
        ).subscribe({
          next: (updateRes) => {
            this.isLoading = false;
            if (updateRes.success !== false) {
              const redirectUrl = this.getRedirectUrl();
              this.ngZone.run(() => {
                this.successModalService.show({
                  message: 'Staff Requisition Slip approved successfully!',
                  ctaText: 'Go Back',
                  onCTA: () => this.router.navigate([redirectUrl]),
                  autoHideDuration: 2000,
                  autoRedirectUrl: redirectUrl,
                });
              });
            } else {
              this.showAlert(updateRes.message || 'Failed to approve requisition.');
            }
            this.cdr.detectChanges();
          },
          error: () => {
            this.isLoading = false;
            this.showAlert('Failed to approve requisition. Please try again.');
            this.cdr.detectChanges();
          },
        });
      },
      error: () => this.showAlert('Failed to fetch requisition data.'),
    });
  }

  // ─── Validate & Build ─────────────────────────────────────────────────────

  private validateAndBuild(): object | null {
    if (!this.validateForm()) return null;
    return this.buildPayload(this.requisitionForm.getRawValue());
  }

  private buildPayload(f: any): object {
    const typeDesc = this.requisitionTypeOptions.find(
      t => t.requisitionTypeValue === this.selectedTypeValue
    )?.requisitionType || '';

    const isLeave = this.isLeaveSection;
    const isDutyPerm = this.isOnDutyPermissionSection;

    return {
      id: this.updateId || 0,
      requisitionNo: f.requisitionNo || '',
      requisitionType: this.selectedTypeValue,
      entryDate: f.requisitionDate || this.getCurrentDate(),
      staffId: this.selectedStaffId,
      projectId: this.selectedProjectId,
      // Leave fields
      leaveReason: isLeave ? (f.leaveReason || '') : '',
      leaveFromDate: isLeave ? (f.leaveFromDate || f.requisitionDate) : f.requisitionDate,
      leaveToDate: isLeave ? (f.leaveToDate || f.requisitionDate) : f.requisitionDate,
      totalLeaveDays: isLeave ? this.totalDays : 0,
      // Permission / On Duty fields
      permissionReason: isDutyPerm ? (f.dutyReason || '') : '',
      permissionFromDate: isDutyPerm ? (f.dutyDate || f.requisitionDate) : f.requisitionDate,
      permissionToDate: isDutyPerm ? (f.dutyDate || f.requisitionDate) : f.requisitionDate,
      permissionFromTime: isDutyPerm ? (f.timeFrom || '') : '',
      permissionToTime: isDutyPerm ? (f.timeTo || '') : '',
      permissionTimeHrs: isDutyPerm ? this.requiredHrs : 0,
      permissionTimeMins: isDutyPerm ? this.requiredMins : 0,
      totalPermissionHours: isDutyPerm ? this.totalHrs : 0,
      // Audit
      createdBy: this.authService?.getEmployeeId?.() || 0,
      createdDt: new Date().toISOString(),
      verifyBy: 0,
      verifyStatus: 'N',
      verifyDt: null,
      approvedBy: 0,
      approveStatus: 'N',
      approveDt: null,
      verifyRemarks: '',
      approveRemarks: '',
      status: 'Pending',
      // Display fields
      staffName: f.staffName || '',
      projectName: f.location || '',
      createdName: this.getLoggedInUser(),
      approvedName: '',
      verifyName: '',
      staffNo: '',
      requisitionTypeDesc: typeDesc,
    };
  }

  // ─── Validation ───────────────────────────────────────────────────────────

  private validateForm(): boolean {
    this.requisitionForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    const f = this.requisitionForm.getRawValue();
    let valid = true;

    // Common required fields
    if (!f.staffName) {
      this.fieldValidationErrors['staffName'] = true;
      this.validationErrors['staffName'] = 'Staff Name is required';
      valid = false;
    }
    if (!f.location) {
      this.fieldValidationErrors['location'] = true;
      this.validationErrors['location'] = 'Location is required';
      valid = false;
    }
    if (!this.selectedTypeValue) {
      this.fieldValidationErrors['requisitionType'] = true;
      this.validationErrors['requisitionType'] = 'Type is required';
      valid = false;
    }

    if (this.isLeaveSection) {
      if (!f.leaveReason?.trim()) {
        this.fieldValidationErrors['leaveReason'] = true;
        this.validationErrors['leaveReason'] = 'Reason is required';
        valid = false;
      }
      if (!f.leaveFromDate) {
        this.fieldValidationErrors['leaveFromDate'] = true;
        this.validationErrors['leaveFromDate'] = 'From Date is required';
        valid = false;
      }
      if (!f.leaveToDate) {
        this.fieldValidationErrors['leaveToDate'] = true;
        this.validationErrors['leaveToDate'] = 'To Date is required';
        valid = false;
      }
      if (f.leaveFromDate && f.leaveToDate && new Date(f.leaveToDate) < new Date(f.leaveFromDate)) {
        this.fieldValidationErrors['leaveToDate'] = true;
        this.validationErrors['leaveToDate'] = 'To Date must be ≥ From Date';
        valid = false;
      }
    }

    if (this.isOnDutyPermissionSection) {
      if (!f.dutyDate) {
        this.fieldValidationErrors['dutyDate'] = true;
        this.validationErrors['dutyDate'] = 'Date is required';
        valid = false;
      }
      if (!f.dutyReason?.trim()) {
        this.fieldValidationErrors['dutyReason'] = true;
        this.validationErrors['dutyReason'] = 'Reason is required';
        valid = false;
      }
      if (!f.timeFrom) {
        this.fieldValidationErrors['timeFrom'] = true;
        this.validationErrors['timeFrom'] = 'Time From is required';
        valid = false;
      }
      if (!f.timeTo) {
        this.fieldValidationErrors['timeTo'] = true;
        this.validationErrors['timeTo'] = 'Time To is required';
        valid = false;
      }
      if (f.timeFrom && f.timeTo && f.timeTo <= f.timeFrom) {
        this.fieldValidationErrors['timeTo'] = true;
        this.validationErrors['timeTo'] = 'Time To must be after Time From';
        valid = false;
      }
    }

    if (!valid) {
      this.showAlert('Please fill all required fields.');
    }

    this.cdr.detectChanges();
    return valid;
  }

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  // ─── Clear ────────────────────────────────────────────────────────────────

  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    const reqNo = this.requisitionForm.get('requisitionNo')?.value;
    const today = this.getCurrentDate();
    const loggedInName = this.getLoggedInUser();

    this.requisitionForm.reset({
      requisitionNo: reqNo,
      requisitionDate: today,
      staffName: loggedInName,
      location: '',
      leaveReason: '',
      leaveFromDate: today,
      leaveToDate: today,
      dutyDate: today,
      dutyReason: '',
      timeFrom: '',
      timeTo: '',
    });

    this.selectedTypeValue = 'L';
    this.totalDays = 1;
    this.requiredHrs = 0;
    this.requiredMins = 0;
    this.totalHrs = 0;
    this.selectedStaffId = 0;
    this.selectedProjectId = 0;
    this.showClearConfirm = false;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.requisitionForm.markAsPristine();
    this.requisitionForm.markAsUntouched();
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  // ─── Alert ────────────────────────────────────────────────────────────────

  showAlert(msg: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = msg;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onExit(): void { this.navigationHistory.goBack(); }

  private getRedirectUrl(): string {
    if (this.fromPage) return `/${this.fromPage}`;
    return '/staff-requisition-list';
  }

  private getLoggedInUser(): string {
    return this.authService?.getEmployeeName?.() || 'Current User';
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
