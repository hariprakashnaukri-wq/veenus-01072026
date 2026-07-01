import {
  Component,
  ChangeDetectorRef,
  OnInit,
  Inject,
  PLATFORM_ID,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
  NgZone,
  OnDestroy,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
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
import { generateQuoteComparisonPDF, QuoteComparisonResponse } from '../pending-quote-list/quote-comparison-pdf.service';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";

interface QuoteVerificationItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqDueDate: string;
  createdByName: string;
  qCount: number;
  projectId: number;
  projectName: string;
  siteId: number;
  siteName: string;
  createdBy: number;
  remarks: string;
  appRemarks: string;
  // Local UI state
  verifyRemarks?: string;
  revertRemarks?: string;
}

@Component({
  selector: 'app-pending-quote-verification-pending',
  standalone: true,
  imports: [
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    ConfirmModalComponent,
    RevertModalComponent,
    AlertModalComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './pending-quote-verification-pending.html',
})
export class PendingQuoteVerificationPending implements OnInit, OnDestroy {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  loading = false;
  error = '';
  verificationData: any[] = [];
  allItems: QuoteVerificationItem[] = [];
  isMobileSession: boolean = false;

  showAlertModal = false;
  alertMessage = '';
  alertType: 'error' | 'warning' | 'info' = 'error';

  // Quote Comparison PDF state
  isGeneratingComparison = false;

  // Verify confirm modal state
  verifyConfirmOpen = false;
  verifyActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  verifyErrorMessage = 'Failed to verify quote. Please try again.';
  verifySuccessMessage = 'Quote verified successfully!';
  pendingVerifyRow: any = null;

  // Revert confirm modal state
  revertActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  pendingRevertRow: any = null;
  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertMessage = '';

  // Deep link handling (accessToken + auto comparison)
  private accessToken: string | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Quote Verification Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  visibleActions: string[] = ['comparison', 'verify', 'revert'];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', width: '60px', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'reqOrdNo', label: 'Request No' },
    { key: 'reqOrdDate', label: 'Request Date' },
    { key: 'reqDueDate', label: 'Due Date' },
    { key: 'createdByName', label: 'Prepared By' },
    { key: 'qCount', label: 'Quote Count', align: 'center' },
    {
      key: 'verifyRemarks',
      label: 'Verify Remarks',
      editable: true,
      inputPlaceholder: 'Enter verify remarks...',
    },
    {
      key: 'revertRemarks',
      label: 'Revert Remarks',
      editable: true,
      inputPlaceholder: 'Enter revert remarks...',
    },
  ];

  verificationCustomActions: ActionButton[] = [
    {
      type: 'comparison',
      label: 'Quote Comparison',
      iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
        </svg>`,
      colorClass: 'text-indigo-600 hover:bg-indigo-50',
      tooltip: 'Download Quote Comparison PDF',
    },
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify Quote',
    },
    {
      type: 'revert',
      label: 'Revert',
      icon: 'revert',
      colorClass: 'text-amber-600 hover:bg-amber-50',
      tooltip: 'Revert Quote',
    },
  ];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.handleDeepLinkParams();   // ← Handle accessToken + auto comparison
      this.loadVerificationPending();
    }
  }


  private handleDeepLinkParams(): void {
    this.route.queryParams.subscribe((params) => {
      const accessToken = params['accessToken'] || params['access_token'];
      const reqMasId = params['reqMasId'] || params['req_mas_id'] || params['id'];

      if (accessToken) {
        this.accessToken = accessToken;
        this.isMobileSession = true;
        localStorage.setItem('temp_access_token', accessToken);
        this.cleanUrlFromAccessToken(reqMasId);
      }

      if (reqMasId) {
        this.ngZone.run(() => {
          setTimeout(() => {
            this.autoTriggerQuoteComparison(Number(reqMasId));
          }, 400);
        });
      }
    });
  }

  private cleanUrlFromAccessToken(reqMasId?: string | number): void {
    const currentUrl = this.router.url.split('?')[0];

    const queryParams: any = {};
    if (reqMasId) {
      queryParams['reqMasId'] = reqMasId;   // optionally keep reqMasId
    }

    this.router.navigate([currentUrl], {
      queryParams,
      replaceUrl: true,
      relativeTo: this.route,
    });
  }

  private autoTriggerQuoteComparison(reqMasId: number): void {
    if (!reqMasId || this.isGeneratingComparison) return;

    console.log(`[Auto Quote Comparison] Triggered for reqMasId: ${reqMasId}`);

    this.isGeneratingComparison = true;
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetQuoteComparison?reqMasId=${reqMasId}`;

    this.http.get<QuoteComparisonResponse>(apiUrl).subscribe({
      next: async (response) => {
        this.isGeneratingComparison = false;
        this.cdr.detectChanges();

        if (!response?.success || !Array.isArray(response?.result) || response.result.length === 0) {
          this.showAlert(
            typeof response?.result === 'string'
              ? response.result
              : 'No quote comparison data found for this request.'
          );
          return;
        }

        try {
          // Pass response.summary so grandTotal & gstAmount come directly from the API
          await generateQuoteComparisonPDF(response.result, this.http, response.summary);
        } catch (err) {
          console.error('[QuoteComparison] PDF generation failed:', err);
          this.showAlert('Error generating Quote Comparison PDF. Please try again.');
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('[QuoteComparison] API call failed:', err);
        this.isGeneratingComparison = false;
        this.cdr.detectChanges();
        this.showAlert('Failed to fetch quote comparison data. Please try again.');
      },
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Existing Methods
  // ───────────────────────────────────────────────────────────────────────────

  loadVerificationPending(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetQuoteVerificationPending`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.allItems = response.result.map((item: any) => ({
            id: item.id,
            reqOrdNo: item.reqOrdNo?.trim() || '-',
            reqOrdDate: item.reqOrdDate || '-',
            reqDueDate: item.reqdueDate || '-',
            createdByName: item.CreatedByName?.trim() || '-',
            qCount: item.qCount ?? 0,
            projectId: item.ProjectId,
            projectName: item.projectName?.trim() || '-',
            siteId: item.siteID,
            siteName: item.siteName?.trim() || '-',
            createdBy: item.createdBy,
            remarks: item.remarks || '',
            appRemarks: item.appRemarks || '',
            verifyRemarks: '',
            revertRemarks: '',
          }));

          this.verificationData = this.allItems.map((item, index) => ({
            ...item,
            sno: index + 1,
          }));
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error(err);
        this.error = 'Failed to load quote verification data';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onCustomAction(event: any): void {
    const actionType = event?.action || '';
    const row = event?.row || event;

    switch (actionType) {
      case 'comparison':
        this.handleQuoteComparison(row);
        break;
      case 'verify':
        this.openVerifyConfirm(row);
        break;
      case 'revert':
        this.openRevertConfirm(row);
        break;
      default:
        console.warn('Unhandled action:', actionType);
    }
  }

  onCellValueChange(event: { row: any; key: string; value: string }): void {
    const item = this.allItems.find(i => i.id === event.row?.id);
    if (!item) return;

    if (event.key === 'verifyRemarks') {
      item.verifyRemarks = event.value;
    } else if (event.key === 'revertRemarks') {
      item.revertRemarks = event.value;
    }

    const tableItem = this.verificationData.find(d => d.id === event.row?.id);
    if (tableItem) {
      tableItem[event.key] = event.value;
    }
  }

  // Quote Comparison (manual + auto both use same logic)
  handleQuoteComparison(row: any): void {
    if (!row?.id) {
      this.showAlert('Invalid item selected.');
      return;
    }

    const original = this.allItems.find(i => i.id === row.id);
    if (!original) return;

    const reqMasId = original.id;
    this.autoTriggerQuoteComparison(reqMasId);
  }

  // Verify flow (unchanged)
  openVerifyConfirm(row: any): void {
    if (!row?.id) {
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
    const original = this.allItems.find(i => i.id === row?.id);
    if (!original) return;

    const remarks = original.verifyRemarks?.trim() || '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/ApproveOrVerify`;

    const params = {
      reqMasId: original.id,
      isApprove: false,
      Remarks: remarks
    };

    this.verifyActionStatus = 'processing';
    this.cdr.detectChanges();

    this.http.put<any>(apiUrl, {}, { params }).subscribe({
      next: (response) => {
        if (response?.success) {
          this.verifyActionStatus = 'success';
          this.verifySuccessMessage = response.message || 'Quote verified successfully!';
        } else {
          this.verifyActionStatus = 'error';
          this.verifyErrorMessage = response?.message || 'Failed to verify quote.';
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.closeVerifyConfirm();
          this.loadVerificationPending();
        }, 2000);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Verify API Error:', err);
        this.verifyActionStatus = 'error';
        this.verifyErrorMessage = err.error?.message || 'Failed to verify quote. Please try again.';
        this.cdr.detectChanges();
      },
    });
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

  // Revert flow (unchanged)
  openRevertConfirm(row: any): void {
    if (!row?.id) {
      this.showAlert('Invalid item selected.');
      return;
    }

    if (!row?.revertRemarks) {
      this.showAlert('Please enter revert remarks.');
      return;
    }

    const original = this.allItems.find(i => i.id === row.id);
    if (!original) return;

    this.revertDetails = [
      { label: 'REQ NO', value: original.reqOrdNo?.trim() || '-' },
      { label: 'PROJECT', value: original.projectName || '-' },
      { label: 'SITE', value: original.siteName || '-' },
      { label: 'PREPARED BY', value: original.createdByName || '-' },
    ];

    this.pendingRevertRow = row;
    this.revertActionStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  onRevertConfirmed(): void {
    const row = this.pendingRevertRow;
    const original = this.allItems.find(i => i.id === row?.id);
    if (!original) return;

    const remarks = original.revertRemarks?.trim() || '';

    if (!remarks) {
      this.revertActionStatus = 'error';
      this.revertMessage = 'Please enter revert remarks before proceeding.';
      this.cdr.detectChanges();
      return;
    }

    this.revertActionStatus = 'processing';
    this.revertMessage = '';
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/RevertQuote?reqmasId=${original.id}`;

    const payload = {
      reqMasId: original.id,
      remarks: remarks
    };

    this.http.put<any>(apiUrl, payload).subscribe({
      next: (response) => {
        if (response?.success) {
          this.revertActionStatus = 'success';
          this.revertMessage = response.message || 'Quote reverted successfully!';
        } else {
          this.revertActionStatus = 'error';
          this.revertMessage = response?.message || 'Failed to revert quote.';
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.closeRevertModal();
          this.loadVerificationPending();
        }, 2200);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Revert API Error:', err);
        this.revertActionStatus = 'error';
        this.revertMessage = err.error?.message || err.error?.result || 'Failed to revert quote. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.pendingRevertRow = null;
    this.revertActionStatus = 'idle';
    this.revertMessage = '';
    this.revertDetails = [];
    this.cdr.detectChanges();
  }

  showAlert(message: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  closeAlertModal(): void {
    this.showAlertModal = false;
    this.alertMessage = '';
    this.cdr.detectChanges();
  }

  // Cleanup token on destroy
  ngOnDestroy(): void {
    localStorage.removeItem('temp_access_token');
  }
}
