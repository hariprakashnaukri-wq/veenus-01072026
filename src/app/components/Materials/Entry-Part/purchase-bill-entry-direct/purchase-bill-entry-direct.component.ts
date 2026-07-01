import { Component, OnInit, ChangeDetectorRef, Inject, LOCALE_ID, PLATFORM_ID, NgZone, CUSTOM_ELEMENTS_SCHEMA, viewChild, ViewChild } from '@angular/core';
import { CommonModule, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { PurchaseBillEntryDirectService } from './purchase-bill-entry-direct.service';
import { PurchaseBillDirectMaterial } from './purchase-bill-entry-direct.interfaces';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faFileInvoice, faCalculator } from '@fortawesome/free-solid-svg-icons';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { MaterialCreation } from '../../../Master/Entry Part/material-creation/material-creation';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { EntryFormModal, EntryFormConfig } from '../../../../shared/form/entry-form-modal/entry-form-modal'; // adjust path
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { environment } from '../../../../../environment/environment';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../../../../app-config.service';

@Component({
  selector: 'app-purchase-bill-entry-direct',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SmartContainerComponent, FormInputComponent, FontAwesomeModule, MaterialCreation, AlertModalComponent, EntryFormModal, ClearConfirmModalComponent],
  providers: [DecimalPipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './purchase-bill-entry-direct.component.html',
})

export class PurchaseBillEntryDirectComponent implements OnInit {
  @ViewChild(EntryFormModal) entryModalRef!: EntryFormModal;
  purchaseForm: FormGroup;
  materials: PurchaseBillDirectMaterial[] = [];

  projects: { value: string; label: string; id: number }[] = [];
  sites: { value: string; label: string; id: number }[] = [];
  suppliers: { value: string; label: string; id: number }[] = [];
  expandedItems: Set<number> = new Set();

  // Additional Dropdowns
  contactPersons: { value: string; label: string; id: number; contactNo?: string }[] = [];
  paymentModes: { value: string; label: string; id: number }[] = [];

  itemOptions: { value: string; label: string; id: number; unit: string; scaleId?: number; rate?: number; sgstPer?: number; cgstPer?: number; igstPer?: number; balanceQty?: number }[] = [];

  companyOptions: { value: string; label: string }[] = [];

