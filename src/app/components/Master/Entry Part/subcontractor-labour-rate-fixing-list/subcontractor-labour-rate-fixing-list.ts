import { Component, OnInit, ChangeDetectorRef, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SubcontractorLabourRateFixingService } from '../subcontractor-labour-rate-fixing/subcontractor-labour-rate-fixing.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ViewModalComponent, FirstRowField } from '../../../../shared/form/modal/view-modal/view-modal';
import { HttpErrorResponse } from '@angular/common/http';
import { DateFormatService } from '../../../../helpers/Date/date.formator.service';

interface RateFixingRecord {
  sno?: number;
  id: number;
  entryNo: string;
  entryDate: string;
  subContName: string;
  projectName: string;
  createdName: string;
  createdBy: number;
}

@Component({
  selector: 'app-subcontractor-labour-rate-fixing-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, ViewModalComponent],
  templateUrl: './subcontractor-labour-rate-fixing-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class SubcontractorLabourRateFixingList implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  // Container configuration for list page
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'SubContractor Labour Rate Fixing List',
    redirectURL: '/subcontractor-labour-rate-fixing',
    listRoute: '/subcontractor-labour-rate-fixing-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  rateFixingData: RateFixingRecord[] = [];
  loading = true;
  error: string | null = null;

  // View Modal State
  showViewModal: boolean = false;
  loadingViewData: boolean = false;
  selectedRateFixing: any = null;
  viewModalHeaderFields: FirstRowField[] = [];

  // Alert Modal State
  showAlertModal = false;
  alertModalMessage = '';

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.NO' },
    { key: 'entryNo', label: 'RATE FIXING NO' },
    { key: 'entryDate', label: 'DATE' },
    { key: 'subContName', label: 'SUBCONTRACTOR NAME' },
    { key: 'projectName', label: 'PROJECT NAME' },
    { key: 'createdName', label: 'PREPARED BY' },
  ];

  constructor(
    private service: SubcontractorLabourRateFixingService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService,
    private dateFormatService: DateFormatService
  ) { }

  ngOnInit() {
    this.loadRateFixings();
  }

  handleRedirect(): void {
    this.router.navigate(['/subcontractor-labour-rate-fixing']);
  }

  loadRateFixings() {
    this.loading = true;
    this.error = null;
    this.cdr.detectChanges();

    this.service.getAllRateFixings().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.rateFixingData = response.result.map((record, index) => ({
            sno: index + 1,
            ...record,
            entryDate: this.formatDate(record.entryDate),
            subContName: (record.subContName || '').trim(),
            projectName: (record.projectName || '').trim(),
            createdName: (record.createdName || '').trim(),
          }));
        }
        this.loading = false;

        // Force change detection after data is loaded
        setTimeout(() => {
          this.cdr.detectChanges();
        }, 0);
      },
      error: (err) => {
        console.error('Error loading rate fixings:', err);
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  handleView(row: RateFixingRecord) {
    if (!row?.id) return;
    this.router.navigate(['/subcontractor-labour-rate-fixing'], {
      queryParams: { id: row.id, mode: 'view', fromPage: 'subcontractor-labour-rate-fixing-list' },
    });
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedRateFixing = null;
    this.loadingViewData = false;
    this.viewModalHeaderFields = [];
    this.cdr.detectChanges();
  }

  prepareViewModalData(record: any): void {
    const fieldMapping: { [key: string]: string } = {
      entryNo: 'Entry Number',
      entryDate: 'Entry Date',
      subContName: 'SubContractor Name',
      projectName: 'Project Name',
      remarks: 'Remarks',
      appStatus: 'Approval Status',
      createdName: 'Created By',
    };

    const excludeKeys = [
      'id',
      'subContID',
      'projectID',
      'createdBy',
      'sno',
      'active',
      'createdDt',
      'subContLabourCategoryRateFixLink',
      'subContLabourRateFixAddlessLink',

      // ── Add these to make sure approval fields never leak through ──
      'approvedBy',
      'approvedBY',
      'approvedby',
      'approvedDt',
      'approvedDate',
      'approved_date',
      'approvedByName',
      'approvedById',
      // Add any other variations you see in the actual modal
    ];

    const topFields = Object.entries(record)
      .filter(([key, value]) =>
        !excludeKeys.includes(key) &&
        value !== undefined &&
        value !== null &&           // ← also exclude null (common for unapproved records)
        value !== ''
      )
      .map(([key, value]) => ({
        label: fieldMapping[key] || key,   // ← fallback still exists → bad keys show raw name
        value: this.formatViewValue(key, value),
        isDate: false                      // ← consider making this dynamic (see below)
      }));

    this.viewModalHeaderFields = [...topFields];
  }

  formatViewValue(key: string, value: any): string {
    if (value === null || value === undefined) {
      return 'N/A';
    }

    if (key === 'entryDate' || key.toLowerCase().includes('date')) {
      return this.dateFormatService.formatDate(value);
    }

    if (key === 'appStatus') {
      return value === 'y' ? 'Approved' : value === 'n' ? 'Pending' : value;
    }

    return value?.toString().trim() || 'N/A';
  }

  formatDateForView(dateString: string): string {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  }

  navigateToCreate() {
    this.router.navigate(['/subcontractor-labour-rate-fixing']);
  }

  handleEdit(row: RateFixingRecord) {
    this.router.navigate(['/subcontractor-labour-rate-fixing'], {
      queryParams: { id: row.id },
    });
  }

  handleDelete(row: RateFixingRecord): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.service.deleteRateFixing(row.id).subscribe({
      next: (response: any) => {
        // Check if response indicates success
        if (response?.success) {
          // Success - set status immediately
          this.dataTable.deleteStatus = 'success';
          this.dataTable.deleteErrorMessage = '';

          // Trigger change detection
          this.cdr.detectChanges();

          // Clear current data and refresh after modal auto-closes
          setTimeout(() => {
            this.rateFixingData = [];
            this.cdr.detectChanges();
            this.loadRateFixings();
          }, 2500);
        } else {
          // Handle API returning success: false
          const errorMsg = response?.message || 'Failed to delete rate fixing.';

          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = errorMsg;

          // Force change detection
          this.cdr.detectChanges();

          console.error('Delete failed:', response);
        }
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete rate fixing. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force change detection
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      },
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }
}
