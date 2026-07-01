import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-supplier-view-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './supplier-view-modal.component.html',
  styleUrls: ['./supplier-view-modal.component.css']
})
export class SupplierViewModalComponent implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() supplierData: any = null;
  @Output() close = new EventEmitter<void>();

  activeTab: string = 'supplier';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.activeTab = 'supplier';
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
    if (value === 'Y') return 'Active';
    if (value === 'N') return 'Inactive';
    return value || 'N/A';
  }

  formatYesNo(value: string): string {
    if (value === 'Y') return 'Yes';
    if (value === 'N') return 'No';
    return value || 'N/A';
  }

  formatMode(value: string): string {
    if (value === 'C') return 'Credit';
    if (value === 'D') return 'Debit';
    return value || 'N/A';
  }

  formatAccountType(value: string): string {
    if (value === 'SA') return 'Savings Account';
    if (value === 'CA') return 'Current Account';
    if (value === 'OD') return 'Overdraft Account';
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
