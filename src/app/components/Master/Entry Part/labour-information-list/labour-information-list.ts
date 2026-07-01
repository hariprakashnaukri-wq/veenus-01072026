import { Component, OnInit, ChangeDetectorRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { ViewModalComponent, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { LabourInformationListService, LabourListItem } from './labour-information-list.service';

@Component({
  selector: 'app-labour-information-list',
  standalone: true,
  imports: [
    CommonModule,
    DataTableComponent,
    SmartContainerComponent,
    ViewModalComponent,
    AlertModalComponent,
  ],
  templateUrl: './labour-information-list.html',
})
export class LabourInformationList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Labour Information List',
    redirectURL: '/labour-information',
    listRoute: '/labour-information-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true,
  };

  labourData: any[] = [];
  loading = true;
  error: string | null = null;

  showAlertModal = false;
  alertModalMessage = '';

  showViewModal = false;
  loadingViewData = false;
  selectedLabour: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', align: 'center' },
    { key: 'labourNo', label: 'LABOUR NO', align: 'center', wrapText: true },
    { key: 'labourName', label: 'LABOUR NAME', align: 'center', wrapText: true },
    { key: 'categoryName', label: 'CATEGORY NAME', align: 'center', wrapText: true },
    { key: 'wages', label: 'WAGES', align: 'center' },
    { key: 'teamHead', label: 'TEAM HEAD', align: 'center', wrapText: true },
    { key: 'cityName', label: 'CITY', align: 'center', wrapText: true },
    { key: 'aadharNo', label: 'AADHAAR NO', align: 'center', wrapText: true },
    { key: 'uanNo', label: 'UAN NO', align: 'center', wrapText: true },
    { key: 'status', label: 'STATUS', align: 'center', wrapText: true },
  ];

  constructor(
    private service: LabourInformationListService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadLabourList();
  }

  loadLabourList(): void {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    this.service.getAllLabour().subscribe({
      next: (list: LabourListItem[]) => {
        this.labourData = list
          .sort((a, b) => b.id - a.id)
          .map((item, index) => ({
            sno: index + 1,
            ...item,
            labourName: (item.labourName || '').trim(),
            teamHead: (item.teamHead || '').trim(),
            cityName: (item.cityName || '').trim(),
          }));
        this.loading = false;
        setTimeout(() => this.cdr.detectChanges(), 0);
      },
      error: (err: HttpErrorResponse) => {
        const msg = err?.error?.message?.toLowerCase() || '';
        if (
          err.status === 404 ||
          msg.includes('no data') ||
          msg.includes('no record')
        ) {
          this.labourData = [];
          this.error = null;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }
        this.error =
          err?.error?.message || 'Failed to load labour list. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  handleView(row: any): void {
    if (!row?.id) return;
    this.loadingViewData = true;
    this.viewModalHeaderFields = [];
    this.showViewModal = true;
    this.cdr.detectChanges();

    this.service.getLabourById(row.id).subscribe({
      next: (response: any) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }
        const item = response.result;
        this.selectedLabour = item;
        this.prepareViewModalData(item);
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.loadingViewData = false;
        this.showViewModal = false;
        this.alertModalMessage =
          err?.error?.message || 'Failed to load labour details. Please try again.';
        this.showAlertModal = true;
        this.cdr.detectChanges();
      },
    });
  }

  prepareViewModalData(item: any): void {
    const det = item.labourNMRInfoDetS?.[0];
    const fields: FirstRowField[] = [];

    const add = (label: string, raw: any, opts: { isCurrency?: boolean; isDate?: boolean } = {}) => {
      if (raw === null || raw === undefined || raw === '' || raw === '-') return;
      fields.push({ label, value: opts.isDate ? this.formatDate(raw) : String(raw).trim(), ...opts });
    };

    add('Labour No', item.labourNo);
    add('Labour Name', item.labourName);
    add('Labour Head (Team Head)', item.subContractorName);
    add('Father Name', item.fatherName);
    add('Age', item.age);
    add('Date', item.labourDate, { isDate: true });
    add('Labour Category', item.subCategoryName);
    add('Basic Wages/Day', det?.wages, { isCurrency: true });
    add('Gender', item.gender === 'M' ? 'Male' : item.gender === 'F' ? 'Female' : item.gender);
    add('Martial Status', item.maritalStatus === 'M' ? 'Married' : item.maritalStatus === 'U' ? 'Unmarried' : item.maritalStatus);
    add('Status', item.status);
    add('Communication Address', item.communicationAddress);
    add('Permanent Address', item.permanentAddress);
    add('City', item.cityName);
    add('Opening Balance', item.openingBalance, { isCurrency: true });
    add('Balance Type', item.balanceType === 'C' ? 'Credit' : item.balanceType === 'D' ? 'Debit' : item.balanceType);
    add('Phone No', item.contactNo);
    add('Aadhaar No', item.aadharNo);
    add('UAN No', item.uanNo);
    add('Blood Group', item.bloodGroup);
    add('Medical History', item.medicalHistory);
    add('Remarks', item.remarks);

    this.viewModalHeaderFields = fields;
  }

  formatFieldValue(key: string, value: any): string {
    if (key === 'labourDate' || key === 'createdDt') {
      return this.formatDate(value);
    }
    return value?.toString().trim() || '';
  }

  formatDate(dateString: string): string {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedLabour = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }

  handleEdit(row: any): void {
    this.router.navigate(['/labour-information'], {
      queryParams: { id: row.id },
    });
  }

  handleDelete(row: any): void {
    if (!this.dataTable) return;

    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';
    this.cdr.detectChanges();

    this.service.deleteLabour(row.id).subscribe({
      next: () => {
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();
        setTimeout(() => this.loadLabourList(), 2500);
      },
      error: (err: HttpErrorResponse) => {
        const errorMsg =
          err?.error?.message || 'Failed to delete record. Please try again.';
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