  billingTypes = [
    { value: 'C', label: 'Company' },
    { value: 'I', label: 'Client ' }
  ];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Direct Bill Entry',
    rightButtonText: 'List',
    redirectURL: '/purchase-bill-entry-direct-list',
    skipValidation: true,
    width: 'lg',
    hideCTA: true
  };


  isEntryModalOpen: boolean = false;

  entryFormConfig: EntryFormConfig = {
    title: 'Add Bill Item',
    submitLabel: 'Add to List',
    fields: [
      { key: 'itemName', label: 'Item Name', type: 'dropdown', required: true, width: 'half', options: [], searchable: true },
      { key: 'description', label: 'Description', type: 'text', required: false, width: 'half', placeholder: '-' },

      { key: 'qty', label: 'Qty', type: 'number', required: true, width: 'quarter', placeholder: '0' },
      { key: 'unit', label: 'Unit', type: 'readonly', required: false, width: 'quarter' },
      { key: 'rate', label: 'Rate', type: 'number', required: true, width: 'quarter', placeholder: '0.00' },
      { key: 'amount', label: 'Amount', type: 'readonly', required: false, width: 'quarter' },

      { key: 'discPercent', label: 'Disc %', type: 'number', required: false, width: 'quarter', placeholder: '%' },
      { key: 'discAmount', label: 'Disc Amt', type: 'readonly', required: false, width: 'quarter' },
      { key: 'sGstPercent', label: 'SGST %', type: 'number', required: false, width: 'quarter', placeholder: '%' },
      { key: 'sGstAmount', label: 'SGST Amt', type: 'readonly', required: false, width: 'quarter' },

      { key: 'cGstPercent', label: 'CGST %', type: 'readonly', required: false, width: 'quarter' },
      { key: 'cGstAmount', label: 'CGST Amt', type: 'readonly', required: false, width: 'quarter' },
      { key: 'iGstPercent', label: 'IGST %', type: 'number', required: false, width: 'quarter', placeholder: '%' },
      { key: 'iGstAmount', label: 'IGST Amt', type: 'readonly', required: false, width: 'quarter' },

      { key: 'netAmt', label: 'Net Amt', type: 'readonly', required: false, width: 'quarter' },
    ]
  };

  // Tabs
  activeTab: number = 0;
  tabs = [
    { id: 0, label: 'Order Details', icon: faFileInvoice },
    { id: 1, label: 'Additional Details', icon: faCalculator }
  ];

  newItem: any = {
    itemName: '',
    description: '',
    qty: null,
    unit: '',
    secQty: null,
    secUnit: '',
    rate: null,
    amount: 0,
    discPercent: null,
    discAmount: 0,
    sGstPercent: null,
    sGstAmount: 0,
    cGstPercent: null,
    cGstAmount: 0,
    iGstPercent: null,
    iGstAmount: 0,
    netAmt: 0,
    poBalanceQty: 0
  };

  isEditMode: boolean = false;
  editId: number = 0;

  // Financials
  freightCharges: number = 0;
  labourCharges: number = 0;
  otherCharges: number = 0;
  isSaving: boolean = false;
  sGstPercent: number = 0;
  sGstAmount: number = 0;
  cGstPercent: number = 0;
  cGstAmount: number = 0;
  iGstPercent: number = 0;
  iGstAmount: number = 0;

  discountPercent: number = 0;
  discountAmount: number = 0;

  roundOff: number = 0;

  tdsPercent: number = 0;
  tdsAmount: number = 0;

  tcsPercent: number = 0;
  tcsAmount: number = 0;

  advanceAmount: number = 0;
  deductionAmount: number = 0;
  preparedBy: string = 'VEENUS'; // Default

  netAmount: number = 0; // Final Payable (Net Pay)
  netAmtBase: number = 0; // Net Amt (before advance)

  netSGstAmount: number = 0;
  netCGstAmount: number = 0;
  netIGstAmount: number = 0;

  gstExclusive: boolean = false;

  isMaterialModalOpen: boolean = false;
  isApproveMode: boolean = false
  isViewMode: boolean = false


  // Alert Modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  constructor(
    private fb: FormBuilder,
    private service: PurchaseBillEntryDirectService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private decimalPipe: DecimalPipe,
    @Inject(LOCALE_ID) private locale: string,
    @Inject(PLATFORM_ID) private platformId: Object,
    private route: ActivatedRoute,
    private ngZone: NgZone,
    private http: HttpClient,
    private history: NavigationHistoryService,
    private successModalService: SuccessModalService,
    public appConfig: AppConfigService
  ) {

    this.purchaseForm = this.fb.group({
      billNo: ['', Validators.required],
      projectId: [null, Validators.required],
      projectName: [''],
      supplierId: [null, Validators.required],
      supplierName: [''],
      siteId: [null, Validators.required],
      siteName: [''],

      entryDate: [this.getCurrentDate(), Validators.required],

      against: ['General'],
      billingType: ['C'],
      company: ['', Validators.required],

      invoiceNo: ['0', Validators.required],
      invoiceDate: [this.getCurrentDate(), Validators.required],
      dcNo: ['0', Validators.required],
      dcDate: [this.getCurrentDate()],

      remarks: [''],

      // Additional Details Fields
      contactPerson: [null], // Store ID
      contactNo: [''],
      paymentMode: [null], // Store ID
      termsOfPayment: [''],
      termsCondition: [''],
      preparedBy: ['VEENUS'],
      eWayBillNo: ['0']
    });
  }

  ngOnInit(): void {
    this.successModalService.hide();
    this.loadDropdowns();
    this.loadCompanies();
    this.toggleCompanyDropdown();

    // Load additional dropdowns
    this.loadContactPersons(); // Placeholder
    this.loadPaymentModes();   // Placeholder

    // this.route.queryParams.subscribe(params => {
    //   const id = params['id'];
    //   if (id) {
    //     this.isEditMode = true;
    //     this.editId = +id;
    //     this.loadBillData(this.editId);
    //   } else {
    //     this.generateAutoNo();
    //   }
    // });

    this.route.queryParams.subscribe(params => {
      const id = params['id'];
      const mode = (params['mode'] || '').toLowerCase().trim();
      const from = (params['from'] || '').toLowerCase().trim();

      if (id) {
        this.editId = +id;

        // NEW: Detect approval mode from supplier-bill-approval screen
        if (mode === 'approve' && from === 'supplier-bill-approval') {
          this.isApproveMode = true;           // ← Add this flag if you don't have it
          this.isEditMode = true;              // Allow editing/saving
          this.isViewMode = false;             // Not pure view
        } else {
          this.isEditMode = true;
          this.isApproveMode = false;
        }

        this.loadBillData(this.editId);
      } else {
        this.generateAutoNo();
      }
    });
  }

  private generateBillNoByProject(projectId: number): void {
    const entryDate = this.purchaseForm.get('entryDate')?.value || this.getCurrentDate();

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=${projectId}&fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res?.entryAutoNo) {
          this.purchaseForm.patchValue({ billNo: res.entryAutoNo.trim() }, { emitEvent: false });
        } else {
          this.purchaseForm.patchValue({ billNo: '' }, { emitEvent: false });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Bill No API failed for project:', projectId, err);
        this.purchaseForm.patchValue({ billNo: '' }, { emitEvent: false });
        this.cdr.detectChanges();
      }
    });
  }

  getCurrentDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  private toggleCompanyDropdown(): void {
    const enableCompany = this.shouldEnableCompanyDropdown();

    if (enableCompany) {
      this.purchaseForm.get('company')?.enable({ emitEvent: false });
    } else {
      this.purchaseForm.get('company')?.disable({ emitEvent: false });
    }
    this.cdr.detectChanges();
  }

  private shouldEnableCompanyDropdown(): boolean {
    return this.appConfig.showCompanyDropdownInPOFlow;
  }

  generateAutoNo() {
    this.service.generateNextBillNo().subscribe(res => {
      if (res && res.entryAutoNo) {
        this.purchaseForm.patchValue({ billNo: res.entryAutoNo });
      } else if (res && res.autoNumber) {
        this.purchaseForm.patchValue({ billNo: res.autoNumber });
      } else if (res && typeof res === 'string') {
        this.purchaseForm.patchValue({ billNo: res });
      }
      this.cdr.detectChanges();
    });
  }


  goBack() {
    this.router.navigate(['/purchase-bill-entry-direct-list']);
  }

  loadContactPersons() {
    // Placeholder for loading contacts if API exists
  }

  loadPaymentModes() {
    // Placeholder for loading payment modes if API exists
  }

  loadCompanies(): void {
    this.service.getCompanies().subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.companyOptions = res.result.map((c: any) => ({
            value: c.id.toString(),
            label: c.companyName,
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => console.error('Failed to load companies', err),
    });
  }

  onCompanyChange(companyId: string): void {
    this.clearFieldError('company');

    if (!this.shouldEnableCompanyDropdown()) {
      return; // Ignore manual change if dropdown should be disabled
    }

    if (!companyId) {
      this.generateAutoNo();
      return;
    }

    const entryDate = this.purchaseForm.get('entryDate')?.value || this.getCurrentDate();

    this.service.getBillNoByCompany(Number(companyId), entryDate).subscribe({
      next: (res: any) => {
        const billNo = res?.entryAutoNo?.trim() || '';
        this.purchaseForm.patchValue({ billNo: billNo }, { emitEvent: false });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Company-wise Bill AutoNo failed:', err);
        this.purchaseForm.patchValue({ billNo: '' }, { emitEvent: false });
      },
    });
  }

  loadDropdowns() {
    // Load Projects
    this.service.getProjects().subscribe((res: any) => {
      if (res && res.result) {
        this.projects = res.result.map((p: any) => ({
          value: p.projectName?.trim(),
          label: p.projectName?.trim(),
          id: p.id
        }));
      }
    });

    // Load Suppliers
    this.service.getAllSuppliers().subscribe((res: any) => {
      if (res && res.success && res.response) {
        this.suppliers = res.response.map((s: any) => ({
          value: s.supplierName?.trim(),
          label: s.supplierName?.trim(),
          id: s.id
        }));
      }
    });

    // Load Items/Materials
    this.service.getItems().subscribe((res: any) => {
      if (res && res.result) {
        this.itemOptions = res.result.map((i: any) => ({
          value: (i.materialName || '').trim(),
          label: (i.materialName || '').trim(),
          id: i.id,
          unit: (i.scaleName || 'Nos').trim(),
          scaleId: i.scaleID || 0,
          rate: i.rate || 0,
          sgstPer: i.sgstPer || 0,
          cgstPer: i.cgstPer || 0,
          igstPer: i.igstPer || 0,
          balanceQty: i.opStock || 0
        }));
      }
    });
  }

  openEntryModal(): void {
    const projectId = this.purchaseForm.get('projectId')?.value;
    const siteId = this.purchaseForm.get('siteId')?.value;

    if (!projectId || !siteId) {
      // Mark only project and site controls as touched to trigger inline validation
      this.purchaseForm.get('projectName')?.markAsTouched();
      this.purchaseForm.get('siteName')?.markAsTouched();

      if (!projectId) {
        this.fieldValidationErrors['projectName'] = true;
        this.validationErrors['projectName'] = 'Required';
      }

      if (!siteId) {
        this.fieldValidationErrors['siteName'] = true;
        this.validationErrors['siteName'] = 'Required';
      }

      // Auto-clear after 5 seconds (same as showFieldValidationErrors)
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);

      this.cdr.detectChanges();
      return;
    }

    this.entryFormConfig.fields[0].options = this.itemOptions.map(o => ({
      value: o.value,
      label: o.label
    }));
    this.isEntryModalOpen = true;
    this.cdr.detectChanges();
  }

  closeEntryModal(): void {
    this.isEntryModalOpen = false;
    this.cdr.detectChanges();
  }

  isSGstDisabled(item: PurchaseBillDirectMaterial): boolean {
    return (Number(item.iGstPercent) || 0) > 0;
  }

  isIGstDisabled(item: PurchaseBillDirectMaterial): boolean {
    return (Number(item.sGstPercent) || 0) > 0;
  }

  onEntryModalFieldChanged(event: { key: string; value: any; formData: Record<string, any> }): void {
    const data = event.formData;

    if (event.key === 'itemName' && event.value) {
      const selected = this.itemOptions.find(opt => opt.value === event.value);
      if (selected) {
        const projectId = this.purchaseForm.get('projectId')?.value || 0;
        const siteId = this.purchaseForm.get('siteId')?.value || 0;
        const materialId = selected.id;

        // Fetch unit name + balance qty from API
        this.service.getStockAndBalQty(projectId, siteId, materialId).subscribe({
          next: (res: any) => {
            const unitName = (res?.result?.scaleName || selected.unit || '').trim();
            const balQty = res?.result?.balQty ?? selected.balanceQty ?? 0;

            const qty = parseFloat(data['qty']) || 0;
            const rate = selected.rate || 0;
            const sGstP = selected.sgstPer || 0;
            const iGstP = selected.igstPer || 0;
            const amount = qty * rate;
            const discAmt = amount * ((parseFloat(data['discPercent']) || 0) / 100);
            const taxable = amount - discAmt;
            const sGstAmt = iGstP > 0 ? 0 : taxable * (sGstP / 100);
            const cGstAmt = iGstP > 0 ? 0 : taxable * (sGstP / 100);
            const iGstAmt = iGstP > 0 ? taxable * (iGstP / 100) : 0;
            const netAmt = taxable + sGstAmt + cGstAmt + iGstAmt;

            this.entryModalRef?.patchFields({
              unit: unitName,         // ← from API scaleName
              poBalanceQty: balQty,
              rate: rate,
              sGstPercent: sGstP,
              cGstPercent: selected.cgstPer || 0,
              iGstPercent: iGstP,
              amount: amount,
              discAmount: discAmt,
              sGstAmount: sGstAmt,
              cGstAmount: cGstAmt,
              iGstAmount: iGstAmt,
              netAmt: netAmt,
            });
            this.cdr.detectChanges();
          },
          error: () => {
            // Fallback to itemOptions unit if API fails
            this.entryModalRef?.patchFields({ unit: selected.unit || '' });
          }
        });
      }
      return;
    }

    this.recalcEntryModal(data);
  }

  private recalcEntryModal(data: Record<string, any>): void {
    const qty = parseFloat(data['qty']) || 0;
    const rate = parseFloat(data['rate']) || 0;
    const discP = parseFloat(data['discPercent']) || 0;
    const sGstP = parseFloat(data['sGstPercent']) || 0;
    const iGstP = parseFloat(data['iGstPercent']) || 0;

    const amount = qty * rate;
    const discAmt = amount * (discP / 100);
    const taxable = amount - discAmt;

    let sGstAmt = 0, cGstAmt = 0, iGstAmt = 0, cGstP = 0;

    if (iGstP > 0) {
      iGstAmt = taxable * (iGstP / 100);
    } else {
      sGstAmt = taxable * (sGstP / 100);
      cGstAmt = taxable * (sGstP / 100);
      cGstP = sGstP;
    }

    const netAmt = taxable + sGstAmt + cGstAmt + iGstAmt;

    this.entryModalRef?.patchFields({
      amount: amount,
      discAmount: discAmt,
      sGstAmount: sGstAmt,
      cGstPercent: cGstP,
      cGstAmount: cGstAmt,
      iGstAmount: iGstAmt,
      netAmt: netAmt,
    });
  }

  onEntryModalSubmitted(data: Record<string, any>): void {
    const duplicate = this.materials.find(m => m.itemName === data['itemName']);
    if (duplicate) {
      this.showAlert('Material Already Exist');
      return;
    }

    const selected = this.itemOptions.find(opt => opt.value === data['itemName']);

    const newRow: PurchaseBillDirectMaterial = {
      sno: this.materials.length + 1,
      itemName: data['itemName'],
      itemId: selected?.id || 0,
      scaleId: selected?.scaleId || 0,
      description: data['description'] || '',
      qty: parseFloat(data['qty']) || 0,
      unit: (data['unit'] || selected?.unit || '').trim(),
      secQty: 0,
      secUnit: '',
      rate: parseFloat(data['rate']) || 0,
      amount: parseFloat(data['amount']) || 0,
      discPercent: parseFloat(data['discPercent']) || 0,
      discAmount: parseFloat(data['discAmount']) || 0,
      sGstPercent: parseFloat(data['sGstPercent']) || 0,
      sGstAmount: parseFloat(data['sGstAmount']) || 0,
      cGstPercent: parseFloat(data['cGstPercent']) || 0,
      cGstAmount: parseFloat(data['cGstAmount']) || 0,
      iGstPercent: parseFloat(data['iGstPercent']) || 0,
      iGstAmount: parseFloat(data['iGstAmount']) || 0,
      netAmt: parseFloat(data['netAmt']) || 0,
      poBalanceQty: parseFloat(data['poBalanceQty']) || selected?.balanceQty || 0,
      isChecked: false,
    };

    this.materials.push(newRow);
    this.calculateTotals();
    this.isEntryModalOpen = false;
    this.cdr.detectChanges();
  }


  onProjectChange(val: string) {
    const proj = this.projects.find(p => p.value === val);

    if (proj) {
      this.purchaseForm.patchValue({
        projectId: proj.id,
        siteName: '',
        siteId: null,
      }, { emitEvent: false });

      if (!this.shouldEnableCompanyDropdown()) {
        this.fetchCompanyByProject(proj.id);
      } else {
        this.purchaseForm.get('company')?.enable({ emitEvent: false });
      }

      // ← ADD THIS LINE
      this.generateBillNoByProject(proj.id);

      this.sites = [];
      this.service.getSitesByProject(proj.id).subscribe((res: any) => {
        if (res?.success && res.result) {
          this.sites = res.result.map((s: any) => ({
            value: s.siteName?.trim(),
            label: s.siteName?.trim(),
            id: s.id
          }));
          this.cdr.detectChanges();
        }
      });
    } else {
      this.sites = [];
      this.purchaseForm.patchValue({
        projectId: null,
        siteName: '',
        siteId: null,
      }, { emitEvent: false });

      if (!this.shouldEnableCompanyDropdown()) {
        this.purchaseForm.get('company')?.disable({ emitEvent: false });
      }

      // Clear bill no when project is cleared
      this.generateAutoNo();
    }

    this.cdr.detectChanges();
  }

  onSiteChange(val: string) {
    const s = this.sites.find(site => site.value === val);
    if (s) this.purchaseForm.patchValue({ siteId: s.id });
  }

  onSupplierChange(val: string) {
    const supplier = this.suppliers.find(sup => sup.value === val);
    if (supplier) {
      this.purchaseForm.patchValue({ supplierId: supplier.id });
    } else {
      this.purchaseForm.patchValue({ supplierId: null });
    }
  }

  // --- Financial Calculations (Replicated from Purchase Order) ---

  // Header GST Inputs (Same behavior as Purchase Order)
  onHeaderSGstInput(event: any) {
    this.cGstPercent = this.sGstPercent; // Auto-sync C-GST with S-GST
    if (this.sGstPercent > 0) {
      this.iGstPercent = 0;
      this.iGstAmount = 0;
    }
    this.calculateTotals();
  }

  onHeaderIGstInput(event: any) {
    if (this.iGstPercent > 0) {
      this.sGstPercent = 0;
      this.cGstPercent = 0;
      this.sGstAmount = 0;
      this.cGstAmount = 0;
    }
    this.calculateTotals();
  }

  onGstExclusiveChange() {
    this.calculateTotals();
  }

  onFooterInput() {
    this.calculateTotals();
  }

  calculateTotals() {
    // 1. Sum up Items
    let itemsTotalNet = 0;
    let itemsSGstTotal = 0;
    let itemsCGstTotal = 0;
    let itemsIGstTotal = 0;

    this.materials.forEach(item => {
      itemsTotalNet += (Number(item.netAmt) || 0);
      itemsSGstTotal += (Number(item.sGstAmount) || 0);
      itemsCGstTotal += (Number(item.cGstAmount) || 0);
      itemsIGstTotal += (Number(item.iGstAmount) || 0);
    });

    // 2. Charges
    const charges = (this.freightCharges || 0) + (this.labourCharges || 0) + (this.otherCharges || 0);

    // 3. Header GST on Charges
    let headerSGst = 0, headerCGst = 0, headerIGst = 0;

    headerSGst = (charges * (this.sGstPercent || 0)) / 100;
    headerCGst = (charges * (this.cGstPercent || 0)) / 100;
    headerIGst = (charges * (this.iGstPercent || 0)) / 100;

    this.sGstAmount = headerSGst;
    this.cGstAmount = headerCGst;
    this.iGstAmount = headerIGst;

    // Net GST (Items + Header)
    this.netSGstAmount = itemsSGstTotal + headerSGst;
    this.netCGstAmount = itemsCGstTotal + headerCGst;
    this.netIGstAmount = itemsIGstTotal + headerIGst;

    // 4. Discount (Global)
    this.discountAmount = (itemsTotalNet * (this.discountPercent || 0)) / 100;

    // 5. TDS & TCS
    this.tdsAmount = (itemsTotalNet * (this.tdsPercent || 0)) / 100;
    this.tcsAmount = (itemsTotalNet * (this.tcsPercent || 0)) / 100;

    // 6. Final Net Amount
    // Base: Items + Charges + HeaderGST
    let baseTotal = itemsTotalNet + charges + (headerSGst + headerCGst + headerIGst);
    // Net Amt (before Advance) = Base + TCS - Discount - TDS - Deduction + RoundOff
    let netAmt = baseTotal + this.tcsAmount - this.discountAmount - this.tdsAmount - (this.deductionAmount || 0) + (this.roundOff || 0);
    this.netAmtBase = netAmt; // Display as "Net Amt"
    // Net Pay = Net Amt - Advance
    this.netAmount = this.netAmtBase - (this.advanceAmount || 0);

    this.cdr.detectChanges();
  }


  // --- Table Item Calculation ---

  calculateNewRow() {
    const qty = Number(this.newItem.qty) || 0;
    const rate = Number(this.newItem.rate) || 0;
    const discPercent = Number(this.newItem.discPercent) || 0;
    const sGstP = Number(this.newItem.sGstPercent) || 0;
    const iGstP = Number(this.newItem.iGstPercent) || 0;

    this.newItem.amount = qty * rate;
    this.newItem.discAmount = this.newItem.amount * (discPercent / 100);

    const taxable = this.newItem.amount - this.newItem.discAmount;

    // If IGST entered
    if (iGstP > 0) {
      this.newItem.sGstPercent = 0;
      this.newItem.cGstPercent = 0;
      this.newItem.sGstAmount = 0;
      this.newItem.cGstAmount = 0;
      this.newItem.iGstAmount = taxable * (iGstP / 100);
    } else {
      // SGST/CGST
      this.newItem.iGstPercent = 0;
      this.newItem.iGstAmount = 0;
      this.newItem.sGstAmount = taxable * (sGstP / 100);
      this.newItem.cGstPercent = sGstP; // Force match
      this.newItem.cGstAmount = taxable * (sGstP / 100);
    }

    this.newItem.netAmt = taxable + this.newItem.sGstAmount + this.newItem.cGstAmount + this.newItem.iGstAmount;
    this.cdr.detectChanges();
  }

  addNewMaterialFromForm() {
    if (!this.newItem.itemName || !this.newItem.qty) {
      this.showAlert('Please select a material');
      return;
    }

    // Check for duplicate item
    const duplicate = this.materials.find(m => m.itemName === this.newItem.itemName);
    if (duplicate) {
      this.showAlert('Material Already Exist');
      return;
    }

    const newRow: PurchaseBillDirectMaterial = {
      sno: this.materials.length + 1,
      itemName: this.newItem.itemName,
      description: this.newItem.description || '',
      qty: Number(this.newItem.qty),
      unit: this.newItem.unit || '',
      secQty: Number(this.newItem.secQty) || 0,
      secUnit: this.newItem.secUnit || '',
      rate: Number(this.newItem.rate) || 0,
      amount: this.newItem.amount || 0,
      discPercent: Number(this.newItem.discPercent) || 0,
      discAmount: this.newItem.discAmount || 0,
      sGstPercent: Number(this.newItem.sGstPercent) || 0,
      sGstAmount: this.newItem.sGstAmount || 0,
      cGstPercent: Number(this.newItem.cGstPercent) || 0,
      cGstAmount: this.newItem.cGstAmount || 0,
      iGstPercent: Number(this.newItem.iGstPercent) || 0,
      iGstAmount: this.newItem.iGstAmount || 0,
      netAmt: this.newItem.netAmt || 0,
      isChecked: false,
      // Additional
      itemId: this.newItem.itemId,
      scaleId: this.newItem.scaleId || 0,
      poBalanceQty: this.newItem.poBalanceQty
    };

    this.materials.push(newRow);

    // Reset
    this.newItem = {
      itemName: '', description: '', qty: null, unit: '', secQty: null, secUnit: '', rate: null, amount: 0,
      discPercent: null, discAmount: 0, sGstPercent: null, sGstAmount: 0, cGstPercent: null, cGstAmount: 0,
      iGstPercent: null, iGstAmount: 0, netAmt: 0, poBalanceQty: 0
    };

    this.calculateTotals();
    this.cdr.detectChanges();
  }

  removeMaterial(index: number) {
    this.materials.splice(index, 1);
    this.materials.forEach((m, i) => m.sno = i + 1);
    this.calculateTotals();
  }

  onNewItemSelect(value: string) {
    if (!value) return;

    // Check for duplicate item on selection itself
    const duplicate = this.materials.find(m => m.itemName === value);
    if (duplicate) {
      this.showAlert('Material Already Exist');
      setTimeout(() => {
        this.newItem.itemName = '';
      });
      return;
    }

    const selected = this.itemOptions.find(opt => opt.value === value);
    if (selected) {
      this.newItem.unit = selected.unit || '';
      this.newItem.rate = selected.rate || 0;
      this.newItem.poBalanceQty = selected.balanceQty || 0;
      this.newItem.itemId = selected.id;
      this.newItem.scaleId = selected.scaleId || 0;
      this.newItem.sGstPercent = selected.sgstPer || 0;
      this.newItem.cGstPercent = selected.cgstPer || 0;
      this.newItem.iGstPercent = selected.igstPer || 0;
    }
    this.calculateNewRow();
  }

  // --- Tab Switching ---
  selectTab(tabId: number) {
    this.activeTab = tabId;
  }

  goToNextTab(): void {
    if (this.activeTab === 0) {
      // Validate bill details tab before proceeding
      this.purchaseForm.markAllAsTouched();
      this.cdr.detectChanges();

      const requiredFields = ['projectName', 'siteName', 'supplierName', 'invoiceNo', 'dcNo'];
      const hasErrors = requiredFields.some(field => {
        const control = this.purchaseForm.get(field);
        return control && control.invalid;
      });

      if (hasErrors) {
        this.showFieldValidationErrors();
        return;
      }

      if (this.materials.length === 0) {
        this.showAlert('Material details are entered but not added to the list');
        return;
      }
    }

    if (this.activeTab < 1) {
      this.selectTab(this.activeTab + 1);
    }
  }

  openMaterialModal(): void {
    this.isMaterialModalOpen = true;
    this.cdr.detectChanges();
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = 'hidden';
    }
  }

  closeMaterialModal(): void {
    this.isMaterialModalOpen = false;
    this.cdr.detectChanges();
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }
  }

  onMaterialSaved(): void {
    this.closeMaterialModal();
    // Refresh item options list
    this.service.getItems().subscribe((res: any) => {
      if (res && res.result) {
        this.itemOptions = res.result.map((i: any) => ({
          value: (i.materialName || '').trim(),
          label: (i.materialName || '').trim(),
          id: i.id,
          unit: (i.scaleName || 'Nos').trim(),
          scaleId: i.scaleID || 0,
          rate: i.rate || 0,
          sgstPer: i.sgstPer || 0,
          cgstPer: i.cgstPer || 0,
          igstPer: i.igstPer || 0,
          balanceQty: i.opStock || 0
        }));
      }
    });
  }

  reloadItemOptions(): void {
    this.service.getItems().subscribe((res: any) => {
      if (res && res.result) {
        this.itemOptions = res.result.map((i: any) => ({
          value: (i.materialName || '').trim(),
          label: (i.materialName || '').trim(),
          id: i.id,
          unit: (i.scaleName || 'Nos').trim(),
          scaleId: i.scaleID || 0,
          rate: i.rate || 0,
          sgstPer: i.sgstPer || 0,
          cgstPer: i.cgstPer || 0,
          igstPer: i.igstPer || 0,
          balanceQty: i.opStock || 0
        }));
      }
    });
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

  private showFieldValidationErrors(): void {
    const controls = this.purchaseForm.controls;

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    let hasErrors = false;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];
      if (control.invalid) {
        control.markAsTouched();
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = 'Required';
        hasErrors = true;
      }
    });

    if (hasErrors) {
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);
    }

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


  toggleItemExpand(item: any): void {
    const materialId = item.materialId;
    if (this.expandedItems.has(materialId)) {
      this.expandedItems.delete(materialId);
    } else {
      this.expandedItems.add(materialId);
    }
  }

  isItemExpanded(item: any): boolean {
    return this.expandedItems.has(item.materialId);
  }

  // --- Focus/Blur helpers for text fields ---
  onInvoiceNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;
    if (input.value === '0') {
      input.value = '';
    }
  }

  onInvoiceNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;
    if (input.value.trim() === '') {
      this.purchaseForm.patchValue({ invoiceNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }

  onDcNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;
    if (input.value === '0') {
      input.value = '';
    }
  }

  onDcNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;
    if (input.value.trim() === '') {
      this.purchaseForm.patchValue({ dcNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }

  // --- Save / Update ---
  logInvalidControls() {
    Object.keys(this.purchaseForm.controls).forEach(key => {
      const control = this.purchaseForm.get(key);
      if (control && control.invalid) {
        console.log(`❌ Invalid Field: ${key}`, {
          value: control.value,
          errors: control.errors
        });
      }
    });
  }


  private fetchCompanyByProject(projectId: number): void {
    if (this.shouldEnableCompanyDropdown()) {
      return; // User can select manually → do nothing
    }

    if (!projectId || projectId <= 0) return;

    const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && response.result?.companyId) {
          this.purchaseForm.patchValue({
            company: response.result.companyId.toString()
          }, { emitEvent: false });
        }
        this.purchaseForm.get('company')?.disable({ emitEvent: false });
        this.cdr.detectChanges();
      },
      error: () => {
        this.purchaseForm.get('company')?.disable({ emitEvent: false });
        this.cdr.detectChanges();
      }
    });
  }

  onSave() {
    // Start saving indicator
    this.isSaving = true;

    this.purchaseForm.markAllAsTouched();

    // ✅ CRITICAL: Validate company field FIRST
    const companyId = this.purchaseForm.get('company')?.value;
    if (!companyId || companyId === '' || Number(companyId) <= 0) {
      this.showAlert('Company is required. Please select a project to auto-populate the company field.');
      this.selectTab(0);
      this.isSaving = false; // ← Stop saving indicator
      this.cdr.detectChanges();
      return;
    }

    if (this.purchaseForm.invalid) {
      this.logInvalidControls();
      this.selectTab(0);
      this.isSaving = false; // ← Stop saving indicator
      this.cdr.detectChanges();
      setTimeout(() => {
        this.showFieldValidationErrors();
      });
      return;
    }

    // Check if materials list is empty
    if (this.materials.length === 0) {
      this.selectTab(0);
      this.isSaving = false; // ← Stop saving indicator
      this.cdr.detectChanges();
      this.showAlert('Material details are entered but not added to the list');
      return;
    }

    const formVal = this.purchaseForm.getRawValue();
    const now = new Date().toISOString();

    const payload: any = {
      id: this.isEditMode ? this.editId : 0,
      billNo: formVal.billNo || '',
      entrydate: formVal.entryDate || this.getCurrentDate(),
      billType: formVal.billingType || 'C',
      poBillType: 'G',

      projectID: formVal.projectId || 0,
      siteID: formVal.siteId || 0,
      supplierID: formVal.supplierId || 0,

      dcNo: formVal.dcNo || '',
      dcDate: formVal.dcDate || this.getCurrentDate(),
      invoiceNo: formVal.invoiceNo || '',
      billDate: formVal.invoiceDate ? new Date(formVal.invoiceDate).toISOString() : now,

      purOrdMasId: 0,
      workOrdMasId: 0,
      reqOrdMasId: 0,

      frieghtCharges: this.freightCharges || 0,
      labourCharges: this.labourCharges || 0,
      otherCharges: this.otherCharges || 0,
      roundOff: this.roundOff || 0,

      sgstPercentage: this.sGstPercent || 0,
      sgstAmount: this.sGstAmount || 0,
      netSGSTAmount: this.netSGstAmount || 0,
      cgstPercentage: this.cGstPercent || 0,
      cgstAmount: this.cGstAmount || 0,
      netCGSTAmount: this.netCGstAmount || 0,
      igstPercentage: this.iGstPercent || 0,
      igstAmount: this.iGstAmount || 0,
      netIGSTAmount: this.netIGstAmount || 0,

      tdsPercentage: this.tdsPercent || 0,
      tdsAmount: this.tdsAmount || 0,
      tcsPercentage: this.tcsPercent || 0,
      tcsAmount: this.tcsAmount || 0,

      totalAmount: this.materials.reduce((acc, m) => acc + (Number(m.amount) || 0), 0),
      discntAmount: this.discountAmount || 0,
      advanceAmount: this.advanceAmount || 0,
      netAmount: this.netAmount || 0,

      remarks: formVal.remarks || '',
      createdBy: 1,
      createdDt: now,
      verifyBy: 0,
      verifyStatus: 'n',
      verifydate: now,

      approveBy: this.isApproveMode ? 1 : 0,
      approveStatus: this.isApproveMode ? 'Y' : 'N',
      approveDate: this.isApproveMode ? now : now,

      projectName: formVal.projectName || '',
      siteName: formVal.siteName || '',
      supplierName: formVal.supplierName || '',
      purOrdMasNo: '',
      workOrdMasNo: '',
      reqOrdMasNo: '',
      createdName: formVal.preparedBy || 'VEENUS',
      verifyName: '',
      approvedName: '',

      eWayBill: formVal.eWayBillNo && formVal.eWayBillNo !== '0' && formVal.eWayBillNo !== '',
      eWayBillNo: formVal.eWayBillNo === '0' || !formVal.eWayBillNo ? 0 : Number(formVal.eWayBillNo),
      subContractorId: 0,
      eWayBillImage: '',
      eWayBillDate: this.getCurrentDate(),
      tallyType: 'p',

      companyId: Number(companyId),

      materialPurOrdBilldetLink: this.materials.map(m => ({
        id: this.isEditMode ? ((m as any).detId || 0) : 0,
        materialPurOrdBillMasID: this.isEditMode ? this.editId : 0,
        purOrdDetId: 0,
        workOrdDetId: 0,
        reqOrdDetId: 0,
        materialID: m.itemId || 0,
        scaleID: (m as any).scaleId || 0,
        qty: Number(m.qty) || 0,
        rate: Number(m.rate) || 0,
        amount: Number(m.amount) || 0,
        sgstPercentage: Number(m.sGstPercent) || 0,
        sgstAmount: Number(m.sGstAmount) || 0,
        cgstPercentage: Number(m.cGstPercent) || 0,
        cgstAmount: Number(m.cGstAmount) || 0,
        igstPercentage: Number(m.iGstPercent) || 0,
        igstAmount: Number(m.iGstAmount) || 0,
        discntPercentage: Number(m.discPercent) || 0,
        discntAmount: Number(m.discAmount) || 0,
        netAmount: Number(m.netAmt) || 0,
        inwQty: Number(m.qty) || 0,
        poRate: 0,
        poBillDescription: m.description || '',
        materialName: m.itemName || '',
        unitID: 0,
        unitName: m.unit || ''
      }))
    };

    if (this.isEditMode) {
      this.service.updatePurchaseBill(this.editId, payload).subscribe({
        next: (res: any) => {
          this.isSaving = false; // ← Stop saving indicator
          if (res.success || res.status) {
            this.successModalService.show({
              ctaText: 'Go to List Page',
              message: res.message,
              autoRedirectUrl: this.isApproveMode ? "/supplier-bill-approval" : "purchase-bill-entry-direct-list",
              autoHideDuration: 2000
            });
          } else {
            this.showAlert(res.message || 'Unknown error');
          }
        },
        error: (err: any) => {
          this.isSaving = false; // ← Stop saving indicator
          const msg = err?.error?.message || err?.message || 'Error updating purchase bill';
          this.showAlert(msg);
        }
      });
    } else {
      this.service.savePurchaseBill(payload).subscribe({
        next: (res: any) => {
          this.isSaving = false; // ← Stop saving indicator
          if (res.success || res.status) {
            this.successModalService.show({
              title: 'Success!',
              ctaText: 'Go to List Page',
              message: res.message || 'Material Purchase Bill Saved Successfully',
              autoRedirectUrl: '/purchase-bill-entry-direct-list',
              autoHideDuration: 2000
            });
          } else {
            this.showAlert(res.message || 'Unknown error');
          }
        },
        error: (err: any) => {
          this.isSaving = false; // ← Stop saving indicator
          const msg = err?.error?.message || err?.message || 'Error saving purchase bill';
          this.showAlert(msg);
        }
      });
    }
  }


  loadBillData(id: number) {
    this.service.getPurchaseBillById(id).subscribe((res: any) => {
      const data = res.result || res;
      if (data) {
        // Map poBillType to against dropdown value
        const againstValue = data.poBillType === 'D' ? 'Direct' : 'General';
        const billingTypeValue = data.billType || 'C';
        this.purchaseForm.patchValue({
          billNo: data.billNo,
          projectId: data.projectID,
          siteId: data.siteID,
          supplierId: data.supplierID,
          projectName: (data.projectName || '').trim(),
          siteName: (data.siteName || '').trim(),
          supplierName: (data.supplierName || '').trim(),
          against: againstValue,
          billingType: billingTypeValue,
          entryDate: data.entrydate ? data.entrydate.split('T')[0] : '',
          invoiceNo: data.invoiceNo,
          invoiceDate: data.billDate ? data.billDate.split('T')[0] : '',
          dcNo: data.dcNo,
          dcDate: data.dcDate ? data.dcDate.split('T')[0] : '',
          remarks: data.remarks,
          eWayBillNo: data.eWayBillNo || '0',
          preparedBy: data.createdName || 'VEENUS',
          company: data.companyId?.toString() || '',
        }, { emitEvent: false });


        if (this.shouldEnableCompanyDropdown()) {
          this.purchaseForm.get('company')?.enable({ emitEvent: false });
        } else {
          this.purchaseForm.get('company')?.disable({ emitEvent: false });
        }

        // Fallback fetch only if dropdown is disabled
        if (!this.shouldEnableCompanyDropdown() && (!data.companyId || data.companyId <= 0) && data.projectID > 0) {
          console.log('⚠️ CompanyId missing, fetching from project...');
          setTimeout(() => {
            this.fetchCompanyByProject(data.projectID);
          }, 150);
        }

        // Load sites for the selected project and pre-select saved site
        if (data.projectID) {
          this.service.getSitesByProject(data.projectID).subscribe((siteRes: any) => {
            if (siteRes?.success && siteRes.result) {
              this.sites = siteRes.result.map((s: any) => ({
                value: s.siteName?.trim(),
                label: s.siteName?.trim(),
                id: s.id
              }));
              // Re-patch siteName after sites are loaded so dropdown shows the value
              if (data.siteName) {
                this.purchaseForm.patchValue({ siteName: data.siteName.trim() });
              }
              this.cdr.detectChanges();
            }
          });
        }

        // Footer
        this.freightCharges = data.frieghtCharges || 0;
        this.labourCharges = data.labourCharges || 0;
        this.otherCharges = data.otherCharges || 0;
        this.roundOff = data.roundOff || 0;

        this.sGstPercent = data.sgstPercentage || 0;
        this.cGstPercent = data.cgstPercentage || 0;
        this.iGstPercent = data.igstPercentage || 0;

        this.tdsPercent = data.tdsPercentage || 0;
        this.tcsPercent = data.tcsPercentage || 0;
        this.discountAmount = data.discntAmount || 0;
        this.advanceAmount = data.advanceAmount || 0;
        this.deductionAmount = data.deductionAmount || 0;

        // Materials
        if (data.materialPurOrdBilldetLink) {
          this.materials = data.materialPurOrdBilldetLink.map((m: any, i: number) => ({
            sno: i + 1,
            detId: m.id,
            itemName: (m.materialName || '').trim(),
            itemId: m.materialID,
            scaleId: m.scaleID || 0,
            description: m.poBillDescription || '',
            qty: m.qty || 0,
            unit: (m.scaleName || '').trim(),
            secQty: 0,
            secUnit: '',
            rate: m.rate || 0,
            amount: m.amount || 0,
            discPercent: m.discntPercentage || 0,
            discAmount: m.discntAmount || 0,
            sGstPercent: m.sgstPercentage || 0,
            sGstAmount: m.sgstAmount || 0,
            cGstPercent: m.cgstPercentage || 0,
            cGstAmount: m.cgstAmount || 0,
            iGstPercent: m.igstPercentage || 0,
            iGstAmount: m.igstAmount || 0,
            netAmt: m.netAmount || 0,
            poBalanceQty: 0,
            isChecked: false,
          }));
        }

        // Back-calculate discount % from saved amount before calculateTotals overwrites it
        const savedDiscountAmt = data.discntAmount || 0;
        if (savedDiscountAmt > 0) {
          const itemsTotalNet = this.materials.reduce((sum: number, m: any) => sum + (Number(m.netAmt) || 0), 0);
          if (itemsTotalNet > 0) {
            this.discountPercent = parseFloat(((savedDiscountAmt / itemsTotalNet) * 100).toFixed(2));
          }
        }

        this.calculateTotals();
        this.cdr.detectChanges();
      }
    });
  }

  // --- Numeric Field Helpers (Same as Purchase Order) ---

  onNumericFieldFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;
    if (currentValue === '0' || currentValue === '0.0' || currentValue === '0.00' || parseFloat(currentValue) === 0) {
      input.value = '';
    }
  }

  onNumericFieldBlur(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '' || val === '.') {
      val = '0';
    }

    const num = parseFloat(val.replace(/[^0-9.-]/g, '')) || 0;
    const formattedValue = parseFloat(num.toFixed(2));

    input.value = formattedValue.toFixed(2);

    switch (fieldName) {
      case 'freightCharges': this.freightCharges = formattedValue; break;
      case 'labourCharges': this.labourCharges = formattedValue; break;
      case 'otherCharges': this.otherCharges = formattedValue; break;
      case 'sGstPercent':
        this.sGstPercent = formattedValue;
        this.cGstPercent = formattedValue;
        break;
      case 'iGstPercent': this.iGstPercent = formattedValue; break;
      case 'discountPercent': this.discountPercent = formattedValue; break;
      case 'roundOff': this.roundOff = formattedValue; break;
      case 'tcsPercent': this.tcsPercent = formattedValue; break;
      case 'tdsPercent': this.tdsPercent = formattedValue; break;
      case 'advanceAmount': this.advanceAmount = formattedValue; break;
      case 'deductionAmount': this.deductionAmount = formattedValue; break;
    }

    this.calculateTotals();
    this.cdr.markForCheck();
  }

  onNumericFieldInput(event: any, fieldName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    if (!val || val === '.') return;

    let sanitized = val.replace(/[^0-9.]/g, '');
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      sanitized = parts[0] + '.' + parts.slice(1).join('');
    }

    if (input.value !== sanitized) {
      input.value = sanitized;
    }

    const num = parseFloat(sanitized);
    if (isNaN(num)) return;

    switch (fieldName) {
      case 'freightCharges': this.freightCharges = num; break;
      case 'labourCharges': this.labourCharges = num; break;
      case 'otherCharges': this.otherCharges = num; break;
      case 'sGstPercent':
        this.sGstPercent = num;
        this.cGstPercent = num;
        break;
      case 'iGstPercent': this.iGstPercent = num; break;
      case 'discountPercent': this.discountPercent = num; break;
      case 'roundOff': this.roundOff = num; break;
      case 'tcsPercent': this.tcsPercent = num; break;
      case 'tdsPercent': this.tdsPercent = num; break;
      case 'advanceAmount': this.advanceAmount = num; break;
      case 'deductionAmount': this.deductionAmount = num; break;
    }

    this.calculateTotals();
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const controlKeys = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete']);
    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return;

    const isDigit = /^[0-9]$/.test(event.key);
    if (isDigit) return;

    const isDot = event.key === '.';
    if (isDot) {
      const input = event.target as HTMLInputElement;
      if (input && input.value.indexOf('.') === -1) return;
    }

    event.preventDefault();
  }

  onTableQtyBlur(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.materials[index];
    if (!item) return;

    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      item.qty = 0;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        item.qty = parseFloat(num.toFixed(2));
      } else {
        input.value = '0.00';
        item.qty = 0;
      }
    }

    this.ngZone.run(() => {
      this.calculateRow(index);
      this.cdr.detectChanges();
    });
  }

  onTableRateBlur(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.materials[index];

    if (!item) return;

    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      item.rate = 0;
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        item.rate = parseFloat(num.toFixed(2));
      } else {
        input.value = '0.00';
        item.rate = 0;
      }
    }

    this.ngZone.run(() => {
      this.calculateRow(index);
      this.cdr.detectChanges();
    });
  }

  onTableFieldBlur(event: any, index: number, field: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();
    const item = this.materials[index];
    if (!item) return;

    if (!val || val === '' || val === '.') {
      val = '0';
    }

    const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
    const formattedValue = parseFloat(num.toFixed(2));
    input.value = formattedValue.toFixed(2);

    (item as any)[field] = formattedValue;

    this.ngZone.run(() => {
      this.calculateRow(index);
      this.cdr.detectChanges();
    });
  }

  allowNumbersOnly(event: any) {
    const pattern = /[0-9.]/;
    const inputChar = String.fromCharCode(event.charCode);
    if (!pattern.test(inputChar)) {
      event.preventDefault();
    }
  }

  addNewMaterial() {
    this.materials.push({
      sno: this.materials.length + 1,
      itemName: '',
      description: '',
      qty: 0,
      unit: '',
      secQty: 0,
      secUnit: 'SQFT',
      rate: 0,
      amount: 0,
      discPercent: 0,
      discAmount: 0,
      sGstPercent: 0,
      sGstAmount: 0,
      cGstPercent: 0,
      cGstAmount: 0,
      iGstPercent: 0,
      iGstAmount: 0,
      netAmt: 0,
      poBalanceQty: 0,
      isChecked: false
    });
  }

  clearForm() {
    this.purchaseForm.reset();
    this.purchaseForm.markAsPristine();
    this.purchaseForm.markAsUntouched();
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.materials = [];
    this.addNewMaterial(); // Re-add one empty row
    this.generateAutoNo();
    this.purchaseForm.patchValue({
      against: 'General',
      billingType: 'C',
      entryDate: this.getCurrentDate(),
      invoiceDate: this.getCurrentDate(),
      dcDate: this.getCurrentDate(),
      preparedBy: 'VEENUS',
      eWayBillNo: '0',
      invoiceNo: '0',
      dcNo: '0',
      company: ''
    });
    this.activeTab = 0;
    this.freightCharges = 0;
    this.labourCharges = 0;
    this.otherCharges = 0;
    this.sGstPercent = 0;
    this.sGstAmount = 0;
    this.cGstPercent = 0;
    this.cGstAmount = 0;
    this.iGstPercent = 0;
    this.iGstAmount = 0;
    this.discountPercent = 0;
    this.discountAmount = 0;
    this.tdsPercent = 0;
    this.tdsAmount = 0;
    this.tcsPercent = 0;
    this.tcsAmount = 0;
    this.advanceAmount = 0;
    this.deductionAmount = 0;
    this.roundOff = 0;
    this.netAmount = 0;
    this.netAmtBase = 0;
    this.gstExclusive = false;
  }

  onCancel() {
    this.router.navigate(['/purchase-bill-entry-direct-list']);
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



  calculateRow(index: number) {
    const item = this.materials[index];
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;

    // Basic Amount
    item.amount = qty * rate;

    // Discount
    const discPercent = Number(item.discPercent) || 0;
    item.discAmount = item.amount * (discPercent / 100);

    const taxableVal = item.amount - item.discAmount;

    // GST
    const iGstP = Number(item.iGstPercent) || 0;

    if (iGstP > 0) {
      item.sGstPercent = 0;
      item.cGstPercent = 0;
      item.sGstAmount = 0;
      item.cGstAmount = 0;
      item.iGstAmount = taxableVal * (iGstP / 100);
    } else {
      const sGstP = Number(item.sGstPercent) || 0;
      // Force CGST to match SGST if entered
      item.cGstPercent = sGstP;

      item.sGstAmount = taxableVal * (sGstP / 100);
      item.cGstAmount = taxableVal * (sGstP / 100);
      item.iGstAmount = 0;
    }

    // Net
    item.netAmt = taxableVal + item.sGstAmount + item.cGstAmount + item.iGstAmount;

    this.calculateTotals();
  }

  // Handle Item Change in Grid
  onItemSelect(itemName: string, index: number) {
    // Check for duplicate item in other rows
    const duplicate = this.materials.find((m, i) => i !== index && m.itemName === itemName);
    if (duplicate) {
      this.showAlert('Material Already Exist');
      this.materials[index].itemName = '';
      return;
    }

    const item = this.itemOptions.find(i => i.value === itemName);
    if (item) {
      this.materials[index].unit = item.unit;
      this.materials[index].itemId = item.id;
      this.materials[index].scaleId = item.scaleId || 0;
      this.materials[index].rate = item.rate || 0;
      this.materials[index].poBalanceQty = item.balanceQty || 0;
      this.materials[index].sGstPercent = item.sgstPer || 0;
      this.materials[index].cGstPercent = item.cgstPer || 0;
      this.materials[index].iGstPercent = item.igstPer || 0;
      this.calculateRow(index);
    }
  }

  getTotalQty(): number { return this.materials.reduce((acc, m) => acc + (Number(m.qty) || 0), 0); }
  getTotalAmount(): number { return this.materials.reduce((acc, m) => acc + (Number(m.amount) || 0), 0); }
  getTotalDiscAmount(): number { return this.materials.reduce((acc, m) => acc + (Number(m.discAmount) || 0), 0); }
  getTotalSGstAmount(): number { return this.materials.reduce((acc, m) => acc + (Number(m.sGstAmount) || 0), 0); }
  getTotalCGstAmount(): number { return this.materials.reduce((acc, m) => acc + (Number(m.cGstAmount) || 0), 0); }
  getTotalIGstAmount(): number { return this.materials.reduce((acc, m) => acc + (Number(m.iGstAmount) || 0), 0); }
  getTotalNetAmount(): number { return this.materials.reduce((acc, m) => acc + (Number(m.netAmt) || 0), 0); }

  onDelete() {
    if (confirm("Are you sure?")) {
      this.service.deletePurchaseBill(this.editId).subscribe(res => {
        this.router.navigate(['/purchase-bill-entry-direct-list']);
      });
    }
  }
}
