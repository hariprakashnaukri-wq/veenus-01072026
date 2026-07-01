import { Component, OnInit, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, HostListener, ViewChild, NgZone, Inject, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ActionButton, DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { InwardListService } from './inward-list.service';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { ImageModalComponent } from "../../../../shared/form/modal/image-modal/image-modal";
import { SafeUrlPipe } from '../../../../pipes/safe-url.pipe';

@Component({
  selector: 'app-inward-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent, AlertModalComponent, ImageModalComponent, SafeUrlPipe],
  templateUrl: './inward-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class InwardListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  showEditBlockAlert: boolean = false;
  editBlockMessage: string = '';

  // ============================================================================
  // PROPERTIES - Inward Image Modal
  // ============================================================================
  showInwardImageModal: boolean = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading: boolean = false;
  inwardImagesError: string | null = null;
  currentInwardId: number = 0;

  // Image Viewer Modal
  showImageViewerModal: boolean = false;
  selectedImageUrl: string = '';
  selectedImageName: string = '';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Inward List',
    redirectURL: '/inward',
    listRoute: '/inward-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'inwardNo', label: 'Grn No', align: 'left' },
    { key: 'entryDate', label: 'Grn Date' },
    { key: 'inwType', label: 'Type' },
    { key: 'selectedNo', label: 'Po No', align: 'left' },
    { key: 'supplierName', label: 'Supplier Name', wrapText: true },
    { key: 'projectName', label: 'Project Name', wrapText: true },
    { key: 'siteName', label: 'Site Name', wrapText: true },
    { key: 'dcNo', label: 'Dc No', align: 'right' },
    { key: 'invoiceNo', label: 'Invoice No', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'inwardItems',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'item', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'Unit', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'poqty', label: 'PO QTY', type: 'number', align: 'center', width: '100px' },
      { key: 'qty', label: 'Inward Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'balqty', label: 'Bal QTY', type: 'number', align: 'center', width: '100px' },
      { key: 'rate', label: 'Rate', type: 'currency', align: 'center', width: '100px' },
      { key: 'amount', label: 'Amount', type: 'currency', align: 'center', width: '100px' },
    ],
  };

  viewModalFirstRowConfig: FirstRowField[] = [];
  viewModalOpen = false;
  selectedRowForView: any = null;
  loadingViewData = false;

  inwardList: any[] = [];
  allInwardList: any[] = [];
  loading = false;
  error: string | null = null;

  combinedFilterOptions: { value: string; label: string }[] = [];

  // Filter variables
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Project dropdown
  projects: any[] = [];
  selectedProjectId: number | null = null;
  selectedProjectName: string = '';

  // Supplier dropdown
  suppliers: any[] = [];
  selectedSupplierId: number | null = null;
  selectedSupplierName: string = '';
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  constructor(
    private service: InwardListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    @Inject(DOCUMENT) private document: Document,
  ) {

    const today = new Date();
    this.maxDate = today.toISOString().split('T')[0];
  }

  // ── Custom action buttons ──
  imageCustomAction: ActionButton[] = [
    {
      type: 'print',
      label: 'Print',
      iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 9V2H18V9"/>
        <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
        <rect x="6" y="14" width="12" height="8"/>
      </svg>`,
      colorClass: 'text-gray-600 hover:bg-gray-50',
      tooltip: 'Print Inward',
    },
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
  ];

  // ── Handle custom action ──
  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'view-images') {
      this.openInwardImageModal(event.row.id);
    } else if (event.action === 'print') {
      this.handlePrint(event.row);
    }
  }

  handlePrint(item: any): void {
    const baseHref = this.document.querySelector('base')?.getAttribute('href') || '/';
    const urlTree = this.router.createUrlTree(['/inward-print'], { queryParams: { id: item.id } });
    const routePath = this.router.serializeUrl(urlTree).replace(/^\//, '');
    window.open(`${window.location.origin}${baseHref}${routePath}`, '_blank');
  }


  // ============================================================================
  // METHODS - Inward Image Modal
  // ============================================================================

  openInwardImageModal(inwardId: number): void {
    if (this.inwardImagesLoading) return;

    this.currentInwardId = inwardId;
    this.showInwardImageModal = true;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.service.getInwardImages(inwardId).subscribe({
      next: (response: any[]) => {
        this.inwardImages = Array.isArray(response) ? response : [];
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
    if (!this.currentInwardId || this.inwardImagesLoading) return;

    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.service.getInwardImages(this.currentInwardId).subscribe({
      next: (response: any[]) => {
        this.inwardImages = Array.isArray(response) ? response : [];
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

  closeInwardImageModal(): void {
    if (this.inwardImagesLoading) return;
    this.showInwardImageModal = false;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.currentInwardId = 0;
    this.cdr.detectChanges();
  }

  openImageViewer(img: { id: number; name: string; url: string }): void {
    this.selectedImageUrl = img.url;
    this.selectedImageName = img.name;
    this.showImageViewerModal = true;
    this.showInwardImageModal = false;
    this.cdr.detectChanges();
  }

  closeImageViewer(): void {
    this.showImageViewerModal = false;
    this.selectedImageUrl = '';
    this.selectedImageName = '';
    this.showInwardImageModal = true;
    this.cdr.detectChanges();
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  ngOnInit() {
    this.loadProjects();
    this.loadSuppliers();
    this.loadInwardList();
  }


  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  onFromDateChange(): void {
    // Ensure To Date is not before From Date
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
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


  // ========================================
  // UPDATE loadProjects TO BUILD COMBINED OPTIONS
  // ========================================
  loadProjects() {
    this.service.getProjects().subscribe({
      next: (data: any) => {
        if (data && data.result) {
          this.projects = data.result.map((item: any) => ({
            value: item.id,
            label: item.projectName,
            type: 'project'
          }));
          this.updateCombinedFilterOptions();
          this.updateFilterDropdowns();
        }
      },
      error: (err) => {
        console.error('Failed to load projects', err);
      }
    });
  }

  // ========================================
  // UPDATE loadSuppliers TO BUILD COMBINED OPTIONS
  // ========================================
  loadSuppliers() {
    this.service.getSuppliers().subscribe({
      next: (data: any) => {
        if (data && data.result) {
          this.suppliers = data.result.map((item: any) => ({
            value: item.id,
            label: item.supplierName,
            type: 'supplier'
          }));
          this.updateCombinedFilterOptions();
          this.updateFilterDropdowns();
        }
      },
      error: (err) => {
        console.error('Failed to load suppliers', err);
      }
    });
  }


  // Build combined dropdown options (Projects + Suppliers)
  private updateCombinedFilterOptions(): void {
    const projectOptions = this.projects.map(p => ({
      value: `project_${p.value}`,
      label: `Project: ${p.label}`
    }));

    const supplierOptions = this.suppliers.map(s => ({
      value: `supplier_${s.value}`,
      label: `Supplier: ${s.label}`
    }));

    this.combinedFilterOptions = [...projectOptions, ...supplierOptions];
  }

  // Get selected filter label for display
  getSelectedFilterLabel(): string {
    if (this.selectedProjectName && this.selectedSupplierName) {
      return `${this.selectedProjectName} | ${this.selectedSupplierName}`;
    }
    if (this.selectedProjectName) return this.selectedProjectName;
    if (this.selectedSupplierName) return this.selectedSupplierName;
    return '';
  }

  // Handle filter selection from combined dropdown
  handleFilterSelect(option: { value: string; label: string }): void {
    const [type, id] = option.value.split('_');

    if (type === 'project') {
      const project = this.projects.find(p => p.value === Number(id));
      if (project) {
        this.selectedProjectId = project.value;
        this.selectedProjectName = project.label;
      }
    } else if (type === 'supplier') {
      const supplier = this.suppliers.find(s => s.value === Number(id));
      if (supplier) {
        this.selectedSupplierId = supplier.value;
        this.selectedSupplierName = supplier.label;
      }
    }
  }

  // Clear all filters
  clearAllFilters(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.selectedSupplierId = null;
    this.selectedSupplierName = '';
  }

  loadInwardList() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    this.service.getAllInwards(this.fromDate, this.toDate, this.selectedProjectId, this.selectedSupplierId).subscribe({
      next: (data: any) => {
        // Handle nested response structure: result -> value -> result
        const actualResult = data?.result?.value?.result || data?.result || [];

        if (Array.isArray(actualResult)) {
          const typeMap: { [key: string]: string } = {
            'P': 'Against PO',
            'O': 'Against Rental WO',
            'R': 'Against Request'
          };

          this.allInwardList = actualResult.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            entryDate: item.entryDate ? item.entryDate.split('T')[0] : '',
            invoiceDate: item.invoiceDate ? item.invoiceDate.split('T')[0] : '',
            rawInwType: item.inwType?.trim() || '',
            inwType: typeMap[item.inwType?.trim()] || item.inwType
          }));
          this.inwardList = [...this.allInwardList];
        } else {
          this.allInwardList = [];
          this.inwardList = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load inward list.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.selectedProjectName || '' },
      { options: this.suppliers, label: 'Supplier Name', selectedLabel: this.selectedSupplierName || '' },
    ];
  }

  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;
    if (dropdownIndex === 0) {
      this.selectedProjectId = Number(option.value);
      this.selectedProjectName = option.label;
    } else if (dropdownIndex === 1) {
      this.selectedSupplierId = Number(option.value);
      this.selectedSupplierName = option.label;
    }
    this.updateFilterDropdowns();
  }

  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    const { dropdownIndex } = event;
    if (dropdownIndex === 0) {
      this.selectedProjectId = null;
      this.selectedProjectName = '';
    } else if (dropdownIndex === 1) {
      this.selectedSupplierId = null;
      this.selectedSupplierName = '';
    }
    this.updateFilterDropdowns();
  }

  onSearch() {
    this.loadInwardList();
  }

  handleRedirect(): void {
    this.router.navigate(['/inward']);
  }

  handleView(item: any): void {
    if (!item?.id) return;
    const typeMap: { [key: string]: string } = {
      'P': 'Against PO', 'O': 'Against Rental WO', 'R': 'Against Request'
    };

    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.selectedRowForView = {};
    this.cdr.detectChanges();

    const rawType = item.rawInwType || item.inwType?.trim() || 'P';

    this.service.getInwardMasById(item.id).subscribe({
      next: (masRes: any) => {
        const masData = Array.isArray(masRes?.result) ? masRes.result[0] : masRes?.result;
        if (!masData) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const inwType = (masData.inwType || masData.InwType || '').trim();

        this.viewModalFirstRowConfig = [
          { label: 'GRN NO', value: masData.inwardNo || '-', class: 'font-bold' },
          { label: 'GRN DATE', value: masData.entryDate || '-', isDate: true },
          { label: 'TYPE', value: typeMap[inwType] || inwType || '-' },
          { label: 'PO NO', value: masData.SelectedNo || '-' },
          { label: 'DC NO', value: masData.dcNo || '-' },
          { label: 'DC DATE', value: masData.DcDate || '-', isDate: true },
          { label: 'INVOICE NO', value: masData.invoiceNo || '-' },
          { label: 'INVOICE DATE', value: masData.invoiceDate || '-', isDate: true },
          { label: 'PREPARED BY', value: masData.createdName || '-' },
          { label: 'REMARKS', value: masData.remarks },
        ];

        this.service.getInwardDetById(item.id, inwType || rawType).subscribe({
          next: (detRes: any) => {
            const detItems = Array.isArray(detRes?.result) ? detRes.result : [];
            this.selectedRowForView = { inwardItems: detItems };
            this.loadingViewData = false;
            this.cdr.detectChanges();
          },
          error: () => {
            this.selectedRowForView = { inwardItems: [] };
            this.loadingViewData = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: () => {
        this.loadingViewData = false;
        this.viewModalOpen = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.selectedRowForView = null;
      this.loadingViewData = false;
      this.viewModalFirstRowConfig = [];
      this.cdr.detectChanges();
    }, 300);
  }

  handleEdit(row: any): void {
    this.service.checkInwardUpdate(row.id).subscribe({
      next: (response) => {
        if (response?.success === true && response?.result === true) {
          this.router.navigate(['/inward'], {
            queryParams: { id: row.id, type: row.rawInwType }
          });
        } else {
          this.showAlert(response?.message);
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.showAlert(err?.error?.message);
        this.cdr.detectChanges();
      }
    });
  }

  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.service.deleteInward(item.id).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadInwardList();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force change detection
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      },
    });
  }


}
