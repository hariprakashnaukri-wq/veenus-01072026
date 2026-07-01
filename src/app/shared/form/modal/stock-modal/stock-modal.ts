import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectorRef,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stock-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stock-modal.html',
})
export class StockModal {
  @Input() isOpen: boolean = false;
  @Input() data: any[] = [];
  @Input() isLoading: boolean = false;
  @Output() close = new EventEmitter<void>();

  private tableHeaders: string[] = [];

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && this.data && this.data.length > 0) {
      this.tableHeaders = this.getObjectKeys(this.data[0]);
      this.cdr.markForCheck();
    }
    if (changes['isLoading'] || changes['isOpen']) {
      this.cdr.markForCheck();
    }
  }

  closeModal() {
    this.close.emit();
  }



  onBackdropClick(event: MouseEvent) {
    this.closeModal();
  }

  getObjectKeys(obj: any): string[] {
    return Object.keys(obj);
  }

  getTableHeaders(): string[] {
    return this.tableHeaders;
  }

  getValue(obj: any, key: string): any {
    return obj[key];
  }

getColumnWidth(header: string): string {
  const key = header.toLowerCase();
  if (key.includes('unit'))       return '60px';
  if (key.includes('stock') || key.includes('qty')) return '50px';
  if (key.includes('last') || key.includes('date')) return '85px';
  if (key.includes('idle') || key.includes('days')) return '65px';
  return '120px'; // default for name/description columns
}

  formatKey(key: string): string {
    return key
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .trim()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  formatValue(value: any): string {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number') return value.toLocaleString();
    return String(value);
  }

  isQuantityField(key: string): boolean {
    const qtyFields = ['qty', 'quantity', 'stock', 'bal', 'balance'];
    return qtyFields.some((field) => key.toLowerCase().includes(field));
  }

  isIdleDaysField(key: string): boolean {
    return key.toLowerCase().includes('idle') || key.toLowerCase().includes('days');
  }

  isNumber(value: any): boolean {
    return typeof value === 'number' || (!isNaN(parseFloat(value)) && isFinite(value));
  }
}
