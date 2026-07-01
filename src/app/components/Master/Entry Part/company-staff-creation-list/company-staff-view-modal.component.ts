import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-company-staff-view-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './company-staff-view-modal.component.html',
  styleUrls: ['./company-staff-view-modal.component.css']
})
export class CompanyStaffViewModalComponent implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() employeeData: any = null;
  @Output() close = new EventEmitter<void>();

  activeTab: string = 'personal';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      // Reset to first tab when modal opens
      this.activeTab = 'personal';
    }
  }

  closeModal(): void {
    this.close.emit();
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  formatDate(dateString: string): string {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  }

  formatCurrency(value: number): string {
    if (value === 0 || value === null || value === undefined) return '0.00';
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  formatGender(value: string): string {
    if (value === 'M') return 'Male';
    if (value === 'F') return 'Female';
    return value || 'N/A';
  }

  formatMaritalStatus(value: string): string {
    if (value === 'Y') return 'Married';
    if (value === 'N') return 'Single';
    return value || 'N/A';
  }

  formatStatus(value: string): string {
    if (value === 'Y') return 'Active';
    if (value === 'N') return 'Inactive';
    return value || 'N/A';
  }

  formatMode(value: string): string {
    if (value === 'C') return 'Credit';
    if (value === 'D') return 'Debit';
    return value || 'N/A';
  }

  getValue(value: any, defaultValue: string = 'N/A'): string {
    if (value === null || value === undefined || value === '') {
      return defaultValue;
    }
    return value.toString().trim();
  }
}
