import {
  ChangeDetectorRef,
  Component,
  Inject,
  NgZone,
  OnInit,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';

@Component({
  selector: 'app-office-voucher-list',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
  ],
  templateUrl: './office-voucher-list.html',
})
export class OfficeVoucherList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal = false;
  alertModalMessage = '';
  alertModalType: 'error' | 'warning' | 'info' = 'error';

  // ─── Approval Flow ─────────────────────────────────────
  isSupplierApprovalEnabled = true;
  isSubcontractorApprovalEnabled = true;
  isOfficeVoucherVerificationEnabled = true;
  isOfficeVoucherApprovalEnabled = true;
  officeVoucherConfigLoaded = false;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Office Voucher List',
    redirectURL: '/office-voucher',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // columns: TableColumn[] = [
  //   { key: 'sno', label: 'S.No' },
  //   { key: 'vocNo', label: 'Voucher No' },
  //   { key: 'vocDate', label: 'Voucher Date' },
  //   { key: 'accountType', label: 'Account Type' },
  //   { key: 'accountName', label: 'Account Name' },
  //   { key: 'payFor', label: 'Payment For' },
  //   { key: 'paymentMode', label: 'Payment Mode' },
  //   { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
  //   { key: 'createdName', label: 'Prepared By' },
  //   { key: 'status', label: 'Status' },
  // ];

  private baseColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'vocNo', label: 'Voucher No' },
    { key: 'vocDate', label: 'Voucher Date' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payFor', label: 'Payment For' },
    { key: 'paymentMode', label: 'Payment Mode' },
    { key: 'vocAmt', label: 'Voucher Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  private statusColumn: TableColumn = { key: 'status', label: 'Status' };
  columns: TableColumn[] = [...this.baseColumns, this.statusColumn];

  private updateColumnsForWorkflow(): void {
    this.columns = this.isOfficeVoucherWorkflowDisabled()
      ? [...this.baseColumns]
      : [...this.baseColumns, this.statusColumn];
  }

  private isOfficeVoucherWorkflowDisabled(): boolean {
    return !this.isOfficeVoucherVerificationEnabled && !this.isOfficeVoucherApprovalEnabled;
  }

  customActions: ActionButton[] = [
    {
      type: 'print',
      label: 'Print',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 9V2H18V9"/>
        <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
        <rect x="6" y="14" width="12" height="8"/>
      </svg>`,
      colorClass: 'text-gray-600 hover:bg-gray-50',
      tooltip: 'Print Voucher',
    },
  ];

  columnTotals: { [key: string]: number } = {};

  // ─── Filter state ─────────────────────────────────────────────────────────
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getFutureDate(365);

  originalProjects: any[] = [];
  projects: { value: string; label: string }[] = [];
  projectDropdownOpen = false;
  projectSearchText = '';
  projectsLoading = false;
  selectedProjectId = 0;
  selectedProjectName = '';

  listData: any[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object,
    private approvalService: ApprovalWorkflowService,
    @Inject(DOCUMENT) private document: Document,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadApprovalConfigs();
      this.fetchProjects();
      this.loadList();
      this.setupDropdownClickListener();
    }
  }


  private isStatusRestricted(status: string): boolean {
    const s = (status || '').trim().toLowerCase();
    console.log("statusvalue :", s);
    if (this.isOfficeVoucherVerificationEnabled) {
      return s === 'approved' || s === 'verified';
    }
    return s === 'approved';
  }

  private getRestrictedMessage(action: 'edited' | 'deleted'): string {
    return this.isOfficeVoucherVerificationEnabled
      ? `Verified/Approved vouchers cannot be ${action}.`
      : `Approved vouchers cannot be ${action}.`;
  }

  // ─── Load Approval Configurations ───────────────────────
  private loadApprovalConfigs(): void {
    this.approvalService.getAllApprovalConfigs().subscribe({
      next: (configs) => {
        const supplierConfig = this.approvalService.getConfigFromList(configs, 'SupplierRequisition');
        const subcontractConfig = this.approvalService.getConfigFromList(configs, 'SubcontractRequisition');
        const officeVoucherConfig = this.approvalService.getConfigFromList(configs, 'Office Voucher');

        this.isSupplierApprovalEnabled = supplierConfig?.isApproval || false;
        this.isSubcontractorApprovalEnabled = subcontractConfig?.isApproval || false;
        this.isOfficeVoucherVerificationEnabled = officeVoucherConfig?.isVerification || false;
        this.isOfficeVoucherApprovalEnabled = officeVoucherConfig?.isApproval || false;

        this.officeVoucherConfigLoaded = true;
        this.updateColumnsForWorkflow();
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSupplierApprovalEnabled = false;
        this.isSubcontractorApprovalEnabled = false;
        this.isOfficeVoucherVerificationEnabled = false;
        this.isOfficeVoucherApprovalEnabled = false;
        this.officeVoucherConfigLoaded = true;
        this.updateColumnsForWorkflow();
        this.cdr.detectChanges();
      }
    });
  }

  // ─── Date Helpers ─────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getFutureDate(daysAhead: number): string {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  // ─── Project Dropdown ─────────────────────────────────────────────────────
  fetchProjects(): void {
    this.projectsLoading = true;
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: String(p.id),
            label: p.projectName,
          }));
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  toggleProjectDropdown(event?: Event): void {
    event?.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectId: string, projectName: string): void {
    this.selectedProjectId = Number(projectId);
    this.selectedProjectName = projectName;
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProjectSelection(): void {
    this.selectedProjectId = 0;
    this.selectedProjectName = '';
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  // ─── Load List ────────────────────────────────────────────────────────────
  onSearch(): void {
    if (!this.validateDateRange()) return;
    this.loadList();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required.', 'error');
      return false;
    }
    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date.', 'error');
      return false;
    }
    return true;
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    let url = `${environment.apiBaseUrl}/api/OfficeVoucher/GetAllOfficeVoucher?fromDate=${this.fromDate}&toDate=${this.toDate}`;
    if (this.selectedProjectId) url += `&projectId=${this.selectedProjectId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.loading = false;
        const result = res?.value?.result ?? res?.result ?? [];
        if (!result.length) {
          this.listData = [];
          this.cdr.detectChanges();
          return;
        }
        this.listData = result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          vocNo: item.vocNo?.trim() || '-',
          vocDate: this.formatDate(item.vocDate),
          accTypeId: item.accTypeId || 0,
          accountType: item.accountType || '-',
          accountName: item.accountName || '-',
          payForType: item.payForType || '',
          payFor: item.payFor?.trim() || '-',
          paymentMode: item.paymentMode || '-',
          vocAmt: item.vocAmt ?? 0,
          createdName: item.createdName?.trim() || '-',
          status: item.status || '-',
          subcontId: item.subcontId || 0,
          companyId: item.companyId || 0,
          workid: item.workid || 0,
          billType: item.billType || '',
          spType: item.spType || 1,
          isApproved: (item.status || '').trim().toLowerCase() === 'approved', // ← ADD
        }));

        this.columnTotals = {
          vocAmt: this.listData.reduce((sum, r) => sum + (r.vocAmt || 0), 0),
        };

        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.error = 'Failed to load records. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }


  private getTypeForNavigation(item: any): string {
    const accTypeId = item.accTypeId || 0;
    const payForType = (item.payForType || item.payFor || '').toUpperCase().trim();
    const accType = (item.accountType || '').toUpperCase().trim();

    // ── Advance — Supplier or SubContractor (always 'ADV', checked FIRST) ──
    if ((accTypeId === 4 || accTypeId === 5) && (payForType === 'A' || payForType === 'AD')) {
      return 'ADV';
    }

    // Supplier payment
    if (accTypeId === 4 && payForType === 'P') return 'SUPP';

    // Subcontractor payment / NMR payment
    if (accTypeId === 5 && (payForType === 'P' || payForType === 'NP')) return 'SUBCON';

    if (accTypeId === 3 && payForType === 'SU') return 'ADV';

    // Fallback by string (handles accTypeId=0 cases)
    if (accType.includes('SUPPLIER') || accType.includes('SUPP')) return 'SUPP';
    if (accType.includes('SUB')) return 'SUBCON';
    if (accType.includes('ADVANCE') || accType.includes('ADV')) return 'ADV';

    return 'OFF';
  }

  // handleEdit(item: any): void {
  //   if (!item?.id) {
  //     this.showAlert('Invalid record selected.', 'error');
  //     return;
  //   }

  //   if (['approved', 'verified'].includes((item.status || '').trim().toLowerCase())) {
  //     this.showAlert('Verified/Approved vouchers cannot be edited.', 'error');
  //     return;
  //   }

  //   console.log("item :",item);

  //   this.router.navigate(['/office-voucher'], {
  //     queryParams: {
  //       id: item.id,
  //       mode: 'edit',
  //       from: 'office-voucher-list',
  //       type: this.getTypeForNavigation(item),
  //       subcontId: item.subcontId || 0,
  //       payForType: item.payForType || '',
  //       companyId: item.companyId || 0,
  //       workId: item.workid || 0,
  //       // billType: item.billType || 'W',
  //       spType: item.spType || 1,
  //     }
  //   });
  // }

  private getSpType(type: string, item: any): number {
    if (type === 'SUPP') {
      return this.isSupplierApprovalEnabled ? 1 : 0;
    }
    if (type === 'SUBCON') {
      return this.isSubcontractorApprovalEnabled ? 1 : 0;
    }

    return 1;
  }

  handleEdit(item: any): void {
    if (!item?.id) {
      this.showAlert('Invalid record selected.', 'error');
      return;
    }

    if (this.isOfficeVoucherWorkflowDisabled()) {
      this.showAlert('Office Voucher edit is currently disabled.', 'error');
      return;
    }

    if (this.isStatusRestricted(item.status)) {
      this.showAlert(this.getRestrictedMessage('edited'), 'error');
      return;
    }

    const type = this.getTypeForNavigation(item);
    const spType = this.getSpType(type, item);

    this.router.navigate(['/office-voucher'], {
      queryParams: {
        id: item.id,
        mode: 'edit',
        from: 'office-voucher-list',
        type: type,
        subcontId: item.subcontId || 0,
        payForType: item.payForType || '',
        companyId: item.companyId || 0,
        workId: item.workid || 0,
        spType: spType,
      }
    });
  }

  handleView(item: any): void {
    if (!item?.id) return;

    const type = this.getTypeForNavigation(item);
    const spType = this.getSpType(type, item);

    this.router.navigate(['/office-voucher'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        from: 'office-voucher-list',
        type: type,
        subcontId: item.subcontId || 0,
        payForType: item.payForType || '',
        companyId: item.companyId || 0,
        workId: item.workid || 0,
        billType: item.billType || 'W',
        spType: spType,
      }
    });
  }

  // handleView(item: any): void {
  //   if (!item?.id) return;

  //   this.router.navigate(['/office-voucher'], {
  //     queryParams: {
  //       id: item.id,
  //       mode: 'view',
  //       from: 'office-voucher-list',
  //       type: this.getTypeForNavigation(item),
  //       subcontId: item.subcontId || 0,
  //       payForType: item.payForType || '',
  //       companyId: item.companyId || 0,
  //       workId: item.workid || 0,
  //       billType: item.billType || 'W',
  //       spType: item.spType || 1,
  //     }
  //   });
  // }

  handleDelete(item: any): void {


    if (this.isOfficeVoucherWorkflowDisabled()) {
      this.showAlert('Office Voucher delete is currently disabled.', 'error');
      if (this.dataTable) {
        this.dataTable.deleteStatus = 'idle';
        this.dataTable.deleteModalOpen = false;
        this.dataTable.deleteErrorMessage = '';
      }
      this.cdr.detectChanges();
      return;
    }

    if (this.isStatusRestricted(item.status)) {
      this.showAlert(this.getRestrictedMessage('deleted'), 'error');
      if (this.dataTable) {
        this.dataTable.deleteStatus = 'idle';
        this.dataTable.deleteModalOpen = false;
        this.dataTable.deleteErrorMessage = '';
      }
      this.cdr.detectChanges();
      return;
    }

    if (!item.id) return;

    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.http
      .delete<any>(
        `${environment.apiBaseUrl}/api/OfficeVoucher/DeleteOfficeVoucher?id=${item.id}&isList=true`
      )
      .subscribe({
        next: (response) => {
          const success = response?.value?.success ?? response?.success;
          if (success) {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'success';
              this.dataTable.deleteSuccessMessage =
                response?.value?.message || response?.message || 'Deleted successfully.';
              this.dataTable.deleteErrorMessage = '';
            }
            this.cdr.detectChanges();
            // ← Close modal after showing success, then reload
            setTimeout(() => {
              if (this.dataTable) this.dataTable.closeDeleteModal(); // ← ADD
              this.loadList();
            }, 1500);
          } else {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'error';
              this.dataTable.deleteErrorMessage =
                response?.value?.message || response?.message || 'Delete failed. Please try again.';
            }
            this.cdr.detectChanges();
          }
        },
        error: (err) => {
          const msg =
            err?.error?.value?.message ||
            err?.error?.message ||
            `Failed to delete record (Error ${err.status})`;
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = msg;
          }
          this.cdr.detectChanges();
        },
      });
  }

  handlePrint(item: any): void {
    if (!item?.id) return;

    const status = (item?.status || '').trim().toLowerCase();
    if (!status.includes('approved')) {
      this.showAlert('Office Voucher cannot be printed.');
      return;
    }

    const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';
    const urlTree = this.router.createUrlTree(['/office-voucher-print'], { queryParams: { id: item.id } });
    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
    window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'print') this.handlePrint(event.row);
  }

  // ─── Alert ────────────────────────────────────────────────────────────────
  showAlert(message: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.alertModalMessage = message;
    this.alertModalType = type;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
