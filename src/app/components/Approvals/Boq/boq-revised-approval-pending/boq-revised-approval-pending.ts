import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { BoqEstimationRevisedService } from '../../../Master/Project-Planning-Part/boq-estimation-revised/boq-estimation-revised.service';

@Component({
  selector: 'app-boq-revised-approval-pending',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, AlertModalComponent],
  templateUrl: './boq-revised-approval-pending.html',
})
export class BoqRevisedApprovalPendingComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'BOQ Revised Approval Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'reviseNo', label: 'Entry No', align: 'center' },
    { key: 'reviseDate', label: 'Date', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'preparedBy', label: 'Prepared By' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Click to Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this BOQ Revised entry',
    },
  ];

  listData: any[] = [];
  loading = false;
  error = '';

  fromDate = this.getFirstDayOfMonth();
  toDate = this.getCurrentDate();
  maxDate = this.getCurrentDate();

  showAlertModal = false;
  alertModalMessage = '';

  // View modal
  showViewModal = false;
  viewModalLoading = false;
  viewModalError = '';
  viewModalData: any = null;
  viewModalRows: any[] = [];

  constructor(
    private service: BoqEstimationRevisedService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getFirstDayOfMonth(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  }

  formatDateForApi(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    return dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    const from = this.formatDateForApi(this.fromDate);
    const to = this.formatDateForApi(this.toDate);
    this.service.getBoqRevisedToBeApproved(from, to).subscribe({
      next: (res) => {
        if (res?.result) {
          const items = Array.isArray(res.result) ? res.result : [res.result];
          this.listData = items.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            reviseNo: item.reviseNo || '-',
            reviseDate: item.reviseDate || '-',
            projectName: (item.projectName || '-').trim(),
            siteName: (item.SiteName || item.siteName || '-').trim(),
            preparedBy: (item.preparedBy || '-').trim(),
            _raw: item,
          }));
        } else {
          this.listData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load pending approvals. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.loadList();
  }

  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') {
      this.router.navigate(['/boq-revised'], {
        queryParams: { id: event.row.id, mode:'approve', from:'boq-revised-approval-pending', approve: '1' },
      });
    }
  }

  // ── View modal ─────────────────────────────────────────────────────────────
  handleView(item: any): void {
    this.viewModalData = null;
    this.viewModalRows = [];
    this.viewModalError = '';
    this.showViewModal = true;
    this.viewModalLoading = true;
    this.cdr.detectChanges();

    this.service.getBoqRevisedByIdApprove(item.id).subscribe({
      next: (res) => {
        if (res?.result) {
          const m = res.result;
          this.viewModalData = {
            reviseNo: m.reviseNo || '-',
            reviseDate: this.formatDate(m.reviseDate),
            projectName: (m.projectName || '-').trim(),
            siteName: (m.siteName || '-').trim(),
            remarks: m.remarks || '-',
            preparedBy: (m.createdByName || '-').trim(),
          };
          const dets = Array.isArray(m.boqReviseDets) ? m.boqReviseDets : [];
          this.viewModalRows = dets.map((d: any) => ({
            id: d.id,
            boqCode: d.boQcode || '-',
            itemDescription: d.itemDescription || '-',
            scaleName: (d.scaleName || '-').trim(),
            rate: d.rate || 0,
            boqQty: d.qty || 0,
            reviseQty: d.reviseQty || 0,
            approveStatus: d.approveStatus || 'N',
          }));
        } else {
          this.viewModalError = 'No data found.';
        }
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.viewModalError = 'Failed to load details. Please try again.';
        this.viewModalLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop-custom')) {
      this.closeViewModal();
    }
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.viewModalData = null;
    this.viewModalRows = [];
    this.viewModalError = '';
    this.cdr.detectChanges();
  }

  showAlert(msg: string): void {
    this.alertModalMessage = msg;
    this.showAlertModal = true;
  }

  hideAlert(): void {
    this.showAlertModal = false;
  }
}
