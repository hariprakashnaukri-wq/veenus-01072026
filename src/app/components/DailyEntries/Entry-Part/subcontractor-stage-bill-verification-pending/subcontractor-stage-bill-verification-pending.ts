import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-subcontractor-stage-bill-verification-pending',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './subcontractor-stage-bill-verification-pending.html',
})
export class SubcontractorStageBillVerificationPending implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Alert ────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  // ─── Container ────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Stage Bill Verification Pending',
    redirectURL: '/subcontractor-stage-bill-verification-pending',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Columns ──────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workNo', label: 'Work No' },
    { key: 'workDate', label: 'Work Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subcontractName', label: 'Sub Contractor' },
    { key: 'rateFixingMainCategoryName', label: 'Main Category' },
    { key: 'netPayAmount', label: 'Net Pay Amount', type: 'currency', align: 'right' },
    { key: 'preparedBy', label: 'Prepared By' },
  ];

  // ─── Actions ──────────────────────────────────────────────────────────────
  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this bill',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this bill',
    },
  ];

  // ─── Data ─────────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error: string | null = null;

  get columnTotals(): { [key: string]: number } {
    return {
      netPayAmount: this.listData.reduce((sum, r) => sum + (r.netPayAmount || 0), 0),
    };
  }

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  // ─── Load ─────────────────────────────────────────────────────────────────
  loadList(): void {
    this.loading = true;
    this.error = null;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/GetToBeVerifiedSubcontractorWorkQtyStageWiseBill`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.result)) {
            this.listData = res.result.map((item: any, index: number) => ({
              ...item,
              sno: index + 1,
              workNo: (item.workNo || '').trim(),
              projectName: (item.projectName || '').trim(),
              siteName: (item.siteName || '').trim(),
              subcontractName: (item.subcontractName || '').trim(),
              rateFixingMainCategoryName: (item.rateFixingMainCategoryName || '').trim(),
              preparedBy: (item.preparedBy || '').trim(),
            }));
          } else {
            this.error = 'Invalid response format';
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error loading verification pending list:', err);
          this.error = 'Failed to load records. Please try again.';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    switch (event.action) {
      case 'view':
        this.handleView(event.row);
        break;
      case 'verify':
        this.handleVerify(event.row);
        break;
      case 'delete':
        this.handleDelete(event.row);
        break;
    }
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-stage-bill-generation'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'subcontractor-stage-bill-verification-pending',
      },
    });
  }

  handleVerify(item: any): void {
    this.router.navigate(['/subcontractor-stage-bill-generation'], {
      queryParams: {
        id: item.id,
        mode: 'verify',
        fromPage: 'subcontractor-stage-bill-verification-pending',
      },
    });
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.http
      .delete<any>(
        `${environment.apiBaseUrl}/api/SubContractorWorkQtyStageWiseBill/DeleteSubcontractorWorkQtyStageWiseBill?id=${item.id}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success) {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'success';
              this.dataTable.deleteSuccessMessage = res?.message;
            }
            this.cdr.detectChanges();
            setTimeout(() => this.loadList(), 2500);
          } else {
            const msg = res?.result || res?.message || 'Failed to delete record';
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'error';
              this.dataTable.deleteErrorMessage = msg;
            }
            this.cdr.detectChanges();
          }
        },
        error: (err: HttpErrorResponse) => {
          const msg =
            err?.error?.result || err?.error?.message || err?.message || 'Failed to delete record';
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = msg;
          }
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Alert ────────────────────────────────────────────────────────────────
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
