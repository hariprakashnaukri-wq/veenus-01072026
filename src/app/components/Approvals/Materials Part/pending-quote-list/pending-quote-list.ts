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
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { PendingQuoteViewModel } from "../../../ui/Approvals/pending-quote-view-model/pending-quote-view-model";
import { generateQuoteComparisonPDF, QuoteComparisonResponse } from './quote-comparison-pdf.service';

interface PendingQuoteItem {
  id: number;
  reqMasId: number;
  projectName: string;
  siteName: string;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  createdName: string;
  quoteCount: number;
  projectId: number;
  siteId: number;
}

@Component({
  selector: 'app-pending-quote',
  standalone: true,
  imports: [
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    ConfirmModalComponent,
    AlertModalComponent,
    PendingQuoteViewModel,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './pending-quote-list.html',
})
export class PendingQuoteComponent implements OnInit, OnDestroy {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  loading = false;
  error = '';
  pendingQuoteData: any[] = [];
  allItems: PendingQuoteItem[] = [];
  isMobileSession: boolean = false;

  viewModalOpen = false;
  selectedRow: any = null;
  showAlertModal = false;
  alertMessage = '';
  alertType: 'error' | 'warning' | 'info' = 'error';

  // Submit confirm modal state
  submitConfirmOpen = false;
  submitActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  submitErrorMessage = 'Failed to submit quote. Please try again.';
  submitSuccessMessage = 'Quote submitted successfully!';
  pendingSubmitRow: any = null;

  // Quote Comparison PDF state
  isGeneratingComparison = false;

  // Deep link handling
  private accessToken: string | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Pending Quote',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  visibleActions: string[] = ['view', 'quote', 'comparison', 'submit'];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', width: '60px', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'reqOrdNo', label: 'Request No' },
    { key: 'reqOrdDate', label: 'Request Date' },
    { key: 'reqdueDate', label: 'Due Date' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'quoteCount', label: 'Quote Count', align: 'center' },
  ];

  pendingQuoteCustomActions: ActionButton[] = [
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
      type: 'quote',
      label: 'Quote',
      colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-4 py-1 rounded-md text-xs font-medium',
      tooltip: 'Create Quote',
    },
    {
      type: 'submit',
      label: 'Submit',
      colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-4 py-1 rounded-md text-xs font-medium',
      tooltip: 'Submit Quote',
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
      this.handleDeepLinkParams();
      this.loadPendingQuotes();
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Handle accessToken from query params + Auto trigger comparison
  // ───────────────────────────────────────────────────────────────────────────
  private handleDeepLinkParams(): void {
    this.route.queryParams.subscribe((params) => {
      const accessToken = params['accessToken'] || params['access_token'];
      const reqMasId = params['reqMasId'] || params['req_mas_id'];

      if (accessToken) {
        this.accessToken = accessToken;
        this.isMobileSession = true;          // ← ADD THIS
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
      queryParams['reqMasId'] = reqMasId;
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
  // Load & Table
  // ───────────────────────────────────────────────────────────────────────────

  loadPendingQuotes(): void {
    this.loading = true;
    this.error = '';
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetPendingQuote`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.allItems = response.result.map((item: any) => ({
            id: item.materialReqOrdMasId,
            reqMasId: item.materialReqOrdMasId,
            projectName: item.projectName?.trim() || '-',
            siteName: item.siteName?.trim() || '-',
            reqOrdNo: item.reqOrdNo?.trim() || '-',
            reqOrdDate: item.reqOrdDate || '-',
            reqdueDate: item.reqDueDate || '-',
            createdName: item.CreatedByName?.trim() || '-',
            quoteCount: item.qCount ?? 0,
            projectId: item.projectID || item.projectId || 0,
            siteId: item.siteID || item.siteId || 0,
          }));

          this.pendingQuoteData = this.allItems.map((item, index) => ({
            ...item,
            sno: index + 1,
          }));
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error(err);
        this.error = 'Failed to load pending quotes';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onCustomAction(event: any): void {
    const actionType = event?.action || 'view';
    const row = event?.row || event;

    switch (actionType) {
      case 'view':
        this.handleView(row);
        break;
      case 'quote':
        this.handleQuote(row);
        break;
      case 'comparison':
        this.handleQuoteComparison(row);
        break;
      case 'submit':
        this.openSubmitConfirm(row);
        break;
      default:
        console.warn('Unhandled action:', actionType);
    }
  }

  handleView(row: any): void {
    if (!row?.id) {
      this.showAlert('Invalid item selected.', 'warning');
      return;
    }
    const original = this.allItems.find((i) => i.id === row.id);
    if (!original) {
      this.showAlert('Quote not found.', 'error');
      return;
    }
    this.selectedRow = original;
    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRow = null;
    this.cdr.detectChanges();
  }

  handleQuote(row: any): void {
    if (!row?.id) {
      this.showAlert('Invalid item selected.', 'warning');
      return;
    }

    const original = this.allItems.find((i) => i.id === row.id);
    if (!original) {
      this.showAlert('Quote data not found.', 'error');
      return;
    }

    if (!original.projectId || !original.siteId) {
      this.showAlert('Project or Site information is missing.', 'warning');
      return;
    }

    this.router.navigate(['/supplier-quotation'], {
      queryParams: {
        req_mas_id: original.reqMasId,
        projectid: original.projectId,
        siteid: original.siteId,
        Type: 1,
        frompage: 'pending-quote-list'
      },
    });
  }

  handleQuoteComparison(row: any): void {
    if (!row?.id) {
      this.showAlert('Invalid item selected.', 'warning');
      return;
    }
    const original = this.allItems.find((i) => i.id === row.id);
    if (!original) return;

    const reqMasId = original.reqMasId ?? original.id;
    this.autoTriggerQuoteComparison(reqMasId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Submit confirm flow
  // ───────────────────────────────────────────────────────────────────────────

  openSubmitConfirm(row: any): void {
    console.log('Opening submit confirm for row:', row);

    if (!row?.quoteCount) {
      this.showAlert('Quote count is zero. Cannot submit an empty quote.');
      return;
    }

    if (!row?.id) {
      this.showAlert('Invalid item selected.');
      return;
    }

    this.pendingSubmitRow = row;
    this.submitActionStatus = 'idle';
    this.submitConfirmOpen = true;
    this.cdr.detectChanges();
  }

  onSubmitConfirmed(): void {
    const row = this.pendingSubmitRow;
    const original = this.allItems.find((i) => i.id === row?.id);
    if (!original) return;

    const reqMasId = original.reqMasId ?? original.id;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/SubmitQuote?reqmasId=${reqMasId}`;

    this.submitActionStatus = 'processing';
    this.cdr.detectChanges();

    this.http.put<any>(apiUrl, {}).subscribe({
      next: (response) => {
        if (response?.success) {
          this.submitActionStatus = 'success';
          this.submitSuccessMessage = response.message || 'Quote submitted successfully!';
        } else {
          this.submitActionStatus = 'error';
          this.submitErrorMessage = response?.message || 'Failed to submit quote.';
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.closeSubmitConfirm();
          this.loadPendingQuotes();
        }, 2600);
      },
      error: (err: HttpErrorResponse) => {
        console.error(err);
        this.submitActionStatus = 'error';
        this.submitErrorMessage = 'Failed to submit quote. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  onSubmitCancelled(): void {
    this.closeSubmitConfirm();
  }

  closeSubmitConfirm(): void {
    this.submitConfirmOpen = false;
    this.pendingSubmitRow = null;
    this.submitActionStatus = 'idle';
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

  // Cleanup
  ngOnDestroy(): void {
    localStorage.removeItem('temp_access_token');
  }
}
