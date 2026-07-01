import {
  Component,
  ChangeDetectorRef,
  OnInit,
  Inject,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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
import { ConfirmModalComponent } from '../../../../shared/form/modal/confirm-modal/confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

@Component({
  selector: 'app-subcontractor-bill-generation-verification-pending',
  standalone: true,
  imports: [
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    ConfirmModalComponent,
    AlertModalComponent,
  ],
  templateUrl: './subcontractor-bill-generation-verification-pending.html',
})
export class SubcontractorBillGenerationVerificationPending implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  loading = false;
  error = '';
  listData: any[] = [];

  showAlertModal = false;
  alertMessage = '';

  verifyConfirmOpen = false;
  verifyActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  verifySuccessMessage = 'Bill verified successfully!';
  verifyErrorMessage = 'Failed to verify bill. Please try again.';
  pendingVerifyRow: any = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Bill Verification Pending',
    redirectURL: '/subcontractor-bill-generation-list',
    rightButtonText: 'List',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center', width: '60px' },
    { key: 'workNo', label: 'Entry No' },
    { key: 'workDate', label: 'Date', align: 'center' },
    { key: 'billNo', label: 'Bill No', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'billStatus', label: 'Bill Status', align: 'center' },
    { key: 'netPayAmount', label: 'Net Pay Amt', type: 'currency', align: 'right' },
    { key: 'PreparedByName', label: 'Prepared By' },
  ];

  visibleActions: string[] = ['verify'];

  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify Bill',
    },
  ];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadList();
    }
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetToBeVerifiedBillBoq`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.listData = res.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            workNo: (item.workNo || '').trim(),
          }));
        } else {
          this.listData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.error = err?.error?.message || 'Failed to load verification pending list.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onCustomAction(event: any): void {
    const action = event?.action || '';
    const row = event?.row || event;
    if (action === 'verify') {
      this.openVerifyConfirm(row);
    }
  }

  openVerifyConfirm(row: any): void {
    if (!row?.workId) {
      this.showAlert('Invalid item selected.');
      return;
    }
    this.pendingVerifyRow = row;
    this.verifyActionStatus = 'idle';
    this.verifyConfirmOpen = true;
    this.cdr.detectChanges();
  }

  onVerifyConfirmed(): void {
    const row = this.pendingVerifyRow;
    if (!row?.workId) return;
    this.router.navigate(['/subcontractor-bill-generation'], {
      queryParams: { id: row.workId, mode: 'verify', fromPage: 'subcontractor-bill-generation-verification-pending' },
    });
    this.closeVerifyConfirm();
  }

  onVerifyCancelled(): void {
    this.closeVerifyConfirm();
  }

  closeVerifyConfirm(): void {
    this.verifyConfirmOpen = false;
    this.pendingVerifyRow = null;
    this.verifyActionStatus = 'idle';
    this.cdr.detectChanges();
  }

  showAlert(message: string): void {
    this.alertMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  closeAlertModal(): void {
    this.showAlertModal = false;
    this.alertMessage = '';
    this.cdr.detectChanges();
  }
}
