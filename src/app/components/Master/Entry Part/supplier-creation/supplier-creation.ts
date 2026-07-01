import {
  Component,
  inject,
  ChangeDetectorRef,
  NgZone,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
  FormArray,
  AbstractControl,
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SupplierService } from '../supplier-creation-list/supplier.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { AddOrUpdateSupplier } from './supplier-creation.interface';
import { DropdownOption } from '../../../shared/searchable-dropdown/searchable-dropdown.component';
import { CommonValidators, getValidationMessage } from '../../../../services/validation/common-validators';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { CommonApiServices } from '../../../../services/api/common/common-api.services';
import { City } from '../../../../services/api/common/common-api.interface';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../../environment/environment';


type TabType = 'basic' | 'contact' | 'bank';

@Component({
  selector: 'app-supplier-creation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormInputComponent, FormsModule, SmartContainerComponent, ImageModalComponent, ClearConfirmModalComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './supplier-creation.html',
})

export class SupplierCreation {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Supplier Creation',
    redirectURL: '/supplier-creation-list',
    listRoute: '/supplier-creation-list',
    rightButtonText: 'List',
    skipValidation: true,
    hideCTA: true,
    hideFormContainer: true,
  };

  // Passbook Viewer Properties
  showPassbookViewer: boolean = false;
  passbookViewerUrl: string = '';
  passbookViewerFileName: string = '';
  private readonly TAB_ORDER: ReadonlyArray<TabType> = ['basic', 'contact', 'bank'];

  supplierForm!: FormGroup;

  cities: City[] = [];
  cityOptions: DropdownOption[] = [];
  banks: any[] = [];
  bankOptions: DropdownOption[] = [];

  supplierNo!: string;
  isLoading = false;
  isEditMode = false;
  currentSupplierId?: number;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showAlertModal = false;
  alertModalMessage = '';
  formSubmitted = false;

  activeTab: TabType = 'basic';
  visitedTabs = new Set<TabType>(['basic']);
  validatedTabs = new Set<TabType>();
  maxDate = new Date().toISOString().split('T')[0];
  tabErrorCounts: Record<TabType, number> = {
    basic: 0,
    contact: 0,
    bank: 0,
  };

  get bankRows(): FormArray {
    return this.supplierForm.get('bankRows') as FormArray;
  }

  yesNoOptions = [
    { value: 'Y', label: 'Yes' },
    { value: 'N', label: 'No' },

  ];

  scopeOptions: DropdownOption[] = [];

  controlOptions = [
    { value: '1', label: 'Inward Inspection' },
    { value: '2', label: 'Supplier TC/External Lab test' },
    { value: '3', label: 'Supplier Rating/Re Evaluation' },
  ];

  basisOptions = [
    { value: '1', label: 'ISO 9001 Certified Company' },
    { value: '2', label: 'Customer Approved Supplier' },
    { value: '3', label: 'Past Experience/Supplier Evaluation' },
    { value: '4', label: 'Visited to Supplier Place/Trail Order' },
  ];

  balanceTypeOptions = [
    { value: 'CREDIT', label: 'CREDIT' },
    { value: 'DEBIT', label: 'DEBIT' },
  ];

  // Display property for opening balance (focus/blur handling)
  displayBalance: string = '0.00';

  private supplierService = inject(SupplierService);

  constructor(
    private fb: FormBuilder,
    private commonService: CommonApiServices,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) { }

  handleRedirect(): void {
    this.router.navigate(['/supplier-creation-list']);
  }

  ngOnInit(): void {
    this.initializeForm();
    this.setupFormSubscriptions();
    this.handleRouteParams();
    // this.clearBankRowErrors(); // Removed
  }

  private initializeForm(): void {
    this.supplierForm = this.fb.group({
      supplierNo: [{ value: '', disabled: true }],
      date: [new Date().toISOString().substring(0, 10), Validators.required],
      supplierName: ['', Validators.required],
      contactPerson: [''],
      contactNo: ['', Validators.required],
      email: ['', [Validators.required, CommonValidators.email()]],
      address: ['', Validators.required],
      city: [null, Validators.required],
      gstNo: ['', [Validators.required, CommonValidators.gstNumber()]],
      creditDays: [0, [Validators.required, Validators.min(0)]],
      // scope: ['', Validators.required],
      control: ['', Validators.required],
      basis: ['', Validators.required],
      iso: ['', Validators.required],
      active: ['Y'],
      scope: ['', Validators.required],
      balanceType: ['CREDIT', Validators.required],
      balance: [0, [Validators.required, Validators.min(0)]],
      pincode: ['', Validators.required],
      panNo: ['', [Validators.required, CommonValidators.panNumber()]],
      bankRows: this.fb.array([]), // FormArray for bank details
    });

    // Initialize with one row if empty
    if (this.bankRows.length === 0) {
      this.addRow();
    }
  }

  private setupFormSubscriptions(): void {
    this.supplierForm.valueChanges.subscribe(() => {
      this.updateTabErrorCounts();
    });

    this.supplierForm.statusChanges.subscribe(() => {
      this.updateTabErrorCounts();
    });
  }

  isViewMode = false; // Add isViewMode property
  private handleRouteParams(): void {
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      const mode = params['mode'];
      this.isEditMode = !!id;
      this.isViewMode = mode === 'view';

      if (id) {
        this.currentSupplierId = Number(id);
        this.visitedTabs = new Set(this.TAB_ORDER);
        this.loadDropdownData().then(() => {
          this.fetchSupplierById(this.currentSupplierId!);
          if (this.isViewMode) {
            // this.supplierForm.disable();
            this.containerConfig = {
              ...this.containerConfig,
              breadcrumbSuffix: 'View Supplier'
            };
          }
        });
      } else {
        this.loadDropdownData();
        this.fetchSupplierNO();
      }
    });
  }

  private getTabFields(tab: TabType): string[] {
    const fieldMap: Record<TabType, string[]> = {
      basic: ['date', 'supplierName', 'scope', 'control', 'basis', 'iso', 'active', 'creditDays', 'gstNo', 'panNo', 'balance', 'balanceType'],
      contact: ['contactPerson', 'contactNo', 'email', 'address', 'city', 'pincode'],
      bank: [],
    };

    return fieldMap[tab];
  }

  toggleActive(): void {
    const activeControl = this.supplierForm.get('active');
    if (activeControl) {
      const currentValue = activeControl.value;
      activeControl.setValue(currentValue === 'Y' ? 'N' : 'Y');
      activeControl.markAsDirty();
      activeControl.markAsTouched();
    }
  }

  private shouldValidateBankTab(): boolean {
    return (
      this.visitedTabs.has('bank') ||
      this.isEditMode ||
      this.supplierForm.touched ||
      this.visitedTabs.has('bank') ||
      this.isEditMode ||
      this.supplierForm.touched ||
      this.bankRows.controls.some(control => control.dirty || control.touched)
    );
  }

  getTabErrorCount(tab: TabType, forceValidation: boolean = false): number {
    if (!forceValidation && !this.visitedTabs.has(tab) && !this.formSubmitted) {
      return 0;
    }
    let errorCount = 0;
    const tabFields = this.getTabFields(tab);
    tabFields.forEach((fieldName) => {
      const control = this.supplierForm.get(fieldName);
      if (this.isEditMode) {
        if (control?.invalid) {
          errorCount++;
        }
      } else {
        if (control?.invalid && (control.touched || control.dirty)) {
          errorCount++;
        }
      }
    });

    if (tab === 'bank' && (forceValidation || this.shouldValidateBankTab())) {
      this.bankRows.controls.forEach((control) => {
        if (forceValidation) {
          if (control.invalid) {
            errorCount++;
          }
        } else {
          // Progressive check: Only count if a specific field is showing an error
          const group = control as FormGroup;
          const hasVisibleError = Object.keys(group.controls).some((key) => {
            const c = group.get(key);
            return c ? c.invalid && c.touched : false;
          });
          if (hasVisibleError) {
            errorCount++;
          }
        }
      });
    }

    return errorCount;
  }

  hasTabErrors(tab: TabType): boolean {
    return this.getTabErrorCount(tab) > 0;
  }

  isTabValid(tab: TabType): boolean {

    const tabFields = this.getTabFields(tab);

    // Check if all fields in the tab are valid
    for (const fieldName of tabFields) {
      const control = this.supplierForm.get(fieldName);

      if (!control) continue;
      if (control.invalid) {
        return false;
      }
    }

    // For bank tab, check if bank rows have pattern errors
    if (tab === 'bank') {
      return this.bankRows.valid;
    }

    return true;
  }

  canProceedToNext(): boolean {
    // Check if all previous tabs are complete
    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);

    // Check all tabs before the current one
    for (let i = 0; i < currentIndex; i++) {
      const tab = this.TAB_ORDER[i];
      // Get error count for that tab (force validation)
      const errorCount = this.getTabErrorCount(tab, true);
      if (errorCount > 0) {
        return false; // Previous tab has errors
      }
    }

    return true; // All previous tabs are complete
  }

  canTabShowNextButton(tab: TabType): boolean {
    // Check if this tab can show Next button (all its previous tabs are complete)
    const tabIndex = this.TAB_ORDER.indexOf(tab);

    // Check all tabs before this tab
    for (let i = 0; i < tabIndex; i++) {
      const previousTab = this.TAB_ORDER[i];
      // Get error count for that tab (force validation)
      const errorCount = this.getTabErrorCount(previousTab, true);
      if (errorCount > 0) {
        return false; // Previous tab has errors
      }
    }

    return true; // All previous tabs are complete
  }

  updateTabErrorCounts(): void {
    // In edit mode, show error badges for all tabs based on validation state
    // In creation mode, only show error badges on tabs where Next was clicked
    if (this.isEditMode) {
      this.tabErrorCounts = {
        basic: this.getTabErrorCount('basic'),
        contact: this.getTabErrorCount('contact'),
        bank: this.getTabErrorCount('bank'),
      };
    } else {
      this.tabErrorCounts = {
        basic: this.validatedTabs.has('basic') && this.canTabShowNextButton('basic') ? this.getTabErrorCount('basic') : 0,
        contact: this.validatedTabs.has('contact') && this.canTabShowNextButton('contact') ? this.getTabErrorCount('contact') : 0,
        bank: this.validatedTabs.has('bank') && this.canTabShowNextButton('bank') ? this.getTabErrorCount('bank') : 0,
      };
    }
    this.cdr.detectChanges();
  }

  hasAnyErrors(): boolean {
    return Object.values(this.tabErrorCounts).some((count) => count > 0);
  }

  isFormComplete(): boolean {
    // Check all tabs with force validation to see if form is truly complete
    for (const tab of this.TAB_ORDER) {
      const errorCount = this.getTabErrorCount(tab, true);
      if (errorCount > 0) {
        return false;
      }
    }
    return true;
  }

  getFirstTabWithErrors(): TabType | null {
    for (const tab of this.TAB_ORDER) {
      if (this.hasTabErrors(tab)) {
        return tab;
      }
    }
    return null;
  }

  showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(this.supplierForm.controls).forEach((key) => {
      const control = this.supplierForm.get(key);
      if (control?.invalid && (control.touched || control.dirty)) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.supplierForm.get(fieldName);
    if (!control?.errors) return '';

    return getValidationMessage(fieldName, control.errors);
  }

  clearFieldError(fieldName: string): void {
    const control = this.supplierForm.get(fieldName);
    if (control && control.valid) {
      delete this.fieldValidationErrors[fieldName];
      delete this.validationErrors[fieldName];
      this.updateTabErrorCounts();
    }
  }

  // Clears zero on focus, restores on blur
  onNumericFieldFocus(fieldName: string): void {
    const control = this.supplierForm.get(fieldName);
    if (control) {
      const value = control.value;
      if (value === '0' || value === '0.0' || value === '0.00' || value === 0) {
        control.setValue('', { emitEvent: false });
      }
    }
  }

  onNumericFieldBlur(fieldName: string): void {
    const control = this.supplierForm.get(fieldName);
    if (control) {
      const value = control.value;
      if (!value || (typeof value === 'string' && value.trim() === '')) {
        control.setValue(0, { emitEvent: false });
      }
    }
  }

  validateCurrentTab(): boolean {
    // Mark current tab as validated (Next button was clicked)
    this.validatedTabs.add(this.activeTab);

    // Mark all fields in current tab as touched
    const tabFields = this.getTabFields(this.activeTab);
    tabFields.forEach((fieldName) => {
      const control = this.supplierForm.get(fieldName);
      if (control) {
        control.markAsTouched();
        control.markAsDirty();
      }
    });

    // For bank tab, also validate bank rows
    if (this.activeTab === 'bank') {
      this.markBankRowsTouched();
    }

    // Update error counts for current tab only
    this.updateTabErrorCounts();

    // Check if current tab has errors (force validation to bypass visitedTabs check)
    const errorCount = this.getTabErrorCount(this.activeTab, true);

    if (errorCount > 0) {
      // Show field validation errors
      this.showFieldValidationErrors();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }

    return true;
  }

  nextTab(): void {
    // Validate current tab before proceeding
    if (!this.validateCurrentTab()) {
      return;
    }

    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);
    if (currentIndex < this.TAB_ORDER.length - 1) {
      this.activeTab = this.TAB_ORDER[currentIndex + 1];
      this.visitedTabs.add(this.activeTab);
      this.updateTabErrorCounts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  previousTab(): void {
    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);
    if (currentIndex > 0) {
      this.activeTab = this.TAB_ORDER[currentIndex - 1];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  switchToTab(tab: TabType): void {
    this.activeTab = tab;
    this.visitedTabs.add(tab);

    // In edit mode, mark tab controls as touched to show validation errors immediately
    if (this.isEditMode) {
      const tabFields = this.getTabFields(tab);
      tabFields.forEach((fieldName) => {
        const control = this.supplierForm.get(fieldName);
        if (control) {
          control.markAsTouched();
        }
      });

      // Show validation errors in left panel
      this.showFieldValidationErrors();
    }

    this.updateTabErrorCounts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  switchToTabWithValidation(targetTab: TabType): void {
    // If clicking on the same tab, do nothing
    if (targetTab === this.activeTab) {
      return;
    }

    const currentIndex = this.TAB_ORDER.indexOf(this.activeTab);
    const targetIndex = this.TAB_ORDER.indexOf(targetTab);

    // If going backwards (to a previous tab), allow it without validation
    if (targetIndex < currentIndex) {
      this.activeTab = targetTab;
      this.updateTabErrorCounts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // If going forward, validate current tab first
    if (targetIndex > currentIndex) {
      if (!this.validateCurrentTab()) {
        // Validation failed, don't switch tabs
        return;
      }
      // Validation passed, switch to target tab
      this.activeTab = targetTab;
      this.visitedTabs.add(targetTab);
      this.updateTabErrorCounts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  markBankRowsTouched(): void {
    this.visitedTabs.add('bank');
    this.bankRows.markAllAsTouched();
    this.updateTabErrorCounts();
  }

  // Deprecated/Removed manual validation methods as FormArray handles it
  validateBankRows(): void {
    this.updateTabErrorCounts();
  }

  clearBankRowErrors(): void { }

  clearBankFieldError(rowIndex: number, fieldName: string): void { }

  createBankRow(data?: any): FormGroup {
    return this.fb.group({
      id: [data?.id || 0],
      bankId: [data?.bankId || ''],
      bankName: [data?.bankName || ''],
      accountName: [data?.accountName || ''],
      accountNumber: [data?.accountNumber || ''],
      accountType: [data?.accountType || 'SA'],
      branch: [data?.branch || ''],
      ifsc: [data?.ifsc || ''],
      active: [data?.active || false],
      attachments: [data?.attachments || ''],
      passbookImage: [data?.passbookImage || null], // Keep file data in control
      passbookImageUrl: [data?.passbookImageUrl || ''],
      passbookImageName: [data?.passbookImageName || ''],
    });
  }

  addRow(): void {
    const newRow = this.createBankRow();
    this.bankRows.push(newRow);
  }

  removeRow(index: number): void {
    if (this.bankRows.length <= 1) {
      return;
    }
    this.bankRows.removeAt(index);
    this.updateTabErrorCounts();
  }
  setActive(index: number): void {
    this.bankRows.controls.forEach((control, i) => {
      control.patchValue({ active: i === index });
    });
  }

  onBankSelected(rowGroup: any): void { // rowGroup is AbstractControl
    const bankId = rowGroup.get('bankId')?.value;
    const selectedBank = this.banks.find((b) => b.id.toString() === bankId);
    rowGroup.patchValue({ bankName: selectedBank ? selectedBank.bankName.trim() : '' });
  }

  getBankNameById(bankId: string): string {
    if (!bankId || bankId.trim() === '') {
      return '';
    }
    const bank = this.banks.find((b) => b.id.toString() === bankId);
    return bank ? bank.bankName : '';
  }


  loadDropdownData(): Promise<void> {
    return new Promise((resolve, reject) => {
      forkJoin({
        cities: this.commonService.getCities(),
        banks: this.commonService.getBanks(),
      }).subscribe({
        next: ({ cities, banks }) => {
          if (cities.success && Array.isArray(cities.result)) {
            this.cities = cities.result;
            this.cityOptions = this.cities.map((city) => ({
              value: city.id.toString(),
              label: city.cityName,
            }));
          }

          if (banks.success && Array.isArray(banks.result)) {
            this.banks = banks.result;
            this.bankOptions = this.banks.map((b) => ({
              value: b.id.toString(),
              label: b.bankName,
            }));
          }

          // Load scope of supplier separately
          fetch(`${environment.apiBaseUrl}/api/GenericMaster/GetActiveScopeOfSupplier`)
            .then(r => r.json())
            .then(d => {
              if (d.success && Array.isArray(d.result)) {
                this.scopeOptions = d.result.map((s: any) => ({
                  value: s.id.toString(),
                  label: s.scopeOfSupplierName,
                }));
                this.cdr.detectChanges();
              }
              resolve();
            })
            .catch(() => resolve());
        },
        error: (err) => {
          this.alertModalMessage = 'Failed to load required data';
          this.showAlertModal = true;
          reject(err);
        },
      });
    });
  }

  fetchSupplierNO(): void {
    this.supplierService.getSupplierNo().subscribe({
      next: (res) => {
        if (res.success) {
          this.supplierNo = res.entryAutoNo;
          const ctrl = this.supplierForm.get('supplierNo');
          ctrl?.enable({ emitEvent: false });
          ctrl?.patchValue(res.entryAutoNo);
          ctrl?.disable({ emitEvent: false });
          this.cdr.detectChanges();
        }
      },
    });
  }

  fetchSupplierById(id: number): void {
    this.isLoading = true;

    this.supplierService.getSupplierById(id).subscribe({
      next: (response: any) => {
        const supplierData =
          response?.response?.value || response?.result?.value || response?.result || response;

        if (!supplierData) {
          this.isLoading = false;
          return;
        }

        const findIdByName = (options: any[], nameFromApi: string): string => {
          if (!nameFromApi || !options.length) return '';
          const trimmedName = nameFromApi.trim().toLowerCase();
          const match = options.find((opt) => opt.label.trim().toLowerCase() === trimmedName);
          return match ? match.value : '';
        };

        const resolvedCityID =
          supplierData.cityID && supplierData.cityID > 0
            ? supplierData.cityID.toString()
            : findIdByName(this.cityOptions, supplierData.cityName || '');

        const resolvedScope =
          supplierData.scopeOfSupplierID && supplierData.scopeOfSupplierID > 0
            ? supplierData.scopeOfSupplierID.toString()
            : findIdByName(this.scopeOptions, supplierData.scopName || '');

        const resolvedControlID =
          supplierData.extentID && supplierData.extentID > 0
            ? supplierData.extentID.toString()
            : findIdByName(this.controlOptions, supplierData.extentName || '');

        const resolvedBasisID =
          supplierData.basisID && supplierData.basisID > 0
            ? supplierData.basisID.toString()
            : findIdByName(this.basisOptions, supplierData.basisName || '');

        const resolvedISO =
          supplierData.isoCertified === 'Y' || supplierData.isoCertified === '1' ? 'Y' : 'N';

        if (
          supplierData.bankName &&
          Array.isArray(supplierData.bankName) &&
          supplierData.bankName.length > 0
        ) {
          this.bankRows.clear();
          supplierData.bankName.forEach((bank: any, index: number) => {
            this.bankRows.push(this.createBankRow({
              id: bank.id || 0,
              bankId: bank.bankID ? bank.bankID.toString() : '',
              bankName: (bank.bankName || '').trim(),
              accountName: (bank.accountName || '').trim(),
              accountNumber: (bank.accountNo || '').trim(),
              accountType: (bank.accountType || 'SA').trim(),
              branch: (bank.branchName || '').trim(),
              ifsc: (bank.ifsccode || '').trim(),
              active: index === 0,
              attachments: bank.attachments || '',
              passbookImage: null,
              passbookImageUrl: '',
              passbookImageName: '',
            }));
          });
        } else if (
          supplierData.supplierMasLink &&
          Array.isArray(supplierData.supplierMasLink) &&
          supplierData.supplierMasLink.length > 0
        ) {
          this.bankRows.clear();
          supplierData.supplierMasLink.forEach((bank: any, index: number) => {
            this.bankRows.push(this.createBankRow({
              id: bank.id || 0,
              bankId: bank.bankID ? bank.bankID.toString() : '',
              bankName: (bank.bankName || '').trim(),
              accountName: (bank.accountName || '').trim(),
              accountNumber: (bank.accountNo || '').trim(),
              accountType: (bank.accountType || 'SA').trim(),
              branch: (bank.branchName || '').trim(),
              ifsc: (bank.ifsccode || '').trim(),
              active: bank.active === '1' || bank.active === 'Y',
              attachments: bank.attachments || '',
              passbookImage: null,
              passbookImageUrl: '',
              passbookImageName: '',
            }));
          });
        } else {
          this.bankRows.clear();
          this.bankRows.push(this.createBankRow());
        }

        // Initialize bankRowErrors to match bankRows length -> REMOVED
        // this.clearBankRowErrors();

        requestAnimationFrame(() => {
          this.supplierForm.get('supplierNo')?.enable({ emitEvent: false });

          // Set display balance for custom input
          const balanceValue = Number(supplierData.opBalAmt) || 0;
          this.displayBalance = balanceValue.toFixed(2);

          this.supplierForm.patchValue({
            supplierNo: (supplierData.supplierNo || '').trim(),
            date: supplierData.createdDt
              ? this.formatDateForInput(supplierData.createdDt)
              : new Date().toISOString().substring(0, 10),
            supplierName: (supplierData.supplierName || '').trim(),
            contactPerson: (supplierData.contactPerson || '').trim(),
            contactNo: (supplierData.contactNo || '').trim(),
            email: (supplierData.email || '').trim(),
            address: (supplierData.addressLine1 || '').trim(),
            city: resolvedCityID || null,
            gstNo: (supplierData.gstno || '').trim(),
            creditDays: Number(supplierData.crDays) || 0,
            scope: resolvedScope,
            control: resolvedControlID || '',
            basis: resolvedBasisID || '',
            iso: resolvedISO,
            active: supplierData.active === 'Y' ? 'Y' : 'N',
            balanceType: supplierData.opBalType === 'C' ? 'CREDIT' : 'DEBIT',
            balance: balanceValue,
            pincode: (supplierData.pincode || '').trim(),
            panNo: (supplierData.panNo || '').trim(),
          });
          this.supplierForm.get('supplierNo')?.disable({ emitEvent: false });


          this.cdr.detectChanges();


        });

        this.isLoading = false;
      },
      error: (err) => {
        this.alertModalMessage = 'Failed to load supplier data. Please try again.';
        this.showAlertModal = true;
        this.isLoading = false;
      },
    });
  }

  onSave(): void {
    this.formSubmitted = true;
    this.supplierForm.markAllAsTouched();
    this.visitedTabs = new Set(this.TAB_ORDER);
    this.validatedTabs = new Set(this.TAB_ORDER); // Mark all tabs as validated on save
    this.updateTabErrorCounts();

    this.validateBankRows();

    if (this.supplierForm.invalid) {
      this.showFieldValidationErrors();
      const firstErrorTab = this.getFirstTabWithErrors();

      if (firstErrorTab) {
        this.switchToTab(firstErrorTab);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.isLoading = true;
    const formValue = this.supplierForm.value;


    // Prepare bank details with proper bankID conversion
    const supplierMasLink = this.supplierForm.value.bankRows.map((bank: any) => ({
      id: bank.id || 0,
      bankID: bank.bankId ? Number(bank.bankId) : 0,
      supplierID: 0,
      branchName: bank.branch?.trim() || '-',
      accountNo: bank.accountNumber?.trim() || '-',
      accountName: bank.accountName?.trim() || '-',
      accountType: bank.accountType || 'SA',
      ifsccode: bank.ifsc?.trim() || '-',
      active: bank.active ? 'Y' : 'N',
      createdBy: 1,
      createdDt: new Date().toISOString(),
      bankName: bank.bankName || '',
      attachments: bank.attachments || '',
    }));

    const payload: AddOrUpdateSupplier = {
      id: this.isEditMode ? this.currentSupplierId || 0 : 0,
      supplierNo: this.supplierForm.get('supplierNo')?.value,
      supplierName: formValue.supplierName.trim(),
      contactPerson: formValue.contactPerson?.trim() || '',
      contactNo: formValue.contactNo.trim(),
      email: formValue.email.trim(),
      addressLine1: formValue.address.trim(),
      addressLine2: '',
      addressLine3: '',
      addressLine4: '',
      cityID: Number(formValue.city),
      cityName: this.cityOptions.find((c) => c.value === formValue.city)?.label || '',
      pincode: formValue.pincode.trim(),
      opBalAmt: Number(formValue.balance) || 0,
      opBalType: formValue.balanceType === 'CREDIT' ? 'C' : 'D',
      gstno: formValue.gstNo?.trim() || '',
      panNo: formValue.panNo.trim(),
      scopeOfSupplierID: Number(formValue.scope) || 0,
      basisID: Number(formValue.basis) || 0,
      extentID: Number(formValue.control) || 0,
      isoCertified: formValue.iso === 'Y' ? 'Y' : 'N',
      crDays: Number(formValue.creditDays) || 0,
      active: formValue.active,
      createdBy: 1,
      createdDt: new Date().toISOString(),
      scopName: this.scopeOptions.find((s) => s.value === formValue.scope)?.label || '',
      basisName: this.basisOptions.find((b) => b.value === formValue.basis)?.label || '',
      extentName: this.controlOptions.find((c) => c.value === formValue.control)?.label || '',
      createdName: '',
      supplierMasLink: supplierMasLink,
    };

    this.supplierService.addOrUpdateSupplier(payload).subscribe({
      next: (response: any) => {
        // Check if API returned success: false
        if (response.success === false) {
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';

          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });

          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }

          this.isLoading = false;
          return;
        }

        // Use backend message directly
        const apiMessage = response?.message || (this.isEditMode
          ? 'Supplier Updated Successfully!'
          : 'Supplier Created Successfully!');

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Supplier List',
            onCTA: () => this.router.navigate(['/supplier-creation-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/supplier-creation-list',
          });

          if (!this.isEditMode) this.clearForm();
          this.isLoading = false;
        });
      },
      error: (err: any) => {
        // Use backend error message directly
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';

        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        this.isLoading = false;
      },
    });
  }

  showClearConfirm: boolean = false;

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
    this.supplierForm.reset({
      date: new Date().toISOString().substring(0, 10),
      scope: '1',
      balanceType: 'CREDIT',
      balance: 0,
      active: 'N',
      creditDays: 0,
    });

    // Reset display balance
    this.displayBalance = '0.00';

    this.bankRows.clear();
    this.bankRows.push(this.createBankRow());

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.tabErrorCounts = { basic: 0, contact: 0, bank: 0 };
    this.activeTab = 'basic';
    this.visitedTabs = new Set(['basic']);
    this.validatedTabs = new Set(); // Reset validated tabs
    this.formSubmitted = false;
    this.fetchSupplierNO();
  }

  onClear(): void {
    this.clearForm();
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  formatDateForInput(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  }

  // Bank Passbook Image Upload Methods
  onPassbookImageSelect(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

    if (!validTypes.includes(file.type)) {
      this.alertModalMessage = 'Please upload only images (JPG, PNG, WebP, AVIF) or PDF files';
      this.showAlertModal = true;
      input.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      this.alertModalMessage = 'File size should be less than 10MB';
      this.showAlertModal = true;
      input.value = '';
      return;
    }

    const row = this.bankRows.at(index);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        row.patchValue({
          passbookImage: file,
          passbookImageUrl: reader.result as string,
          passbookImageName: file.name
        });
        this.cdr.detectChanges(); // Update view
      };
      reader.readAsDataURL(file);
    }
    input.value = '';
  }

  removePassbookImage(index: number): void {
    const row = this.bankRows.at(index);
    row.patchValue({
      passbookImage: null,
      passbookImageUrl: '',
      passbookImageName: ''
    });
    this.cdr.detectChanges();
  }

  viewPassbookImage(index: number): void {
    const bank = this.bankRows.at(index).value;
    if (bank && bank.passbookImageUrl) {
      this.passbookViewerUrl = bank.passbookImageUrl;
      this.passbookViewerFileName = bank.passbookImageName || 'Passbook Image';
      this.showPassbookViewer = true;
      this.cdr.detectChanges();
    }
  }

  closePassbookViewer(): void {
    this.showPassbookViewer = false;
    this.passbookViewerUrl = '';
    this.passbookViewerFileName = '';
  }

  // Opening Balance field handlers (same as labour rate fixing)
  onBalanceFocus(): void {
    if (this.displayBalance === '0.00' || this.displayBalance === '0') {
      this.displayBalance = '';
    }
  }

  onBalanceBlur(): void {
    let val = this.displayBalance.trim();

    if (!val || val === '' || val === '0') {
      this.displayBalance = '0.00';
      this.supplierForm.patchValue({ balance: 0 });
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        this.displayBalance = num.toFixed(2);
        this.supplierForm.patchValue({ balance: parseFloat(num.toFixed(2)) });
      } else {
        this.displayBalance = '0.00';
        this.supplierForm.patchValue({ balance: 0 });
      }
    }
  }

  onBalanceInput(event: any): void {
    this.displayBalance = event.target.value;
  }

  sanitizeDecimalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/[^\d.]/g, '');

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;
  }

  allowOnlyAlphabets(event: any, control: AbstractControl | null): void {
    const input = event.target as HTMLInputElement;
    const cursorStart = input.selectionStart;
    const cursorEnd = input.selectionEnd;
    let value = input.value.replace(/[^a-zA-Z\s]/g, '');
    value = value
      .split(' ')
      .map((word: string) =>
        word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : word
      )
      .join(' ');
    input.value = value;
    control?.setValue(value, { emitEvent: false });
    if (cursorStart !== null && cursorEnd !== null) {
      input.setSelectionRange(
        Math.min(cursorStart, value.length),
        Math.min(cursorEnd, value.length)
      );
    }
  }

  applyTitleCaseToBank(event: any, control: AbstractControl | null): void {
    const input = event.target as HTMLInputElement;
    const cursorStart = input.selectionStart;
    const cursorEnd = input.selectionEnd;
    let value = input.value.replace(/[^a-zA-Z\s]/g, '');
    value = value
      .split(' ')
      .map((word: string) =>
        word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : word
      )
      .join(' ');
    input.value = value;
    control?.setValue(value, { emitEvent: false });
    if (cursorStart !== null && cursorEnd !== null) {
      input.setSelectionRange(
        Math.min(cursorStart, value.length),
        Math.min(cursorEnd, value.length)
      );
    }
  }

  allowOnlyNumbers(event: any, control: AbstractControl | null): void {
    const input = event.target as HTMLInputElement;
    const initialValue = input.value;
    const sanitizedValue = initialValue.replace(/[^0-9]/g, '');

    if (initialValue !== sanitizedValue) {
      input.value = sanitizedValue;
      control?.setValue(sanitizedValue);
    }
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Tab', 'Delete', 'ArrowLeft', 'ArrowRight', '.'];
    const key = event.key;

    if (allowedKeys.includes(key)) {
      return;
    }

    if (key === '.' && (event.target as HTMLInputElement).value.includes('.')) {
      event.preventDefault();
      return;
    }

    if (!/^\d$/.test(key)) {
      event.preventDefault();
    }
  }
}
