import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { BoqEstimationRevisedService } from '../boq-estimation-revised/boq-estimation-revised.service';
import {
  ViewModalComponent,
  FirstRowField,
  TableConfig,
} from '../../../../shared/form/modal/view-modal/view-modal';
@Component({
  selector: 'app-boq-estimation-revised-list',
  standalone: true,
  imports: [CommonModule, FormsModule, SmartContainerComponent, DataTableComponent, ViewModalComponent],
  templateUrl: './boq-estimation-revised-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [BoqEstimationRevisedService],
})
export class BoqEstimationRevisedListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Project Planning',
    breadcrumbSuffix: 'BOQ Estimation Revised List',
    redirectURL: '/boq-revised',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'reviseNo', label: 'Entry No', align: 'center' },
    { key: 'reviseDate', label: 'Date', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'createdByName', label: 'Prepared By' },
  ];

  loading = false;
  error = '';
  listData: any[] = [];

  // Filters
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();
  dateValidationError: string = '';

  // View modal
  viewModalOpen = false;
  loadingViewData = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  materialsTableConfig: TableConfig = {
    dataKey: 'boqReviseDets',
    showSerialNumber: true,
    columns: [
      { key: 'boqCode', label: 'BOQ Code', align: 'left' },
      { key: 'headName', label: 'Head Name', align: 'left' },
      { key: 'itemDescription', label: 'Item Description', align: 'left' },
      { key: 'scaleName', label: 'Unit', align: 'center' },
      { key: 'rate', label: 'Rate', type: 'number', align: 'right' },
      { key: 'boqQty', label: 'BOQ Qty', type: 'number', align: 'right' },
      { key: 'reviseQty', label: 'Revised Qty', type: 'number', align: 'right' },
      { key: 'remarks', label: 'Remarks', align: 'left' },
      { key: 'approveStatus', label: 'Status', type: 'badge', align: 'center' },
    ],
  };

  constructor(
    private router: Router,
    private service: BoqEstimationRevisedService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadList();
    }
  }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  validateDates(): boolean {
    this.dateValidationError = '';
    if (this.fromDate && this.toDate && this.fromDate > this.toDate) {
      this.dateValidationError = 'From Date cannot be greater than To Date';
      return false;
    }
    return true;
  }

  onSearch(): void {
    if (!this.validateDates()) return;
    this.loadList();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    let fDate = this.fromDate;
    let tDate = this.toDate;
    if (fDate && tDate && fDate > tDate) [fDate, tDate] = [tDate, fDate];
    this.service.getAllBoqRevised(fDate || undefined, tDate || undefined).subscribe({
      next: (res) => {
        if (res?.result) {
          const items = Array.isArray(res.result) ? res.result : [res.result];
          this.listData = items.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            reviseDate: this.formatDate(item.reviseDate),
          }));
        } else {
          this.listData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        const msg = err?.error?.message?.toLowerCase() || '';
        if (err?.status === 404 || msg.includes('no data') || msg.includes('no record')) {
          this.listData = [];
          this.error = '';
        } else {
          this.error = err?.error?.message || 'Failed to load BOQ Revised list. Please try again.';
        }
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

    this.service.getBoqRevisedById(item.id, true).subscribe({
      next: (res) => {
        if (res?.result) {
          const m = res.result;
          this.viewModalFirstRowConfig = [
            { isConfig: true, maxFieldsInFirstRow: 3 },
            { label: 'Entry No', value: m.reviseNo || '-' },
            { label: 'Date', value: m.reviseDate || '-', isDate: true },
            { label: 'Project Name', value: (m.projectName || '-').trim() },
            { label: 'Site Name', value: (m.siteName || '-').trim() },
            { label: 'Prepared By', value: (m.createdByName || '-').trim() },
            { label: 'Remarks', value: m.remarks || '-' },
          ];
          const dets = Array.isArray(m.boqReviseDets) ? m.boqReviseDets : [];
          this.selectedRowForView = {
            boqReviseDets: dets.map((d: any) => ({
              boqCode: d.boQcode || '-',
              headName: (d.measureHeadItemName || '-').trim(),
              itemDescription: d.itemDescription || '-',
              scaleName: (d.scaleName || '-').trim(),
              rate: d.rate || 0,
              boqQty: d.qty || 0,
              reviseQty: d.reviseQty || 0,
              remarks: d.remarks || '-',
              approveStatus: d.approveStatus === 'Y' ? 'Approved' : 'Pending',
            })),
          };
        }
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingViewData = false;
        this.viewModalOpen = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();
  }

  handleEdit(item: any): void {
    this.router.navigate(['/boq-revised'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

onDeleteConfirm(item: any): void {
  this.dataTable.deleteStatus = 'deleting';
  this.dataTable.deleteErrorMessage = '';

  this.service.deleteBoqRevised(item.id).subscribe({
    next: (res) => {
      if (res?.success === false) {
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
        this.cdr.detectChanges();
        return;
      }

      this.dataTable.deleteStatus = 'success';
      this.dataTable.deleteErrorMessage = '';

      this.listData = this.listData
        .filter((r) => r.id !== item.id)
        .map((r, i) => ({ ...r, sno: i + 1 }));

      this.cdr.detectChanges();

      setTimeout(() => this.loadList(), 800);
    },
    error: (err) => {
      this.dataTable.deleteStatus = 'error';
      this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete. Please try again.';
      this.cdr.detectChanges();
    },
  });
}
}
