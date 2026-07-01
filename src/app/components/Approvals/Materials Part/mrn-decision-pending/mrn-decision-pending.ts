import { environment } from './../../../../../environment/environment';
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { ExportColumn, ExportService } from '../../../../services/form/export.service';
import { HttpClient } from '@angular/common/http';
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';

interface MaterialRequest {
  id: number;
  ReqNo: string;
  ReqDate: string;
  ReqDueDate: string;
  ProjectName: string;
  ReqOrdDate: string;
  Preparedby: string;
  SiteName: string;
  PurchaseType: string;
  mMatReqMasLink?: any[];
  [key: string]: any;
}

@Component({
  selector: 'app-mrn-verification-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './mrn-decision-pending.html',
})
export class MrnDecisionPending implements OnInit {
  // Revert modal properties
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;

  selectedRowForView: any = null;
  viewModalOpen = false;
  viewModalFirstRowConfig: FirstRowField[] = [];
  modalGrandTotal: number = 0;

  showDeleteErrorModal: boolean = false;
  deleteErrorMessage: string = '';

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'MRN Decision Pending List',
    redirectURL: '/mrn-request-verification',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  activeTab: 'pending' | 'verified' = 'pending';
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  private pendingRevertAction: (() => void) | null = null;

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '250px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '125px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '125px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '150px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '150px' },
    ],
  };

  pendingColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'ReqNo', label: 'REQ NO' },
    { key: 'ReqDate', label: 'REQ DATE' },
    { key: 'ReqDueDate', label: 'REQ DUE DATE' },
    { key: 'PurchaseType', label: 'REQ TYPE' },
    { key: 'ProjectName', label: 'PROJECT NAME' },
    { key: 'SiteName', label: 'SITE NAME' },
    // { key: 'Verifyby', label: 'VERIFIED BY' },
    { key: 'Preparedby', label: 'PREPARED BY' },
  ];

  pendingCustomActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this request',
    },
  ];

  pendingData: any[] = [];
  verifiedData: any[] = [];

  loadingPending: boolean = false;
  loadingVerified: boolean = false;

  errorPending: string | null = null;
  errorVerified: string | null = null;

  private readonly userId = 1;
  private readonly userType = 'A';

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private exportService: ExportService,
    private http: HttpClient,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
  }

  switchTab(tab: 'pending' | 'verified'): void {
    this.activeTab = tab;
  }

  loadPendingList(): void {
    this.loadingPending = true;
    this.errorPending = null;

    this.http
      .get<{ success: boolean; result: MaterialRequest[] }>(
        `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetDecisionPendingList`,
        {
          params: {
            userId: this.userId.toString(),
            userType: this.userType,
          },
          headers: { accept: '*/*' },
        }
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            const result = Array.isArray(response.result) ? response.result : [];

            this.pendingData = result.map((item: MaterialRequest, index: number) => ({
              ...item,
              sno: index + 1,
            }));

            console.log('pendingData :', this.pendingData);
          } else {
            this.errorPending = 'Invalid response format';
            this.toastService.error('Failed to load pending decisions');
          }
          this.loadingPending = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading pending decisions:', err);
          this.errorPending = 'Failed to load pending decisions';
          this.toastService.error('Error loading pending decisions');
          this.loadingPending = false;
          this.cdr.detectChanges();
        },
      });
  }

  get currentCustomActions(): ActionButton[] {
    return this.pendingCustomActions;
  }

  handleView(item: any): void {
    const originalItem =
      this.activeTab === 'pending'
        ? this.pendingData.find((i) => i.id === item.id)
        : this.verifiedData.find((i) => i.id === item.id);

    if (!originalItem) return;

    this.viewModalFirstRowConfig = [
      { isConfig: true, maxFieldsInFirstRow: 4 },
      {
        label: 'REQ NO',
        value: originalItem.ReqNo || '-',
        class: 'font-bold',
      },
      {
        label: 'REQ DATE',
        value: originalItem.ReqDate || '-',
      },
      {
        label: 'DUE DATE',
        value: originalItem.ReqDueDate || '-',
      },
      {
        label: 'PROJECT NAME',
        value: originalItem.ProjectName || '-',
        truncate: true,
        maxWidth: '300px',
        truncateLength: 100,
      },
      {
        label: 'SITE NAME',
        value: originalItem.SiteName || '-',
      },
      {
        label: 'REQ TYPE',
        value: originalItem.PurchaseType || '-',
      },
      {
        label: 'PREPARED BY',
        value: originalItem.Preparedby || '-',
      },
    ];

    this.selectedRowForView = {
      mMatReqMasLink: originalItem.mMatReqMasLink || [],
    };

    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'verify':
        this.handleApprove(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  handleExport(format: string): void {
    console.log('Export as:', format);
    this.toastService.success(`Exporting data as ${format.toUpperCase()}`);
  }

  handleApprove(item: any): void {
    this.router.navigate(['/mrn-approval-form'], {
      queryParams: { id: item.id, from:"decision-pending" },
    });
  }


  // // Handle Final Approve
  // handleApprove(item: any): void {
  //   this.router.navigate(['/mrn-approval-form'], {
  //     queryParams: {
  //       id: item.id,
  //     },
  //   });
  // }

  confirmVerify(): void {
    if (!this.currentRevertId) return;

    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    // Replace with your actual revert API call if needed
    console.warn('confirmVerify: revert API not configured');
    this.revertStatus = 'error';
    this.revertMessage = 'Revert API not configured';
    this.cdr.detectChanges();
  }

  get currentData(): any[] {
    return this.activeTab === 'pending' ? this.pendingData : this.verifiedData;
  }

  get currentColumns(): TableColumn[] {
    return this.pendingColumns;
  }

  get currentLoading(): boolean {
    return this.activeTab === 'pending' ? this.loadingPending : this.loadingVerified;
  }

  get currentError(): string | null {
    return this.activeTab === 'pending' ? this.errorPending : this.errorVerified;
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.pendingRevertAction = null;
    this.cdr.detectChanges();
  }

  showAlert(): void {
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }
}
