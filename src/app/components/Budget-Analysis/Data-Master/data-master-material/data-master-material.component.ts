import { Component, OnInit, ChangeDetectorRef, NgZone, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { EntryTableComponent, TableColumn, TableAction } from '../../../../shared/form/entry-table/entry-table';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { DataMasterMaterialService } from './data-master-material.service';

interface MaterialRow {
  id: number;
  materialId: number;
  scaleId: number;
  materialHeadName: string;
  materialName: string;
  scaleName: string;
  rate: number;
  gstPercentage: number;
  isPending: boolean;
}

@Component({
  selector: 'app-data-master-material',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SmartContainerComponent, EntryTableComponent, FormInputComponent, AlertModalComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './data-master-material.component.html',
})
export class DataMasterMaterialComponent implements OnInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Budget Analysis',
    breadcrumbSuffix: 'Material Data Master',
    redirectURL: '',
    skipValidation: true,
  };

  materialForm!: FormGroup;

  // Dropdown data
  materialHeadOptions: SelectOption[] = [];
  materialNameOptions: SelectOption[] = [];
  originalHeads: any[] = [];
  originalMaterials: any[] = [];
  headsLoading = false;
  materialsLoading = false;
  currentScaleId = 0;
  currentScaleName = '';

  // Table data
  tableRows: MaterialRow[] = [];
  loading = false;
  error = '';

  tableColumns: TableColumn<MaterialRow>[] = [
    { header: 'Material Head', field: 'materialHeadName', type: 'text', editable: false, width: '25%' },
    {
      header: 'Material', field: 'materialName', type: 'text', editable: false, width: '25%',
      renderer: (item: MaterialRow) => item.isPending ? `${item.materialName} (New)` : item.materialName,
    },
    { header: 'Rate', field: 'rate', type: 'number', editable: true, width: '15%', textAlign: 'right' },
    { header: 'GST %', field: 'gstPercentage', type: 'number', editable: true, width: '15%', textAlign: 'right' },
    { header: 'Scale', field: 'scaleName', type: 'text', editable: false, width: '15%', textAlign: 'center' },
  ];

  tableActions: TableAction[] = [
    { action: 'delete', label: 'Delete', icon: 'trash', color: 'text-red-600' }
  ];

  // Alert
  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private fb: FormBuilder,
    private service: DataMasterMaterialService,
    private authService: AuthService,
    private successModalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {
    this.successModalService.hide();
  }

  ngOnInit(): void {
    this.initForm();
    this.loadMaterialHeads();
    this.loadMaterialList();
  }

  initForm(): void {
    this.materialForm = this.fb.group({
      materialHead: [''],
      materialName: [''],
      rate: [''],
      gst: [''],
      unit: [''],
    });

    this.materialForm.get('materialHead')?.valueChanges.subscribe(val => {
      this.onMaterialHeadChange(val);
    });

    this.materialForm.get('materialName')?.valueChanges.subscribe(val => {
      this.onMaterialNameChange(val);
    });
  }

  loadMaterialHeads(): void {
    this.headsLoading = true;
    this.service.getMaterialHeads().subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalHeads = res.result;
          this.materialHeadOptions = res.result.map((h: any) => ({
            value: h.materialHeadName,
            label: h.materialHeadName,
          }));
        }
      },
      complete: () => { this.headsLoading = false; this.cdr.detectChanges(); }
    });
  }

  onMaterialHeadChange(headName: string): void {
    if (!headName) {
      this.materialNameOptions = [];
      this.materialForm.patchValue({ materialName: '', unit: '' });
      return;
    }
    const head = this.originalHeads.find(h => h.materialHeadName === headName);
    if (head) {
      this.materialsLoading = true;
      this.materialForm.patchValue({ materialName: '', unit: '' });
      this.service.getMaterialsByHead(head.id).subscribe({
        next: (res) => {
          if (res?.success && res.result) {
            this.originalMaterials = res.result;
            this.materialNameOptions = res.result.map((m: any) => ({
              value: m.materialName,
              label: m.materialName,
            }));
          }
        },
        complete: () => { this.materialsLoading = false; this.cdr.detectChanges(); }
      });
    }
  }

  onMaterialNameChange(materialName: string): void {
    if (!materialName) {
      this.materialForm.patchValue({ unit: '' });
      this.currentScaleId = 0;
      this.currentScaleName = '';
      return;
    }
    const mat = this.originalMaterials.find(m => m.materialName === materialName);
    if (mat) {
      this.service.getMaterialScaleAndRate(mat.id).subscribe({
        next: (res) => {
          if (res?.success && res.result?.length) {
            const data = res.result[0];
            this.currentScaleId = data.scaleID || 0;
            this.currentScaleName = data.scaleName || '';
            this.materialForm.patchValue({ unit: data.scaleName || '' });
          }
        },
        complete: () => this.cdr.detectChanges()
      });
    }
  }

  loadMaterialList(): void {
    this.loading = true;
    this.error = '';
    this.service.getMaterialList().subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          const dbRows: MaterialRow[] = res.result.map((item: any) => ({
             id: item.id ?? 0, 
            materialId: item.materialId,
            scaleId: item.scaleId,
            materialHeadName: item.materialHeadName || '',
            materialName: item.materialName || '',
            scaleName: item.scaleName || '',
            rate: item.rate || 0,
            gstPercentage: item.gstPercentage || 0,
            isPending: false,
          }));
          const pending = this.tableRows.filter(r => r.isPending);
          this.tableRows = [...dbRows, ...pending];
        } else {
          this.tableRows = this.tableRows.filter(r => r.isPending);
        }
      },
      error: () => { this.error = 'Failed to load materials'; this.loading = false; this.cdr.detectChanges(); },
      complete: () => { this.loading = false; this.cdr.detectChanges(); }
    });
  }

  onAdd(): void {
    const val = this.materialForm.getRawValue();
    if (!val.materialHead) { this.showAlert('Please select Material Head'); return; }
    if (!val.materialName) { this.showAlert('Please select Material Name'); return; }
    const rateNum = parseFloat(val.rate);
    if (!val.rate || isNaN(rateNum)) { this.showAlert('Please enter a valid Rate'); return; }
    const gstNum = parseFloat(val.gst) || 0;

    const mat = this.originalMaterials.find(m => m.materialName === val.materialName);
    const duplicate = this.tableRows.find(r => r.materialId === (mat?.id || 0) && r.isPending);
    if (duplicate) { this.showAlert('Material already added'); return; }

    const newRow: MaterialRow = {
      id: 0,
      materialId: mat?.id || 0,
      scaleId: this.currentScaleId,
      materialHeadName: val.materialHead,
      materialName: val.materialName,
      scaleName: val.unit || this.currentScaleName,
      rate: rateNum,
      gstPercentage: gstNum,
      isPending: true,
    };

    this.tableRows = [...this.tableRows, newRow];
    this.materialForm.patchValue({ materialHead: '', materialName: '', rate: '', gst: '', unit: '' });
    this.materialNameOptions = [];
    this.currentScaleId = 0;
    this.currentScaleName = '';
    this.cdr.detectChanges();
  }

