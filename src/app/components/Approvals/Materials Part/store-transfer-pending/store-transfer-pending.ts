import {
  Component,
  ChangeDetectorRef,
  NgZone,
  OnInit,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
import { StoreTransferPendingViewModal } from '../../../ui/Approvals/store-transfer-pending-view-modal/store-transfer-pending-view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

interface StoreTransferPendingItem {
  reqOrdMasId: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  createdName: string;
  requestType: string;
  requestTypeName: string;
  projectID: number;
  projectName: string;
  siteID: number;
  siteName: string;
}

@Component({
  selector: 'app-store-transfer-pending',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    StoreTransferPendingViewModal,
    AlertModalComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './store-transfer-pending.html',
})
export class StoreTransferPendingComponent implements OnInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Store Transfer Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'reqOrdNo', label: 'Request No' },
    { key: 'reqOrdDate', label: 'Request Date' },
    { key: 'reqdueDate', label: 'Due Date' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'view',
      label: 'View',
      icon: 'view',
      tooltip: 'View Transfer Details',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'normal',
      label: 'Click to Transfer',
      tooltip: 'Process Store Transfer',
      colorClass:
        'bg-blue-600 text-white hover:bg-blue-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  allItems: StoreTransferPendingItem[] = [];
  tableData: any[] = [];
  loading = false;
  error = '';

  viewModalOpen = false;
  selectedReqOrdMasId = 0;
  selectedProjectID = 0;
  selectedProjectName = '';
  selectedSiteName = '';
  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
    }
  }

  loadData(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetAllStoreTransferPending`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res.success && Array.isArray(res.result)) {
          this.allItems = res.result.map((item: any) => ({
            reqOrdMasId: item.ReqOrdMasId || 0,
            reqOrdNo: (item.ReqOrdNo || '').trim(),
            reqOrdDate: item.ReqOrdDate || '',
            reqdueDate: item.ReqdueDate || '',
            createdName: (item.CreatedName || '').trim(),
            requestType: (item.RequestType || '').trim(),
            requestTypeName: (item.RequestTypeName || '').trim(),
            projectID: item.ProjectID || item.projectID || item.projectId || item.projectid || 0,
            projectName: (item.ProjectName || item.projectName || '').trim(),
            siteID: item.SiteID || item.siteID || 0,
            siteName: (item.SiteName || item.siteName || '').trim(),
          }));

          this.tableData = this.allItems.map((item, index) => ({
            ...item,
            sno: index + 1,
          }));
        } else {
          this.tableData = [];
          this.allItems = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('GetAllStoreTransferPending error:', err);
        this.error = 'Failed to load store transfer pending list.';
        this.tableData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onCustomAction(event: any): void {
    let actionType: string;
    let rowData: any;

    if (event && typeof event === 'object' && event.action) {
      actionType = event.action;
      rowData = event.row;
    } else {
      actionType = 'normal';
      rowData = event;
    }

    if (!actionType || !rowData) return;

    switch (actionType) {
      case 'view':
        this.handleView(rowData);
        break;
      case 'normal':
        this.handleClickToTransfer(rowData);
        break;
    }
  }

  handleView(row: any): void {
    const original = this.allItems.find(i => i.reqOrdMasId === row.reqOrdMasId);
    if (!original) {
      this.showAlert('Invalid item selected.');
      return;
    }
    this.selectedReqOrdMasId = original.reqOrdMasId;
    this.selectedProjectID = original.projectID;
    this.selectedProjectName = original.projectName;
    this.selectedSiteName = original.siteName;
    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  handleClickToTransfer(row: any): void {
    const original = this.allItems.find(i => i.reqOrdMasId === row.reqOrdMasId);
    if (!original) return;

    this.router.navigate(['/transfer-between-sites'], {
      queryParams: { reqOrdMasId: original.reqOrdMasId, isStoreTransfer: true },
    });
  }

  onCloseViewModal(): void {
    this.viewModalOpen = false;
    this.selectedReqOrdMasId = 0;
    this.selectedProjectID = 0;
    this.selectedProjectName = '';
    this.selectedSiteName = '';
    this.cdr.detectChanges();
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
}
