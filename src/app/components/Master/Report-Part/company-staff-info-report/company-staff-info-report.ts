import { ChangeDetectorRef, Component, NgZone, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { ExportModalComponent, ExportType } from '../../../../shared/form/modal/export-modal/export-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { CompanyStaffInfoService } from './companystaffinfoservice';
import { generateCompanyStaffInfoPDFReport } from './companystaffinfopdfservice';
import { generateCompanyStaffInfoExcelReport } from './companystaffinfoexcelservice';
import { printCompanyStaffInfoTable } from './companystaffinfoprintservice';
import { StatusToggleComponent } from '../../../../shared/form/status-toggle/status-toggle';
import { SelectOption, FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-company-staff-info-report',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ExportModalComponent,
    AlertModalComponent,
    SmartContainerComponent,
    StatusToggleComponent,
    FormInputComponent
],
  templateUrl: './company-staff-info-report.html',
})
export class CompanyStaffInfoReport implements OnInit, OnDestroy {

  // Replace old filter state with:
  filterDesignationId: number | null = null;
  filterCompanyId: number | null = null;
  filterDepartmentId: number | null = null;
  filterActive: boolean = true;

  designationSearch: string = '';
  companySearch: string = '';
  departmentSearch: string = '';

  designationDropdownOpen: boolean = false;
  companyDropdownOpen: boolean = false;
  departmentDropdownOpen: boolean = false;

  // Dropdown data
  designationOptions: { id: number; designationName: string }[] = [];
  companyOptions: { id: number; companyName: string }[] = [];
  departmentOptions: { id: number; departmentName: string }[] = [];

  companyStaffInfoData: any[] = [];
  loading: boolean = false;

  // Filter State
  filterDesignation: string = '';
  filterCity: string = '';
  citySearch: string = '';
  cityDropdownOpen: boolean = false;

  // Search & Pagination
  searchTerm: string = '';
  entriesPerPage: number = 10;
  currentPage: number = 1;

  // Export & Alert
  exportModalOpen: boolean = false;
  currentExportType: ExportType = 'pdf';
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  pdfGenerating: boolean = false;

  exportButtons = [
    { icon: 'pdf', label: 'PDF', action: 'pdf', textColor: 'text-[#D14747]' },
    { icon: 'excel', label: 'Excel', action: 'excel', textColor: 'text-[#007B3E]' },
    { icon: 'print', label: 'Print', action: 'print', textColor: 'text-[#585858]' },
  ];