deleteRow(row: MaterialRow): void {
  if (row.isPending) {
    this.tableRows = this.tableRows.filter(r => r !== row);
    this.cdr.detectChanges();
    return;
  }
  this.service.removeMaterialCheck(row.id).subscribe({
    next: (res) => {
      this.ngZone.run(() => {
        if (res?.success && res?.message?.toLowerCase() === 'ok') {
          this.tableRows = this.tableRows.filter(r => r.id !== row.id);
        } else {
          this.alertModalMessage = res?.message || 'You cannot remove this item';
          this.showAlertModal = true;
        }
        this.cdr.detectChanges();
      });
    },
    error: () => this.showAlert('Failed to process delete request')
  });
}

onSave(): void {
  if (this.tableRows.length === 0) { this.showAlert('No new items to save'); return; }
  const payload = this.tableRows.map(r => ({
    id: r.id,
    entryType: 'M',
    itemId: r.materialId,
    itemName: r.materialName,
    scaleId: r.scaleId,
    rate: r.rate,
    gstPercentage: r.gstPercentage,
    createdBy: this.authService.getEmployeeId(),
    createdDt: new Date().toISOString(),
    updatedBy: 0,
    updatedDt: new Date().toISOString(),
  }));

  this.service.saveMaterial(payload).subscribe({
    next: (res) => {
      if (res?.success) {
         this.tableRows = this.tableRows.map(r => ({ ...r, isPending: false }));
        this.successModalService.show({
          title: 'Success!',
          message: 'Material Data saved successfully',
          ctaText: 'OK',
          autoHideDuration: 2000,
        });
        this.loadMaterialList();
      } else {
        this.showAlert(res?.message || 'Failed to save material data');
      }
    },
    error: () => this.showAlert('Failed to save material data')
  });
}

  handleTableValueChange(event: { item: MaterialRow; field: string; value: any }): void {
    const { item, field, value } = event;
    if (field === 'rate' || field === 'gstPercentage') {
      (item as any)[field] = Number(value);
    }
  }

  handleTableAction(event: { action: string; item: MaterialRow }): void {
    if (event.action === 'delete') {
      this.deleteRow(event.item);
    }
  }

  onClear(): void {
    this.materialForm.patchValue({ materialHead: '', materialName: '', rate: '', gst: '', unit: '' });
    this.materialNameOptions = [];
    this.tableRows = this.tableRows.filter(r => !r.isPending);
    this.cdr.detectChanges();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const allowed = ['Backspace','Delete','Tab','ArrowLeft','ArrowRight','.','-'];
    if (!allowed.includes(event.key) && !/\d/.test(event.key)) {
      event.preventDefault();
    }
  }
}
