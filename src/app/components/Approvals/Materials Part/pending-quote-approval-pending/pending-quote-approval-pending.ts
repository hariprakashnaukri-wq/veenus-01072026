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
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';

import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { ConfirmModalComponent } from '../../../../shared/form/modal/confirm-modal/confirm-modal';
import { generateQuoteComparisonPDF, QuoteComparisonResponse } from '../pending-quote-list/quote-comparison-pdf.service';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { MobileRestrictedService } from '../../../../shared/ui/mobile-restricted/mobile-restricted.service';
import { AppConfigService } from '../../../../app-config.service';

interface QuoteApprovalItem {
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
  appRemarks: string | null;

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
    FormInputComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './pending-quote-approval-pending.html',
})
export class PendingQuoteApprovalPending implements OnInit, OnDestroy {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  loading = false;
  error = '';
  verificationData: any[] = [];
  allItems: QuoteApprovalItem[] = [];
  // Add with other properties
  isMobileSession: boolean = false;

  showSupplierApprovalModal = false;
  supplierApprovalLoading = false;
  supplierApprovalData: any[] = [];
  selectedSupplierId: number | null = null;
  selectedQuoteMasId: number | null = null;
  selectedCompanyId: number | null = null;
  companyOptions: SelectOption[] = [];
  showCompanyDropdown = false;
  pendingApproveRow: any = null;
  makePOStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  makePOMessage = '';
  autoPurchaseOrderNo: string = '';
  showAlertModal = false;
  alertMessage = '';
  alertType: 'error' | 'warning' | 'info' = 'error';

  // Quote Comparison PDF state
  isGeneratingComparison = false;
  private mobileReqMasId = 0;


  // Verify (Approve) confirm modal state
  verifyConfirmOpen = false;
  verifyActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  verifyErrorMessage = 'Failed to approve quote. Please try again.';
  verifySuccessMessage = 'Quote approved successfully!';
  pendingVerifyRow: any = null;

  // Revert confirm modal state
  revertConfirmOpen = false;
  revertActionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertErrorMessage = 'Failed to revert quote. Please try again.';
  revertSuccessMessage = 'Quote reverted successfully!';
  pendingRevertRow: any = null;

  showRevertModal = false;
  revertDetails: { label: string; value: string }[] = [];
  revertMessage = '';

  // Deep link handling
  private accessToken: string | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Quote Approval Pending',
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
      label: 'Approve Remarks',
      editable: true,
      inputPlaceholder: 'Enter approve remarks...',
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
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve Quote',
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
    private mobileRestricted: MobileRestrictedService,
    private authService: AuthService,
    private appConfig: AppConfigService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  // ngOnInit(): void {
  //   if (!isPlatformBrowser(this.platformId)) return;

  //   // Read reqMasId from query params first (needed for both mobile and web)
  //   const params = this.route.snapshot.queryParamMap;
  //   const reqMasId = Number(
  //     params.get('reqMasId') ?? params.get('req_mas_id') ?? params.get('id') ?? 0
  //   );

  //   if (this.authService.isMobileReportSession()) {
  //     this.mobileReqMasId = reqMasId;

  //     this.mobileRestricted.show({
  //       onDownload: () => {
  //         this.mobileRestricted.setGenerating(true);
  //         this.autoTriggerQuoteComparison(this.mobileReqMasId);
  //       }
  //     });
  //     return; // skip normal web init
  //   }

  //   this.handleDeepLinkParams();
  //   this.loadApprovePending();
  // }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const params = this.route.snapshot.queryParamMap;
    const isMobile = !!params.get('access_token');
    this.isMobileSession = isMobile;

