import { Component, OnInit, ChangeDetectorRef, NgZone, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { EntryTableComponent, TableColumn, TableAction } from '../../../../shared/form/entry-table/entry-table';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { DataMasterLabourService } from './data-master-labour.service';

interface LabourRow {
  id: number;
  itemId: number;
  itemName: string;
  rate: number;
  gstPercentage: number;
  scaleId: number;
  scaleName: string;
}

@Component({
  selector: 'app-data-master-labour',
  standalone: true,
  imports: [CommonModule, FormsModule, SmartContainerComponent, EntryTableComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './data-master-labour.component.html',
})
export class DataMasterLabourComponent implements OnInit {
  @ViewChild(EntryTableComponent) entryTable!: EntryTableComponent<LabourRow>;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Budget Analysis',
    breadcrumbSuffix: 'Labour Data Master',
    redirectURL: '',
    skipValidation: true,
  };

  rows: LabourRow[] = [];
  scaleOptions: { value: any; label: string }[] = [];
  loading = false;

  tableColumns: TableColumn<LabourRow>[] = [
    { header: 'Category Name', field: 'itemName', type: 'text', editable: true, width: '35%', placeholder: 'Enter category name', required: true },
    { header: 'Rate', field: 'rate', type: 'number', editable: true, width: '15%', textAlign: 'right', placeholder: '0.00' },
    { header: 'GST %', field: 'gstPercentage', type: 'number', editable: true, width: '15%', textAlign: 'right', placeholder: '0.00' },
    { header: 'Scale', field: 'scaleId', type: 'dropdown', editable: true, width: '20%', options: () => this.scaleOptions },
  ];

  tableActions: TableAction[] = [
    { action: 'delete', label: 'Delete', icon: 'trash', color: 'text-red-600' }
  ];

  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private service: DataMasterLabourService,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {
  }

  ngOnInit(): void {
    this.loadScales();
    this.loadData();
  }

  loadScales(): void {
    this.service.getScales().subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.scaleOptions = res.result.map((s: any) => ({ value: s.id, label: s.scaleName }));
        } else if (Array.isArray(res)) {
          this.scaleOptions = res.map((s: any) => ({ value: s.id, label: s.scaleName }));
        }
        this.cdr.detectChanges();
      }
    });
  }

  loadData(): void {
    this.loading = true;
    this.service.getLabourList().subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.rows = res.result.map((item: any) => ({
            id: item.id,
            itemId: item.categoryId || 0,
            itemName: item.categoryName || '',
            rate: item.rate || 0,
            gstPercentage: item.gstPercentage || 0,
            scaleId: item.scaleId || 0,
            scaleName: item.scaleName || '',
          }));
        }
      },
      error: () => this.showAlert('Failed to load labour data'),
      complete: () => { this.loading = false; this.cdr.detectChanges(); }
    });
  }

  addNewRow(): void {
    this.rows = [...this.rows, { id: 0, itemId: 0, itemName: '', rate: 0, gstPercentage: 0, scaleId: 0, scaleName: '' }];
  }

  handleTableValueChange(event: { item: LabourRow; field: string; value: any }): void {
    const { item, field, value } = event;
    if (field === 'rate' || field === 'gstPercentage') {
      (item as any)[field] = Number(value);
    } else if (field === 'scaleId') {
      item.scaleId = Number(value);
    } else {
      (item as any)[field] = value;
    }
  }

  handleTableAction(event: { action: string; item: LabourRow }): void {
    if (event.action === 'delete') {
      this.deleteRow(event.item);
    }
  }

  deleteRow(item: LabourRow): void {
    if (item.id === 0) {
      this.rows = this.rows.filter(r => r !== item);
      this.cdr.detectChanges();
      return;
    }
    this.service.removeCheck(item.id).subscribe({
      next: (res) => {
        if (res?.success && res?.message?.toLowerCase() === 'ok') {
          this.rows = this.rows.filter(r => r.id !== item.id);
          this.cdr.detectChanges();
        } else {
          this.showAlert(res?.message || 'You cannot remove this item');
        }
      },
      error: () => this.showAlert('Failed to process delete request')
    });
  }


  onSave(): void {
    if (this.rows.length === 0) { this.showAlert('No data to save'); return; }
    const invalid = this.rows.find(r => !r.itemName?.trim());
    if (invalid) { this.showAlert('Category Name is required for all rows'); return; }

    const payload = this.rows.map(r => ({
      id: r.id,
      entryType: 'L',
      itemId: r.itemId,
      itemName: r.itemName,
      scaleId: r.scaleId,
      rate: r.rate,
      gstPercentage: r.gstPercentage,
      createdBy: this.authService.getEmployeeId(),
      createdDt: new Date().toISOString(),
      updatedBy: this.authService.getEmployeeId(),
      updatedDt: new Date().toISOString(),
    }));

    this.service.saveLabour(payload).subscribe({
      next: () => {
        this.successModalService.show({ title: 'Success!', message: 'Labour data saved successfully', ctaText: 'OK', autoHideDuration: 2000 });
        this.loadData();
      },
      error: () => this.showAlert('Failed to save labour data')
    });
  }

  showAlert(message: string): void {
    this.ngZone.run(() => { this.alertModalMessage = message; this.showAlertModal = true; this.cdr.detectChanges(); });
  }

  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; }
}
