import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { MrnAmendmentModalComponent } from '../../../ui/Approvals/mrn-amendment-modal-component/mrn-amendment-modal-component';
import { BoqEstimationRevisedService } from '../../../Master/Project-Planning-Part/boq-estimation-revised/boq-estimation-revised.service';

@Component({
  selector: 'app-boq-revision-approved-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, AlertModalComponent, MrnAmendmentModalComponent],
  templateUrl: './boq-revision-approved-list.html',
})
export class BoqRevisionApprovedListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'BOQ Revised Approved List',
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

  listData: any[] = [];
  loading = false;
  error = '';

  // Alert
  showAlertModal = false;
  alertModalMessage = '';

  // View modal
  showViewModal = false;
  viewModalLoading = false;
  viewModalError = '';
  viewModalData: any = null;
  viewModalRows: any[] = [];

  // Revert confirm modal
  showRevertModal = false;
  revertModalStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  revertModalError = '';
  private pendingRevertIds: number[] = [];

  // Delete confirm modal
  showDeleteModal = false;
  deleteModalStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteModalError = '';
  private pendingDeleteIds: number[] = [];

  constructor(
    private service: BoqEstimationRevisedService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.service.getBoqReviseApprovedList().subscribe({
      next: (res) => {
        if (res?.result) {
          const items = Array.isArray(res.result) ? res.result : [res.result];
          this.listData = items.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            reviseNo: item.reviseNo || '-',
            reviseDate: this.formatDate(item.reviseDate),
            projectName: (item.projectName || '-').trim(),
            siteName: (item.siteName || '-').trim(),
            preparedBy: (item.createdByName || '-').trim(),
            _raw: item,
          }));
        } else {
          this.listData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load approved list. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ── View modal ─────────────────────────────────────────────────────────────
  handleView(item: any): void {
    this.viewModalData = null;
    this.viewModalRows = [];
    this.viewModalError = '';
    this.showViewModal = true;
    this.viewModalLoading = true;
    this.cdr.detectChanges();

    this.service.getBoqByIdApproved(item.id).subscribe({
      next: (res) => {
        if (res?.result) {
          const m = res.result;
          this.viewModalData = { reviseNo: m.reviseNo || '-' };
          const dets = Array.isArray(m.boqReviseDets) ? m.boqReviseDets : [];
          this.viewModalRows = dets.map((d: any) => ({
            id: d.id,
            boqCode: d.boQcode || '-',
            itemDescription: d.itemDescription || '-',
            scaleName: (d.scaleName || '-').trim(),
            boqQty: d.qty || 0,
            approvedQty: d.approvedQty || d.reviseQty || 0,
            remarks: d.remarks || '',
            selected: false,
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

  get selectedRowIds(): number[] {
    return this.viewModalRows.filter((r) => r.selected).map((r) => r.id);
  }

  onSelectionChange(): void {
    this.cdr.detectChanges();
  }

  // ── Revert confirm modal ───────────────────────────────────────────────────
  onRevertSelected(): void {
    const ids = this.selectedRowIds;
    if (!ids.length) {
      this.showAlert('Please select at least one item to revert.');
      return;
    }
    this.pendingRevertIds = ids;
    this.revertModalStatus = 'idle';
    this.revertModalError = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  confirmRevert(): void {
    this.revertModalStatus = 'deleting';
    this.cdr.detectChanges();

    this.service.revertApproveBOQRevised(this.pendingRevertIds).subscribe({
      next: (res) => {
        this.revertModalStatus = 'success';
        this.cdr.detectChanges();
        setTimeout(() => {
          this.closeRevertModal();
          this.closeViewModal();
          this.loadList();
        }, 2500);
      },
      error: () => {
        this.revertModalStatus = 'error';
        this.revertModalError = 'Failed to revert selected items. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  cancelRevert(): void {
    this.closeRevertModal();
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertModalStatus = 'idle';
    this.revertModalError = '';
    this.pendingRevertIds = [];
    this.cdr.detectChanges();
  }

  // ── Delete confirm modal ───────────────────────────────────────────────────
  onDeleteSelected(): void {
    const ids = this.selectedRowIds;
    if (!ids.length) {
      this.showAlert('Please select at least one item to delete.');
      return;
    }
    this.pendingDeleteIds = ids;
    this.deleteModalStatus = 'idle';
    this.deleteModalError = '';
    this.showDeleteModal = true;
    this.cdr.detectChanges();
  }

  confirmDeleteSelected(): void {
    this.deleteModalStatus = 'deleting';
    this.cdr.detectChanges();

    this.service.deleteSelectedBOQRevisedItems(this.pendingDeleteIds).subscribe({
      next: (res) => {
        this.deleteModalStatus = 'success';
        this.cdr.detectChanges();
        setTimeout(() => {
          this.closeDeleteModal();
          this.closeViewModal();
          this.loadList();
        }, 2500);
      },
      error: () => {
        this.deleteModalStatus = 'error';
        this.deleteModalError = 'Failed to delete selected items. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  cancelDeleteSelected(): void {
    this.closeDeleteModal();
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.deleteModalStatus = 'idle';
    this.deleteModalError = '';
    this.pendingDeleteIds = [];
    this.cdr.detectChanges();
  }

  // ── Row delete (from list) ─────────────────────────────────────────────────
  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';
    this.service.approvedListDelete(item.id).subscribe({
      // next: () => {
      //   this.listData = this.listData
      //     .filter((r) => r.id !== item.id)
      //     .map((r, i) => ({ ...r, sno: i + 1 }));
      //   this.dataTable.deleteStatus = 'success';
      //   this.cdr.detectChanges();
      // },
            next: (res) => {
        if (this.dataTable) {
          // Check if the API returned success = true
          if (res?.success === true) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteErrorMessage = '';
            this.dataTable.deleteSuccessMessage = res?.message;
          }
          else {
            // API returned success: false
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message;
            this.dataTable.deleteSuccessMessage = '';
          }
        }
        this.cdr.detectChanges();

        // Only refresh list on actual success
        if (res?.success === true) {
          setTimeout(() => {
            this.loadList();
          }, 1500);
        }
      },
      error: () => {
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }



  // ── Alert ──────────────────────────────────────────────────────────────────
  showAlert(msg: string): void {
    this.alertModalMessage = msg;
    this.showAlertModal = true;
  }

  hideAlert(): void {
    this.showAlertModal = false;
  }
}
