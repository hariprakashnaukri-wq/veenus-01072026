import {
  ChangeDetectorRef, Component, Inject,
  OnInit, PLATFORM_ID, ViewChild
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../../../environment/environment';
import {
  DataTableComponent, TableColumn
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import {
  FirstRowField, TableConfig, ViewModalComponent
} from '../../../../shared/form/modal/view-modal/view-modal';
import { WorkorderDirectListService } from './workorder-direct-list.service';

@Component({
  selector: 'app-subcontractor-work-order-direct-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
    ViewModalComponent,
  ],
  templateUrl: './workorder-direct-list.html',
})
export class WorkorderDirectList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Work Order List',
    redirectURL: '/workorder-direct',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // ─── Table columns ─────────────────────────────────────────────────────────
  // ─── Columns (updated) ─────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'workOrderNo', label: 'WORK ORDER NO' },
    { key: 'entryDate', label: 'DATE' },
    { key: 'projectName', label: 'PROJECT NAME' },
    { key: 'siteName', label: 'SITE NAME' },
    { key: 'subContractorName', label: 'SUB CONTRACTOR' },
    // { key: 'workOrderAmount', label: 'WORK ORDER AMT', type: 'currency', align: 'right' },
    { key: 'netAmount', label: 'NET AMOUNT', type: 'currency', align: 'right' },
    { key: 'status', label: 'STATUS' },
  ];


  columnTotals: { [key: string]: number } = {};

  // ─── View modal ────────────────────────────────────────────────────────────
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  detailTableConfig: TableConfig = {
    dataKey: 'workOrderItems',
    showSerialNumber: true,
    showTotal: true,
    columns: [
      { key: 'itemDescription', label: 'Item Description', type: 'text', align: 'left', width: '260px' },
      { key: 'unit', label: 'Unit', type: 'text', align: 'left', width: '80px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '90px', showSum: false },
      { key: 'rate', label: 'Rate', type: 'number', align: 'right', width: '110px', showSum: false },
      { key: 'amount', label: 'Amount', type: 'number', align: 'right', width: '130px', showSum: true },
    ],
  };

  // ─── Filter state ──────────────────────────────────────────────────────────
  fromDate = this.getDateBeforeDays(7);
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  projectDropdownOpen = false;
  projectSearchText = '';
  projects: { value: string; label: string }[] = [];
  private originalProjects: any[] = [];
  attendanceFilter = { projectId: null as number | null, projectName: '' };

  // ─── List data ─────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error = '';

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private service: WorkorderDirectListService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadList();
      this.setupDropdownClickListener();
    }
  }

  // ─── Date helpers ──────────────────────────────────────────────────────────
  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  // ─── Projects ──────────────────────────────────────────────────────────────
  fetchProjects(): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    ).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => console.error('Failed to load projects:', err),
    });
  }

  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const project = this.originalProjects.find((p) => p.projectName.trim() === label.trim());
    if (project) {
      this.attendanceFilter.projectId = project.id;
      this.attendanceFilter.projectName = label;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.attendanceFilter.projectId = null;
    this.attendanceFilter.projectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  private setupDropdownClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  // ─── Search / Load ─────────────────────────────────────────────────────────
  onSearch(): void {
    if (!this.validateDateRange()) return;
    this.loadList();
  }

  validateDateRange(): boolean {
    if (!this.fromDate || !this.toDate) {
      this.showAlert('Both From Date and To Date are required.');
      return false;
    }
    if (new Date(this.toDate) < new Date(this.fromDate)) {
      this.showAlert('To Date cannot be earlier than From Date.');
      return false;
    }
    return true;
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    this.service.getAll(
      this.fromDate,
      this.toDate,
      this.attendanceFilter.projectId ?? undefined
    ).subscribe({
      next: (res) => {
        if (!res?.result?.length) {
          this.loading = false;
          this.listData = [];
          this.cdr.detectChanges();
          return;
        }

        this.listData = res.result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          workOrderNo: item.workOrderNo || '-',
          entryDate: this.formatDate(item.entryDate),
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          subContractorName: item.subContractorName || '-',
          workOrderAmount: item.workOrderAmount ?? 0,
          netAmount: item.netAmount ?? 0,
          workStatus: this.getWorkStatusLabel(item.workStatus),
          active: item.active === 'A' ? 'Active' : 'Inactive',
          verifyStatus: this.getVerifyLabel(item.verifyStatus),
          approveStatus: this.getApproveLabel(item.approveStatus),
          status: this.getCombinedStatus(item.verifyStatus, item.approveStatus),
        }));

        this.columnTotals = {
          workOrderAmount: this.listData.reduce((s, r) => s + (r.workOrderAmount || 0), 0),
          netAmount: this.listData.reduce((s, r) => s + (r.netAmount || 0), 0),
        };

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to load work order list.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Label helpers ─────────────────────────────────────────────────────────
  getCombinedStatus(verifyStatus: string, approveStatus: string): string {
    const v = (verifyStatus || '').trim().toUpperCase();
    const a = (approveStatus || '').trim().toUpperCase();
    if (v === 'Y' && a === 'Y') return 'Approved';
    if (v === 'Y') return 'Pending Approval';
    return 'Pending Verification';
  }

  getWorkStatusLabel(val: string): string {
    const map: Record<string, string> = { C: 'Completed', P: 'Pending', IP: 'In Progress' };
    return map[val] || val || '-';
  }

  // ─── Label helpers (updated) ───────────────────────────────────────────────
  getVerifyLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Verified';
    return val;
  }

  getApproveLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Approved';
    return val;
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  // ─── Edit ──────────────────────────────────────────────────────────────────
  handleEdit(item: any): void {
    if (!item?.id) return;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetlSubcontractWorkOrderById?id=${item.id}&CheckEdit=true`
    ).subscribe({
      next: (res) => {
        if (res?.success === false) {
          this.showAlert(res.message || 'This record cannot be edited.');
        } else {
          this.router.navigate(['/workorder-direct'], {
            queryParams: {
              id: item.id,
              mode: 'edit',
              fromPage: 'workorder-direct-list',
            },
          });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.showAlert(err?.error?.message || 'Failed to check edit permission.');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── View ──────────────────────────────────────────────────────────────────
  handleView(item: any): void {
    if (!item?.id) return;

    this.router.navigate(['/workorder-direct'], {
      queryParams: { id: item.id, mode: 'view', fromPage: 'workorder-direct-list'  },
      state: { id: item.id, mode: 'view', fromPage: 'workorder-direct-list'  },
    });
  }

  // ─── Print ─────────────────────────────────────────────────────────────────
  handlePrint(item: any): void {
    if (!item?.id) return;
    const baseHref = document.querySelector('base')?.getAttribute('href') || '/';
    const urlTree = this.router.createUrlTree(['/workorder-direct-print'], { queryParams: { id: item.id } });
    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
    window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
  }

  // ─── Delete ────────────────────────────────────────────────────────────────
  onDeleteConfirm(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.service.delete(item.id).subscribe({
      next: (res) => {
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
          this.dataTable.deleteSuccessMessage = res.message;
        }
        this.cdr.detectChanges();
        setTimeout(() => this.loadList(), 1500);
      },
      error: (err) => {
        const msg = err?.error?.message || `Failed to delete (Error ${err.status})`;
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = msg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