  icons: { [key: string]: string } = {
    pdf: `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11.5756 20.5557C11.3179 20.5557 11.1443 20.5809 11.0547 20.6061V22.2555C11.1611 22.2808 11.2941 22.2878 11.4776 22.2878C12.1483 22.2878 12.5613 21.9489 12.5613 21.3762C12.5613 20.8637 12.2057 20.5557 11.5756 20.5557ZM16.4582 20.5725C16.1781 20.5725 15.9961 20.5977 15.8883 20.6229V24.2775C15.9961 24.3027 16.1697 24.3027 16.3266 24.3027C17.4706 24.3111 18.2155 23.681 18.2155 22.348C18.2239 21.1858 17.5448 20.5725 16.4582 20.5725Z" fill="#D14747"/><path d="M19.6034 2.80029H8.40154C7.65881 2.80029 6.9465 3.09534 6.42131 3.62053C5.89612 4.14572 5.60107 4.85803 5.60107 5.60076V28.0045C5.60107 28.7472 5.89612 29.4595 6.42131 29.9847C6.9465 30.5099 7.65881 30.805 8.40154 30.805H25.2043C25.9471 30.805 26.6594 30.5099 27.1846 29.9847C27.7098 29.4595 28.0048 28.7472 28.0048 28.0045V11.2017L19.6034 2.80029ZM13.2996 22.6696C12.8669 23.0757 12.2284 23.2577 11.4849 23.2577C11.3407 23.2604 11.1965 23.252 11.0536 23.2325V25.2292H9.80177V19.7179C10.3667 19.6339 10.9375 19.5955 11.5087 19.6031C12.2886 19.6031 12.8431 19.7515 13.2169 20.0498C13.5726 20.3326 13.8134 20.7961 13.8134 21.3422C13.812 21.8911 13.63 22.3546 13.2996 22.6696ZM18.6302 24.5669C18.0421 25.0556 17.1474 25.288 16.0538 25.288C15.3985 25.288 14.935 25.246 14.62 25.204V19.7193C15.1851 19.6371 15.7558 19.5983 16.3269 19.6031C17.3868 19.6031 18.0758 19.7935 18.6134 20.1996C19.1945 20.6309 19.5586 21.3184 19.5586 22.3055C19.5586 23.3739 19.1679 24.1118 18.6302 24.5669ZM23.8041 20.6813H21.659V21.9569H23.6641V22.9847H21.659V25.2306H20.3903V19.6451H23.8041V20.6813ZM19.6034 12.6019H18.2032V5.60076L25.2043 12.6019H19.6034Z" fill="#D14747"/></svg>`,
    excel: `<svg width="28" height="33" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M29.769 17.5606H24.4244V14.8883H29.769V17.5606ZM29.769 19.0875H24.4244V21.7598H29.769V19.0875ZM29.769 6.48975H24.4244V9.16199H29.769V6.48975ZM29.769 10.689H24.4244V13.3612H29.769V10.689ZM29.769 23.2868H24.4244V25.9591H29.769V23.2868ZM33.4605 28.555C33.3078 29.349 32.3534 29.3681 31.7159 29.3949H19.8434V32.8306H17.4727L0 29.7765V3.05785L17.5759 0H19.8434V3.04255H31.3074C31.9526 3.06927 32.6627 3.02345 33.2238 3.409C33.617 3.97399 33.5789 4.69172 33.6056 5.34067L33.5903 25.2146C33.5713 26.3255 33.6934 27.4594 33.4605 28.555ZM13.9988 22.5653C12.9452 20.4275 11.8725 18.3049 10.8226 16.1671C11.861 14.0866 12.8841 11.9984 13.9034 9.91024C13.0368 9.95225 12.1702 10.0057 11.3075 10.0668C10.6623 11.6357 9.91024 13.1628 9.40635 14.7852C8.93679 13.2544 8.31456 11.7808 7.74576 10.2882C6.90588 10.334 6.06601 10.3836 5.2262 10.4332C6.11182 12.3879 7.05481 14.3156 7.91372 16.2817C6.90208 18.1904 5.95535 20.1259 4.97422 22.0461C5.81022 22.0805 6.64629 22.1149 7.4823 22.1263C8.07788 20.6069 8.81845 19.1448 9.33763 17.5949C9.80338 19.2594 10.5936 20.7978 11.2426 22.3897C12.1626 22.4546 13.0787 22.5119 13.9988 22.5653ZM31.7849 4.85562H19.8434V6.48975H22.8975V9.16199H19.8434V10.689H22.8975V13.3612H19.8434V14.8883H22.8975V17.5606H19.8434V19.0875H22.8975V21.7598H19.8434V23.2868H22.8975V25.9591H19.8434V27.7245H31.7849V4.85562Z" fill="#007B3E"/></svg>`,
    print: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11.2017 29.4049C10.4316 29.4049 9.77252 29.1309 9.22456 28.5829C8.67661 28.035 8.40216 27.3755 8.40123 26.6044V23.804H5.60076C4.83063 23.804 4.17159 23.53 3.62363 22.982C3.07567 22.4341 2.80123 21.7745 2.80029 21.0035V15.4026C2.80029 14.2124 3.20869 13.2149 4.0255 12.4103C4.8423 11.6056 5.83413 11.2028 7.00099 11.2019H26.6043C27.7945 11.2019 28.7924 11.6047 29.598 12.4103C30.4036 13.2159 30.8059 14.2133 30.805 15.4026V21.0035C30.805 21.7736 30.531 22.4331 29.983 22.982C29.4351 23.5309 28.7756 23.8049 28.0045 23.804H25.204V26.6044C25.204 27.3745 24.93 28.0341 24.3821 28.5829C23.8341 29.1318 23.1746 29.4058 22.4036 29.4049H11.2017ZM25.204 9.80162H8.40123V7.00115C8.40123 6.23102 8.67567 5.57198 9.22456 5.02402C9.77345 4.47606 10.4325 4.20162 11.2017 4.20068H22.4036C23.1737 4.20068 23.8332 4.47513 24.3821 5.02402C24.931 5.57291 25.205 6.23196 25.204 7.00115V9.80162ZM25.204 17.5029C25.6008 17.5029 25.9335 17.3685 26.2024 17.0996C26.4712 16.8308 26.6052 16.4985 26.6043 16.1027C26.6033 15.7069 26.4689 15.3745 26.201 15.1057C25.9331 14.8369 25.6008 14.7024 25.204 14.7024C24.8073 14.7024 24.475 14.8369 24.2071 15.1057C23.9391 15.3745 23.8047 15.7069 23.8038 16.1027C23.8029 16.4985 23.9373 16.8313 24.2071 17.101C24.4768 17.3708 24.8092 17.5048 25.204 17.5029ZM11.2017 26.6044H22.4036V21.0035H11.2017V26.6044Z" fill="#585858"/></svg>`,
  };

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Master',
    breadcrumbSuffix: 'Company Staff Info Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
    width: 'full',
  };

  columns: any[] = [
    { key: 'sno', label: 'S.No', selected: true },
    { key: 'employeeName', label: 'Employee Name', selected: true },
    { key: 'designation', label: 'Designation', selected: true },
    { key: 'basicSalary', label: 'Basic Salary', selected: true },
    { key: 'dob', label: 'DOB', selected: true },
    { key: 'doj', label: 'DOJ', selected: true },
    { key: 'address', label: 'Address', selected: true },
    { key: 'city', label: 'City', selected: true },
    { key: 'contactNo', label: 'Contact No', selected: true },
    { key: 'panNo', label: 'Pan No', selected: true },
    { key: 'aadharNo', label: 'Aadhar No', selected: true },
    { key: 'bankName', label: 'Bank Name', selected: true },
    { key: 'accNAme', label: 'Acc Name', selected: true },
    { key: 'accNo', label: 'Acc No', selected: true },
    { key: 'branch', label: 'Branch', selected: true },
    { key: 'ifsc', label: 'IFSC', selected: true },
  ];

  constructor(
    private companyStaffInfoService: CompanyStaffInfoService,
    private cdr: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
    private ngZone: NgZone
  ) { }

  // ────────────────────────────────────────────────
  // Lifecycle
  // ────────────────────────────────────────────────

  private closeDropdowns = () => {
    this.designationDropdownOpen = false;
    this.companyDropdownOpen = false;
    this.departmentDropdownOpen = false;
    this.cdr.detectChanges();
  };

  ngOnInit(): void {
    this.loadDropdowns();          // ← add this
    this.loadCompanyStaffInfo();
    document.addEventListener('click', this.closeDropdowns);
  }



  ngOnDestroy(): void {
    document.removeEventListener('click', this.closeDropdowns);
  }

