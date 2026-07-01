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
  templateUrl: './site-voucher-list.html',
})
export class SiteVoucherList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  alertModalType: 'error' | 'warning' | 'info' = 'error';

  // ─── Image Modal Properties ────────────────────────────────────────────────
  showInwardImageModal = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading = false;
  inwardImagesError: string | null = null;
  private currentImageVoucherId: number | null = null;

  newInwardUploadedFiles: File[] = [];
newInwardUploadPreviews: string[] = [];
deletingImageId: string | null = null;


  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Site Voucher List',
    redirectURL: '/site-voucher',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'Sno' },
    { key: 'siteVoucherNo', label: 'Voucher No' },
    { key: 'siteVoucherDate', label: 'Voucher Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'accountTypeName', label: 'Account Type' },
    { key: 'accountName', label: 'Account Name' },
    { key: 'payForType', label: 'Payment For' },
    { key: 'siteVoucherAmount', label: 'Amount', type: 'currency', align: 'right' },
    { key: 'status', label: 'Status' },
    { key: 'createdName', label: 'Prepared By' },
  ];


  // ─── Replace customActions ─────────────────────────────────────────────────
  customActions: ActionButton[] = [
    {
      type: 'view-images',
      label: 'Images',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>`,
      colorClass: 'text-purple-600 hover:bg-purple-50',
      tooltip: 'View Images',
    },
    // {
    //   type: 'print',
    //   label: 'Print',
    //   icon: 'print-button',
    //   tooltip: 'Print',
    //   colorClass: 'text-gray-500 hover:text-gray-700',
    // },
  ];

  // ─── Replace onCustomAction ────────────────────────────────────────────────
  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'view-images') {
      this.openInwardImageModal(event.row.id);
    }
    if (event.action === 'print') {
      this.handlePrint(event.row);
    }
  }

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


  // ─── Image Modal Methods ───────────────────────────────────────────────────
  openInwardImageModal(voucherId: number): void {
    this.currentImageVoucherId = voucherId;
    this.showInwardImageModal = true;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.http
      .get<{ id: number; name: string; url: string }[]>(
        `${environment.apiBaseUrl}/api/SiteVoucher/GetSiteVoucherImageList?id=${voucherId}`
      )
      .subscribe({
        next: (res) => {
          this.inwardImages = Array.isArray(res) ? res : [];
          this.inwardImagesLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.inwardImagesError = 'Failed to load images. Please try again.';
          this.inwardImagesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  retryLoadImages(): void {
    if (this.currentImageVoucherId) {
      this.openInwardImageModal(this.currentImageVoucherId);
    }
  }

  closeInwardImageModal(): void {
    this.showInwardImageModal = false;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.currentImageVoucherId = null;
    this.cdr.detectChanges();
  }

  openImageViewer(img: { id: number; name: string; url: string }): void {
    window.open(img.url, '_blank');
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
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

    const url = `${environment.apiBaseUrl}/api/SiteVoucher/GetAllAccountSiteVoucher?fromDate=${this.fromDate}&toDate=${this.toDate}&projectId=${projectId}`;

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
          siteVoucherNo: item.siteVoucherNo || '-',
          siteVoucherDate: this.formatDate(item.siteVoucherDate),
          projectName: item.projectName || '-',
          accountTypeName: item.accountTypeName || '-',
          accountName: item.accountName || '-',
          payForType: item.siteVoucherTypeName?.trim() || '-',
          siteVoucherAmount: item.siteVoucherAmount ?? 0,
          status: item.status || '-',
          createdName: item.createdName || '-',
        }));

        this.columnTotals = {
          siteVoucherAmount: this.listData.reduce((sum, r) => sum + (r.siteVoucherAmount || 0), 0),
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
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SiteVoucher/GetAccountSiteVoucherById?id=${item.id}&CheckEdit=true`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.router.navigate(['/site-voucher'], {
              queryParams: { id: item.id, mode: 'edit', from: 'site-voucher-list' },
            });
          } else {
            this.showAlert(res?.message || 'This record cannot be edited.');
          }
        },
        error: (err) => {
          this.showAlert(err?.error?.message || 'Failed to check edit permission.');
        },
      });
  }

  handleView(item: any): void {
    this.router.navigate(['/site-voucher'], {
      queryParams: { id: item.id, mode: 'view', from: 'site-voucher-list' },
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
        `${environment.apiBaseUrl}/api/SiteVoucher/DeleteAccountSiteVoucher?id=${item.id}`,
      )
      .subscribe({
        next: (response) => {
          if (response?.success) {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'success';
              this.dataTable.deleteSuccessMessage = response.message || 'Deleted successfully.';
              this.dataTable.deleteErrorMessage = '';
            }
            this.cdr.detectChanges();
            setTimeout(() => this.loadList(), 1500);
          } else {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'error';
              this.dataTable.deleteErrorMessage = response?.message || 'Delete failed. Please try again.';
            }
            this.cdr.detectChanges();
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
        this.cdr.detectChanges();
      });
    }
  }
}
