import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { SubcontractorBillGenerationListService } from './subcontractor-bill-generation-list.service';

@Component({
  selector: 'app-subcontractor-bill-generation-list',
  standalone: true,
  imports: [CommonModule, FormsModule, SmartContainerComponent, DataTableComponent, AlertModalComponent],
  templateUrl: './subcontractor-bill-generation-list.html',
})
export class SubcontractorBillGenerationList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Bill Generation List',
    redirectURL: '/subcontractor-bill-generation',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'workNo', label: 'Entry No' },
    { key: 'workDate', label: 'Date', type: 'date', align: 'center' },
    { key: 'fromWorkDate', label: 'From Date', type: 'date', align: 'center' },
    { key: 'toWorkDate', label: 'To Date', type: 'date', align: 'center' },
    { key: 'billNo', label: 'Bill No', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'createdName', label: 'Prepared By' },
    { key: 'status', label: 'Status' },
    { key: 'netPayAmount', label: 'Net Amount', type: 'currency', align: 'right' },
    { key: 'billTypeDesc', label: 'Bill Type', align: 'center' },
  ];

  columnTotals: { [key: string]: number } = {};

  listData: any[] = [];
  loading = false;
  error = '';

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();
  dateValidationError = '';

  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private service: SubcontractorBillGenerationListService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadList();
    }
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
    this.dateValidationError = '';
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

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];

    let fDate = this.fromDate;
    let tDate = this.toDate;
    if (fDate && tDate && fDate > tDate) [fDate, tDate] = [tDate, fDate];

    this.service.getAll(fDate || undefined, tDate || undefined).subscribe({
      next: (res) => {
        if (!res?.result || (Array.isArray(res.result) && res.result.length === 0)) {
          this.listData = [];
          this.columnTotals = { netPayAmount: 0 };
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        this.listData = res.result.map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
          workNo: (item.workNo || '').trim(),
          workDate: item.workDate ? item.workDate.split('T')[0] : '-',
          fromWorkDate: item.fromWorkDate ? item.fromWorkDate.split('T')[0] : '-',
          toWorkDate: item.toWorkDate ? item.toWorkDate.split('T')[0] : '-',
          billNo: item.billNo || '-',
          netPayAmount: item.netPayAmount || 0,
        }));
        this.columnTotals = {
          netPayAmount: this.listData.reduce((s, r) => s + (r.netPayAmount || 0), 0),
        };
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        const msg = err?.error?.message?.toLowerCase() || '';
        if (err?.status === 404 || msg.includes('no data') || msg.includes('no record')) {
          this.listData = [];
          this.columnTotals = { netPayAmount: 0 };
          this.error = '';
        } else {
          this.error = err?.error?.message || 'Failed to load bill list. Please try again.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleView(item: any): void {
    this.router.navigate(['/subcontractor-bill-generation'], {
      queryParams: { id: item.id, mode: 'view' },
    });
  }

  handleEdit(item: any): void {
    if (!item?.id) return;
    this.service.getById(item.id, true).subscribe({
      next: (res: any) => {
        if (res?.success === false) {
          this.showAlert(res.message || 'This record cannot be edited.');
        } else {
          this.router.navigate(['/subcontractor-bill-generation'], {
            queryParams: { id: item.id, mode: 'edit' },
          });
        }
      },
      error: (err: HttpErrorResponse) => {
        this.showAlert(err?.error?.message || 'Failed to check record status.');
      },
    });
  }

  handlePrint(item: any): void {
    if (!item?.id) return;
    const url = this.router.serializeUrl(
      this.router.createUrlTree(['/subcontractor-bill-generation-list-print'], {
        queryParams: { id: item.id, fromPage: 'subcontractor-bill-generation-list' }
      })
    );
    window.open(url, '_blank');
  }

  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';
    this.service.delete(item.id).subscribe({
      next: (res: any) => {
        if (res?.success === false) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete.';
          this.cdr.detectChanges();
          return;
        }
        this.dataTable.deleteStatus = 'success';
        this.cdr.detectChanges();
        setTimeout(() => this.loadList(), 2500);
      },
      error: (err: HttpErrorResponse) => {
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  showAlert(msg: string): void {
    this.alertModalMessage = msg;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
