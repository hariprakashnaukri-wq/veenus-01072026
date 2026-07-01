import {
  ChangeDetectorRef, Component, OnInit, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  ActionButton, DataTableComponent, TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent, SmartContainerConfig,
} from '../../../../wrappers/container/container';
import {
  FirstRowField, TableConfig,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { WorkorderDirectVerifyService } from './workorder-direct-verify.service';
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
  templateUrl: './workorder-direct-verification.html',
})
export class WorkorderDirectVerification implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // ─── Container ─────────────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Sub Contractor',
    breadcrumbSuffix: 'Work Order Verification',
    redirectURL: '/workorder-direct-list',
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
    // { key: 'workOrderAmount', label: 'Work Order Amt', type: 'currency', align: 'right' },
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

  // ─── View modal ────────────────────────────────────────────────────────────
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  detailTableConfig: TableConfig = {
    dataKey: 'workOrderItems',
    showSerialNumber: true,
    showTotal: true,
    columns: [
      { key: 'itemDescription', label: 'Item Description', type: 'text', align: 'left', width: '260px' },
      { key: 'unit', label: 'Unit', type: 'text', align: 'left', width: '80px' },
      { key: 'qty', label: 'Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'rate', label: 'Rate', type: 'number', align: 'right', width: '110px' },
      { key: 'amount', label: 'Amount', type: 'number', align: 'right', width: '130px', showSum: true },
    ],
  };

  // ─── Data ──────────────────────────────────────────────────────────────────
  listData: any[] = [];
  loading = false;
  error: string | null = null;

  // ─── Alert ─────────────────────────────────────────────────────────────────
  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private service: WorkorderDirectVerifyService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit(): void {
    this.loadList();
  }

  getApproveLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Approved';
    return val;
  }

  // ─── Load ──────────────────────────────────────────────────────────────────
  loadList(): void {
    this.loading = true;
    this.error = null;
    this.listData = [];

    this.service.getPendingVerificationList().subscribe({
      next: (res) => {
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
            workStatus: this.getWorkStatusLabel(item.workStatus),
            active: item.active === 'A' ? 'Active' : 'Inactive',
            createdName: item.createdName || '-',
            verifyStatus: this.getVerifyLabel(item.verifyStatus),
            approveStatus: this.getApproveLabel(item.approveStatus),
            _raw: item,                                         // ← store full raw object
          }));
          this.columnTotals = {
            workOrderAmount: this.listData.reduce((s, r) => s + (r.workOrderAmount || 0), 0),
            netAmount: this.listData.reduce((s, r) => s + (r.netAmount || 0), 0),
          };
        } else {
          this.error = 'Invalid response format.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to load verification list.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Label helpers ─────────────────────────────────────────────────────────
  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.split('T')[0];
  }

  getWorkStatusLabel(val: string): string {
    const map: Record<string, string> = { C: 'Completed', P: 'Pending', IP: 'In Progress' };
    return map[val] || val || '-';
  }

  getVerifyLabel(val: string): string {
    if (!val || val.trim().toUpperCase() === 'N') return 'Pending';
    if (val.trim().toUpperCase() === 'Y') return 'Verified';
    return val;
  }

  // ─── View ──────────────────────────────────────────────────────────────────
  handleView(item: any): void {
    this.router.navigate(['/workorder-direct'], {
      queryParams: {
        id: item.id,
        mode: 'view',
        fromPage: 'workorder-direct-verification-pending'
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  // ─── Custom Actions ────────────────────────────────────────────────────────
  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'verify':
        this.handleVerify(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  handleVerify(item: any): void {
    this.router.navigate(['/workorder-direct'], {
      queryParams: {
        id: item.id,
        mode: 'verify',
        fromPage: 'workorder-direct-verification-pending'
      },
    });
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
