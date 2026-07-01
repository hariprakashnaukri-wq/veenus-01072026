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
import { CommonModule, isPlatformBrowser } from '@angular/common';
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
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';

@Component({
  selector: 'app-subcontractor-work-qty-stage-wise-bill-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
  ],
  templateUrl: './subcontractor-stage-bill-generation-list.html',
})
export class SubcontractorStageBillGenerationList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  alertModalType: 'error' | 'warning' | 'info' = 'error';

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Work Qty Stage Wise Bill List',
    redirectURL: '/subcontractor-stage-bill-generation',
    rightButtonText: 'Add New',
    isListScreen: true,
    width: 'full',
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'Sno' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'fromWorkDate', label: 'From Date' },
    { key: 'toWorkDate', label: 'To Date' },
    { key: 'netPayAmount', label: 'Net Pay Amount', type: 'currency', align: 'right' },
    { key: 'approveStatus', label: 'Approval Status' },
    { key: 'status', label: 'Status' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'print',
      label: 'Print',
      icon: 'print-button',
      tooltip: 'Print',
      colorClass: 'text-gray-500 hover:text-gray-700',
    },
  ];

  columnTotals: { [key: string]: number } = {};

  // ─── Filter State ──────────────────────────────────────────────────────────
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getFutureDate(365);

  originalProjects: any[] = [];
  projects: { value: string; label: string }[] = [];
  projectDropdownOpen = false;
  projectSearchText = '';
  projectsLoading = false;
  selectedProjectId: number = 0;
  selectedProjectName = '';

  originalSubContractors: any[] = [];
  subContractors: { value: string; label: string }[] = [];
  subContractorDropdownOpen = false;
  subContractorSearchText = '';
  subContractorsLoading = false;
  selectedSubContractorId: number = 0;
  selectedSubContractorName = '';

  // ─── Table Data ────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.fetchSubContractors();
      this.loadList();
      this.setupDropdownClickListener();
    }
  }

  // ─── Date Helpers ──────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  getFutureDate(daysAhead: number): string {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  // ─── Filter Dropdowns ─────────────────────────────────────────────────────
  fetchProjects(): void {
    this.projectsLoading = true;
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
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
    this.subContractorDropdownOpen = false;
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

  fetchSubContractors(): void {
    this.subContractorsLoading = true;
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`)
      .subscribe({
        next: (res) => {
          if (res?.result) {
            this.originalSubContractors = res.result;
            this.subContractors = res.result.map((s: any) => ({
              value: String(s.id),
              label: s.subcontractName,
            }));
          }
          this.subContractorsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.subContractorsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  toggleSubContractorDropdown(event?: Event): void {
    event?.stopPropagation();
    this.subContractorDropdownOpen = !this.subContractorDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectSubContractor(id: string, name: string): void {
    this.selectedSubContractorId = Number(id);
    this.selectedSubContractorName = name;
    this.subContractorDropdownOpen = false;
    this.subContractorSearchText = '';
  }

  clearSubContractorSelection(): void {
    this.selectedSubContractorId = 0;
    this.selectedSubContractorName = '';
    this.subContractorDropdownOpen = false;
    this.subContractorSearchText = '';
  }

  // ─── Load List ─────────────────────────────────────────────────────────────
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

    const projectId = this.selectedProjectId || 0;
    const subContractorId = this.selectedSubContractorId || 0;

    const url = `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetAllSubcontractorWorkQtyStageWiseBill?FromDate=${this.fromDate}&ToDate=${this.toDate}&ProjectId=${projectId}&SubContractorId=${subContractorId}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.loading = false;
        if (!res?.result?.length) {
          this.listData = [];
          this.cdr.detectChanges();
          return;
        }
        this.listData = res.result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          workNo: item.workNo?.trim() || '-',
          workDate: this.formatDate(item.workDate),
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          subContractorName: item.subContractorName || '-',
          billNo: item.billNo || '-',
          fromWorkDate: this.formatDate(item.fromWorkDate),
          toWorkDate: this.formatDate(item.toWorkDate),
          netPayAmount: item.netPayAmount ?? 0,
          approveStatus: item.approveStatus === 'Y' ? 'APPROVED' : 'NOT APPROVED',
          status: item.status || '-',
          createdName: item.createdName || '-',
        }));

        this.columnTotals = {
          netPayAmount: this.listData.reduce((sum, r) => sum + (r.netPayAmount || 0), 0),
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

  // ─── Actions ───────────────────────────────────────────────────────────────
  handleEdit(item: any): void {
    if (!item.id) return;
    this.router.navigate(['/subcontractor-stage-bill-generation'], {
      queryParams: { id: item.id, mode: 'edit', from: 'subcontractor-stage-bill-generation-list' },
    });
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-stage-bill-generation'], {
      queryParams: { id: item.id, mode: 'view', from: 'subcontractor-stage-bill-generation-list' },
    });
  }

  handleDelete(item: any): void {
    if (!item.id) return;
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }
    this.http
      .delete<any>(
        `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/DeleteSubcontractorWorkQtyStageWiseBill?id=${item.id}`,
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'success';
              this.dataTable.deleteSuccessMessage = response.message;
              this.dataTable.deleteErrorMessage = '';
            }
            this.cdr.detectChanges();
            setTimeout(() => this.loadList(), 1500);
          }
        },
        error: (err) => {
          const msg = err?.error?.message || `Failed to delete record (Error ${err.status})`;
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = msg;
          }
          this.cdr.detectChanges();
        },
      });
  }

  handlePrint(item: any): void {
    window.print();
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'print') {
      this.handlePrint(event.row);
    }
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────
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

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.subContractorDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
