import { Component, OnInit, ChangeDetectorRef, NgZone, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { EntryTableComponent, TableColumn, TableAction } from '../../../../shared/form/entry-table/entry-table';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { DataMasterLabourWorkService } from './data-master-labour-work.service';

interface LabourWorkRow {
  id: number;
  itemId: number;
  itemName: string;
  rate: number;
  gstPercentage: number;
  scaleId: number;
  scaleName: string;
  entryType: string;
}

@Component({
  selector: 'app-data-master-labour-work',
  standalone: true,
  imports: [CommonModule, FormsModule, SmartContainerComponent, EntryTableComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './data-master-labour-work.component.html',
})
export class DataMasterLabourWorkComponent implements OnInit {
  @ViewChild(EntryTableComponent) entryTable!: EntryTableComponent<LabourWorkRow>;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Budget Analysis',
    breadcrumbSuffix: 'Labour Work Data Master',
    redirectURL: '',
    skipValidation: true,
  };

  rows: LabourWorkRow[] = [];
  scaleOptions: { value: any; label: string }[] = [];
  loading = false;

  tableColumns: TableColumn<LabourWorkRow>[] = [
    { header: 'Labour Work Details', field: 'itemName', type: 'text', editable: true, width: '35%', placeholder: 'Enter labour work details', required: true },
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
    private service: DataMasterLabourWorkService,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {
    this.successModalService.hide();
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
    this.service.getLabourWorkList().subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.rows = res.result.map((item: any) => ({
            id: item.id,
            itemId: item.itemId || 0,
            itemName: item.itemName || '',
            rate: item.rate || 0,
            gstPercentage: item.gstPercentage || 0,
            scaleId: item.scaleId || 0,
            scaleName: item.scaleName || '',
            entryType: item.entryType || 'W',
          }));
        }
      },
      error: () => this.showAlert('Failed to load data'),
      complete: () => { this.loading = false; this.cdr.detectChanges(); }
    });
  }

  addNewRow(): void {
    this.rows = [...this.rows, { id: 0, itemId: 0, itemName: '', rate: 0, gstPercentage: 0, scaleId: 0, scaleName: '', entryType: 'W' }];
  }

  handleTableValueChange(event: { item: LabourWorkRow; field: string; value: any }): void {
    const { item, field, value } = event;
    if (field === 'rate' || field === 'gstPercentage' || field === 'scaleId') {
      (item as any)[field] = Number(value);
    } else {
      (item as any)[field] = value;
    }
  }

  handleTableAction(event: { action: string; item: LabourWorkRow }): void {
    if (event.action === 'delete') {
      this.deleteRow(event.item);
    }
  }

  deleteRow(item: LabourWorkRow): void {
    if (item.id === 0) {
      this.rows = this.rows.filter(r => r !== item);
      this.cdr.detectChanges();
      return;
    }
    this.service.removeCheck(item.id).subscribe({
      next: (res) => {
        if (!res?.success) {
          this.showAlert(res?.message || 'You cannot remove this item');
        } else {
          this.loadData();
        }
      },
      error: () => this.showAlert('Failed to process delete request')
    });
  }

  onSave(): void {
    if (this.rows.length === 0) { this.showAlert('No data to save'); return; }
    const invalid = this.rows.find(r => !r.itemName?.trim());
    if (invalid) { this.showAlert('Labour Work Details is required for all rows'); return; }

    const payload = this.rows.map(r => ({
      id: r.id,
      entryType: 'W',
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

    this.service.saveLabourWork(payload).subscribe({
      next: () => {
        this.successModalService.show({ title: 'Success!', message: 'Labour Work data saved successfully', ctaText: 'OK', autoHideDuration: 2000 });
        this.loadData();
      },
      error: () => this.showAlert('Failed to save data')
    });
  }

  showAlert(message: string): void {
    this.ngZone.run(() => { this.alertModalMessage = message; this.showAlertModal = true; this.cdr.detectChanges(); });
  }

  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; }
}
