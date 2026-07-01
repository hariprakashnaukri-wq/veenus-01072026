import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { TransferAcknowledgementService } from '../../../Materials/Entry-Part/transfer-acknowledgement/transfer-acknowledgement.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { TransferAcknowledgementDifferenceModel } from '../../../ui/Approvals/transfer-acknowledgement-difference-model/transfer-acknowledgement-difference-model';

@Component({
  selector: 'app-transfer-acknowledgement-difference',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, FormsModule, TransferAcknowledgementDifferenceModel],
  templateUrl: './transfer-acknowledgement-difference.component.html'
})
export class TransferAcknowledgementDifferenceComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Transfer Acknowledgement Difference',
    redirectURL: '/transfer-acknowledgement-difference',
    listRoute: '/transfer-acknowledgement-difference',
    rightButtonText: '',
    isListScreen: true,
    skipValidation: true
  };

columns: TableColumn[] = [
  { key: 'sno', label: 'S.No' },
  { key: 'ackNo', label: 'Ack No', wrapText: true },
  { key: 'ackDate', label: 'Ack Date', wrapText: true },
  { key: 'fromProject', label: 'From Project', wrapText: true },
  { key: 'toProject', label: 'To Project', wrapText: true },
  { key: 'toSite', label: 'To Site', wrapText: true },
  { key: 'transNo', label: 'Trans No', wrapText: true },
  { key: 'transferDate', label: 'Transfer Date', wrapText: true },
  { key: 'preparedBy', label: 'Prepared By', wrapText: true }
];

  listData: any[] = [];
  loading = false;

  // View modal state
  showViewModal = false;
  selectedTransId = 0;

  constructor(
    private ackService: TransferAcknowledgementService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
    }
  }

loadData(): void {
  this.loading = true;
  this.listData = [];
  this.cdr.detectChanges();
  this.ackService.getAllTransferDiff().subscribe({
    next: (response) => {
      if (response && response.success && response.result) {
        const rawArray = Array.isArray(response.result) ? response.result : [response.result];
        this.listData = rawArray.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          ackNo: (item.AcknowledgeNo || '').trim(),
          ackDate: this.formatDate(item.AckDate),
          fromProject: (item.FrProject || '').trim(),
          toProject: (item.ToProject || '').trim(),
          toSite: (item.ToSite || '').trim(),
          transNo: (item.TransferNo || '').trim(),
          transferDate: this.formatDate(item.Transdate),
          preparedBy: (item.preparedby || '').trim()
        }));
      } else {
        this.listData = [];
      }
      this.loading = false;
      this.cdr.detectChanges();
    },
    error: (err) => {
      this.loading = false;
      this.cdr.detectChanges();
    }
  });
}

  onView(row: any): void {
    this.selectedTransId = row.id;
    this.showViewModal = true;
    this.cdr.detectChanges();
  }

  onCloseModal(): void {
    this.showViewModal = false;
    this.selectedTransId = 0;
    this.loadData();
  }

  formatDate(dateString: string): string {
    if (!dateString || dateString === '0001-01-01') return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      const day = String(date.getDate()).padStart(2, '0');
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const year = date.getFullYear();
      return `${day} ${monthNames[date.getMonth()]} ${year}`;
    } catch (e) {
      return dateString;
    }
  }
}
