import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormControl,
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
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { SubcontractorNmrBillGenerationService } from './subcontractor-nmr-bill-generation-service';
import { AuthService } from '../../../../services/api/auth/auth.service';

interface NMRDataItem {
  projectName: string;
  projectId: number;
  siteName: string;
  siteId: number;
  categoryId: number;
  categoryName: string;
  rate: number;
  NMRAmount: number;
  totalNos: number;
  totalOTAmount: number;
  NetAmount: number;
}

@Component({
  selector: 'app-subcontractor-nmr-bill-generation',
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
  templateUrl: './subcontractor-nmr-bill-generation.html',
})
export class SubcontractorNmrBillGeneration implements OnInit {
  icons = { trash: faTrash };

  activeTab = 0;

  private fromPage = '';

  tabs = [
    { id: 0, label: 'Bill Details', icon: 'fa-file-invoice' },
    { id: 1, label: 'Bill & Deductions', icon: 'fa-calculator' },
  ];

  subcontractorBillEntryForm!: FormGroup;
  private masterAddLessList: { id: number; addLessName: string; addLessType: '+' | '-' }[] = [];
  isVerifyMode = false;
  isApproveMode = false;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'SubContractor NMR Bill Genration',
    redirectURL: '/subcontractor-nmr-bill-generation-list',
    rightButtonText: 'List',
    hideCTA: true,
    showRightButton: true,
  };

  isEditMode = false;
  isViewMode = false;

  // Workflow display names
  displayPreparedBy: string = '';
  displayVerifiedBy: string = '';
  displayApprovedBy: string = '';

  private editVerifyBy: number = 0;
  private editVerifyStatus: string = '';
  private editVerifyDt: string | null = null;
  private editApprovedBy: number = 0;
  private editApproveStatus: string = '';
  private editApproveDt: string | null = null;

  // Edit mode tracking
  private updateId: number | null = null;
  private editCreatedBy: number = 1;
  private editCreatedDt: string = '';

  // Det/AddLess IDs preserved from GetById for update payload
  private editDetIds: { id: number; subContractorNMRBillMasId: number }[] = [];
  private editAddLessIds: { id: number; addLessId: number; subContractorNMRBillMasId: number }[] =
    [];
  showVerifiedBy: boolean = true;

  projectOptions: { value: string; label: string }[] = [];
  siteOptions: { value: string; label: string }[] = [];
  subContractorOptions: { value: string; label: string }[] = [];
  private originalProjects: any[] = [];
  private originalSites: { id: number; siteName: string }[] = [];
  private originalSubContractors: { id: number; subcontractorName: string }[] = [];
  showAlertModal = false;
  alertModalMessage = '';
  isHeaderLocked = false;
  projectsLoading = false;

  /** Add/Less items configuration */
  addLessItems: {
    id?: number;
    addLessId?: number;
    addLessName: string;
    addLessType: '+' | '-';
    percentValue: number;
    controlName: string;
    displayValue?: string;
  }[] = [
      {
        addLessName: 'Retention',
        addLessType: '-',
        percentValue: 0,
        controlName: 'retention',
        displayValue: '0.00',
      },
      {
        addLessName: 'TDS',
        addLessType: '-',
        percentValue: 0,
        controlName: 'tds',
        displayValue: '0.00',
      },
      {
        addLessName: 'GST Hold',
        addLessType: '-',
        percentValue: 0,
        controlName: 'gstHold',
        displayValue: '0.00',
      },
      {
        addLessName: 'S-GST',
        addLessType: '+',
        percentValue: 0,
        controlName: 'sgst',
        displayValue: '0.00',
      },
      {
        addLessName: 'C-GST',
        addLessType: '+',
        percentValue: 0,
        controlName: 'cgst',
        displayValue: '0.00',
      },
      {
        addLessName: 'I-GST',
        addLessType: '+',
        percentValue: 0,
        controlName: 'igst',
        displayValue: '0.00',
      },
    ];

  preparedByOptions: string = this.authService.getEmployeeName();

  isLoading = false;

  tableRows: any[] = [];

  get totalNos(): number {
    return this.tableRows.reduce((sum, r) => sum + r.totalNos, 0);
  }

  get totalOtAmt(): number {
    return this.tableRows.reduce((sum, r) => sum + r.totalOtAmt, 0);
  }

  get totalNetAmt(): number {
    return this.tableRows.reduce((sum, r) => sum + r.netAmt, 0);
  }

  get totalNtwAmt(): number {
    return this.tableRows.reduce((sum, r) => sum + r.ntwAmt, 0);
  }

  showClearConfirm = false;

  maxDate = this.getCurrentDate();
  minDate = this.getYesterdayDate();

  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors: Record<string, string> = {};

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getYesterdayDate(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  advanceError: string = '';

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    public authService: AuthService,
    private subcontractorNmrBillGenerationService: SubcontractorNmrBillGenerationService,
    private successModalService: SuccessModalService,
    private navigationHistory: NavigationHistoryService,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadProjects();
    this.loadMasterAddLess();
    this.calculateNetAmounts();

    this.route.queryParams.subscribe((params) => {
      const state = history.state || {};
      const snapshotParams = this.route.snapshot.queryParams;

      const id = Number(snapshotParams['id'] || params['id'] || state?.id || state?.data?.id || 0);

      const mode = (snapshotParams['mode'] || params['mode'] || state?.mode || '')
        .toLowerCase()
        .trim();

      // ✅ Handle both 'fromPage' and 'frompage' (case insensitive)
      this.fromPage = (
        snapshotParams['fromPage'] ||
        snapshotParams['frompage'] ||
        params['fromPage'] ||
        params['frompage'] ||
        state?.fromPage ||
        state?.frompage ||
        ''
      )
        .toLowerCase()
        .trim(); // ✅ Convert to lowercase for comparison

      this.isEditMode = mode === 'edit';
      this.isViewMode = mode === 'view';
      this.isVerifyMode = mode === 'verify';
      this.isApproveMode = mode === 'approve';

      // ✅ Hide right button when coming from verification/approval screens (case insensitive)
      this.containerConfig.showRightButton = !(
        this.fromPage === 'subcontractor-nmr-bill-verification-pending' ||
        this.fromPage === 'subcontractor-nmr-bill-approval-list' ||
        this.fromPage === 'subcontractor-nmr-bill-approval-pending'
      );

      console.log('fromPage:', this.fromPage); // ✅ Debug log
      console.log('showRightButton:', this.containerConfig.showRightButton); // ✅ Debug log

      // ==================== BETTER VERIFIED BY VISIBILITY LOGIC ====================
      const isNewEntry =
        !this.isEditMode && !this.isViewMode && !this.isVerifyMode && !this.isApproveMode;

      this.showVerifiedBy = !isNewEntry; // Hide only on fresh Entry screen

      // Optional: Extra safety - hide Verified By on Edit if it was never verified
      if (this.isEditMode && !this.editVerifyBy) {
        this.showVerifiedBy = false;
      }
      // =====================================================================

      if (
        (this.isEditMode || this.isViewMode || this.isVerifyMode || this.isApproveMode) &&
        id > 0
      ) {
        this.updateId = id;
        this.loadEditData(id);
      } else {
        this.generateEntryNo();
      }

      this.cdr.detectChanges();
    });
  }

  loadMasterAddLess(): void {
    this.subcontractorNmrBillGenerationService.getMasterAddLess().subscribe({
      next: (res) => {
        if (res.success && res.result?.length) {
          this.masterAddLessList = res.result.map((item: any) => ({
            id: item.id,
            addLessName: (item.addLessName || '').trim(),
            addLessType: item.addLessType as '+' | '-',
          }));

          const newItems = this.masterAddLessList.map((item) => {
            const controlName = item.addLessName.toLowerCase().replace(/\s+/g, '');
            return {
              addLessId: item.id,
              addLessName: item.addLessName,
              addLessType: item.addLessType,
              percentValue: 0,
              controlName,
              displayValue: '0.00',
            };
          });

          const addLessGroup = newItems.reduce((group, item) => {
            group[item.controlName] = this.fb.control('0.00'); // ← '0.00' not 0
            return group;
          }, {} as any);

          this.subcontractorBillEntryForm.setControl('addLess', this.fb.group(addLessGroup));
          this.addLessItems = newItems;
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load master AddLess:', err),
    });
  }

  // ─── GetById: load data into form for edit/view ───────────────────────────
  loadEditData(id: number): void {
    this.isLoading = true;
    this.subcontractorNmrBillGenerationService.getNMRBillById(id).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success && res.result) {
          this.populateForm(res.result);
        } else {
          this.showAlert('Failed to load bill data.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('GetById error:', err);
        this.showAlert('Error loading bill data. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  private populateForm(data: any): void {
    this.editCreatedBy = data.createdBy || 1;
    this.editCreatedDt = data.createdDt || new Date().toISOString();
    this.editVerifyBy = data.verifyBy || 0;
    this.editVerifyStatus = data.verifyStatus || '';
    this.editVerifyDt = data.verifyDt || null;
    this.editApprovedBy = data.approvedBy || 0;
    this.editApproveStatus = data.approveStatus || '';
    this.editApproveDt = data.approveDt || null;

    this.displayPreparedBy = data.createdName || this.authService.getEmployeeName() || '';
    this.displayVerifiedBy = data.verifiedName || '';
    this.displayApprovedBy = data.approvedName || '';

    const doPopulate = () => {
      const project = this.originalProjects.find((p) => p.id === data.projectId);
      const projectName = project?.projectName || '';

      if (project) {
        this.loadSitesForEdit(project.id, data.siteId, () => {
          this.loadSubContractorsForEdit(project.id, data.subContractorId, () => {
            const site = this.originalSites.find((s) => s.id === data.siteId);
            const sub = this.originalSubContractors.find((s) => s.id === data.subContractorId);

            this.subcontractorBillEntryForm.patchValue({
              entryNo: data.workNo || '',
              entryDate: this.formatDateForInput(data.entryDate),
              dateFrom: this.formatDateForInput(data.fromDate),
              dateTo: this.formatDateForInput(data.toDate),
              billNo: data.billNo || '',
              projectName: projectName,
              siteName: site?.siteName || '',
              subContractorName: sub?.subcontractorName || '',
              foodDeduction: Number(data.foodAmount || 0).toFixed(2),
              creditAmt: Number(data.creditAmount || 0).toFixed(2),
              debitAmt: Number(data.debitAmount || 0).toFixed(2),
              advanceDeductionAmt: Number(data.actualAdvanceAmount || 0).toFixed(2),
              toBeDeductionAdvance: Number(data.advanceAmount || 0).toFixed(2),
              roundOff: Number(data.roundOff || 0).toFixed(2),
              netBillAmt: Number(data.netPayAmount || 0).toFixed(2),
              netPayAmt: Number(data.netPayAmount || 0).toFixed(2),
              generalRemarks: data.remarks || '',
            });

            // Populate detail table rows
            if (Array.isArray(data.subContractorNMRBillDetS)) {
              this.editDetIds = data.subContractorNMRBillDetS.map((d: any) => ({
                id: d.id,
                subContractorNMRBillMasId: d.subContractorNMRBillMasId,
              }));

              this.tableRows = data.subContractorNMRBillDetS.map((d: any) => ({
                categoryId: d.categoryId,
                categoryName: d.categoryName || '',
                siteName: d.siteName || site?.siteName || '',
                totalNos: d.totalNos || 0,
                totalOtAmt: d.totalOTAmount || 0,
                netAmt: d.nmrAmount || 0,
                ntwAmt: d.nmrAmount || 0,
              }));
            }

            // ==================== FIXED ADD/LESS POPULATION ====================
            if (
              Array.isArray(data.subContractorNMRBillAddLessSetupS) &&
              data.subContractorNMRBillAddLessSetupS.length > 0
            ) {
              const savedMap = new Map<number, any>();
              data.subContractorNMRBillAddLessSetupS.forEach((a: any) => {
                savedMap.set(a.addLessId, a);
              });

              this.editAddLessIds = [];

              this.addLessItems = this.masterAddLessList.map((master) => {
                const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
                const saved = savedMap.get(master.id);

                this.editAddLessIds.push(
                  saved
                    ? {
                      id: saved.id,
                      addLessId: saved.addLessId,
                      subContractorNMRBillMasId: saved.subContractorNMRBillMasId,
                    }
                    : {
                      id: 0,
                      addLessId: master.id,
                      subContractorNMRBillMasId: data.id,
                    },
                );

                const percent = saved ? Number(saved.percentValue || 0) : 0;

                return {
                  addLessId: master.id,
                  addLessName: master.addLessName,
                  addLessType: master.addLessType,
                  percentValue: percent,
                  controlName,
                  displayValue: percent.toFixed(2), // ← Always show 0.00
                };
              });

              // Rebuild FormGroup with string values formatted to 2 decimals
              const addLessGroup = this.addLessItems.reduce((group, item) => {
                group[item.controlName] = this.fb.control(item.percentValue.toFixed(2)); // ← Key Fix
                return group;
              }, {} as any);

              this.subcontractorBillEntryForm.setControl('addLess', this.fb.group(addLessGroup));
            } else {
              // No saved Add/Less data → show all with 0.00
              this.addLessItems = this.masterAddLessList.map((master) => {
                const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
                return {
                  addLessId: master.id,
                  addLessName: master.addLessName,
                  addLessType: master.addLessType,
                  percentValue: 0,
                  controlName,
                  displayValue: '0.00', // ← Fixed
                };
              });

              this.editAddLessIds = this.addLessItems.map((item) => ({
                id: 0,
                addLessId: item.addLessId ?? 0,
                subContractorNMRBillMasId: Number(data.id) || 0,
              }));

              const addLessGroup = this.addLessItems.reduce((group, item) => {
                group[item.controlName] = this.fb.control('0.00'); // ← Fixed
                return group;
              }, {} as any);

              this.subcontractorBillEntryForm.setControl('addLess', this.fb.group(addLessGroup));
            }

            // Advance Deduction logic
            const advanceAmt = Number(data.advanceAmount || 0);
            const advanceDeductionCtrl = this.subcontractorBillEntryForm.get('advanceDeductionAmt');
            if (advanceAmt === 0) {
              advanceDeductionCtrl?.disable();
            } else {
              advanceDeductionCtrl?.enable();
            }

            this.isHeaderLocked = true;

            if (this.isEditMode || this.isVerifyMode || this.isApproveMode) {
              this.disableHeaderFields();
            }

            if (this.isViewMode && !this.isVerifyMode && !this.isApproveMode) {
              this.disableAllFields();
            }

            this.calculateNetAmounts();
            this.cdr.detectChanges();
          });
        });
      }
    };

    const waitForMaster = () => {
      if (this.masterAddLessList.length > 0 && this.originalProjects.length > 0) {
        doPopulate();
      } else {
        const checkInterval = setInterval(() => {
          if (this.masterAddLessList.length > 0 && this.originalProjects.length > 0) {
            clearInterval(checkInterval);
            doPopulate();
          }
        }, 100);
      }
    };

    waitForMaster();
  }

  private loadSitesForEdit(projectId: number, targetSiteId: number, callback: () => void): void {
    this.subcontractorNmrBillGenerationService.getSites(projectId).subscribe({
      next: (res) => {
        this.originalSites = res.result || [];
        this.siteOptions = this.originalSites.map((s) => ({
          value: s.siteName,
          label: s.siteName,
        }));
        callback();
        this.cdr.detectChanges();
      },
      error: () => callback(),
    });
  }

  private buildVerifyPayload(): any | null {
    const base = this.buildPayload(true);
    if (!base) return null;

    const currentUserId = this.authService.getEmployeeId();
    return {
      ...base,
      verifyBy: currentUserId,
      verifyStatus: 'Y',
      verifyDt: new Date().toISOString(),
      approvedBy: base.approvedBy,
      approveStatus: base.approveStatus,
      approveDt: base.approveDt,
    };
  }

  private buildApprovePayload(): any | null {
    const base = this.buildPayload(true);
    if (!base) return null;

    const currentUserId = this.authService.getEmployeeId();
    return {
      ...base,
      approvedBy: currentUserId,
      approveStatus: 'Y',
      approveDt: new Date().toISOString(),
      verifyBy: base.verifyBy,
      verifyStatus: base.verifyStatus,
      verifyDt: base.verifyDt,
    };
  }

  onVerify(): void {
    if (!this.updateId) {
      this.showAlert('Record ID is missing. Cannot proceed.');
      return;
    }

    if (this.tableRows.length === 0) {
      this.showAlert('No bill rows to verify!');
      return;
    }

    const payload = this.buildVerifyPayload();
    if (!payload) return;

    console.log('Verify Payload:', payload);
    this.isLoading = true;

    this.subcontractorNmrBillGenerationService
      .updateSubContractorNMRBill(this.updateId, payload)
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.success) {
            this.ngZone.run(() => {
              this.successModalService.show({
                message: res.message || res.result || 'Bill verified successfully!',
                ctaText: 'Go to List Page',
                onCTA: () => this.navigationHistory.goBack(),
                autoHideDuration: 2000,
                autoRedirectUrl: '/subcontractor-nmr-bill-verification-pending',
              });
            });
          } else {
            this.showAlert(res.message || 'Failed to verify bill. Please try again.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Verify API Error:', err);
          this.showAlert('Server error while verifying bill. Please try again later.');
          this.cdr.detectChanges();
        },
      });
  }

  onApprove(): void {
    if (!this.updateId) {
      this.showAlert('Record ID is missing. Cannot proceed.');
      return;
    }

    if (this.tableRows.length === 0) {
      this.showAlert('No bill rows to approve!');
      return;
    }

    const payload = this.buildApprovePayload();
    if (!payload) return;

    console.log('Approve Payload:', payload);
    this.isLoading = true;

    this.subcontractorNmrBillGenerationService
      .updateSubContractorNMRBill(this.updateId, payload)
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.success) {
            this.ngZone.run(() => {
              this.successModalService.show({
                message: res.message || res.result || 'Bill approved successfully!',
                ctaText: 'Go to List Page',
                onCTA: () => this.navigationHistory.goBack(),
                autoHideDuration: 2000,
                autoRedirectUrl: '/subcontractor-nmr-bill-approval-list',
              });
            });
          } else {
            this.showAlert(res.message || 'Failed to approve bill. Please try again.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Approve API Error:', err);
          this.showAlert('Server error while approving bill. Please try again later.');
          this.cdr.detectChanges();
        },
      });
  }

  private loadSubContractorsForEdit(
    projectId: number,
    targetSubId: number,
    callback: () => void,
  ): void {
    this.subcontractorNmrBillGenerationService.getSubContractors(projectId).subscribe({
      next: (res) => {
        this.originalSubContractors = res.result || [];
        this.subContractorOptions = this.originalSubContractors.map((s) => ({
          value: s.subcontractorName,
          label: s.subcontractorName,
        }));
        callback();
        this.cdr.detectChanges();
      },
      error: () => callback(),
    });
  }

  private formatDateForInput(dateStr: string): string {
    if (!dateStr) return this.getCurrentDate();
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return this.getCurrentDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  initializeForm(): void {
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control('0.00');
      return group;
    }, {} as any);

    this.subcontractorBillEntryForm = this.fb.group({
      entryNo: [{ value: '', disabled: true }],
      entryDate: [this.getCurrentDate(), Validators.required],
      dateFrom: [this.getCurrentDate(), Validators.required],
      dateTo: [this.getCurrentDate(), Validators.required],
      billNo: [''],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      subContractorName: ['', Validators.required],
      addLess: this.fb.group(addLessGroup),
      netAmt: [{ value: '0.00', disabled: true }],
      foodDeduction: ['0.00'],
      creditAmt: ['0.00'],
      debitAmt: ['0.00'],
      toBeDeductionAdvance: [{ value: '0.00', disabled: true }],
      advanceDeductionAmt: ['0.00'],
      roundOff: ['0.00'],
      netBillAmt: [{ value: '0.00', disabled: true }],
      netPayAmt: [{ value: '0.00', disabled: true }],
      creditRemarks: [''],
      debitRemarks: [''],
      generalRemarks: [''],
      preparedBy: [{ value: this.authService.getEmployeeName() || 'Veenus', disabled: true }],
    });
  }

  selectTab(index: number) {
    this.activeTab = index;
  }

  goToNextTab() {
    if (!this.validateHeaderForm()) {
      this.showAlert('Please fill all required fields!');
      return;
    }
    if (this.activeTab < this.tabs.length - 1) {
      this.activeTab++;
      setTimeout(() => {
        this.addLessItems = [...this.addLessItems];
        this.cdr.detectChanges();
      }, 50);
    }
  }

  goToPreviousTab() {
    if (this.activeTab > 0) this.activeTab--;
  }

  loadProjects(): void {
    this.projectsLoading = true;
    this.subcontractorNmrBillGenerationService.getProjects().subscribe({
      next: (res) => {
        this.projectsLoading = false;
        this.originalProjects = res.result || [];
        this.projectOptions = this.originalProjects.map((p) => ({
          value: p.projectName,
          label: p.projectName,
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.projectsLoading = false;
        this.showAlert('Failed to load projects. Please try again.');
        console.error(err);
      },
    });
  }

  onProjectChange(projectName: string) {
    this.subcontractorBillEntryForm.patchValue({
      siteName: '',
      subContractorName: '',
    });

    const project = this.originalProjects.find((p) => p.projectName === projectName);
    if (!project) return;

    this.loadSites(project.id);
    this.loadSubContractors(project.id);
  }

  generateEntryNo(): void {
    this.subcontractorNmrBillGenerationService
      .getautoEntryNumber(0, 'Workno', 'SubContractorNMRBillMas', 'SubContractorNMRBillMas')
      .subscribe({
        next: (res) => {
          if (res.success && res.entryAutoNo) {
            this.subcontractorBillEntryForm.patchValue({ entryNo: res.entryAutoNo });
            this.cdr.detectChanges();
          } else {
            this.subcontractorBillEntryForm.patchValue({ entryNo: '' });
          }
        },
        error: (err) => {
          console.error(err);
          this.subcontractorBillEntryForm.patchValue({ entryNo: '' });
        },
      });
  }

  loadSites(projectId: number) {
    this.subcontractorNmrBillGenerationService.getSites(projectId).subscribe({
      next: (res) => {
        this.originalSites = res.result || [];
        this.siteOptions = this.originalSites.map((s) => ({
          value: s.siteName,
          label: s.siteName,
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.showAlert('Failed to load sites for the selected project.');
        console.error(err);
      },
    });
  }

  loadSubContractors(projectId: number) {
    this.subcontractorNmrBillGenerationService.getSubContractors(projectId).subscribe({
      next: (res) => {
        this.originalSubContractors = res.result || [];
        this.subContractorOptions = this.originalSubContractors.map((s) => ({
          value: s.subcontractorName,
          label: s.subcontractorName,
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.showAlert('Failed to load subcontractors for the selected project.');
        console.error(err);
      },
    });
  }

  onSubcontractorChange(selected: any) {
    let sub = selected;
    if (typeof selected === 'string') {
      sub = this.originalSubContractors.find((s) => s.subcontractorName === selected);
    }
    if (!sub?.id) return;

    const projectId = this.originalProjects.find(
      (p) => p.projectName === this.subcontractorBillEntryForm.value.projectName,
    )?.id;

    if (!projectId) return;

    // Bill No
    this.subcontractorNmrBillGenerationService
      .getBillNo('billNo', 'View_SubContractorWorkNMRBill', projectId, sub.id)
      .subscribe({
        next: (res) => {
          if (res.success && res.result?.length > 0) {
            const billNo = res.result[0].EntryAutoNo;
            this.subcontractorBillEntryForm.patchValue({ billNo });
          } else {
            this.subcontractorBillEntryForm.patchValue({ billNo: '' });
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Failed to fetch Bill No:', err);
          this.showAlert('Failed to fetch Bill No from server.');
        },
      });

    // Add/Less setup
    this.subcontractorNmrBillGenerationService
      .getSubcontractorAddLessSetup(sub.id, projectId)
      .subscribe({
        next: (res) => {
          // Build a lookup map from API result: controlName → percentValue
          const apiMap: Record<string, number> = {};
          if (res.success && res.result?.length) {
            res.result.forEach((item: any) => {
              const key = item.AddLessName.trim().toLowerCase().replace(/\s+/g, '');
              apiMap[key] = Number(item.PercentValue || 0);
            });
          }

          // Rebuild from MASTER LIST — always show all fields, fill API values where available
          this.addLessItems = this.masterAddLessList.map((master) => {
            const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
            const percent = apiMap[controlName] ?? 0;
            return {
              addLessId: master.id,
              addLessName: master.addLessName,
              addLessType: master.addLessType,
              percentValue: percent,
              controlName,
              displayValue: percent > 0 ? percent.toFixed(2) : '0.00',
            };
          });

          const addLessGroup = this.addLessItems.reduce((group, item) => {
            group[item.controlName] = this.fb.control(
              item.percentValue > 0 ? item.percentValue.toFixed(2) : '0.00',
            );
            return group;
          }, {} as any);

          this.subcontractorBillEntryForm.setControl('addLess', this.fb.group(addLessGroup));
          this.calculateNetAmounts();
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Failed to load Add/Less setup:', err),
      });
  }

  getAddLessControl(controlName: string): FormControl {
    return this.subcontractorBillEntryForm.get(`addLess.${controlName}`) as FormControl;
  }

  getAddLessAmount(item: { addLessType: '+' | '-'; controlName: string }): number {
    const control = this.getAddLessControl(item.controlName);
    const percent = Number(control?.value) || 0;

    if (percent <= 0) return 0;

    const totalNetAmt = this.tableRows.reduce((sum, r) => sum + Number(r.netAmt || 0), 0);
    return item.addLessType === '+'
      ? (totalNetAmt * percent) / 100
      : -(totalNetAmt * percent) / 100;
  }

  getTotalAddLessAmount(): number {
    return this.addLessItems.reduce((sum, item) => sum + this.getAddLessAmount(item), 0);
  }

  onPercentageFocus(event: any, item: any) {
    const input = event.target as HTMLInputElement;
    const control = this.getAddLessControl(item.controlName);
    const val = parseFloat(control.value) || 0;
    if (val === 0) {
      control.setValue('', { emitEvent: false });
      input.value = '';
    }
    setTimeout(() => input.select(), 0);
  }

  onPercentageInput(event: any, item: any) {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    // ← Clamp to 100 immediately during typing
    const numericVal = parseFloat(val);
    if (!isNaN(numericVal) && numericVal > 100) {
      val = '100';
      input.value = '100';
    }

    item.displayValue = val;
    item.percentValue = isNaN(parseFloat(val)) ? 0 : parseFloat(val);

    const control = this.getAddLessControl(item.controlName);
    control.setValue(val, { emitEvent: false });

    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onPercentageBlur(event: any, item: any) {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value) || 0;
    item.percentValue = val;
    item.displayValue = val.toFixed(2); // ← always 0.00
    input.value = val.toFixed(2);
    this.calculateNetAmounts();
  }

  blockNonNumeric(event: KeyboardEvent, isPercentage = false) {
    const input = event.target as HTMLInputElement;

    // ← Only clamp to 100 for percentage fields
    if (isPercentage && parseFloat(input.value) >= 100 && /^[0-9]$/.test(event.key)) {
      event.preventDefault();
      return;
    }

    if (event.key === '-') {
      if (input.selectionStart === 0 && !input.value.includes('-')) return;
      event.preventDefault();
      return;
    }

    const allowedKeys = new Set([
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
      'Home',
      'End',
    ]);
    if (allowedKeys.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;

    if (event.key === '.') {
      if (!input.value.includes('.')) return;
    }

    event.preventDefault();
  }

  sanitizeDecimalInput(event: any, item?: any) {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts[1];
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    input.value = val;
    if (item) item.displayValue = val;
  }

  onSubmitFetchBill() {
    if (!this.validateHeaderForm()) return;

    const f = this.subcontractorBillEntryForm.value;

    if (new Date(f.dateFrom) > new Date(f.dateTo)) {
      return this.showAlert('Date From cannot be greater than Date To');
    }

    const projectId = this.originalProjects.find((p) => p.projectName === f.projectName)?.id;
    const subContractorId = this.originalSubContractors.find(
      (s) => s.subcontractorName === f.subContractorName,
    )?.id;
    const siteId = this.originalSites.find((s) => s.siteName === f.siteName)?.id;

    if (!projectId || !subContractorId || !siteId) {
      return this.showAlert('Please select Project, Site, and SubContractor.');
    }

    this.isLoading = true;

    // API 1: Get NMR Table Data
    this.subcontractorNmrBillGenerationService
      .getOnSubmitNMRData(f.dateFrom, f.dateTo, subContractorId, projectId, siteId)
      .subscribe({
        next: (res) => {
          if (res.success && res.result?.length > 0) {
            this.tableRows = res.result.map((item: NMRDataItem) => ({
              siteName: item.siteName,
              categoryId: item.categoryId,
              categoryName: item.categoryName,
              totalNos: item.totalNos,
              totalOtAmt: item.totalOTAmount,
              netAmt: item.NetAmount,
            }));

            this.isHeaderLocked = true;
            this.disableHeaderFields();

            // API 2: AddLess Setup
            this.subcontractorNmrBillGenerationService
              .getSubcontractorAddLessSetup(subContractorId, projectId)
              .subscribe({
                next: (addLessRes) => {
                  this.isLoading = false;

                  // Build map from API response: controlName → percentValue
                  const previousMap: Record<string, number> = {};
                  if (addLessRes.success && addLessRes.result?.length) {
                    addLessRes.result.forEach((a: any) => {
                      const key = (a.AddLessName || '').trim().toLowerCase().replace(/\s+/g, '');
                      previousMap[key] = Number(a.PercentValue || 0);
                    });
                  }

                  // Always rebuild from masterAddLessList (so all items appear)
                  this.addLessItems = this.masterAddLessList.map((master) => {
                    const controlName = master.addLessName.toLowerCase().replace(/\s+/g, '');
                    const percent = previousMap[controlName] ?? 0;

                    return {
                      addLessId: master.id,
                      addLessName: master.addLessName,
                      addLessType: master.addLessType,
                      percentValue: percent,
                      controlName,
                      displayValue: percent.toFixed(2), // ← Always '0.00' format
                    };
                  });

                  // Rebuild addLess FormGroup with consistent string values '0.00'
                  const addLessGroup = this.addLessItems.reduce((group, item) => {
                    group[item.controlName] = this.fb.control(item.percentValue.toFixed(2)); // ← Key fix
                    return group;
                  }, {} as any);

                  this.subcontractorBillEntryForm.setControl(
                    'addLess',
                    this.fb.group(addLessGroup),
                  );

                  // API 3: Advance Amount
                  this.subcontractorNmrBillGenerationService
                    .getSubContractorAdvanceAmount(subContractorId, projectId)
                    .subscribe({
                      next: (advRes) => {
                        let advanceAmt = 0;
                        if (advRes.success && advRes.result != null) {
                          advanceAmt =
                            typeof advRes.result === 'number'
                              ? advRes.result
                              : Number(advRes.result?.AdvanceAmount ?? advRes.result?.advanceAmount ?? 0);
                        }

                        this.subcontractorBillEntryForm.patchValue(
                          { toBeDeductionAdvance: advanceAmt.toFixed(2) },
                          { emitEvent: false },
                        );

                        const advanceDeductionCtrl =
                          this.subcontractorBillEntryForm.get('advanceDeductionAmt');
                        if (advanceAmt === 0) {
                          advanceDeductionCtrl?.disable();
                          advanceDeductionCtrl?.setValue('0.00', { emitEvent: false });
                        } else {
                          advanceDeductionCtrl?.enable();
                        }

                        this.calculateNetAmounts();
                        this.cdr.detectChanges();
                      },
                      error: (err) => {
                        console.error('Failed to load advance amount:', err);
                        this.subcontractorBillEntryForm.patchValue(
                          { toBeDeductionAdvance: '0.00' },
                          { emitEvent: false },
                        );
                        this.subcontractorBillEntryForm.get('advanceDeductionAmt')?.disable();
                        this.calculateNetAmounts();
                        this.cdr.detectChanges();
                      },
                    });

                  this.calculateNetAmounts();
                  this.cdr.detectChanges();
                },
                error: (err) => {
                  this.isLoading = false;
                  console.error('Failed to load AddLess setup:', err);
                  this.calculateNetAmounts();
                  this.cdr.detectChanges();
                },
              });
          } else {
            this.isLoading = false;
            this.tableRows = [];
            this.isHeaderLocked = false;
            this.showAlert(res.message || 'No NMR data found for selected criteria.');
          }
        },
        error: (err) => {
          this.isLoading = false;
          console.error(err);
          this.showAlert('Failed to fetch NMR data from server.');
        },
      });
  }

  private disableHeaderFields(): void {
    const fieldsToDisable = ['projectName', 'siteName', 'subContractorName', 'dateFrom', 'dateTo'];
    fieldsToDisable.forEach((field) => {
      this.subcontractorBillEntryForm.get(field)?.disable();
    });
    this.cdr.detectChanges();
  }

  private disableAllFields(): void {
    Object.keys(this.subcontractorBillEntryForm.controls).forEach((key) => {
      this.subcontractorBillEntryForm.get(key)?.disable();
    });

    const addLessGroup = this.subcontractorBillEntryForm.get('addLess');
    if (addLessGroup) {
      Object.keys((addLessGroup as any).controls || {}).forEach((key) => {
        addLessGroup.get(key)?.disable();
      });
    }

    this.subcontractorBillEntryForm.get('roundOff')?.disable();

    this.cdr.detectChanges();
  }

  calculateNetAmounts() {
    const f = this.subcontractorBillEntryForm.getRawValue();

    const baseNetAmt = this.tableRows.reduce((sum, r) => sum + Number(r.netAmt || 0), 0);
    const addLessAmount = this.addLessItems.reduce(
      (sum, item) => sum + this.getAddLessAmount(item),
      0,
    );
    const foodDeduction = Number(f.foodDeduction || 0);
    const creditAmt = Number(f.creditAmt || 0);
    const debitAmt = Number(f.debitAmt || 0);
    const roundOff = parseFloat(f.roundOff) || 0;

    const maxAdvance = Number(f.toBeDeductionAdvance || 0);
    let advanceDeduction = Number(f.advanceDeductionAmt || 0);
    if (advanceDeduction > maxAdvance) advanceDeduction = maxAdvance;

    const netBillAmtRaw =
      baseNetAmt - foodDeduction + creditAmt - debitAmt + addLessAmount + roundOff;
    const netPayAmtRaw = netBillAmtRaw - advanceDeduction;

    // ── Guard: netBillAmt floor is 0 ────────────────────────────────────────
    if (netBillAmtRaw < 0) {
      this.showAlert(
        'Net Bill Amount cannot be negative. Please reduce the deductions or add-less percentages.',
      );
      this.subcontractorBillEntryForm.patchValue(
        { netAmt: parseFloat(baseNetAmt.toFixed(2)), netBillAmt: 0, netPayAmt: 0 },
        { emitEvent: false },
      );
      return;
    }

    // ── Guard: netPayAmt floor is 0 ─────────────────────────────────────────
    if (netPayAmtRaw < 0) {
      this.showAlert(
        'Net Pay Amount cannot be negative. Please reduce the advance deduction or other deductions.',
      );
      this.subcontractorBillEntryForm.patchValue(
        {
          netAmt: parseFloat(baseNetAmt.toFixed(2)),
          netBillAmt: parseFloat(netBillAmtRaw.toFixed(2)),
          netPayAmt: 0,
        },
        { emitEvent: false },
      );
      return;
    }

    // ── All valid ────────────────────────────────────────────────────────────
    this.subcontractorBillEntryForm.patchValue(
      {
        netAmt: parseFloat(baseNetAmt.toFixed(2)),
        netBillAmt: parseFloat(netBillAmtRaw.toFixed(2)),
        netPayAmt: parseFloat(netPayAmtRaw.toFixed(2)),
      },
      { emitEvent: false },
    );
  }

  onAdvanceDeductionChange(value: any) {
    let inputValue = parseFloat(value) || 0;
    const maxAdvance = Number(
      this.subcontractorBillEntryForm.get('toBeDeductionAdvance')?.value || 0,
    );

    if (inputValue > maxAdvance) {
      this.showAlert(`Advance Deduction cannot exceed ₹${maxAdvance.toFixed(2)}`);
      inputValue = 0;
    }

    this.subcontractorBillEntryForm.patchValue(
      { advanceDeductionAmt: inputValue.toFixed(2) },
      { emitEvent: false },
    );

    this.calculateNetAmounts(); // ← this now handles the negative pay check
  }

  // ─── Payload Helpers ──────────────────────────────────────────────────────

  prepareAddLessPayload(masId: number = 0): any[] {
    const addLessArray: any[] = [];

    this.addLessItems.forEach((item, index) => {
      const control = this.getAddLessControl(item.controlName);
      const percentValue = Number(control?.value) || 0;

      if (percentValue > 0) {
        const amount = this.getAddLessAmount(item);
        const editEntry = this.editAddLessIds[index];

        addLessArray.push({
          id: editEntry?.id ?? 0,
          addLessId: item.addLessId ?? 0,
          subContractorNMRBillMasId: editEntry?.subContractorNMRBillMasId ?? masId,
          percentValue: percentValue,
          amount: amount,
        });
      }
    });

    return addLessArray;
  }

  prepareDetPayload(
    projectId: number,
    siteId: number,
    subContractorId: number,
    masId: number = 0,
  ): any[] {
    const siteName = this.originalSites.find((s) => s.id === siteId)?.siteName || '';
    const subContractorName =
      this.originalSubContractors.find((s) => s.id === subContractorId)?.subcontractorName || '';

    return this.tableRows.map((r, index) => {
      const editEntry = this.editDetIds[index];
      return {
        id: editEntry?.id ?? 0, // ✅ 25 on edit
        subContractorNMRBillMasId: editEntry?.subContractorNMRBillMasId ?? masId, // ✅ 34 on edit
        projectId,
        siteId,
        subContractorId,
        categoryId: r.categoryId,
        nmrAmount: r.netAmt,
        totalNos: r.totalNos,
        totalOTAmount: r.totalOtAmt,
        siteName,
        categoryName: r.categoryName || '',
        subContractorName,
      };
    });
  }

  private buildPayload(isEdit: boolean): any | null {
    const f = this.subcontractorBillEntryForm.getRawValue();

    const projectId = this.originalProjects.find((p) => p.projectName === f.projectName)?.id;
    const siteId = this.originalSites.find((s) => s.siteName === f.siteName)?.id;
    const subContractorId = this.originalSubContractors.find(
      (s) => s.subcontractorName === f.subContractorName,
    )?.id;

    if (!projectId || !siteId || !subContractorId) {
      this.showAlert('Please select Project, Site, and SubContractor.');
      return null;
    }

    const masId = isEdit ? (this.updateId ?? 0) : 0;

    return {
      id: masId,
      workNo: f.entryNo,
      entryDate: f.entryDate,
      projectId,
      siteId,
      subContractorId,
      fromDate: f.dateFrom,
      toDate: f.dateTo,
      billNo: f.billNo,
      billAmount: Number(f.netAmt || 0),
      foodAmount: Number(f.foodDeduction || 0),
      bankCharges: 0,
      debitAmount: Number(f.debitAmt || 0),
      debitRemarks: f.debitRemarks || '',
      creditAmount: Number(f.creditAmt || 0),
      creditRemarks: f.creditRemarks || '',
      advanceAmount: Number(f.toBeDeductionAdvance || 0),
      actualAdvanceAmount: Number(f.advanceDeductionAmt || 0),
      roundOff: Number(f.roundOff || 0),
      netPayAmount: Number(f.netPayAmt || 0),
      balanceAmount: 0,
      remarks: f.generalRemarks || '',
      createdBy: isEdit ? this.editCreatedBy : 1,
      createdDt: isEdit ? this.editCreatedDt : new Date().toISOString(),

      verifyBy: 0,
      verifyStatus: isEdit ? this.editVerifyStatus : 'N',
      verifyDt: isEdit ? this.editVerifyDt : null,
      approvedBy: 0,
      approveStatus: isEdit ? this.editApproveStatus : 'N',
      approveDt: isEdit ? this.editApproveDt : null,

      projectName: f.projectName || '',
      siteName: f.siteName || '',
      subContractorName: f.subContractorName || '',
      createdName: '',
      verifiedName: '',
      approvedName: '',
      appSts: '',
      verSts: '',
      subContractorNMRBillDetS: this.prepareDetPayload(projectId, siteId, subContractorId, masId),
      subContractorNMRBillAddLessSetupS: this.prepareAddLessPayload(masId),
    };
  }

  // ─── Save (Create) ────────────────────────────────────────────────────────

  onSave() {
    if (!this.validateHeaderForm()) {
      this.showAlert('Please fill all required fields before saving!');
      return;
    }

    if (this.tableRows.length === 0) {
      this.showAlert('Please generate bill rows before saving!');
      return;
    }

    const netBillAmt = Number(this.subcontractorBillEntryForm.get('netBillAmt')?.value) || 0;
    const netPayAmt = Number(this.subcontractorBillEntryForm.get('netPayAmt')?.value) || 0;

    if (netBillAmt < 0) {
      this.showAlert('Net Bill Amount cannot be negative. Please adjust deductions or amounts.');
      return;
    }

    if (netPayAmt < 0) {
      this.showAlert(
        'Net Pay Amount cannot be negative. Please reduce advance deduction or other deductions.',
      );
      return;
    }

    const payload = this.buildPayload(false);
    if (!payload) return;

    console.log('Save Payload:', payload);
    this.isLoading = true;

    this.subcontractorNmrBillGenerationService.addSubContractorNMRBill(payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res.message || res.result || 'Bill saved successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/subcontractor-nmr-bill-generation-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/subcontractor-nmr-bill-generation-list',
            });
          });
        } else {
          this.showAlert(res.message || 'Failed to save bill. Please try again.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Save API Error:', err);
        this.showAlert('Server error while saving bill. Please try again later.');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Update (Edit) ────────────────────────────────────────────────────────

  onUpdate() {
    if (!this.validateHeaderForm()) {
      this.showAlert('Please fill all required fields before updating!');
      return;
    }

    if (this.tableRows.length === 0) {
      this.showAlert('No bill rows to update!');
      return;
    }

    if (!this.updateId) {
      this.showAlert('Update ID is missing. Cannot proceed.');
      return;
    }

    const netBillAmt = Number(this.subcontractorBillEntryForm.get('netBillAmt')?.value) || 0;
    const netPayAmt = Number(this.subcontractorBillEntryForm.get('netPayAmt')?.value) || 0;

    if (netBillAmt < 0) {
      this.showAlert('Net Bill Amount cannot be negative. Please adjust deductions or amounts.');
      return;
    }

    if (netPayAmt < 0) {
      this.showAlert(
        'Net Pay Amount cannot be negative. Please reduce advance deduction or other deductions.',
      );
      return;
    }

    const payload = this.buildPayload(true);
    if (!payload) return;

    console.log('Update Payload:', payload);
    this.isLoading = true;

    this.subcontractorNmrBillGenerationService
      .updateSubContractorNMRBill(this.updateId, payload)
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.success) {
            this.ngZone.run(() => {
              this.successModalService.show({
                message: res.message || res.result || 'Bill updated successfully!',
                ctaText: 'Go to List Page',
                onCTA: () => this.navigationHistory.goBack(),
                autoHideDuration: 2000,
                autoRedirectUrl: '/subcontractor-nmr-bill-generation-list',
              });
            });
          } else {
            this.showAlert(res.message || 'Failed to update bill. Please try again.');
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Update API Error:', err.error.message);
          this.showAlert('Server error while updating bill. Please try again later.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Validation ───────────────────────────────────────────────────────────

  private validateHeaderForm(): boolean {
    this.subcontractorBillEntryForm.markAllAsTouched();
    this.cdr.detectChanges();

    if (this.subcontractorBillEntryForm.invalid) {
      this.showFieldValidationErrors();
      return false;
    }

    return true;
  }

  private showFieldValidationErrors(): void {
    const savedAddLessItems = [...this.addLessItems];

    const controls = this.subcontractorBillEntryForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach((key) => {
      const ctrl = controls[key];
      if (ctrl.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = 'Required';
      }
    });

    // ← restore addLessItems after validation
    this.addLessItems = savedAddLessItems;
    this.cdr.detectChanges();
  }

  handleRedirect() {
    this.router.navigate(['/subcontractor-attendance-list']);
  }

  clearFieldError(field: string) {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field]) delete this.validationErrors[field];
  }

  showAlert(message: string) {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert() {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  // onExit() {
  //   this.navigationHistory.goBack();
  // }


  onExit(): void {
    if (this.fromPage && this.fromPage.trim() !== '') {
      let targetRoute = this.fromPage.trim();

      if (!targetRoute.startsWith('/')) {
        targetRoute = '/' + targetRoute;
      }

      console.log('Exiting to fromPage:', this.fromPage, '→ Target:', targetRoute);

      this.router.navigate([targetRoute]);
    }
    else {
      console.log('fromPage not found, using navigation history fallback');
      this.navigationHistory.goBack();
    }
  }

  onClearClick() {
    this.showClearConfirm = true;
  }

  onClearConfirmed() {
    const entryNo = this.subcontractorBillEntryForm.get('entryNo')?.value;

    this.subcontractorBillEntryForm.reset({
      entryNo,
      entryDate: this.getCurrentDate(),
      dateFrom: this.getCurrentDate(),
      dateTo: this.getCurrentDate(),
      billNo: '',
      projectName: '',
      siteName: '',
      subContractorName: '',
      netAmt: '0.00',
      foodDeduction: '0.00',
      creditAmt: '0.00',
      debitAmt: '0.00',
      toBeDeductionAdvance: '0.00',
      advanceDeductionAmt: '0.00',
      roundOff: '0.00',
      netBillAmt: '0.00',
      netPayAmt: '0.00',
      creditRemarks: '',
      debitRemarks: '',
      generalRemarks: '',
      preparedBy: this.authService.getEmployeeName(),
    });

    // ← Reset addLessItems display values and percent values
    this.addLessItems = this.addLessItems.map((item) => ({
      ...item,
      percentValue: 0,
      displayValue: '0.00',
    }));

    // ← Rebuild addLess FormGroup with 0 values
    const addLessGroup = this.addLessItems.reduce((group, item) => {
      group[item.controlName] = this.fb.control(0);
      return group;
    }, {} as any);
    this.subcontractorBillEntryForm.setControl('addLess', this.fb.group(addLessGroup));

    this.tableRows = [];
    this.isHeaderLocked = false;
    this.showClearConfirm = false;
    this.updateId = null;
    this.isEditMode = false;
    this.editDetIds = [];
    this.editAddLessIds = [];

    const fieldsToEnable = ['projectName', 'siteName', 'subContractorName', 'dateFrom', 'dateTo'];
    fieldsToEnable.forEach((field) => {
      this.subcontractorBillEntryForm.get(field)?.enable();
    });

    // ← Re-enable advanceDeductionAmt after clear
    this.subcontractorBillEntryForm.get('advanceDeductionAmt')?.enable();

    this.loadProjects();
    this.siteOptions = [];
    this.subContractorOptions = [];

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.subcontractorBillEntryForm.markAsPristine();
    this.subcontractorBillEntryForm.markAsUntouched();
    this.subcontractorBillEntryForm.updateValueAndValidity();

    this.calculateNetAmounts();
    this.cdr.detectChanges();
  }

  onClearCancelled() {
    this.showClearConfirm = false;
  }

  onNumericFocus(event: any, controlName: string) {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.subcontractorBillEntryForm.get(controlName)?.value || '0') || 0;
    input.value = val === 0 ? '' : val.toString();
    input.select();
  }

  onNumericInput(event: any, controlName: string) {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    input.value = val;
    this.subcontractorBillEntryForm.get(controlName)?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onNumericBlur(event: any, controlName: string) {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(this.subcontractorBillEntryForm.get(controlName)?.value || '0') || 0;
    input.value = val.toFixed(2); // ← always shows 0.00
    this.subcontractorBillEntryForm
      .get(controlName)
      ?.setValue(val.toFixed(2), { emitEvent: false });
    this.calculateNetAmounts();
  }

  onRoundOffInput(event: any) {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.-]/g, '');

    if (val.includes('-')) {
      val = '-' + val.replace(/-/g, '');
    }

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);

    // Guard: validate before calling calculateNetAmounts so it never sees a negative roundOff
    const enteredVal = parseFloat(val) || 0;
    const f = this.subcontractorBillEntryForm.getRawValue();
    const baseNetAmt = this.tableRows.reduce((sum, r) => sum + Number(r.netAmt || 0), 0);
    const addLessAmount = this.addLessItems.reduce(
      (sum, item) => sum + this.getAddLessAmount(item),
      0,
    );
    const netBeforeRoundOff =
      baseNetAmt -
      Number(f.foodDeduction || 0) +
      Number(f.creditAmt || 0) -
      Number(f.debitAmt || 0) +
      addLessAmount;
    const projectedNetBill = parseFloat((netBeforeRoundOff + enteredVal).toFixed(2));

    if (projectedNetBill < 0) {
      const maxAllowedRoundOff = parseFloat((-netBeforeRoundOff).toFixed(2));
      this.showAlert(
        `Net Bill Amount cannot go below ₹0.00. The maximum Round Off you can enter is ₹${maxAllowedRoundOff.toFixed(2)}.`,
      );
      val = maxAllowedRoundOff.toFixed(2);
    }

    input.value = val;
    this.subcontractorBillEntryForm.get('roundOff')?.setValue(val, { emitEvent: false });
    this.calculateNetAmounts();
  }

  onRoundOffBlur(event: any) {
    const input = event.target as HTMLInputElement;
    const enteredVal = parseFloat(input.value) || 0;

    const f = this.subcontractorBillEntryForm.getRawValue();
    const baseNetAmt = this.tableRows.reduce((sum, r) => sum + Number(r.netAmt || 0), 0);
    const addLessAmount = this.addLessItems.reduce(
      (sum, item) => sum + this.getAddLessAmount(item),
      0,
    );
    const netBeforeRoundOff =
      baseNetAmt -
      Number(f.foodDeduction || 0) +
      Number(f.creditAmt || 0) -
      Number(f.debitAmt || 0) +
      addLessAmount;
    const projectedNetBill = parseFloat((netBeforeRoundOff + enteredVal).toFixed(2));

    if (projectedNetBill < 0) {
      const maxAllowedRoundOff = parseFloat((-netBeforeRoundOff).toFixed(2));
      this.showAlert(
        `Net Bill Amount cannot go below ₹0.00. The maximum Round Off you can enter is ₹${maxAllowedRoundOff.toFixed(2)}.`,
      );
      input.value = maxAllowedRoundOff.toFixed(2);
      this.subcontractorBillEntryForm
        .get('roundOff')
        ?.setValue(maxAllowedRoundOff.toFixed(2), { emitEvent: false });
    } else {
      input.value = enteredVal.toFixed(2);
      this.subcontractorBillEntryForm
        .get('roundOff')
        ?.setValue(enteredVal.toFixed(2), { emitEvent: false });
    }

    this.calculateNetAmounts();
  }
}
