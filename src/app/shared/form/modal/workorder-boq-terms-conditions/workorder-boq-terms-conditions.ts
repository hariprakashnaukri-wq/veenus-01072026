import {
  Component, Input, Output, EventEmitter,
  OnChanges, SimpleChanges, ViewChild,
  ChangeDetectorRef, NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DataTableComponent, TableColumn } from '../../app-data-table/app-data-table';
import { environment } from '../../../../../environment/environment';
import { SuccessModalService } from '../success-modal/SucessModalService';

interface PendingItem {
  termsAndCondition: string;
  active: string;
}

@Component({
  selector: 'app-workorder-boq-terms-conditions',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './workorder-boq-terms-conditions.html',
})
export class WorkorderBoqTermsConditions implements OnChanges {

  @Input() isOpen: boolean = false;
  @Output() closed = new EventEmitter<void>();

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  activeModalTab: number = 1;   // 1 = New/Edit, 2 = List

  // Form fields
  termsCond: string = '';
  activeStatus: string = 'Y';
  fieldError: string = '';

  // Pending items for bulk add
  pendingItems: PendingItem[] = [];

  isEditing: boolean = false;
  editingId: number = 0;
  isSaving: boolean = false;

  // List
  tableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'termsAndCondition', label: 'TERMS & CONDITIONS', wrapText: true },
    { key: 'active', label: 'ACTIVE', align: 'center' },
  ];
  tableData: any[] = [];
  isLoadingData: boolean = false;

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  constructor(
    private http: HttpClient,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true) {
      this.activeModalTab = 1;
      this.resetForm();
      this.loadAllTerms();
    }
  }

  selectTab(tab: number): void {
    this.activeModalTab = tab;
  }

  toggleActive(): void {
    this.activeStatus = this.activeStatus === 'Y' ? 'N' : 'Y';
  }

  addToPending(): void {
    if (!this.termsCond.trim()) {
      this.fieldError = 'Terms & Conditions is required';
      return;
    }
    this.fieldError = '';

    this.pendingItems.push({
      termsAndCondition: this.termsCond.trim(),
      active: this.activeStatus
    });

    this.termsCond = '';
    this.activeStatus = 'Y';
    this.cdr.detectChanges();
  }

  removePending(index: number): void {
    this.pendingItems.splice(index, 1);
    this.cdr.detectChanges();
  }

  resetForm(): void {
    this.termsCond = '';
    this.activeStatus = 'Y';
    this.fieldError = '';
    this.pendingItems = [];
    this.isEditing = false;
    this.editingId = 0;
  }

  clearInput(): void {
    this.resetForm();
  }

  // ====================== SAVE ======================
  onSave(): void {
    if (this.isEditing) {
      this.updateItem();
    } else {
      this.saveAllPending();
    }
  }

  private saveAllPending(): void {
    if (this.pendingItems.length === 0) {
      this.showAlert('Please add at least one term using the "New" button.');
      return;
    }

    this.isSaving = true;
    let completed = 0;
    let hasError = false;

    this.pendingItems.forEach((item) => {
      const payload = {
        id: 0,
        termsAndCondition: item.termsAndCondition,
        active: item.active === 'Y',
        createdBy: 0,
        createdDt: new Date().toISOString()
      };

      this.http.post<any>(
        `${environment.apiBaseUrl}/api/TermsAndCondition/AddTermsAndConditionSubcontractorWo`,
        payload
      ).subscribe({
        next: () => {
          completed++;
          if (completed === this.pendingItems.length && !hasError) {
            this.isSaving = false;
            this.successModalService.show({
              message: 'Terms & Conditions saved successfully!',
              autoHideDuration: 1500,
            });
            this.resetForm();
            this.activeModalTab = 2;
            this.loadAllTerms();
          }
        },
        error: (err) => {
          hasError = true;
          this.isSaving = false;
          this.showAlert(err?.error?.message || 'Failed to save terms.');
        }
      });
    });
  }

  private updateItem(): void {
    if (!this.termsCond.trim()) {
      this.fieldError = 'Terms & Conditions is required';
      return;
    }

    this.isSaving = true;

    const payload = {
      id: this.editingId,
      termsAndCondition: this.termsCond.trim(),
      active: this.activeStatus === 'Y',
      createdBy: 0,
      createdDt: new Date().toISOString()
    };

    this.http.put<any>(
      `${environment.apiBaseUrl}/api/TermsAndCondition/UpdateTermsAndConditionSubcontractorWo`,
      payload
    ).subscribe({
      next: () => {
        this.isSaving = false;
        this.successModalService.show({
          message: 'Term updated successfully!',
          autoHideDuration: 1500,
        });
        this.resetForm();
        this.activeModalTab = 2;
        this.loadAllTerms();
      },
      error: (err) => {
        this.isSaving = false;
        this.showAlert(err?.error?.message || 'Failed to update term.');
      }
    });
  }

  loadAllTerms(): void {
    this.isLoadingData = true;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditionSubcontractorWo`
    ).subscribe({
      next: (res) => {
        this.isLoadingData = false;
        if (res?.success && Array.isArray(res.result)) {
          this.tableData = res.result.map((item: any, index: number) => ({
            sno: index + 1,
            id: item.id,
            termsAndCondition: item.termsAndCondition,
            active: item.active ? 'Y' : 'N',
          }));
        } else {
          this.tableData = [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoadingData = false;
        this.tableData = [];
        this.cdr.detectChanges();
      }
    });
  }

  onEdit(row: any): void {
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/TermsAndCondition/GetTermsAndConditionSubcontractorWoById?id=${row.id}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          const item = res.result;
          this.isEditing = true;
          this.editingId = item.id;
          this.termsCond = item.termsAndCondition;
          this.activeStatus = item.active ? 'Y' : 'N';
          this.pendingItems = [];
          this.activeModalTab = 1;
          this.cdr.detectChanges();
        }
      },
      error: () => this.showAlert('Failed to load term details.')
    });
  }

  onDelete(row: any): void {
    this.http.delete<any>(
      `${environment.apiBaseUrl}/api/TermsAndCondition/DeleteTermsAndConditionSubcontractorWo?id=${row.id}`
    ).subscribe({
      next: () => {
        this.successModalService.show({
          message: 'Term deleted successfully',
          autoHideDuration: 1500,
        });
        this.loadAllTerms();
      },
      error: (err) => this.showAlert(err?.error?.message || 'Failed to delete term.')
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

  close(): void {
    this.closed.emit();
  }
}
