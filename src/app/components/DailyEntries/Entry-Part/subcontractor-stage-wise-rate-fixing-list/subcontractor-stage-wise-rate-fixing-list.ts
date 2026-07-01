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
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';

@Component({
  selector: 'app-subcontractor-stage-wise-rate-fixing-list',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
    FormInputComponent,
  ],
  templateUrl: './subcontractor-stage-wise-rate-fixing-list.html',
})
export class SubcontractorStageWiseRateFixingList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  alertModalType: 'error' | 'warning' | 'info' = 'error';

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Stage Wise Rate Fixing List',
    redirectURL: '/subcontractor-stage-wise-rate-fixing',
    rightButtonText: 'Add New',
    isListScreen: true,
    width: 'full',
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'Sno' },
    { key: 'entryNo', label: 'Entry No' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'entryDate', label: 'Entry Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'mainCategoryName', label: 'Work Category' },
    { key: 'netAmount', label: 'NetAmount', type: 'currency', align: 'right' },
    { key: 'approveStatus', label: 'Approval Status' },
    { key: 'activeStatus', label: 'Active Status' },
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
    {
      type: 'saveas',
      label: 'Save As',
      icon: 'save',
      tooltip: 'Save As',
      colorClass: 'text-blue-500 hover:text-blue-700',
    },
    {
      type: 'inactive',
      label: 'Toggle Active',
      icon: 'toggle_off',
      tooltip: 'Toggle Active/Inactive',
      colorClass: 'text-orange-500 hover:text-orange-700',
      show: (row: any) => true,
    },
    {
      type: 'saveasnew',
      label: 'Save As New',
      icon: 'add_to_photos',
      tooltip: 'Save As New',
      colorClass: 'text-green-500 hover:text-green-700',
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

  // ─── SaveAs Modal ──────────────────────────────────────────────────────────
  saveAsModalOpen = false;
  saveAsMode: 'saveas' | 'saveasnew' = 'saveas';
  saveAsRow: any = null;
  saveAsLoading = false;

  // Modal dropdown data
  modalProjectOptions: { value: any; label: string }[] = [];
  modalSiteOptions: { value: any; label: string }[] = [];
  modalSubContractorOptions: { value: any; label: string }[] = [];

  // Modal selected values
  modalSelectedProjectId: number | null = null;
  modalSelectedSiteId: number | null = null;
  modalSelectedSubContractorId: number | null = null;

  // Modal loading states
  modalProjectsLoading = false;
  modalSitesLoading = false;
  modalSubContractorsLoading = false;

  // Modal validation
  modalValidationErrors: { [key: string]: string } = {};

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
    const subcontractId = this.selectedSubContractorId || 0;

    const url = `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetAllSubcontractorStageWiseRateFixing?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${projectId}&subcontractId=${subcontractId}`;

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
          entryNo: item.entryNo || '-',
          entryDate: this.formatDate(item.entryDate),
          projectName: item.projectName || '-',
          siteName: item.siteName || '-',
          subContractorName: item.subContractorName || '-',
          mainCategoryName: item.mainCategoryName || '-',
          netAmount: item.netAmount ?? 0,
          approveStatus: item.approveStatus === 'Y' ? 'APPROVED' : item.status || 'NOT APPROVED',
          activeStatus: item.activeStatus || '-',
          createdName: item.createdName || '-',
          _active: item.active,
          _activeStatus: item.activeStatus,
          _projectId: item.projectId,
          _siteId: item.siteId,
        }));

        this.columnTotals = {
          netAmount: this.listData.reduce((sum, r) => sum + (r.netAmount || 0), 0),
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

  // ─── SaveAs Modal ──────────────────────────────────────────────────────────
  openSaveAsModal(row: any, mode: 'saveas' | 'saveasnew'): void {
    this.saveAsRow = row;
    this.saveAsMode = mode;
    this.saveAsModalOpen = true;
    this.saveAsLoading = false;
    this.modalValidationErrors = {};
    this.modalSelectedProjectId = null;
    this.modalSelectedSiteId = null;
    this.modalSelectedSubContractorId = null;
    this.modalSiteOptions = [];
    this.modalSubContractorOptions = [];
    this.modalProjectOptions = [];

    if (mode === 'saveas') {
      this.loadModalProjects();
    } else {
      this.loadModalSubContractors(row._projectId);
    }
    this.cdr.markForCheck();
  }

  closeSaveAsModal(): void {
    this.saveAsModalOpen = false;
    this.saveAsRow = null;
    this.saveAsLoading = false;
    this.modalValidationErrors = {};
    this.modalSelectedProjectId = null;
    this.modalSelectedSiteId = null;
    this.modalSelectedSubContractorId = null;
    this.modalProjectOptions = [];
    this.modalSiteOptions = [];
    this.modalSubContractorOptions = [];
    this.cdr.markForCheck();
  }
  loadModalProjects(): void {
    this.modalProjectsLoading = true;
    this.cdr.markForCheck();
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`)
      .subscribe({
        next: (res) => {
          this.modalProjectOptions = (res?.result || []).map((p: any) => ({
            value: p.id,
            label: p.projectName,
          }));
          this.modalProjectsLoading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.modalProjectsLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  onModalProjectChange(projectId: any): void {
    this.modalSelectedProjectId = projectId;
    this.modalSelectedSiteId = null;
    this.modalSelectedSubContractorId = null;
    this.modalSiteOptions = [];
    this.modalSubContractorOptions = [];
    delete this.modalValidationErrors['project'];

    if (projectId) {
      this.loadModalSites(projectId);
      this.loadModalSubContractors(projectId);
    }
    this.cdr.markForCheck();
  }

  loadModalSites(projectId: number): void {
    this.modalSitesLoading = true;
    this.cdr.markForCheck();
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?projectId=${projectId}`)
      .subscribe({
        next: (res) => {
          this.modalSiteOptions = (res?.result || []).map((s: any) => ({
            value: s.id,
            label: s.siteName,
          }));
          this.modalSitesLoading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.modalSitesLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  loadModalSubContractors(projectId: number): void {
    this.modalSubContractorsLoading = true;
    this.cdr.markForCheck();
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`)
      .subscribe({
        next: (res) => {
          this.modalSubContractorOptions = (res?.result || []).map((s: any) => ({
            value: s.id,
            label: s.subcontractorName,
          }));
          this.modalSubContractorsLoading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.modalSubContractorsLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  onModalSiteChange(siteId: any): void {
    this.modalSelectedSiteId = siteId;
    delete this.modalValidationErrors['site'];
    this.cdr.markForCheck();
  }

  loadModalSubContractorsForNew(projectId: number, siteId: number): void {
    this.modalSubContractorsLoading = true;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`,
      )
      .subscribe({
        next: (res) => {
          this.modalSubContractorOptions = (res?.result || []).map((s: any) => ({
            value: s.id,
            label: s.subcontractorName,
          }));
          this.modalSubContractorsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.modalSubContractorsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onModalSubContractorChange(id: any): void {
    this.modalSelectedSubContractorId = id;
    delete this.modalValidationErrors['subcontractor'];
    this.cdr.markForCheck();
  }

  validateSaveAsModal(): boolean {
    this.modalValidationErrors = {};

    if (this.saveAsMode === 'saveas') {
      if (!this.modalSelectedProjectId) {
        this.modalValidationErrors['project'] = 'Required';
      }
      if (!this.modalSelectedSiteId) {
        this.modalValidationErrors['site'] = 'Required';
      }
      if (!this.modalSelectedSubContractorId) {
        this.modalValidationErrors['subcontractor'] = 'Required';
      }
    } else {
      if (!this.modalSelectedSubContractorId) {
        this.modalValidationErrors['subcontractor'] = 'Required';
      }
    }

    this.cdr.markForCheck();
    return Object.keys(this.modalValidationErrors).length === 0;
  }


  confirmSaveAs(): void {
    if (!this.validateSaveAsModal()) return;

    const id = this.saveAsRow?.id;
    const projectId = this.saveAsMode === 'saveas'
      ? this.modalSelectedProjectId
      : this.saveAsRow._projectId;
    const siteId = this.saveAsMode === 'saveas'
      ? this.modalSelectedSiteId
      : this.saveAsRow._siteId;
    const subcontractorId = this.modalSelectedSubContractorId;

    this.saveAsLoading = true;
    this.cdr.markForCheck();

    this.http
      .post<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/SaveAs?id=${id}&projectId=${projectId}&siteId=${siteId}&subcontractorId=${subcontractorId}`,
        {},
      )
      .subscribe({
        next: (res) => {
          this.saveAsLoading = false;
          this.closeSaveAsModal();
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || 'Saved successfully!',
              ctaText: 'OK',
              onCTA: () => { },
              autoHideDuration: 2500,
            });
          });
          this.loadList();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.saveAsLoading = false;
          this.showAlert(err?.error?.message || 'Failed to save. Please try again.', 'error');
          this.cdr.markForCheck();
        },
      });
  }


  // ─── Actions ───────────────────────────────────────────────────────────────
  handleEdit(item: any): void {
    if (!item.id) return;
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetSubcontractorStageWiseRateFixingById?id=${item.id}&isEdit=true`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success === false) {
            this.showAlert(res.message || 'Cannot edit this record.', 'error');
            return;
          }
          this.router.navigate(['/subcontractor-stage-wise-rate-fixing'], {
            queryParams: { id: item.id, mode: 'edit', from: 'subcontractor-stage-wise-rate-fixing-list' },
          });
        },
        error: (err) => {
          this.showAlert(err?.error?.message);
        },
      });
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-stage-wise-rate-fixing'], {
      queryParams: { id: item.id, mode: 'view', from: 'subcontractor-stage-wise-rate-fixing-list' },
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
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/DeleteSubcontractorStageWiseRateFixingById?id=${item.id}`,
      )
      .subscribe({
        next: () => {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => this.loadList(), 1500);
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

  handleToggleActive(item: any): void {
    const isCurrentlyActive = item._activeStatus?.toLowerCase() === 'active';
    const toInActive = isCurrentlyActive;

    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/UpdateSubcontrStageRateFixActive?id=${item.id}&toInActive=${toInActive}`,
        {}
      )
      .subscribe({
        next: (res) => {
          if (res?.success) {
            const row = this.listData.find(r => r.id === item.id);
            if (row) {
              row._activeStatus = isCurrentlyActive ? 'Inactive' : 'Active';
              row.activeStatus = row._activeStatus;
            }
            this.ngZone.run(() => {
              this.successModalService.show({
                message: res.message || (toInActive ? 'Marked as Inactive.' : 'Marked as Active.'),
                ctaText: 'OK',
                onCTA: () => { },
                autoHideDuration: 2500,
              });
            });
            this.loadList();
          } else {
            this.showAlert(res?.message || 'Failed to update status.', 'error');
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.showAlert(err?.error?.message || 'Failed to update status.', 'error');
          this.cdr.markForCheck();
        },
      });
  }

  handlePrint(item: any): void {
    window.print();
  }

  onCustomAction(event: { action: string; row: any }): void {
    switch (event.action) {
      case 'print':
        this.handlePrint(event.row);
        break;
      case 'saveas':
        this.openSaveAsModal(event.row, 'saveas');
        break;
      case 'inactive':
        this.handleToggleActive(event.row);
        break;
      case 'saveasnew':
        this.openSaveAsModal(event.row, 'saveasnew');
        break;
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
