import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, ActionButton } from '../../../../shared/form/app-data-table/app-data-table';
import { TransferAcknowledgementService } from '../../../Materials/Entry-Part/transfer-acknowledgement/transfer-acknowledgement.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';

@Component({
  selector: 'app-transfer-acknowledgement-pending',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, FormsModule],
  templateUrl: './transfer-acknowledgement-pending.component.html'
})

export class TransferAcknowledgementPendingComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Transfer Acknowledgement Pending',
    redirectURL: '/transfer-acknowledgement',
    listRoute: '/transfer-acknowledgement-pending',
    rightButtonText: '',
    isListScreen: true,
    skipValidation: true
  };

  transferTypeOptions = [
    { value: 'R', label: 'Against Transfer Request' },
    { value: 'A', label: 'Against MRN Approval' },
    { value: 'D', label: 'Direct' },
  ];


  columns: TableColumn[] = [
    { key: 'sno', label: 'SNo' },
    { key: 'transferNo', label: 'Transfer No', wrapText: true },
    { key: 'transDate', label: 'Transdate', wrapText: true },
    { key: 'fromProjectName', label: 'From Project', wrapText: true },
    { key: 'toProjectName', label: 'To Project', wrapText: true },
    { key: 'transferType', label: 'Transfer Type', wrapText: true },
    { key: 'dcNo', label: 'DC No', wrapText: true },
    { key: 'vehicleNo', label: 'Vehicle No', wrapText: true },
    // { key: 'approvalNo', label: 'Request NO', wrapText: true }
  ];

  customActions: ActionButton[] = [
    {
      type: 'acknowledge',
      label: 'Click To Acknowledgement',
      icon: 'verify',
      colorClass: ' text-white  text-xs! font-medium border-full flex items-center gap-1',
    }
  ];

  listData: any[] = [];
  loading = false;

  constructor(
    private ackService: TransferAcknowledgementService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
    }
  }

  // Create a lookup map for efficient conversion
  private transferTypeMap = new Map<string, string>(
    this.transferTypeOptions.map(option => [option.value, option.label])
  );

  loadData(): void {
    this.loading = true;
    this.ackService.getAllTranferAckPending().subscribe({
      next: (response) => {
        if (response && response.success && response.result) {
          const rawArray = Array.isArray(response.result) ? response.result : [response.result];

          const uniqueMap = new Map<number, any>();
          rawArray.forEach((item: any) => {
            if (!uniqueMap.has(item.id)) {
              uniqueMap.set(item.id, item);
            }
          });
          this.listData = Array.from(uniqueMap.values()).map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            transferNo: (item.transferNo || '').trim(),
            transDate: this.formatDate(item.entryDate),
            fromProjectName: item.fromProjectName,
            toProjectName: item.toProjectName,
            transferType: this.getTransferTypeLabel((item.entryType || '').trim()),
            dcNo: item.dcNo,
            vehicleNo: item.vehicleName,
            approvalNo: item.approvalNo || '-',
          }));
        } else {
          this.listData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading pending list:', err);
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }


  getTransferTypeLabel(value: string): string {
    if (!value) return '-';
    return this.transferTypeMap.get(value) || value;
  }

  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'acknowledge') {
      this.router.navigate(['/transfer-acknowledgement'], { queryParams: { pendingId: event.row.id } });
    }
  }

  formatDate(dateString: string): string {
    if (!dateString || dateString === '0001-01-01') return '-';

    const datePart = dateString.split('T')[0];
    const [year, month, day] = datePart.split('-');

    if (!year || !month || !day) return '-';

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[parseInt(month, 10) - 1];

    return `${day}-${monthName}-${year}`;
  }

}
