import {
  Component, Input, Output, EventEmitter,
  OnChanges, SimpleChanges, ViewChild,
  ChangeDetectorRef, NgZone, CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DataTableComponent, TableColumn } from '../../app-data-table/app-data-table';
import { environment } from '../../../../../environment/environment';
import { SuccessModalService } from '../success-modal/SucessModalService';

interface PendingStagItem {
  subContractPaymentStageName: string;
  entryDate: string;
  active: string;
}

@Component({
  selector: 'app-payment-stage-mgmt-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './payment-stage-mgmt-modal.html',
})
export class PaymentStageMgmtModal implements OnChanges {
  @Input() isOpen: boolean = false;
  @Output() closed = new EventEmitter<void>();
  @Input() mainCategoryId: number = 0;
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  activeModalTab: number = 1;

  // Form fields
  stageName: string = '';
  entryDate: string = new Date().toISOString().split('T')[0];
  activeStatus: string = 'Y';
  fieldError: string = '';

  // Pending items (new mode)
  pendingItems: PendingStagItem[] = [];

  // Edit mode
  isEditing: boolean = false;
  editingId: number = 0;
  isSaving: boolean = false;

  // List table
  tableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'subContractPaymentStageName', label: 'PAYMENT STAGE', wrapText: true },
    { key: 'entryDate', label: 'DATE', align: 'center' },
    { key: 'active', label: 'ACTIVE', align: 'center' },
  ];
  tableData: any[] = [];
  isLoadingData: boolean = false;

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  get today(): string {
    return new Date().toISOString().split('T')[0];
  }

  constructor(
    private http: HttpClient,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true) {
      this.activeModalTab = 1;
      this.resetAll();
      this.loadAll();
    }
  }

  selectTab(tab: number): void {
    this.activeModalTab = tab;
  }

  toggleActive(): void {
    this.activeStatus = this.activeStatus === 'Y' ? 'N' : 'Y';
  }

  addToPending(): void {
    if (!this.stageName.trim()) {
      this.fieldError = 'Payment Stage Name is required';
      return;
    }
    this.fieldError = '';
    this.pendingItems = [
      ...this.pendingItems,
      {
        subContractPaymentStageName: this.stageName.trim(),
        entryDate: this.entryDate,
        active: this.activeStatus,
      },
    ];
    this.stageName = '';
    this.entryDate = this.today;
    this.activeStatus = 'Y';
  }

  removePending(index: number): void {
    this.pendingItems = this.pendingItems.filter((_, i) => i !== index);
  }

  resetAll(): void {
    this.stageName = '';
    this.entryDate = this.today;
    this.activeStatus = 'Y';
    this.fieldError = '';
    this.pendingItems = [];
    this.isEditing = false;
    this.editingId = 0;
  }

  clearInput(): void {
    this.stageName = '';
    this.entryDate = this.today;
    this.activeStatus = 'Y';
    this.fieldError = '';
    this.pendingItems = [];
    this.isEditing = false;
    this.editingId = 0;
  }

  onSave(): void {
    if (this.isEditing) {
      this.updateItem();
    } else {
      this.saveAllPending();
    }
  }

  private saveAllPending(): void {
    if (this.pendingItems.length === 0) {
      this.showAlert('Please add at least one entry using the "New" button.');
      return;
    }

    this.isSaving = true;
    const total = this.pendingItems.length;
    let completed = 0;
    let hasError = false;

    this.pendingItems.forEach((item) => {

      const payload = {
        id: 0,
        subContracRateFixingMainCategoryID: this.mainCategoryId,  // ✓
        subContractPaymentStageName: item.subContractPaymentStageName,
        entryDate: item.entryDate,
        active: item.active,
        createdBy: 1,
        createdDt: new Date().toISOString().replace('T', 'T').split('.')[0] + '.000Z',
      };


      // const payload = {
      //   id: 0,
      //   subContracRateFixingMainCategoryID: 0,
      //   subContractPaymentStageName: item.subContractPaymentStageName,
      //   entryDate: item.entryDate,
      //   active: item.active,                    // already "Y" or "N" string ✓
      //   createdBy: 1,
      //   createdDt: new Date().toISOString().replace('T', 'T').split('.')[0] + '.000Z',
      // };

      this.http
        .post<any>(
          `${environment.apiBaseUrl}/api/GenericMaster/AddSubContractPaymentStageMas`,
          payload,
        )
        .subscribe({
          next: () => {
            completed++;
            if (completed === total && !hasError) {
              this.isSaving = false;
              this.successModalService.show({
                title: 'Saved successfully!',
                message: 'Saved successfully!',
                ctaText: 'Continue',
                onCTA: () => { },
                autoHideDuration: 2000,
              });
              this.clearInput();
              this.activeModalTab = 2;
              this.loadAll();
            }
          },
          error: (err) => {
            if (!hasError) {
              hasError = true;
              this.isSaving = false;
              this.showAlert(err?.error?.message || 'Failed to save. Please try again.');
            }
          },
        });
    });
  }

  private updateItem(): void {
    if (!this.stageName.trim()) {
      this.fieldError = 'Payment Stage Name is required';
      return;
    }
    this.isSaving = true;

    const payload = {
      id: this.editingId,
      subContracRateFixingMainCategoryID: this.mainCategoryId,  // ✓
      subContractPaymentStageName: this.stageName.trim(),
      entryDate: this.entryDate,
      active: this.activeStatus,
      createdBy: 1,
      createdDt: new Date().toISOString().replace('T', 'T').split('.')[0] + '.000Z',
    };

    // const payload = {
    //   id: this.editingId,
    //   subContracRateFixingMainCategoryID: 0,
    //   subContractPaymentStageName: this.stageName.trim(),
    //   entryDate: this.entryDate,
    //   active: this.activeStatus,              // "Y" or "N" string ✓
    //   createdBy: 1,
    //   createdDt: new Date().toISOString().replace('T', 'T').split('.')[0] + '.000Z',
    // };

    this.http
      .put<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/UpdateSubContractPaymentStageMas`,
        payload,
      )
      .subscribe({
        next: (response) => {
          this.isSaving = false;
          const message = response?.message || 'Updated successfully!';
          this.successModalService.show({
            title: message,
            message,
            ctaText: 'Continue',
            onCTA: () => { },
            autoHideDuration: 2000,
          });
          this.clearInput();
          this.activeModalTab = 2;
          this.loadAll();
        },
        error: (err) => {
          this.isSaving = false;
          this.showAlert(err?.error?.message || 'Failed to update. Please try again.');
        },
      });
  }


loadAll(): void {
  if (this.isLoadingData) return;

  if (!this.mainCategoryId) {
    this.tableData = [];
    return;
  }

  this.isLoadingData = true;

  this.http
    .get<any>(
      `${environment.apiBaseUrl}/api/SubContractorStageWiseRateFixing/GetPaymentStageByMainCategory?mainCategoryId=${this.mainCategoryId}`
    )
    .subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          this.isLoadingData = false;
          const items = res?.success && Array.isArray(res.result) ? res.result : [];
          this.tableData = items.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            subContractPaymentStageName: (item.subContractPaymentStageName || '').trim(),
            entryDate: item.entryDate,
            active: item.active === 'Y' ? 'Y' : 'N',
          }));
          this.cdr.markForCheck();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.isLoadingData = false;
          this.tableData = [];
          this.cdr.markForCheck();
        });
      },
    });
}

onEdit(row: any): void {
  this.http
    .get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractPaymentStageMasByID?id=${row.id}`,
    )
    .subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          if (res?.success && res.result) {
            const item = res.result;
            this.isEditing = true;
            this.editingId = item.id;
            this.stageName = (item.subContractPaymentStageName || '').trim();
            this.entryDate = item.entryDate || this.today;
            this.activeStatus = item.active === 'Y' ? 'Y' : 'N';
            this.fieldError = '';
            this.pendingItems = [];
            this.activeModalTab = 1;
            this.cdr.markForCheck();
          }
        });
      },
      error: () => this.showAlert('Failed to load record details.'),
    });
}

  onDelete(row: any): void {
    const dt = this.dataTable;
    if (dt) {
      dt.deleteStatus = 'deleting';
      dt.deleteErrorMessage = '';
    }

    this.http
      .delete<any>(
        `${environment.apiBaseUrl}/api/GenericMaster/DeleteSubContractPaymentStageMas?id=${row.id}`,
      )
      .subscribe({
        next: () => {
          this.ngZone.run(() => {
            if (dt) dt.deleteStatus = 'success';
            setTimeout(() => this.loadAll(), 2500);
            this.cdr.markForCheck();
          });
        },
        error: (err) => {
          this.ngZone.run(() => {
            const errorMsg = err?.error?.message || 'Failed to delete. Please try again.';
            if (dt) {
              dt.deleteStatus = 'error';
              dt.deleteErrorMessage = errorMsg;
            }
            this.cdr.markForCheck();
          });
        },
      });
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  close(): void {
    this.closed.emit();
  }
}
