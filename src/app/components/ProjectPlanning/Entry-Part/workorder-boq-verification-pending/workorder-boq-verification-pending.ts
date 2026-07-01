import {
  ChangeDetectorRef, Component, OnInit, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';   // ← Add this

import {
  ActionButton, DataTableComponent, TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent, SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

import { environment } from '../../../../../environment/environment';   // ← Add this
import { AuthService } from '../../../../services/api/auth/auth.service';

@Component({
  selector: 'app-workorder-direct-verify',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './workorder-boq-verification-pending.html',
})
export class WorkorderBoqVerificationPending implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Work Order Boq Verification',
    redirectURL: '/workorder-boq-list',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'workOrderNo', label: 'Work Order No' },
    { key: 'entryDate', label: 'Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub Contractor' },
    { key: 'workOrderAmount', label: 'Work Order Amt', type: 'currency', align: 'right' },
    { key: 'netAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'createdName', label: 'Prepared By' },
    // { key: 'verifyStatus', label: 'Verify Status' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'verify',
      label: 'Verify',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Verify this work order',
    },
  ];

  columnTotals: { [key: string]: number } = {};

  // ─── Data ──────────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error: string | null = null;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private http: HttpClient,           // ← Added
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadList();
  }

  // ─── Load List ─────────────────────────────────────────────────────────────
  loadList(): void {
    this.loading = true;
    this.error = null;
    this.listData = [];

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetWorkOrderVerificationPendingBOQ`
    ).subscribe({
      next: (res) => {
        this.loading = false;

        if (res?.success && Array.isArray(res.result)) {
          this.listData = res.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            workOrderNo: item.workOrderNo || '-',
            entryDate: this.formatDate(item.entryDate),
            projectName: item.projectName || '-',
            siteName: item.siteName || '-',
            subContractorName: item.subContractorName || '-',
            workOrderAmount: item.workOrderAmount ?? 0,
            netAmount: item.netAmount ?? 0,
            createdName: item.createdName || '-',
            verifyStatus: this.getVerifyLabel(item.verifyStatus),
            _raw: item,
          }));

          // Calculate totals
          this.columnTotals = {
            workOrderAmount: this.listData.reduce((sum, row) => sum + (row.workOrderAmount || 0), 0),
            netAmount: this.listData.reduce((sum, row) => sum + (row.netAmount || 0), 0),
          };
        } else {
          this.error = 'Invalid response format from server.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to load pending verification list.';
        console.error('Verification list error:', err);
        this.cdr.detectChanges();
      }
    });
  }

  // ─── Label Helpers ─────────────────────────────────────────────────────────
  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  getVerifyLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Verified';
    return val;
  }

  // ─── Navigation ────────────────────────────────────────────────────────────
  handleView(item: any): void {
    this.router.navigate(['/workorder-boq'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'workorder-boq-verification-pending'
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    if (action === 'verify') {
      this.router.navigate(['/workorder-boq'], {
        queryParams: {
          id: row.id,
          mode: 'verify',
          fromPage: 'workorder-boq-verification-pending'
        },
      });
    }
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────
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
