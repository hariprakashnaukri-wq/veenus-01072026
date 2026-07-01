import {
  ChangeDetectorRef,
  Component,
  Inject,
  OnInit,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-stage-rate-fixing-verification-pending',
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './subcontractor-stage-wise-verification-pending.html',
})
export class SubcontractorStageWiseVerificationPending implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';
  alertModalType: 'error' | 'warning' | 'info' = 'error';

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Stage Rate Fixing Verification Pending',
    redirectURL: '/subcontractor-stage-wise-rate-fixing-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,  // hides the top-right List button
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno',                    label: 'Sno' },
    { key: 'stageRateFixNo',         label: 'RateFixing No' },
    { key: 'stageRateFixDate',       label: 'Date' },
    { key: 'projectName',            label: 'Project Name' },
    { key: 'siteName',               label: 'Site Name' },
    { key: 'subcontractName',        label: 'Sub-Contractor Name' },
    { key: 'rateFixMainCategoryName',label: 'Main Category' },
    { key: 'rateFixtypeName',        label: 'Work Order Type' },
    { key: 'netAmount',              label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'createName',             label: 'Prepared By' },
  ];

  // ─── Custom Action Buttons — same pattern as NMR ───────────────────────────
  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-blue-600 hover:bg-blue-50',
      tooltip: 'Verify this record',
    },
  ];

  columnTotals: { [key: string]: number } = {};

  // ─── Table Data ────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error = '';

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


  // http://192.168.0.250:8080/cms_dev_api/api/TermsAndCondition/AddTermsAndConditionStageWiseFix
  // {"id":0,"termsCond":"this is testing one","active":true,"createdBy":1,"createdDate":"2026-03-31T05:05:27.584Z"}

// http://192.168.0.250:8080/cms_dev_api/api/TermsAndCondition/AddTermsAndConditionStageWiseFix
// {
//   "id": 0,
//   "termsAndCondition": "string",
//   "active": true,
//   "createdBy": 0,
//   "createdDt": "2026-03-31T05:07:15.916Z"
// }

  // ─── Load List ─────────────────────────────────────────────────────────────
  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetSubcontStageWiseRateFixingVerificationPending`
      )
      .subscribe({
        next: (res) => {
          this.loading = false;
          if (!res?.result?.length) {
            this.listData = [];
            this.cdr.detectChanges();
            return;
          }

          this.listData = res.result.map((item: any, index: number) => ({
            sno:                     index + 1,
            id:                      item.StageRateFixId,
            stageRateFixNo:          item.StageRateFixNo          || '-',
            stageRateFixDate:        item.StageRateFixDate        || '-',
            projectName:             item.ProjectName             || '-',
            siteName:                item.SiteName                || '-',
            subcontractName:         item.SubcontractName         || '-',
            rateFixMainCategoryName: item.RateFixMainCategoryName || '-',
            rateFixtypeName:         item.RateFixtypeName         || '-',
            netAmount:               item.NetAmount               ?? 0,
            createName:              item.CreateName              || '-',
          }));

          this.columnTotals = {
            netAmount: this.listData.reduce((sum, r) => sum + (r.netAmount || 0), 0),
          };

          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.error = 'Failed to load verification pending records. Please try again.';
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Action Dispatcher — same pattern as NMR ──────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    switch (event.action) {
      case 'verify': this.handleVerify(event.row); break;
      default: console.warn('Unknown action:', event.action);
    }
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-stage-wise-rate-fixing'], {
      queryParams: { id: item.id, mode: 'view', from:'subcontractor-stage-wise-verification-pending' },
    });
  }

  handleVerify(item: any): void {
    this.router.navigate(['/subcontractor-stage-wise-rate-fixing'], {
      queryParams: { id: item.id, mode: 'verify', from:'subcontractor-stage-wise-verification-pending' },
    });
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlert(message: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.alertModalMessage = message;
    this.alertModalType = type;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
