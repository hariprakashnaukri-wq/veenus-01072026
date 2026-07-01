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
import { SiteRequestApprovalService } from './site-request-approval-pending.service';
import { ToastService } from '../../../../shared/ui/toast/ToastService';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import {
  FirstRowField,
  TableConfig,
  ViewModalComponent,
} from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-site-request-approval-pending',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    ViewModalComponent,
    AlertModalComponent,
  ],
  templateUrl: './site-request-approval-pending.component.html',
})
export class SiteRequestApprovalPendingComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal = false;
  alertModalMessage = '';
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals / Materials',
    breadcrumbSuffix: 'Site Request Approval Pending',
    redirectURL: '/site-request-approval-pending',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'reqOrdNo', label: 'Req No' },
    { key: 'reqOrdDate', label: 'Req Date' },
    { key: 'reqdueDate', label: 'Req Due Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'requestType', label: 'Request Type' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'verifyName', label: 'Verified By' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this request',
    },
    {
      type: 'delete',
      label: 'Delete',
      icon: 'delete-action',
      colorClass: 'text-red-600 hover:bg-red-50',
      tooltip: 'Delete this request',
    },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'mMatReqMasLink',
    showSerialNumber: true,
    showTotal: false,
    width: 'max-w-7xl',
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '80px' },
      { key: 'reqDescription', label: 'Description', type: 'text', align: 'left', width: '140px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'balQty', label: 'Bal Qty', type: 'number', align: 'right', width: '90px' },
      { key: 'reqQty', label: 'Req Qty', type: 'number', align: 'right', width: '80px' },
      { key: 'remarks', label: 'Remarks', type: 'text', align: 'left', width: '120px' },
    ] as any,
  };

  listData: any[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private approvalService: SiteRequestApprovalService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  loadList(): void {
    this.loading = true;
    this.error = null;

    this.approvalService.getApprovalPendingList().subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.listData = response.result.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reqOrdNo: (item.reqOrdNo || '').trim(),
            reqOrdDate: this.formatDate(item.reqOrdDate),
            reqdueDate: this.formatDate(item.reqdueDate),
            requestType: this.getRequestTypeLabel(item.requestType),
            createdName: item.createdName || '-',
            verifyName: item.verifyName || '-',
          }));
        } else {
          this.listData = [];
          this.error = 'No pending approvals found.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.error = err?.error?.message || 'Failed to load pending approvals.';
        this.listData = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleView(item: any): void {
    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/GetPreIndentByID?id=${item.id}`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.showAlert(response?.message || 'Failed to load request details.');
          this.viewModalOpen = false;
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const data = response.result;

        this.viewModalFirstRowConfig = [
          { isConfig: true, maxFieldsInFirstRow: 4 },
          { label: 'REQ NO', value: (data.reqOrdNo || '').trim(), class: 'font-bold' },
          { label: 'REQ DATE', value: this.formatDate(data.reqOrdDate), isDate: true },
          { label: 'DUE DATE', value: this.formatDate(data.reqdueDate), isDate: true },
          { label: 'PROJECT NAME', value: data.projectName || '-', truncate: true, maxWidth: '280px', truncateLength: 80 },
          { label: 'SITE NAME', value: data.siteName || '-', truncate: true, maxWidth: '280px', truncateLength: 80 },
          { label: 'REQ TYPE', value: this.getRequestTypeLabel(data.requestType) },
          { label: 'PREPARED BY', value: data.createdName || '-' },
          { label: 'VERIFIED BY', value: data.verifyName || '-' },
          { label: 'REMARKS', value: data.reqRemarks || '-', truncate: true, maxWidth: '320px', truncateLength: 80 },
        ];

        const materials = (data.mMatReqMasLink || []).map((m: any) => ({
          materialName: m.materialName || '-',
          scaleName: m.scaleName || '-',
          reqDescription: m.reqDescription || '-',
          stockQty: Number(m.stockQty) || 0,
          balQty: Number(m.balQty) || 0,
          reqQty: Number(m.reqQty) || 0,
          remarks: m.remarks || '',
        }));

        this.selectedRowForView = { ...data, mMatReqMasLink: materials };
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.showAlert(err?.error?.message || 'Failed to load request details.');
        this.viewModalOpen = false;
        this.loadingViewData = false;
        this.cdr.detectChanges();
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

  handleCustomAction(event: { action: string; row: any }): void {
    const { action, row } = event;
    switch (action) {
      case 'view':
        this.handleView(row);
        break;
      case 'approve':
        this.handleApprove(row);
        break;
      case 'delete':
        this.handleDelete(row);
        break;
      default:
        console.warn('Unknown action:', action);
    }
  }

  handleApprove(item: any): void {
    this.router.navigate(['/site-request-issue-slip'], {
      queryParams: { id: item.id, mode: 'approve', from: 'approval-pending' },
    });
  }

  handleDelete(item: any): void {
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    this.approvalService.deletePreIndent(item.id).subscribe({
      next: (response: any) => {
        if (response?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
          }
          this.cdr.detectChanges();
          setTimeout(() => this.loadList(), 2500);
        } else {
          const errorMessage = response?.message || response?.result || 'Failed to delete request';
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMessage;
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: HttpErrorResponse) => {
        const errorMessage =
          err?.error?.result || err?.error?.message || err?.message || 'Failed to delete request';
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMessage;
        }
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  getRequestTypeLabel(requestType: string): string {
    const types: Record<string, string> = {
      PO: 'General Items',
      CP: 'Asset Materials',
      G: 'General Items',
      T: 'Transfer',
    };
    const key = (requestType || '').trim().toUpperCase();
    return types[key] || (requestType || '').trim() || 'N/A';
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