    if (isMobile) {
      const reqMasId = Number(
        params.get('reqMasId') ?? params.get('req_mas_id') ?? params.get('id') ?? 0
      );
      setTimeout(() => {
        this.autoTriggerQuoteComparison(reqMasId);
      }, 400);
    } else {
      this.handleDeepLinkParams();
      this.loadApprovePending();
    }
  }


  private handleDeepLinkParams(): void {
    this.route.queryParams.subscribe((params) => {
      const accessToken = params['accessToken'];
      const reqMasId = params['reqMasId'] || params['req_mas_id'] || params['id'];

      if (accessToken) {
        this.accessToken = accessToken;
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

  openSupplierApprovalModal(row: any): void {
    if (!row?.id) {
      this.showAlert('Invalid item selected.');
      return;
    }

    this.pendingApproveRow = row;
    this.supplierApprovalData = [];
    this.selectedSupplierId = null;
    this.selectedQuoteMasId = null;
    this.selectedCompanyId = null;
    this.makePOStatus = 'idle';
    this.makePOMessage = '';
    this.showCompanyDropdown = this.appConfig.showCompanyDropdownInQuoteApproval;
    this.supplierApprovalLoading = true;
    this.showSupplierApprovalModal = true;
    this.cdr.detectChanges();

    if (this.showCompanyDropdown) {
      this.loadCompanies();
    } else {
      this.fetchCompanyByProject(row.projectId);
    }

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetSupplierQuoteApproval?reqmasId=${row.id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        this.supplierApprovalLoading = false;
        if (response?.success && Array.isArray(response.result)) {
          this.supplierApprovalData = response.result;
        } else {
          this.showAlert(response?.message || 'No supplier data found.');
          this.showSupplierApprovalModal = false;
        }
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.supplierApprovalLoading = false;
        this.showSupplierApprovalModal = false;
        this.showAlert('Failed to fetch supplier quote data.');
        this.cdr.detectChanges();
      },
    });
  }

  selectSupplierRow(item: any): void {
    this.selectedSupplierId = item.supplierId;
    this.selectedQuoteMasId = item.id;
  }

  loadCompanies(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.companyOptions = res.result.map((c: any) => ({
            value: c.id.toString(),
            label: c.companyName,
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Failed to load companies', err),
    });
  }

  onModalCompanyChange(value: string): void {
    this.selectedCompanyId = value ? Number(value) : null;
    this.autoPurchaseOrderNo = '';

    if (!this.selectedCompanyId) return;

    const today = new Date();
    const entryDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoCompanyWiseWithYearPo?CompanyId=${this.selectedCompanyId}&fieldName=PurchaseOrdNo&tableName=materialPurchaseordermaster&formName=MaterialPurOrdMas&EntryDate=${entryDate}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.autoPurchaseOrderNo = res.entryAutoNo;
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to fetch auto PO number:', err),
    });
  }

  // private fetchCompanyByProject(projectId: number): void {
  //   if (!projectId) return;
  //   const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;
  //   this.http.get<any>(apiUrl).subscribe({
  //     next: (res) => {
  //       if (res?.success && res.result?.companyId) {
  //         this.selectedCompanyId = res.result.companyId;
  //       } else {
  //         console.warn('No company found for projectId:', projectId);
  //       }
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => console.error('Failed to fetch company by project:', err),
  //   });
  // }

  // Replace fetchCompanyByProject with this:
  private fetchCompanyByProject(projectId: number): void {
    if (!projectId) return;

    const apiUrl = `${environment.apiBaseUrl}/api/SiteVoucher/GetCompanyByProject?projectId=${projectId}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res?.success && res.result?.companyId) {
          this.selectedCompanyId = res.result.companyId;
        } else {
          console.warn('No company found for projectId:', projectId);
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to fetch company by project:', err),
    });

    // Also fetch auto PO no using projectId (used when company dropdown is hidden)
    const today = new Date();
    const entryDate = `${today.getFullYear()}/${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}`;

    const autoNoUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoBasedOnEntryDate?projectId=${projectId}&fieldName=PurchaseOrdNo&tableName=MaterialPurchaseOrderMaster&formName=MaterialPurOrdMas&EntryDate=${entryDate}`;

    this.http.get<any>(autoNoUrl).subscribe({
      next: (res) => {
        if (res?.success && res.entryAutoNo) {
          this.autoPurchaseOrderNo = res.entryAutoNo;
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to fetch auto PO number by project:', err),
    });
  }

  formatIndianCurrency(amount: number): string {
    if (amount == null) return '-';
    return amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
  }

  onMakePO(): void {
    if (!this.selectedQuoteMasId || !this.pendingApproveRow?.id) {
      this.showAlert('Please select a supplier row first.', 'warning');
      return;
    }

    if (!this.selectedCompanyId) {
      this.showAlert('Please select a company.', 'warning');
      return;
    }

    this.makePOStatus = 'processing';
    this.makePOMessage = '';
    this.cdr.detectChanges();

    const original = this.allItems.find(i => i.id === this.pendingApproveRow?.id);
    const remarks = original?.verifyRemarks?.trim() || '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/ApproveOrVerify`;

    this.http.put<any>(apiUrl, {}, {
      params: {
        reqMasId: this.pendingApproveRow.id.toString(),
        isApprove: 'true',
        Remarks: remarks,
        quoteMasId: this.selectedQuoteMasId.toString(),
        companyId: this.selectedCompanyId.toString(),
        PurchaseOrderNo: this.autoPurchaseOrderNo,
      }
    }).subscribe({
      next: (response) => {
        this.ngZone.run(() => {
          if (response?.success) {
            this.makePOStatus = 'success';
            this.makePOMessage = response.message || 'PO created successfully!';
          } else {
            this.makePOStatus = 'error';
            this.makePOMessage = response?.message || 'Failed to create PO.';
          }
          this.cdr.detectChanges();

          if (response?.success) {
            setTimeout(() => {
              this.closeSupplierApprovalModal();
              this.loadApprovePending();
            }, 1800);
          }
        });
      },
      error: (err: HttpErrorResponse) => {
        this.ngZone.run(() => {
          this.makePOStatus = 'error';
          this.makePOMessage = err.error?.message || 'Failed to create PO. Please try again.';
          this.cdr.detectChanges();
        });
      },
    });
  }

  closeSupplierApprovalModal(): void {
    this.showSupplierApprovalModal = false;
    this.pendingApproveRow = null;
    this.supplierApprovalData = [];
    this.selectedSupplierId = null;
    this.selectedQuoteMasId = null;
    this.selectedCompanyId = null;
    this.makePOStatus = 'idle';
    this.makePOMessage = '';
    this.cdr.detectChanges();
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


  loadApprovePending(): void {
    this.loading = true;
    this.error = '';

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQuote/GetQuoteApprovalPending`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result)) {
          this.allItems = response.result.map((item: any) => ({
            id: item.id,
            reqOrdNo: item.reqOrdNo?.trim() || '-',
            reqOrdDate: item.reqOrdDate || '-',
            reqDueDate: item.reqdueDate || '-',
            createdByName: item.createdByName?.trim() || '-',
            qCount: item.qCount ?? 0,
            projectId: item.projectId,
            projectName: item.projectName?.trim() || '-',
            siteId: item.siteId,
            siteName: item.siteName?.trim() || '-',
            createdBy: item.createdBy || 0,
            remarks: item.Remarks || '',
            appRemarks: item.AppRemarks || '',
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
        this.error = 'Failed to load pending approvals';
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
        this.openSupplierApprovalModal(row);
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

    this.verifyActionStatus = 'processing';
    this.cdr.detectChanges();

    this.http.put<any>(apiUrl, {}, {
      params: {
        reqMasId: original.id.toString(),
        isApprove: 'true',
        Remarks: remarks
      }
    }).subscribe({
      next: (response) => {
        if (response?.success) {
          this.verifyActionStatus = 'success';
          this.verifySuccessMessage = response.message || 'Quote approved successfully!';
        } else {
          this.verifyActionStatus = 'error';
          this.verifyErrorMessage = response?.message || 'Failed to approve quote.';
        }
        this.cdr.detectChanges();

        setTimeout(() => {
          this.closeVerifyConfirm();
          this.loadApprovePending();
        }, 1800);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Approve API Error:', err);
        this.verifyActionStatus = 'error';
        this.verifyErrorMessage = err.error?.message || 'Failed to approve quote. Please try again.';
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

  // Revert flow
  openRevertConfirm(row: any): void {

    console.log('Opening revert confirm for row:', row);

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
      this.revertMessage = 'Please enter revert remarks.';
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
          this.loadApprovePending();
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

  // Cleanup
  ngOnDestroy(): void {
    localStorage.removeItem('temp_access_token');
    // this.mobileRestricted.hide();
  }
}
