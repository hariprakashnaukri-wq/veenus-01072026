import {
  Component,
  ChangeDetectorRef,
  OnInit,
  PLATFORM_ID,
  Inject,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../../environment/environment';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";

interface PendingBillItem {
  sno?: number;
  inwardMasId: number;
  purOrdNo: string;          // Po No
  purOrdDate?: string;       // Po Date (optional – add if API ever sends it)
  inwardDate: string;        // GRN Date
  inwardNo: string;          // GRN No
  invoiceNo: string;
  projectName: string;
  siteName: string;
  supplierName: string;
  dcNo: string;
  tallyOption: string;       // Bill Type
  netAmount: number;
  netAmountFormatted?: string;
  createdName: string;

  purOrdMasID: number;
  projectId?: number;
  siteId?: number;
  inwType?: string;
}

@Component({
  selector: 'app-pending-po-list',
  standalone: true,
  imports: [
    MatIconModule,
    FormsModule,
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent
],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './supplier-bill-pending.html',
})
export class SupplierBillPending implements OnInit {
  @ViewChild(DataTableComponent) dataTableRef!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Bills',
    breadcrumbSuffix: 'Supplier Bill Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  showAlertModal = false;
alertModalMessage = '';

  pendingBillData: PendingBillItem[] = [];
  loading = false;
  error = '';
  dataReady = false;

  // Columns
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'purOrdNo', label: 'PO No' },
    { key: 'purOrdDate', label: 'PO Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'inwardNo', label: 'GRN No' },
    { key: 'inwardDate', label: 'GRN Date' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'invoiceDate', label: 'Invoice Date' },
    { key: 'dcNo', label: 'DC No' },
    { key: 'dcDate', label: 'DC Date' },
    { key: 'billTypeName', label: 'Bill Type' },
    // { key: 'netAmountFormatted', label: 'Net Amount', align: 'right', type: 'currency' },
    { key: 'createdName', label: 'Prepared By' },
  ];

  pendingBillCustomActions: ActionButton[] = [
    {
      type: 'normal',
      label: 'Click to Bill',
      tooltip: 'Process this pending bill',
      colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-3 py-1 border-full text-xs font-medium',
    },
  ];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadPendingBills();
    }
  }

  get currentColumnTotals(): { [key: string]: number } {
    if (!this.pendingBillData || this.pendingBillData.length === 0) {
      return {};
    }

    const total = this.pendingBillData.reduce((sum, row) => {
      return sum + (Number(row.netAmount) || 0);
    }, 0);

    return {
      netAmountFormatted: total
    };
  }


  loadPendingBills(): void {
    this.loading = true;
    this.error = '';
    this.dataReady = false; // ← reset before load

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/GetSupplierBillPending`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.result) && response.result.length > 0) {
          const rawData = response.result;

          this.pendingBillData = rawData.map((item: any, index: number) => ({
            sno: index + 1,
            inwardMasId: item.inwardMasId,
            purOrdNo: (item.purOrdNo || '-').trim(),
            purOrdDate: this.formatDate(item.purOrdDate || ''),
            inwardNo: (item.inwardNo || '').trim(),
            inwardDate: (item.inwarddate || '').trim(),
            invoiceNo: (item.invoiceno || '-').trim(),
            invoiceDate: (item.invoiceDate || '-').trim(),
            projectName: (item.projectName || '').trim(),
            siteName: (item.siteName || '').trim(),
            supplierName: (item.supplierName || '').trim(),
            dcNo: (item.dcNo || '-').trim(),
            dcDate: (item.dcDate || '-').trim(),
            billType: (item.billType || '-').trim(),
            billTypeName: (item.billTypeName || '-').trim(),
            netAmount: item.netAmount || 0,
            netAmountFormatted: item.netAmount || 0,
            createdName: (item.createdName || '-').trim(),
            purOrdMasID: item.purOrdMasID || 0,
            projectId: item.projectID || item.projectId || 0,
            siteId: item.siteID || item.siteId || 0,
            inwType: item.tallyType || item.tallyoption || 'P',
          }));

          console.log('Final table data:', this.pendingBillData);
        } else {
          this.pendingBillData = [];
        }

        this.loading = false;
        this.dataReady = true;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('API error:', err);
        this.error = 'Failed to load pending supplier bills';
        this.pendingBillData = [];
        this.loading = false;
        this.dataReady = true;
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';

    // Handle "28-Jan-2026" format → keep as is
    if (dateStr.includes('-') && !dateStr.includes('T')) {
      return dateStr;
    }

    // Handle ISO → YYYY-MM-DD
    if (dateStr.includes('T')) {
      return dateStr.split('T')[0];
    }

    return dateStr;
  }

  onCustomAction(event: any) {
    let actionType: string;
    let row: PendingBillItem;

    if (event?.action && event?.row) {
      actionType = event.action;
      row = event.row;
    } else {
      actionType = 'normal';
      row = event;
    }

    if (actionType === 'normal') {
      this.handlePurchaseBillEntry(row);
    }
  }

  handlePurchaseBillEntry(item: PendingBillItem): void {
    console.log("item value here:", item);

    if (!item.inwardMasId) {
      console.warn('No inwardMasId found for bill creation');
      return;
    }

    if (!item.purOrdMasID) {
      this.showAlert('Invalid Purchase Order reference. Cannot proceed.');
      return;
    }

    const queryParams = {
      PONO: item.purOrdMasID.toString(),
      BillType: (item.inwType || 'P').trim(),
      inward_id: item.inwardMasId.toString(),
      Projectid: (item.projectId || 0).toString(),
      Siteid: (item.siteId || 0).toString(),
      Type: '0',
      from: 'supplier-bill-pending',
    };

    const navigationExtras = {
      state: {
        inwardNo: item.inwardNo,
        supplierName: item.supplierName,
        netAmount: item.netAmount,
        projectName: item.projectName,
        siteName: item.siteName,
        from: 'supplier-bill-pending',
      }
    };

    this.router.navigate(['/purchase-bill-entry'], {
      queryParams: queryParams,
      state: navigationExtras.state
    });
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
