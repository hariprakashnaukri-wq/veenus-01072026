import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-subcontractor-view-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subcontractor-view-modal.component.html',
  styleUrls: ['./subcontractor-view-modal.component.css']
})
export class SubcontractorViewModalComponent implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() subcontractorData: any = null;
  @Output() close = new EventEmitter<void>();

  activeTab: string = 'info';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.activeTab = 'info';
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

  formatStatus(value: string): string {
    if (value === 'Y' || value === 'y') return 'Active';
    if (value === 'N' || value === 'n') return 'Inactive';
    return value || 'N/A';
  }

  formatMode(value: string): string {
    if (value === 'C') return 'Credit';
    if (value === 'D') return 'Debit';
    if (value === 'A') return 'Advance';
    return value || 'N/A';
  }

  getValue(value: any, defaultValue: string = 'N/A'): string {
    if (value === null || value === undefined || value === '') {
      return defaultValue;
    }
    const trimmedValue = value.toString().trim();
    return trimmedValue === '' ? defaultValue : trimmedValue;
  }
}
