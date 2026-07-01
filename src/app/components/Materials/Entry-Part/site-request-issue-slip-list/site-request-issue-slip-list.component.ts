import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../../environment/environment';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

@Component({
  selector: 'app-site-request-issue-slip-list',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    FilterPipe,
    AlertModalComponent,
    ViewModalComponent,
  ],
  templateUrl: './site-request-issue-slip-list.component.html',
})
export class SiteRequestIssueSlipListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Site Request Issue Slip List',
    redirectURL: '/site-request-issue-slip',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Ord Date' },
    { key: 'reqdueDate', label: 'Req Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Request Type' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '80px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '140px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'estBalQty', label: 'Est Bal Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '80px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '120px' },
    ] as any,
  };

  // ─── Filters ──────────────────────────────────────────────────────────────
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  projectsLoading: boolean = false;
  originalProjects: any[] = [];
  projects: { value: string; label: string }[] = [];
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';

  // ─── Table Data ───────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadList();
      this.setupDropdownClickListener();
    }
  }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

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

  fetchProjects(): void {
    this.projectsLoading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName.trim(),
          }));
        }
      },
      error: (err) => console.error('Error fetching projects:', err),
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.loadList();
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;
    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    const params: string[] = [`fromDate=${fromDate}`, `toDate=${toDate}`];
    if (this.selectedProjectId) params.push(`projectId=${this.selectedProjectId}`);

    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/GetAllPreIndent?${params.join('&')}`;

    this.http.get<any>(apiUrl, { observe: 'response' }).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;

        if (
          !response ||
          response.success === false ||
          !response.result ||
          (Array.isArray(response.result) && response.result.length === 0)
        ) {
          this.listData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.listData = response.result.map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
          reqOrdNo: (item.reqOrdNo || '').trim(),
          reqOrdDate: this.formatDate(item.reqOrdDate),
          reqdueDate: this.formatDate(item.reqdueDate),
          projectName: item.projectName || '',
          siteName: item.siteName || '',
          requestType: this.getRequestTypeLabel(item.requestType),
          createdName: item.createdName || '',
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        if (
          error.status === 404 ||
          (error.error?.success === false && error.error?.message?.includes('No Data'))
        ) {
          this.listData = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.error =
          error.error?.message || error.message || 'Failed to connect to server. Please try again.';
        this.listData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  getRequestTypeLabel(requestType: string): string {
    const types: { [key: string]: string } = {
      PO: 'General Material',
      CP: 'Asset Material',
      G: 'General Material',
      T: 'Transfer',
    };
    const key = (requestType || '').trim().toUpperCase();
    return types[key] || (requestType || '').trim() || 'N/A';
  }

  handleView(item: any): void {
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/GetPreIndentByID?id=${item.id}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.showAlert(response?.message || 'Failed to load details.');
          this.viewModalOpen = false;
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;

        this.viewModalFirstRowConfig = [
          { label: 'REQ NO', value: (data.reqOrdNo || '').trim(), class: 'font-bold' },
          { label: 'REQ DATE', value: this.formatDate(data.reqOrdDate) },
          { label: 'DUE DATE', value: this.formatDate(data.reqdueDate) },
          { label: 'PROJECT NAME', value: data.projectName || '-', truncate: true, maxWidth: '280px', truncateLength: 80 },
          { label: 'SITE NAME', value: data.siteName || '-', truncate: true, maxWidth: '280px', truncateLength: 80 },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.requestType) },
          { label: 'PREPARED BY', value: data.createdName || '-' },
          { label: 'REMARKS', value: data.reqRemarks || '-', truncate: true, maxWidth: '320px', truncateLength: 80 },
        ];

        const materials = (data.mMatReqMasLink || []).map((m: any) => ({
          materialName: m.materialName || '-',
          scaleName: m.scaleName || '-',
          reqDescription: m.reqDescription || '-',
          stockQty: Number(m.stockQty) || 0,
          estBalQty: Number(m.balQty) || 0,
          reqQty: Number(m.reqQty) || 0,
          remarks: m.remarks || '',
        }));

        this.selectedRowForView = { ...data, mMatReqMasLink: materials };
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading details:', err);
        this.showAlert(err?.error?.message || 'Failed to load request details.');
        this.viewModalOpen = false;
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  handleEdit(item: any): void {
    this.router.navigate(['/site-request-issue-slip'], {
      queryParams: { id: item.id },
    });
  }

  onDeleteConfirm(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/DeletePreIndent?id=${item.id}`;

    this.http.delete<any>(apiUrl).subscribe({
      next: (response: any) => {
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;
        }
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Project dropdown ─────────────────────────────────────────────────────
  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(projectName: string): void {
    const project = this.originalProjects.find(
      (p: any) => p.projectName.trim() === projectName.trim(),
    );
    if (project) {
      this.selectedProjectId = project.id;
      this.selectedProjectName = projectName;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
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
}
