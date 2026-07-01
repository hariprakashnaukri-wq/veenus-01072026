import { Component, OnInit, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SubContractorMas } from './subcontractor.service';
import { SubContractorService } from './subcontractor.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-subcontractor-list',
  standalone: true,
  imports: [CommonModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './subcontractor-creation-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SubcontractorList implements OnInit {

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'SubContractor Creation List',
    redirectURL: '/subcontractor-creation',
    listRoute: '/subcontractor-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'subContractorNo', label: 'SUBCONTRACTOR NO' },
    { key: 'subContractorName', label: 'SUBCONTRACTOR NAME' },
    { key: 'payStatus', label: 'PAYMENT STATUS' },
    { key: 'cityName', label: 'CITY' },
    { key: 'contactNo', label: 'CONTACT NO' },
    { key: 'gstno', label: 'GST NUMBER' },
    // { key: 'typeOfWork', label: 'TYPE OF WORK' },
    { key: 'status', label: 'STATUS' }
  ];

  subContractorList: SubContractorMas[] = [];
  loading = false;
  error: string | null = null;
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;





  constructor(
    private service: SubContractorService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService
  ) {
    // 👇 Reload list when user navigates back to this page
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.loadSubContractors();
      });
  }

  ngOnInit() {
    this.loadSubContractors();
  }

  loadSubContractors() {
    this.loading = true;
    this.cdr.detectChanges();

    this.service.getAllSubContractors().subscribe({
      next: (data: SubContractorMas[]) => {
        this.subContractorList = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load subcontractors.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  handleRedirect(): void {
    this.router.navigate(['/subcontractor-creation']);
  }

  handleView(row: SubContractorMas) {
    this.router.navigate(['/subcontractor-creation'], {
      queryParams: { id: row.id, mode: 'view' },
    });
  }

  handleEdit(row: SubContractorMas) {
    this.router.navigate(['/subcontractor-creation'], {
      queryParams: { id: row.id }
    });
  }

handleDelete(row: SubContractorMas): void {
  // Set status to deleting IMMEDIATELY
  this.dataTable.deleteStatus = 'deleting';
  this.dataTable.deleteErrorMessage = '';
  this.cdr.detectChanges();

  this.service.deleteSubContract(row.id).subscribe({
    next: (response: any) => {
      // Check if response indicates success
      if (response?.success) {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadSubContractors();
        }, 1500);
      } else {
        // Handle API returning success: false
        const errorMsg = response?.message || 'Failed to delete subcontractor.';
        
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
        
        console.error('Delete failed:', response);
      }
    },
    error: (error: HttpErrorResponse) => {
      // Error - set status and message immediately
      console.error('Error deleting subcontractor:', error);
      
      const errorMsg = error?.error?.message || 'Failed to delete subcontractor. Please try again.';
      
      this.dataTable.deleteStatus = 'error';
      this.dataTable.deleteErrorMessage = errorMsg;
      this.cdr.detectChanges();
    },
  });
}

}
