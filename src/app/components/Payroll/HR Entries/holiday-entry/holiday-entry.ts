import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ActivatedRoute, Router } from '@angular/router';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { HolidayDataService, HolidayRow } from './holiday-data.service';

let rowCounter = 1;

@Component({
  selector: 'app-holiday-entry',
  imports: [
    ClearConfirmModalComponent,
    FontAwesomeModule,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './holiday-entry.html',
})
export class HolidayEntry implements OnInit {

  isEditMode = false;
  private editFinYear: string | null = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Holiday Entry',
    redirectURL: '/holiday-entry-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  holidayRows: HolidayRow[] = [];

  inputDate = this.getCurrentDate();
  inputDescription = '';
  inputDateError = '';
  inputDescError = '';

  showAlertModal = false;
  alertModalMessage = '';
  showClearConfirm = false;
  maxDate = '9999-12-31';

  constructor(
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private navigationHistory: NavigationHistoryService,
    private holidayData: HolidayDataService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const state = history.state || {};
      const snap = this.route.snapshot.queryParams;
      const finYr = snap['finYr'] || params['finYr'] || state?.finYr || '';
      const mode = (snap['mode'] || params['mode'] || state?.mode || '').toLowerCase().trim();

      this.isEditMode = mode === 'edit';

      if (this.isEditMode && finYr) {
        this.editFinYear = finYr;
        // ── Load holidays from API using finYear ──────────────────────────
        this.holidayData.getByFinYear(finYr).subscribe({
          next: (res) => {
            if (res.success) {
              this.holidayRows = res.result.map(item => ({
                id: item.id,
                holidayDate: this.parseDateValueToISO(item.dateValue), // "dd-MMM-yyyy" → "yyyy-MM-dd"
                holidayDescription: item.holidayRemarks,
              }));
              rowCounter = Math.max(...this.holidayRows.map(h => h.id), 0) + 1;
              this.cdr.detectChanges();
            }
          },
          error: () => this.showAlert('Failed to load holiday entries.'),
        });
      }
    });
  }

  // ─── "dd-MMM-yyyy" → "yyyy-MM-dd" ─────────────────────────────────────────
  private parseDateValueToISO(dateValue: string): string {
    const months: Record<string, string> = {
      Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
      Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
    };
    const [d, mon, y] = dateValue.split('-');
    return `${y}-${months[mon] ?? '01'}-${d.padStart(2, '0')}`;
  }

  // ─── Derived financial year ────────────────────────────────────────────────
  get derivedFinYear(): string {
    if (this.holidayRows.length === 0) return '';
    const years = this.holidayRows.map(r => new Date(r.holidayDate).getFullYear());
    const minY = Math.min(...years);
    const maxY = Math.max(...years);
    return minY === maxY ? `${minY}-${minY + 1}` : `${minY}-${maxY}`;
  }

  // ─── Input row actions ─────────────────────────────────────────────────────
  onAddRow(): void {
    this.inputDateError = '';
    this.inputDescError = '';
    let hasError = false;

    if (!this.inputDate) { this.inputDateError = 'Holiday Date is required'; hasError = true; }
    if (!this.inputDescription.trim()) { this.inputDescError = 'Holiday Description is required'; hasError = true; }
    if (hasError) return;

    const duplicate = this.holidayRows.some(r => r.holidayDate === this.inputDate);
    if (duplicate) { this.inputDateError = 'This date already exists in the table'; return; }

    this.holidayRows.push({
      id: rowCounter++,
      holidayDate: this.inputDate,
      holidayDescription: this.inputDescription.trim(),
    });

    this.resetInputRow();
    this.cdr.detectChanges();
  }

  onRemoveRow(id: number): void {
    this.holidayRows = this.holidayRows.filter(r => r.id !== id);
    this.cdr.detectChanges();
  }

  private resetInputRow(): void {
    this.inputDate = this.getCurrentDate();
    this.inputDescription = '';
    this.inputDateError = '';
    this.inputDescError = '';
  }

  // ─── Save / Update ─────────────────────────────────────────────────────────
  onSave(): void {
    if (this.holidayRows.length === 0) {
      this.showAlert('At least one holiday row must exist before saving.');
      return;
    }

    // Map rows to API payload shape
    const payload = this.holidayRows.map(r => ({
      holidayDate: r.holidayDate,       // "yyyy-MM-dd" — API accepts this format
      holidayRemarks: r.holidayDescription,
    }));

    this.holidayData.update(payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: this.isEditMode
                ? 'Holiday entry updated successfully!'
                : 'Holiday entry saved successfully!',
              ctaText: 'Go to List',
              onCTA: () => this.router.navigate(['/holiday-entry-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/holiday-entry-list',
            });
          });
        } else {
          this.showAlert('Save failed. Please try again.');
        }
        this.cdr.detectChanges();
      },
      error: () => this.showAlert('An error occurred while saving.'),
    });
  }

  // ─── Clear ─────────────────────────────────────────────────────────────────
  onClearClick(): void { this.showClearConfirm = true; }

  onClearConfirmed(): void {
    this.holidayRows = [];
    this.resetInputRow();
    this.showClearConfirm = false;
    this.cdr.detectChanges();
  }

  onClearCancelled(): void { this.showClearConfirm = false; }

  // ─── Navigation ────────────────────────────────────────────────────────────
  onList(): void { this.router.navigate(['/holiday-entry-list']); }
  onExit(): void { this.navigationHistory.goBack(); }

  // ─── Alert ─────────────────────────────────────────────────────────────────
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

  // ─── Helpers ───────────────────────────────────────────────────────────────
  formatDisplayDate(dateStr: string): string {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  }

  getCurrentDate(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
}