// ────────────────────────────────────────────────
// Select Options for app-form-input (FIXED)
// ────────────────────────────────────────────────

get designationSelectOptions(): SelectOption[] {
  return [

    ...this.designationOptions.map(d => ({
      value: d.id,
      label: d.designationName
    }))
  ];
}

get companySelectOptions(): SelectOption[] {
  return [

    ...this.companyOptions.map(c => ({
      value: c.id,
      label: c.companyName
    }))
  ];
}

get departmentSelectOptions(): SelectOption[] {
  return [

    ...this.departmentOptions.map(d => ({
      value: d.id,
      label: d.departmentName
    }))
  ];
}

onDesignationChange(value: any): void {
  this.filterDesignationId = (value === null || value === '' || value === 0) ? null : Number(value);
}

onCompanyChange(value: any): void {
  this.filterCompanyId = (value === null || value === '' || value === 0) ? null : Number(value);
}

onDepartmentChange(value: any): void {
  this.filterDepartmentId = (value === null || value === '' || value === 0) ? null : Number(value);
}
// ────────────────────────────────────────────────
// Load Data with Proper Params (Fixed)
// ────────────────────────────────────────────────
loadCompanyStaffInfo(): void {
  this.loading = true;
  this.cdr.detectChanges();

  const queryParams: string[] = [];

  // Only add parameter if a specific value is selected
  if (this.filterDesignationId !== null && this.filterDesignationId !== undefined) {
    queryParams.push(`DesignationId=${this.filterDesignationId}`);
  }
  if (this.filterCompanyId !== null && this.filterCompanyId !== undefined) {
    queryParams.push(`CompanyId=${this.filterCompanyId}`);
  }
  if (this.filterDepartmentId !== null && this.filterDepartmentId !== undefined) {
    queryParams.push(`DepartmentId=${this.filterDepartmentId}`);
  }

  queryParams.push(`Status=${this.filterActive ? 'Y' : 'N'}`);

  this.companyStaffInfoService.getCompanyStaffInfoReport(queryParams)
    .subscribe({
      next: (response: any) => {
        this.companyStaffInfoData = Array.isArray(response.result) ? response.result : [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching company staff info report:', err);
        this.companyStaffInfoData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
}

  // ────────────────────────────────────────────────
  // Filter — dropdown options
  // ────────────────────────────────────────────────



  // ── Load dropdown data ──────────────────────────────
  loadDropdowns(): void {
    const base = `${environment.apiBaseUrl}/api`;
    // const base = 'http://192.168.0.200:8080/ERPNEW/api';

    fetch(`${base}/GenericMaster/GetDesignation`)
      .then(r => r.json())
      .then(d => { if (d.success) this.designationOptions = d.result; this.cdr.detectChanges(); });

    fetch(`${base}/GenericMaster/GetDrpDownCompany`)
      .then(r => r.json())
      .then(d => { if (d.success) this.companyOptions = d.result; this.cdr.detectChanges(); });

    fetch(`${base}/GenericMaster/GetDepartment`)
      .then(r => r.json())
      .then(d => { if (d.success) this.departmentOptions = d.result; this.cdr.detectChanges(); });
  }

  // ── Filtered options (search) ───────────────────────
  get filteredDesignationOptions() {
    const s = this.designationSearch.toLowerCase().trim();
    return s ? this.designationOptions.filter(d => d.designationName.toLowerCase().includes(s))
      : this.designationOptions;
  }

  get filteredCompanyOptions() {
    const s = this.companySearch.toLowerCase().trim();
    return s ? this.companyOptions.filter(c => c.companyName.toLowerCase().includes(s))
      : this.companyOptions;
  }

  get filteredDepartmentOptions() {
    const s = this.departmentSearch.toLowerCase().trim();
    return s ? this.departmentOptions.filter(d => d.departmentName.toLowerCase().includes(s))
      : this.departmentOptions;
  }



  toggleCompanyDropdown(event: Event): void {
    event.stopPropagation();
    this.companyDropdownOpen = !this.companyDropdownOpen;
    this.designationDropdownOpen = false;
    this.departmentDropdownOpen = false;
  }

  toggleDepartmentDropdown(event: Event): void {
    event.stopPropagation();
    this.departmentDropdownOpen = !this.departmentDropdownOpen;
    this.designationDropdownOpen = false;
    this.companyDropdownOpen = false;
  }




  get cityOptions(): string[] {
    return [...new Set(
      this.companyStaffInfoData.map(s => s.city).filter(Boolean)
    )].sort();
  }

  get filteredCityOptions(): string[] {
    const s = this.citySearch.toLowerCase().trim();
    return s
      ? this.cityOptions.filter(c => c.toLowerCase().includes(s))
      : this.cityOptions;
  }

  // ────────────────────────────────────────────────
  // Filter — dropdown toggles
  // ────────────────────────────────────────────────
  // ── Toggle dropdowns ────────────────────────────────
  toggleDesignationDropdown(event: Event): void {
    event.stopPropagation();
    this.designationDropdownOpen = !this.designationDropdownOpen;
    this.companyDropdownOpen = false;
    this.departmentDropdownOpen = false;
  }

  toggleCityDropdown(event: Event): void {
    event.stopPropagation();
    this.cityDropdownOpen = !this.cityDropdownOpen;
    this.designationDropdownOpen = false;
  }

  // ────────────────────────────────────────────────
  // Filter — select handlers
  // ────────────────────────────────────────────────

  // ── Select handlers ─────────────────────────────────
  selectDesignation(id: number | null): void {
    this.filterDesignationId = id;
    this.designationSearch = '';
    this.designationDropdownOpen = false;
  }

  selectCompany(id: number | null): void {
    this.filterCompanyId = id;
    this.companySearch = '';
    this.companyDropdownOpen = false;
  }

  selectDepartment(id: number | null): void {
    this.filterDepartmentId = id;
    this.departmentSearch = '';
    this.departmentDropdownOpen = false;
  }

  selectCity(value: string): void {
    this.filterCity = value;
    this.citySearch = '';
    this.cityDropdownOpen = false;
  }

  onFilterActiveToggle(): void {
    this.filterActive = !this.filterActive;
  }

  // ────────────────────────────────────────────────
  // Filter — apply / clear
  // ────────────────────────────────────────────────

  applyStaffFilter(): void {
    this.currentPage = 1;
    this.loadCompanyStaffInfo();
  }

clearStaffFilter(): void {
  this.filterDesignationId = null;
  this.filterCompanyId = null;
  this.filterDepartmentId = null;
  this.filterActive = false;
  this.currentPage = 1;
  this.loadCompanyStaffInfo();
}

  // ────────────────────────────────────────────────
  // Search + Pagination
  // ────────────────────────────────────────────────

  get filteredData(): any[] {
    let data = this.companyStaffInfoData;

    if (this.filterDesignation) {
      data = data.filter(s => s.designation === this.filterDesignation);
    }
    if (this.filterCity) {
      data = data.filter(s => s.city === this.filterCity);
    }
    if (this.filterActive) {
      data = data.filter(s => {
        const val = s.isActive ?? s.active ?? s.status;
        if (typeof val === 'boolean') return val;
        if (typeof val === 'number') return val === 1;
        if (typeof val === 'string') return val.toLowerCase() === 'active';
        return true;
      });
    }

    if (!this.searchTerm?.trim()) return data;
    const term = this.searchTerm.toLowerCase().trim();
    return data.filter(staff =>
      (staff.employeeName?.toLowerCase() || '').includes(term) ||
      (staff.designation?.toLowerCase() || '').includes(term) ||
      (staff.address?.toLowerCase() || '').includes(term) ||
      (staff.city?.toLowerCase() || '').includes(term) ||
      (staff.contactNo?.toLowerCase() || '').includes(term) ||
      (staff.panNo?.toLowerCase() || '').includes(term) ||
      (staff.aadharNo?.toLowerCase() || '').includes(term) ||
      (staff.bankName?.toLowerCase() || '').includes(term) ||
      (staff.accNAme?.toLowerCase() || '').includes(term) ||
      (staff.accNo?.toLowerCase() || '').includes(term) ||
      (staff.branch?.toLowerCase() || '').includes(term) ||
      (staff.ifsc?.toLowerCase() || '').includes(term)
    );
  }

  get paginatedData(): any[] {
    const start = (this.currentPage - 1) * this.entriesPerPage;
    return this.filteredData.slice(start, start + this.entriesPerPage);
  }

  onSearch(): void {
    this.currentPage = 1;
    this.cdr.detectChanges();
  }

  onEntriesChange(): void {
    this.currentPage = 1;
    this.cdr.detectChanges();
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredData.length / this.entriesPerPage);
  }

  getPageNumbers(): (number | string)[] {
    const total = this.getTotalPages();
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);

    const pages: (number | string)[] = [1];
    if (this.currentPage > 3) pages.push('...');

    const start = Math.max(2, this.currentPage - 1);
    const end = Math.min(total - 1, this.currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (this.currentPage < total - 2) pages.push('...');
    if (total > 1) pages.push(total);

    return pages;
  }

  goToPage(page: number | string): void {
    if (typeof page !== 'number') return;
    const total = this.getTotalPages();
    if (page >= 1 && page <= total) {
      this.currentPage = page;
      this.cdr.detectChanges();
    }
  }

  getStartIndex(): number {
    return this.filteredData.length === 0
      ? 0
      : (this.currentPage - 1) * this.entriesPerPage + 1;
  }

  getEndIndex(): number {
    return Math.min(this.currentPage * this.entriesPerPage, this.filteredData.length);
  }

  // ────────────────────────────────────────────────
  // Export
  // ────────────────────────────────────────────────

  onExport(action: string): void {
    if (!this.companyStaffInfoData?.length) {
      this.alertModalMessage = 'No records found. Export is not possible.';
      this.showAlertModal = true;
      this.cdr.detectChanges();
      return;
    }
    this.currentExportType = action as ExportType;
    this.exportModalOpen = true;
    this.cdr.detectChanges();
  }

  onExportConfirm(event: { columns: any[]; options: any }): void {
    const { columns, options } = event;
    const selectedKeys = columns.map(col => col.key);

    this.exportModalOpen = false;

    if (this.currentExportType === 'pdf') {
      this.pdfGenerating = true;
      this.cdr.detectChanges();
      generateCompanyStaffInfoPDFReport(this.companyStaffInfoData, selectedKeys, options)
        .then(() => {
          this.pdfGenerating = false;
          this.cdr.detectChanges();
        });
    } else if (this.currentExportType === 'excel') {
      generateCompanyStaffInfoExcelReport(this.companyStaffInfoData, selectedKeys);
    } else if (this.currentExportType === 'print') {
      printCompanyStaffInfoTable(this.companyStaffInfoData, selectedKeys);
    }
  }

  // ────────────────────────────────────────────────
  // Helpers
  // ────────────────────────────────────────────────

  getIcon(name: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.icons[name] || '');
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }
}
