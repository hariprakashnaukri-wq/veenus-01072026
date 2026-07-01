import { Component, OnInit, ChangeDetectorRef, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SupplierTableRow } from '../supplier-creation/supplier-creation.interface';
import { SupplierService } from './supplier.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SelectOption, FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { environment } from '../../../../../environment/environment';
import { StatusToggleComponent } from "../../../../shared/form/status-toggle/status-toggle";
import { FormsModule } from '@angular/forms';


@Component({
  selector: 'app-supplier-creation-list',
  standalone: true,
  imports: [CommonModule, DataTableComponent, SmartContainerComponent, StatusToggleComponent, FormInputComponent, FormsModule],
  templateUrl: './supplier-creation-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SupplierCreationListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Container configuration for list page
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Supplier Creation List',
    redirectURL: '/supplier-creation',
    listRoute: '/supplier-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'supplierNo', label: 'SUPPLIER NO' },
    { key: 'supplierName', label: 'SUPPLIER NAME', wrapText: true },
    { key: 'email', label: 'EMAIL' },
    { key: 'cityName', label: 'CITY' },
    { key: 'contactNo', label: 'CONTACT NO' },
    { key: 'gstno', label: 'GST NUMBER' },
  ];

  supplierList: SupplierTableRow[] = [];
  loading = false;
  error: string | null = null;

  // Alert Modal State
  showAlertModal = false;
  alertModalMessage = '';

  // View details modal
  showViewModal: boolean = false;
  selectedSupplier: any = null;

  scopeOptions: SelectOption[] = [];
  filterScopeId: string = '';
  filterActive: boolean = true;



  constructor(
    private supplierService: SupplierService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit() {
    this.loadScopeOptions();
    this.loadSuppliers();
  }

  loadSuppliers() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    const params: any = {};
    if (this.filterScopeId) params['ScopeId'] = this.filterScopeId;
    params['Status'] = this.filterActive ? 'Y' : 'N';

    this.supplierService.getAllSupplierMas(params).subscribe({
      next: (data: SupplierTableRow[]) => {
        this.supplierList = data; // will be [] if no record found
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.supplierList = []; // clear old data on error too
        this.error = 'Failed to load suppliers.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadScopeOptions(): void {
    fetch(`${environment.apiBaseUrl}/api/GenericMaster/GetActiveScopeOfSupplier`)
      .then(r => r.json())
      .then(d => {
        if (d.success && Array.isArray(d.result)) {
          this.scopeOptions = d.result.map((s: any) => ({
            value: s.id.toString(),
            label: s.scopeOfSupplierName,
          }));
          this.cdr.detectChanges();
        }
      });
  }

  onFilterActiveToggle(): void {
    this.filterActive = !this.filterActive;
  }

  applyFilter(): void {
    this.loadSuppliers();
  }

  handleRedirect(): void {
    this.router.navigate(['/supplier-creation']);
  }

  handleView(row: SupplierTableRow) {
    this.router.navigate(['/supplier-creation'], {
      queryParams: { id: row.id, mode: 'view' },
    });
  }

  // closeViewModal removed as it is no longer used

  handleEdit(row: SupplierTableRow) {
    this.router.navigate(['/supplier-creation'], {
      queryParams: { id: row.id },
    });
  }

  onDeleteConfirm(row: SupplierTableRow) {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.supplierService.deleteSupplier(row.id).subscribe({
      next: (response: any) => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();
        setTimeout(() => {
          this.supplierList = [];
          this.cdr.detectChanges();
          this.loadSuppliers();
        }, 2500);
      },
      error: (err: any) => {
        const errorMsg = err?.error?.message || 'Failed to delete supplier. Please try again.';
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      },
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }
}
