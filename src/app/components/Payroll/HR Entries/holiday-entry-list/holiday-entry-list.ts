import { ChangeDetectorRef, Component, NgZone, OnInit, ViewChild } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { Router } from '@angular/router';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { HolidayDataService } from '../holiday-entry/holiday-data.service';
import { TableColumn, DataTableComponent } from '../../../../shared/form/app-data-table/app-data-table';

@Component({
  selector: 'app-holiday-entry-list',
  imports: [
    FontAwesomeModule,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
    DataTableComponent,
  ],
  templateUrl: './holiday-entry-list.html',
})
export class HolidayEntryList implements OnInit {

  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Holiday Entry',
    redirectURL: '/holiday-entry',
    rightButtonText: 'Add New',
    isListScreen: true,
    showRightButton: true,
  };

  columns: TableColumn[] = [
    { key: 'sno',     label: 'S.No',          align: 'center', width: '80px' },
    { key: 'finYear', label: 'Financial Year', align: 'left'                  },
  ];

  tableData: any[] = [];
  isLoading = false;

  showAlertModal = false;
  alertModalMessage = '';

  constructor(
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private navigationHistory: NavigationHistoryService,
    private holidayData: HolidayDataService,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  private loadList(): void {
    this.isLoading = true;
    const currentYear = new Date().getFullYear();

    this.holidayData.getHolidayList(currentYear).subscribe({
      next: (res) => {
        if (res.success) {
          this.tableData = res.result.map((r, i) => ({
            sno: i + 1,
            id: r.id,
            finYear: r.finYear,
          }));
        } else {
          this.showAlert('Failed to load holiday list.');
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.showAlert('An error occurred while loading the list.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onEdit(row: any): void {
    this.router.navigate(['/holiday-entry'], {
      queryParams: { finYr: row.finYear, mode: 'edit', from: 'holiday-entry-list' },
    });
  }

  onDelete(row: any): void {
    // Show deleting state in DataTable's built-in modal
    if (this.dataTable) {
      this.dataTable.deleteStatus = 'deleting';
      this.dataTable.deleteErrorMessage = '';
      this.cdr.detectChanges();
    }

    const [startYear] = row.finYear.split('-');
    const holidayDate = `${startYear}-04-01`;

    this.holidayData.deleteHoliday(holidayDate).subscribe({
      next: (res) => {
        if (res.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = res.result;
          }
          // Refresh list after success animation
          setTimeout(() => this.loadList(), 1500);
        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = 'Delete failed. Please try again.';
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage =
            err?.error?.message || `Failed to delete (Error ${err.status})`;
        }
        this.cdr.detectChanges();
      },
    });
  }

  onNew(): void {
    this.router.navigate(['/holiday-entry']);
  }

  onExit(): void {
    this.navigationHistory.goBack();
  }

  showAlert(msg: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = msg;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }
}
