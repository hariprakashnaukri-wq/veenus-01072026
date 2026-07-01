import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { TransferRequestPendingViewService, TransferRequestPendingItem } from './transfer-request-pending-view.service';
import { PendingTransferRequestViewModel } from '../../../ui/Approvals/pending-transferrequestview-model/pending-transferrequestview-model';

@Component({
  selector: 'app-transfer-request-pending-view',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    SmartContainerComponent,
    DataTableComponent,
    PendingTransferRequestViewModel
  ],
  templateUrl: './transfer-request-pending-view.html',
})
export class TransferRequestPendingView implements OnInit {
  loading = false;
  error = '';
  transferRequestData: any[] = [];
  allItems: TransferRequestPendingItem[] = [];

  // View Modal state
  viewModalOpen = false;
  selectedReqId: number = 0;
  selectedReqData: any = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Transfer Request Pending View',
    isListScreen: true,
    redirectURL: ''
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'trNo', label: 'TR No' },
    { key: 'trDate', label: 'TR Date' },
    { key: 'fromProject', label: 'From Project' },
    { key: 'fromSite', label: 'From Site' },
    { key: 'toProject', label: 'To Project' },
    { key: 'preparedBy', label: 'Prepared By' },
    { key: 'approvedBy', label: 'Approved By' },
  ];

  constructor(
    private service: TransferRequestPendingViewService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.service.getAllTransferRequestPendingView().subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.allItems = res.result;
          this.transferRequestData = res.result.map((item, index) => ({
            sno: index + 1,
            id: item.id,
            trNo: item.TransferNo?.trim() || '-',
            trDate: item.TransferEntryDate || '-',
            fromProject: item.FromProjectName?.trim() || '-',
            fromSite: item.FromSiteName?.trim() || '-',
            toProject: item.ToProjectName?.trim() || '-',
            preparedBy: item.Preparedbyname?.trim() || '-',
            approvedBy: item.approvedbyname?.trim() || '-',
            originalItem: item
          }));
        } else {
          this.error = 'No data found';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching transfer request pending view:', err);
        this.error = 'Failed to load data';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  handleView(row: any): void {
    const originalItem = row.originalItem || this.allItems.find((i: any) => i.id === row.id);
    if (!originalItem) {
      console.error('Invalid item selected.');
      return;
    }

    this.selectedReqId = originalItem.id;
    this.selectedReqData = originalItem;
    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedReqId = 0;
    this.selectedReqData = null;
    this.cdr.detectChanges();
  }
}
