import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../../environment/environment';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { EntryPartApiServices } from '../../../../services/api/common/entry-part.services';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { FormInputComponent } from "../../../../shared/form/form-input/form-input";

interface TransferRequestItem {
  id: number;
  transferNo: string;
  transferEntryDate: string;
  fromProjectId: number;
  fromSiteId: number;
  toProjectId: number;
  siteName: string;
  toProjectName: string;
  fromProjectName: string;
  preparedBy: number;
  remarks: string;
  verifyStatus: boolean;
  verifyBy: number;
  verifyDate: string | null;
  approveStatus: boolean;
  approvedBy: number;
  approveDate: string | null;
  createdBy: number;
  createdDate: string;
  createdName: string;
  status: string;
  materialTransferRequestDets?: any[];
}

interface ProjectData {
  id: number;
  projectName: string;
}

@Component({
  selector: 'app-material-transfer-request-list',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    ViewModalComponent,
    AlertModalComponent,
    FormInputComponent
],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './material-transfer-request-list.html',
})
export class MaterialTransferRequestListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;
  viewModalOpen = false;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  loadingViewData: boolean = false;
  selectedProjectId: string = '';

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Material Transfer Request List',
    redirectURL: '/material-transfer-request',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  // Table Columns
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'transferNo', label: 'Transfer No' },
    { key: 'transferEntryDate', label: 'Transfer Date' },
    { key: 'fromProjectName', label: 'From Project' },
    { key: 'toProjectName', label: 'To Project' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'status', label: 'Status' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'materialTransferRequestDets',
    showSerialNumber: true,
    showTotal: false,

    columns: [
      { key: 'materialName', label: 'MATERIAL NAME', type: 'text', align: 'left' },
      { key: 'unitName', label: 'UNIT', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'STOCK QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'transferQty', label: 'TRANSFER QTY', type: 'number', align: 'right', width: '100px' },
      { key: 'remarks', label: 'REMARKS', type: 'text', align: 'left', width: '150px' },
    ],
  };

  transferRequestList: TransferRequestItem[] = [];
  transferRequestData: any[] = [];
  allItems: TransferRequestItem[] = [];
  loading = false;
  error = '';
  isFilterApplied = false;

  // Date filters

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Project dropdown
  projectsLoading: boolean = false;
  projectsError = '';
  originalProjects: any = [];
  projects: { value: string; label: string }[] = [];
  projectsLoaded = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private entryPartApiServices: EntryPartApiServices,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadTransferRequestList();
    }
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

  // Fetch Projects
  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response && response.result) {
          this.originalProjects = response;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          this.projectsLoaded = true;
        } else {
          this.projectsError = 'Failed to load projects';
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
        this.projectsError = 'Error loading projects. Please try again.';
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Search/Filter
  onSearch(): void {
    this.isFilterApplied = true;
    this.loadTransferRequestList();
  }

  // Stock Action Handler
  onStockAction(row: any): void {
    const originalItem = this.allItems.find((i: any) => i.id === row.id);
    if (!originalItem || !originalItem.id) {
      this.showAlert('Invalid transfer request selected.');
      return;
    }

    const transferRequestId = originalItem.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetMTRStockList/${transferRequestId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        let stockData: any[] = [];

        if (response.success && response.result) {
          stockData = response.result;
        } else {
          stockData = [];
          this.showAlert('No stock data found for this transfer request.');
        }

        if (this.dataTableRef) {
          this.dataTableRef.openStockModalWithData(stockData);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching stock data:', err);
        this.showAlert('Failed to load stock details. Please try again.');

        if (this.dataTableRef) {
          this.dataTableRef.updateStockData([], false);
        }
      },
    });
  }

  // Alert Handlers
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

  // Load Transfer Request List
  loadTransferRequestList(): void {
    this.loading = true;
    this.error = '';

    const params: string[] = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Swap if from > to
    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    // Always send date filters
    if (fromDate) params.push(`fromDate=${fromDate}`);
    if (toDate) params.push(`toDate=${toDate}`);

    // Send projectId if selected
    if (this.selectedProjectId) {
      params.push(`projectId=${this.selectedProjectId}`);
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetAllMaterialTransferRequestMas${params.length ? '?' + params.join('&') : ''
      }`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        let data: TransferRequestItem[] = [];

        if (response.success && response.result) {
          data = response.result;
        } else {
          this.transferRequestData = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Process and enrich data
        this.allItems = data.map((item: any) => ({
          id: item.id,
          transferNo: (item.transferNo || '').trim(),
          transferEntryDate: item.transferEntryDate,
          fromProjectId: item.fromProjectId || 0,
          fromSiteId: item.fromSiteId || 0,
          toProjectId: item.toProjectId || 0,
          siteName: item.siteName || 'N/A',
          toProjectName: item.toProjectName || 'N/A',
          fromProjectName: item.fromProjectName || 'N/A',
          preparedBy: item.preparedBy || 0,
          remarks: item.remarks || '',
          verifyStatus: item.verifyStatus || false,
          verifyBy: item.verifyBy || 0,
          verifyDate: item.verifyDate,
          approveStatus: item.approveStatus || false,
          approvedBy: item.approvedBy || 0,
          approveDate: item.approveDate,
          createdBy: item.createdBy || 0,
          createdName: (item.createdName || '').trim(),
          createdDate: item.createdDate,
          status: item.status || 'In-Progress',
          materialTransferRequestDets: item.materialTransferRequestDets || [],
        }));

        // Prepare display data
        this.transferRequestData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          transferEntryDate: this.formatDate(item.transferEntryDate),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching transfer request list:', error);
        this.error = 'Failed to load transfer request list';
        this.transferRequestData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Format Date Helper
  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }


  handleView(item: any): void {
    if (!item?.id) return;

    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetByIdMTR?id=${item.id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const master = response.result;

        this.viewModalFirstRowConfig = [
          { label: 'TRANSFER NO', value: master.transferNo?.trim() || '-', class: 'font-bold' },
          { label: 'TRANSFER DATE', value: this.formatDate(master.transferEntryDate) || '-', isDate: true },
          { label: 'FROM PROJECT', value: master.fromProjectName || '-' },
          { label: 'FROM SITE', value: master.siteName || '-' },
          { label: 'TO PROJECT', value: master.toProjectName || '-' },
          { label: 'PREPARED BY', value: master.createdName || '-' },
          { label: 'REMARKS', value: master.remarks },
        ];


        this.selectedRowForView = { materialTransferRequestDets: [] };
        this.cdr.detectChanges();

        const materials = master.materialTransferRequestDets || [];

        if (materials.length === 0) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const enrichedMaterials = materials.map((material: any) => ({
          materialName: material.materialName || '-',
          unitName: material.scaleName || '-',
          stockQty: Number(material.stockQty) || 0,
          transferQty: Number(material.qty) || 0,
          remarks: material.remarks || '',
        }));

        this.selectedRowForView = Object.assign({}, master, {
          materialTransferRequestDets: enrichedMaterials,
        });
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingViewData = false;
        this.cdr.detectChanges();
      }
    });
  }


  // Load material details with enrichment
  private loadMaterialDetails(originalItem: TransferRequestItem): void {
    // Get materials from the response
    const materials = originalItem.materialTransferRequestDets || [];

    if (materials.length === 0) {
      this.selectedRowForView = { materialTransferRequestDets: [] };
      this.loadingViewData = false;
      this.cdr.detectChanges();
      return;
    }

    console.log(`📦 Enriching ${materials.length} materials...`);

    // Enrich materials with unit, stock, and balance
    const enrichmentPromises = materials.map((material: any) => {
      return new Promise<any>((resolve) => {
        const enriched = {
          ...material,
          unitName: '-',
          stockQty: 0,
          balanceQty: 0,
        };

        let completed = 0;
        const total = 3;

        const checkComplete = () => {
          completed++;
          if (completed === total) {
            resolve(enriched);
          }
        };

        // API 1: Unit Name
        this.http
          .get<any>(
            `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${material.materialId}`
          )
          .subscribe({
            next: (resp) => {
              if (resp?.success && resp?.unitName) {
                enriched.unitName = resp.unitName;
              }
              checkComplete();
            },
            error: () => checkComplete(),
          });

        // API 2: Stock Quantity
        this.entryPartApiServices
          .getStockQuantity(originalItem.fromProjectId, originalItem.fromSiteId, material.materialId)
          .subscribe({
            next: (resp) => {
              if (resp?.success && resp?.result?.stockQuantity !== undefined) {
                enriched.stockQty = Number(resp.result.stockQuantity);
              }
              checkComplete();
            },
            error: () => checkComplete(),
          });

        // API 3: Balance Quantity
        this.entryPartApiServices
          .getBalanceQuantity(originalItem.fromProjectId, originalItem.fromSiteId, material.materialId)
          .subscribe({
            next: (resp) => {
              if (resp?.success && resp?.result?.balanceQuantity !== undefined) {
                enriched.balanceQty = Number(resp.result.balanceQuantity);
              }
              checkComplete();
            },
            error: () => checkComplete(),
          });
      });
    });

    // Wait for all enrichment
    Promise.all(enrichmentPromises)
      .then((enrichedMaterials) => {
        console.log('✅ Materials enriched, updating view');
        this.selectedRowForView = {
          materialTransferRequestDets: enrichedMaterials,
        };
        this.loadingViewData = false;
        this.cdr.detectChanges();
      })
      .catch(() => {
        this.loadingViewData = false;
        this.showAlert('Failed to load material details');
      });
  }

  // Close View Modal
  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  // Handle Verify Action
  handleVerify(item: any): void {
    if (!item || !item.id) return;

    const originalItem = this.allItems.find((i) => i.id === item.id);
    if (!originalItem) return;

    console.log('Redirecting to verify form with ID:', originalItem.id);

    this.router.navigate(['/material-transfer-verify-form'], {
      queryParams: {
        transferRequestId: originalItem.id,
        fromProjectId: originalItem.fromProjectId,
        fromSiteId: originalItem.fromSiteId,
        toProjectId: originalItem.toProjectId,
      },
    });
  }

  // Handle Edit Action
  handleEdit(item: any): void {
    console.log("item here:", item)

    if (item.status !== "In-Progress") {
      this.showAlert(`Requests with status "${item.status}" cannot be edited.`);
      return;
    }

    if (item.id) {
      this.router.navigate(['/material-transfer-request'], {
        queryParams: { id: item.id },
      });
    } else {
      this.router.navigate(['/material-transfer-request']);
    }
  }


  onDeleteConfirm(item: any): void {
    if (!item || !item.id) {
      this.dataTableRef.deleteStatus = 'error';
      this.dataTableRef.deleteErrorMessage = 'Invalid transfer request selected.';
      this.cdr.detectChanges();
      return;
    }

    // Set status to deleting IMMEDIATELY
    this.dataTableRef.deleteStatus = 'deleting';
    this.dataTableRef.deleteErrorMessage = '';
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/DeleteTransferReq?id=${item.id}`;

    this.http.delete(apiUrl).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTableRef.deleteStatus = 'success';
        this.dataTableRef.deleteErrorMessage = '';

        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadTransferRequestList();
        }, 2500);
      },
      error: (err: HttpErrorResponse) => {
        // Error - extract and show message
        let errorMsg = 'Failed to delete transfer request.';

        if (err.error?.message) {
          errorMsg = err.error.message;
        } else if (err.status === 404) {
          errorMsg = 'Transfer request not found.';
        } else if (err.status === 403 || err.status === 401) {
          errorMsg = 'You do not have permission to delete this request.';
        }

        this.dataTableRef.deleteStatus = 'error';
        this.dataTableRef.deleteErrorMessage = errorMsg;

        this.cdr.detectChanges();
        console.error('Delete failed:', err);
      }
    });
  }


  selectProject(value: string): void {
    if (!value) {
      this.selectedProjectId = '';
      return;
    }
    this.selectedProjectId = value;
  }
}
