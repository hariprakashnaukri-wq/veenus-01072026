import {
  ChangeDetectorRef,
  Component,
  Inject,
  NgZone,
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
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

const BASE_URL = `${environment.apiBaseUrl}/api`;

@Component({
  selector: 'app-contra-voucher-list',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './contra-voucher-list.html',
})
export class ContraVoucherList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  showAlertModal = false;
  alertModalMessage = '';
  alertModalType: 'error' | 'warning' | 'info' = 'error';

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Accounts',
    breadcrumbSuffix: 'Contra Voucher List',
    redirectURL: '/contra-voucher',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno',               label: 'S.No' },
    { key: 'contraVoucherNo',   label: 'Voucher No' },
    { key: 'contraVoucherDate', label: 'Voucher Date' },
    { key: 'voucherType',       label: 'Voucher Type' },
    { key: 'companyName',       label: 'Company' },
    { key: 'fromBankName',      label: 'From Bank' },
    { key: 'toBankName',        label: 'To Bank' },
    { key: 'particulars',       label: 'Particulars' },
    { key: 'contraVoucherAmount', label: 'Amount', type: 'currency', align: 'right' },
    { key: 'createdByName',     label: 'Prepared By' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'print',
      label: 'Print',
      icon: 'print-button',
      tooltip: 'Print',
      colorClass: 'text-gray-500 hover:text-gray-700',
    },
  ];

  columnTotals: { [key: string]: number } = {};

  // Filters
  fromDate: string = this.getDateBeforeDays(7);
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getFutureDate(365);

  listData: any[] = [];
  loading = false;
  error = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadList();
    }
  }

  // Date Helpers
  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getDateBeforeDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getFutureDate(daysAhead: number): string {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  onSearch(): void {
    this.loadList();
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    let url = `${BASE_URL}/AccountContraVoucher/GetAllAccountContraVoucher?fromDate=${this.fromDate}&toDate=${this.toDate}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.loading = false;
        const result = res?.result ?? [];
        this.listData = result.map((item: any, index: number) => ({
          sno: index + 1,
          id: item.id,
          contraVoucherNo: item.contraVoucherNo || '-',
          contraVoucherDate: item.contraVoucherDate?.split('T')[0] || '-',
          voucherType: item.voucherType || item.contraVoucherType || '-',
          companyName: item.companyName || '-',
          fromBankName: item.fromBankName || '-',
          toBankName: item.toBankName || '-',
          particulars: item.particulars || '-',
          contraVoucherAmount: item.contraVoucherAmount || 0,
          createdByName: item.createdByName || '-',
        }));

        this.columnTotals = {
          contraVoucherAmount: this.listData.reduce((sum, r) => sum + (r.contraVoucherAmount || 0), 0),
        };

        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Failed to load records. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // Actions
  handleView(item: any): void {
    this.router.navigate(['/contra-voucher'], {
      queryParams: { id: item.id, mode: 'view' },
    });
  }

  handleEdit(item: any): void {
    this.router.navigate(['/contra-voucher'], {
      queryParams: { id: item.id, mode: 'edit' },
    });
  }

  handleDelete(item: any): void {
    if (!item.id) return;

    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.cdr.detectChanges();
    }

    this.http
      .delete<any>(`${BASE_URL}/AccountContraVoucher/DeleteAccountContraVoucher?id=${item.id}`)
      .subscribe({
        next: (res) => {
          const success = res?.success ?? false;
          if (success) {
            if (this.dataTable) {
              this.dataTable.deleteStatus = 'success';
            }
            setTimeout(() => this.loadList(), 1200);
          } else {
            if (this.dataTable) this.dataTable.deleteStatus = 'error';
          }
          this.cdr.detectChanges();
        },
        error: () => {
          if (this.dataTable) this.dataTable.deleteStatus = 'error';
          this.cdr.detectChanges();
        },
      });
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'print') {
      // Implement print logic if needed
      console.log('Print Contra Voucher:', event.row);
    }
  }

  showAlert(message: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.alertModalMessage = message;
    this.alertModalType = type;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
  }
}