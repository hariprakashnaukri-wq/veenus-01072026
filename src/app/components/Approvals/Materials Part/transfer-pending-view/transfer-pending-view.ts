import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import { TransferPendingViewService, TransferPendingItem } from './transfer-pending-view.service';
import { PendingTransferViewModel } from '../../../ui/Approvals/pending-transferview-model/pending-transferview-model';

@Component({
  selector: 'app-transfer-pending-view',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    SmartContainerComponent,
    DataTableComponent,
    PendingTransferViewModel,
  ],
  templateUrl: './transfer-pending-view.html',
})
export class TransferPendingView implements OnInit {
  loading = false;
  error = '';
  transferPendingData: any[] = [];
  allItems: TransferPendingItem[] = [];

  // View Modal state
  viewModalOpen = false;
  selectedReqId: number = 0;
  selectedReqData: any = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Transfer Pending View',
    isListScreen: true,
    redirectURL: '',
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'requestNo', label: 'REQ NO' },
    { key: 'requestDate', label: 'REQ DATE' },
    { key: 'dueDate', label: 'DUE DATE' },
    { key: 'projectName', label: 'PROJECT NAME' },
    { key: 'siteName', label: 'SITE NAME' },
    { key: 'requestType', label: 'REQ TYPE' },
    { key: 'preparedBy', label: 'PREPARED BY' },
    // { key: 'approvedDate', label: 'APPROVED DATE' },
    // { key: 'approvedBy', label: 'APPROVED BY' },
  ];

  constructor(
    private service: TransferPendingViewService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

handleModalTransfer(detIds: number[]): void {
  if (this.selectedReqId > 0) {
    const queryParams: any = { reqMasId: this.selectedReqId };

    if (detIds && detIds.length > 0) {
      queryParams.detId = detIds.join(',');
    }

    this.router.navigate(['/transfer-between-projects'], { queryParams });
  }
}
  loadData(): void {
    this.loading = true;
    this.service.getAllTransferPendingView().subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.allItems = res.result;
          this.transferPendingData = res.result.map((item, index) => ({
            sno: index + 1,
            id: item.ReqMasId,
            requestNo: item.ReqOrdNo?.trim() || '-',
            requestDate: item.ReqOrdDate || '-',
            dueDate: item.ReqdueDate || '-',
            projectName: item.ProjectName?.trim() || '-',
            siteName: item.SiteName?.trim() || '-',
            requestType: item.RequestType?.trim() || '-',
            preparedBy: item.CreatedByName?.trim() || '-',
            approvedDate: item.ApproveDate || '-',
            approvedBy: item.ApproveByName?.trim() || '-',
            originalItem: item,
          }));
        } else {
          this.error = 'No data found';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching transfer pending view:', err);
        this.error = 'Failed to load data';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleView(row: any): void {
    const originalItem = row.originalItem || this.allItems.find((i: any) => i.ReqMasId === row.id);
    if (!originalItem) {
      console.error('Invalid item selected.');
      return;
    }

    this.selectedReqId = originalItem.ReqMasId;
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
