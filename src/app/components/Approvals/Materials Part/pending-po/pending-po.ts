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
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';
import { PendingPOViewModel } from '../../../ui/Approvals/pending-poview-model/pending-poview-model';
import { ApprovalConfig, ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';

interface PendingPOItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  siteID: number;
  projectID: number;
  projectName: string;
  siteName: string;
  approveNo?: string;
  approveDate?: string;
  createdName: string;
  verifyName?: string;
  approvedName?: string;
  mMatReqMasLink?: any[];
}

@Component({
  selector: 'app-pending-po-list',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    PendingPOViewModel,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './pending-po.html',
})
export class PendingPOListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;
  viewModalFirstRowConfig: FirstRowField[] = [];
  selectedRowForView: any = null;
  viewModalOpen = false;
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  loadingViewData: boolean = false;
  selectedRowForStock: any = null;
  poViewModalOpen: boolean = false;
  selectedReqMasId: number = 0;

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Pending PO List',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // Table Columns
  // columns: TableColumn[] = [
  //   { key: 'sno', label: 'S.No' },
  //   { key: 'reqOrdNo', label: 'Req No' },
  //   { key: 'reqOrdDate', label: 'Req Date' },
  //   { key: 'reqdueDate', label: 'Due Date' },
  //   { key: 'projectName', label: 'Project Name' },
  //   { key: 'siteName', label: 'Site Name' },
  //   { key: 'approveDate', label: 'Approved Date' },
  //   { key: 'CreatedName', label: 'Prepared By' },
  //   { key: 'verifyName', label: 'Verified By' },
  //   { key: 'approvedName', label: 'Approved By' },
  // ];

  columns: TableColumn[] = [];

  pendingpoCustomActions: ActionButton[] = [
    {
      type: 'view',
      label: 'View List',
      icon: 'view',
      tooltip: 'View Stock Details',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'normal',
      label: 'Click to PO',
      tooltip: 'Create Purchase Order',
      colorClass:
        'bg-blue-600 text-white hover:bg-blue-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  // Materials table config for view modal
  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      {
        key: 'materialName',
        label: 'Material Name',
        type: 'text',
        align: 'left',
      },
      {
        key: 'reqDescription',
        label: 'Description',
        type: 'text',
        align: 'left',
      },
      {
        key: 'unitName',
        label: 'Unit',
        type: 'text',
        align: 'left',
      },
      {
        key: 'qty',
        label: 'Qty',
        type: 'number',
        align: 'right',
      },
      {
        key: 'remarks',
        label: 'Remarks',
        type: 'text',
        align: 'left',
      },
    ],
  };

  pendingPOList: PendingPOItem[] = [];
  pendingPOData: any[] = [];
  allItems: PendingPOItem[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private approvalService: ApprovalWorkflowService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadApprovalConfigAndColumns();
    }
  }


  private loadApprovalConfigAndColumns(): void {
    this.approvalService.getApprovalConfig().subscribe({
      next: (config: ApprovalConfig) => {
        this.buildDynamicColumns(config);
        this.loadPendingPOList();
      },
      error: (err) => {
        console.error('Failed to load MRN approval config', err);
        this.buildDynamicColumns({
          id: 0,
          screenName: 'MRN',
          isVerification: false,
          isPreApproval: false,
          isApproval: false
        });
        this.loadPendingPOList();
      }
    });
  }


  private buildDynamicColumns(config: ApprovalConfig): void {
    this.columns = [
      { key: 'sno', label: 'S.No' },
      { key: 'reqOrdNo', label: 'Req No' },
      { key: 'reqOrdDate', label: 'Req Date' },
      { key: 'reqdueDate', label: 'Due Date' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'siteName', label: 'Site Name' },
      { key: 'CreatedName', label: 'Prepared By' },
    ];

    if (config.isApproval) {
      this.columns.push({ key: 'approveDate', label: 'Approved Date' });
    }

    if (config.isVerification) {
      this.columns.push({ key: 'verifyName', label: 'Verified By' });
    }

    if (config.isApproval) {
      this.columns.push({ key: 'approvedName', label: 'Approved By' });
    }
  }

  onStockAction(row: any): void {
    const originalItem = this.allItems.find((i: any) => i.id === row.id);
    if (!originalItem || !originalItem.id) {
      this.showAlert('Invalid request selected.');
      return;
    }

    const materialReqId = originalItem.id;

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/MrnApprovalStockList/${materialReqId}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        let stockData: any[] = [];

        if (response.success && response.result) {
          stockData = response.result;
        } else {
          stockData = [];
          this.showAlert('No stock data found for this request.');
        }

        if (this.dataTableRef) {
          this.dataTableRef.openStockModalWithData(stockData);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching stock data:', err);
        this.showAlert('Failed to load stock details. Please try again.');

        // Still close loading state
        if (this.dataTableRef) {
          this.dataTableRef.updateStockData([], false);
        }
      },
    });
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

  loadPendingPOList(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetAllPendingPO`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        let data: PendingPOItem[] = [];

        if (response.success && Array.isArray(response.result)) {
          data = response.result;

          console.log('data :', data);
        } else {
          this.pendingPOData = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.allItems = data.map((item: any) => ({
          id: item.id,
          reqOrdNo: (item.ReqOrdNo || '').trim(),
          reqOrdDate: item.ReqOrdDate,
          reqdueDate: item.ReqdueDate,
          projectName: (item.ProjectName || '').trim(),
          siteName: (item.SiteName || '').trim(),
          approveNo: item.ApproveNo || '',
          approveDate: item.ApproveDate,
          createdName: (item.CreatedName || '').trim(),
          verifyName: (item.VerifyName || '').trim(),
          approvedName: (item.ApproveName || '').trim(),
          siteID: item.SiteID || 0,
          projectID: item.ProjectID || 0,
          mMatReqMasLink: item.mMatReqMasLink || [],
        }));

        this.pendingPOData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          reqOrdDate: this.formatDate(item.reqOrdDate),
          reqdueDate: this.formatDate(item.reqdueDate),
          approveDate: this.formatDate(item.approveDate || ''),

          CreatedName: item.createdName, // PREPARED BY
          verifyName: item.verifyName, // VERIFIED BY (now filled)
          approvedName: item.approvedName, // APPROVED BY
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching pending PO list:', error);
        this.error = 'Failed to load pending PO list';
        this.pendingPOData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';

    // Handle "20-Jan-2026" format
    if (dateString.includes('-') && !dateString.includes('T')) {
      return dateString;
    }

    // Handle ISO format "2026-01-20T11:40:16.66"
    if (dateString.includes('T')) {
      return dateString.split('T')[0];
    }

    return dateString;
  }

  onView(row: any): void {
    // Prevent default modal from opening
    this.viewModalOpen = false;
    this.selectedRowForView = null;

    // Route to your custom handler
    this.handleView(row);
  }

  onCustomAction(event: any) {
    console.log('Raw customAction event:', event);

    // Handle both possible shapes (old row-only + new {action, row})
    let actionType: string;
    let rowData: any;

    if (event && typeof event === 'object' && event.action) {
      // New correct format
      actionType = event.action;
      rowData = event.row;
    } else {
      // Old broken format (just row)
      actionType = 'normal'; // Assume it's the 'Click to PO' action
      rowData = event;
      console.warn('Received legacy row-only event – treating as "normal" action');
    }

    if (!actionType || !rowData) {
      console.error('Invalid custom action payload:', event);
      return;
    }

    console.log(`Executing action: ${actionType}`, rowData);

    switch (actionType) {
      case 'view':
        this.handleView(rowData);
        break;
      case 'stock':
        this.onStockAction(rowData);
        break;
      case 'normal':
        this.handleClickToPO(rowData);
        break;
      default:
        console.warn('Unhandled action type:', actionType);
    }
  }

  handleView(item: any): void {
    const originalItem = this.allItems.find((i: any) => i.id === item.id);
    if (!originalItem) {
      this.showAlert('Invalid item selected.');
      return;
    }

    this.selectedReqMasId = originalItem.id;
    this.poViewModalOpen = true;
    this.cdr.detectChanges(); // Force open
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
  }

  closePOViewModal(): void {
    this.poViewModalOpen = false;
    this.selectedReqMasId = 0;
    this.cdr.detectChanges();
  }

  handleClickToPO(item: any): void {
    if (!item || !item.id) return;

    const originalItem = this.allItems.find((i) => i.id === item.id);
    if (!originalItem) return;

    const materialId = originalItem.mMatReqMasLink?.length
      ? originalItem.mMatReqMasLink[0].materialID
      : 0;

    console.log('Redirect Data:', {
      ReqMasId: originalItem.id,
      SiteIdValue: originalItem.siteID,
      MaterialId: materialId,
    });

    this.router.navigate(['/purchase-order'], {
      queryParams: {
        ReqMasId: originalItem.id,
        TypeValue: 'CR',
        From: 'PO',
        ProjectIdValue: originalItem.projectID,
        SiteIdValue: originalItem.siteID,
        TypeOriginal: '0',
        MaterialId: materialId,
      },
      state: {
        from: "pending-po",
      },
    });
  }
}
