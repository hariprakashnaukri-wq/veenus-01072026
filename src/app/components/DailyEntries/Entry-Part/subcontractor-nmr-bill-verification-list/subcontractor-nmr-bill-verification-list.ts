import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../../environment/environment';

interface NMRVerificationItem {
  workId: number;
  workNo: string;
  workDate: string;
  fromDate: string;
  toDate: string;
  billNo: string;
  entryType: string;
  netPayAmount: number;
  subcontractName: string;
  projectName: string;
  siteName: string;
  subContractorId: number;
  projectId: number;
  createdByName: string;
  [key: string]: any;
}

@Component({
  selector: 'app-nmr-verification-list',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './subcontractor-nmr-bill-verification-list.html',
})
export class NmrVerificationListComponent implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Alert modal
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Container Configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'NMR Bill Verification List',
    redirectURL: '/subcontractor-nmr-verification-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // Table columns
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'fromDate', label: 'From Date' },
    { key: 'toDate', label: 'To Date' },
    { key: 'billNo', label: 'Bill No' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractName', label: 'Sub Contractor' },
    { key: 'netPayAmount', label: 'Net Pay Amount', type: 'currency', align: 'right' },
    { key: 'createdByName', label: 'Prepared By' },
  ];

  // Custom action buttons
  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this request',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this request',
    },
  ];

  // Data & state
  pendingData: any[] = [];
  isLoading: boolean = false;
  errorMessage: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
  ) { }

  ngOnInit(): void {
    this.loadPendingList();
  }

  get currentColumnTotals(): { [key: string]: number } {
    const data = this.pendingData;
    if (!data || data.length === 0) return {};
    return {
      netPayAmount: data.reduce((sum, row) => sum + (row.netPayAmount || 0), 0)
    };
  }

  loadPendingList(): void {
    this.isLoading = true;
    this.errorMessage = null;

    const apiUrl = `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetNMRVerificationPending`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.pendingData = response.result.map((item: NMRVerificationItem, index: number) => ({
            ...item,
            sno: index + 1,
            id: item.workId,
          }));
        } else {
          this.errorMessage = 'Invalid response format';
          this.toastService.error('Failed to load pending verifications');
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error loading NMR pending list:', err);
        this.errorMessage = 'Failed to load pending verifications';
        this.toastService.error('Error loading pending verifications');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-nmr-bill-generation'], {
      queryParams: { id: item.workId ?? item.id, mode: 'view' },
    });
  }

  handleVerify(item: any): void {
    this.router.navigate(['/subcontractor-nmr-bill-generation'], {
      queryParams: {
        id: item.workId ?? item.id,
        mode: 'verify',
        frompage: 'subcontractor-nmr-bill-verification-pending',
      },
    });
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const id = item.workId ?? item.id;
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractorNMRBill/DeleteNMRBill?id=${id}`;

    this.http.delete<any>(apiUrl).subscribe({
      next: (response) => {
        if (response?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();

          setTimeout(() => {
            this.loadPendingList();
          }, 2500);
        } else {
          const errorMessage = response?.result || 'Failed to delete record';
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting NMR bill:', err);

        let errorMessage = 'Failed to delete record';
        if (err?.error?.result) {
          errorMessage = err.error.result;
        } else if (err?.error?.message) {
          errorMessage = err.error.message;
        } else if (err?.message) {
          errorMessage = err.message;
        }

        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }
        this.cdr.detectChanges();
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;

    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'verify':
        this.handleVerify(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      default:
        console.warn('Unknown action:', action);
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
}
