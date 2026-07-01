import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ModalColumn {
  key: string;
  label: string;
}

export interface TableConfig {
  dataKey: string;
  columns: TableColumn[];
  showSerialNumber?: boolean;
  showTotal?: boolean;
  totalColumns?: string[];
  grandTotal?: number;
  width?: string;
}

export interface FirstRowField {
  label?: string;
  value?: any;
  isCurrency?: boolean;
  isDate?: boolean;
  class?: string;

  // Config marker fields
  isConfig?: boolean;
  maxFieldsInFirstRow?: number;

  truncate?: boolean;
  maxWidth?: string;
  truncateLength?: number;
  ellipsis?: boolean;
}

export interface TableColumn {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'currency' | 'date' | 'badge';
  align?: 'left' | 'right' | 'center';
  calculate?: (row: any) => number;
  allowWrap?: boolean;
  width?: string;
  showSum?: boolean;
  hidden?: boolean;  // ← ADD THIS
}

@Component({
  selector: 'app-view-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './view-modal.html',
  styles: [`
    th.text-right {
  text-align: right !important;
  padding-right: 1.5rem !important;
  padding-left: 0.5rem !important;
}

td.text-right {
  padding-right: 1.5rem !important;
  padding-left: 0.5rem !important;
}`]
})
export class ViewModalComponent implements OnChanges {
  @Input() isOpen: boolean = false;
  maxFieldsFirstRow = 4;
  @Input() rowData: any = null;
  @Input() columns: ModalColumn[] = [];
  @Input() tableConfig: TableConfig | null = null;
  @Input() modalTitle: string = 'Details';
  @Input() modalSubtitle: string = 'View complete information';
  @Input() viewModalHeaderFields: FirstRowField[] = [];
  @Input() firstRowConfig: FirstRowField[] | null = null;
  @Input() headerColumns: ModalColumn[] | null = null;
  @Input() isLoading: boolean = false;
  @Input() grandTotal: number = 0;
  @Input() modalWidth: string = 'max-w-5xl';
  @Output() close = new EventEmitter<void>();

  ngOnInit(): void {
    console.log('viewModalHeaderFields :', this.viewModalHeaderFields);
    console.log('modalTitle :', this.modalTitle);
    console.log('firstRowConfig :', this.firstRowConfig);
    console.log('headerColumns :', this.headerColumns);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']) { }
    if (changes['rowData']) {
      if (changes['rowData'].currentValue) {
        if (this.tableConfig) {
          const dataKey = this.tableConfig.dataKey;
        }
      }
    }
    if (changes['viewModalHeaderFields']) { }
    if (changes['tableConfig']) { }
    if (changes['isLoading']) { }
  }

  get shouldShowCompactHeader(): boolean {
    if (!this.tableConfig) return false;
    const tableRows = this.getTableData();
    return tableRows.length > 0;
  }

  get headerFields(): FirstRowField[] {
    let fields: FirstRowField[] = [];

    if (this.viewModalHeaderFields?.length) {
      fields = [...this.viewModalHeaderFields];
      console.log('Using viewModalHeaderFields →', fields.length);
    }
    else if (this.firstRowConfig?.length) {
      fields = [...this.firstRowConfig];
      console.log('Using firstRowConfig →', fields.length);
    }
    else if (this.headerColumns?.length && this.rowData) {
      fields = this.headerColumns.map(col => ({
        label: col.label,
        value: this.rowData[col.key] ?? '-'
      }));
      console.log('Using headerColumns →', fields.length);
    }
    else if (this.columns.length && this.rowData) {
      fields = this.columns
        .filter(col => col.key.toLowerCase() !== 'sno')
        .map(col => ({
          label: col.label,
          value: this.rowData[col.key] ?? '-'
        }));
      console.log('Using columns fallback →', fields.length);
    }
    else {
      console.warn('No header fields source available');
      return [];
    }

    // Handle special config object (if first item)
    if (fields.length > 0 && fields[0]?.isConfig === true) {
      const config = fields[0] as any;
      if (typeof config.maxFieldsInFirstRow === 'number' && config.maxFieldsInFirstRow > 0) {
        this.maxFieldsFirstRow = config.maxFieldsInFirstRow;
        console.log(`Set maxFieldsFirstRow to ${this.maxFieldsFirstRow} from config`);
      }
      fields = fields.slice(1);
    }

    if (!this.maxFieldsFirstRow || this.maxFieldsFirstRow < 1) {
      this.maxFieldsFirstRow = 4;
    }

    return fields;
  }

  /** Same as headerFields but remarks is always pushed to the end */
  get sortedHeaderFields(): FirstRowField[] {
    const fields = this.headerFields;
    const nonRemarks = fields.filter(f => (f.label ?? '').trim().toLowerCase() !== 'remarks');
    const remarks = fields.filter(f => (f.label ?? '').trim().toLowerCase() === 'remarks');
    return [...nonRemarks, ...remarks];
  }

  closeModal() {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent) {
    this.closeModal();
  }

  getTableData(): any[] {
    if (!this.tableConfig) return [];
    if (!this.rowData) return [];

    const dataKey = this.tableConfig.dataKey;
    const data = this.rowData[dataKey];

    if (data && Array.isArray(data)) {
      return data;
    }

    return [];
  }

  formatValue(value: any, column: TableColumn): string {
    if (value === null || value === undefined) {
      return '-';
    }

    try {
      switch (column.type) {
        case 'number':
          return this.formatNumber(value);
        case 'currency':
          return this.formatIndianNumber(value);
        case 'date':
          return this.formatDate(value);
        default:
          return String(value);
      }
    } catch (error) {
      return String(value);
    }
  }

  getCellValue(row: any, column: TableColumn): any {
    if (column.calculate) {
      try {
        return column.calculate(row);
      } catch (error) {
        return 0;
      }
    }
    return row[column.key];
  }

  formatNumber(value: number): string {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0.00';
    return num.toFixed(2);
  }

  formatIndianNumber(value: number | string): string {
    if (value === null || value === undefined) return '0.00';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0.00';
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  formatDate(value: any): string {
    if (!value) return '-';

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/;
    if (typeof value === 'string' && isoDateOnly.test(value.trim())) {
      const [year, month, day] = value.trim().split('-').map(Number);
      return `${day.toString().padStart(2, '0')}-${monthNames[month - 1]}-${year}`;
    }

    const ddmmyyyy = /^\d{2}-\d{2}-\d{4}$/;
    if (typeof value === 'string' && ddmmyyyy.test(value.trim())) {
      const [day, month, year] = value.trim().split('-').map(Number);
      return `${day.toString().padStart(2, '0')}-${monthNames[month - 1]}-${year}`;
    }

    const ddmmyyyySlash = /^\d{2}\/\d{2}\/\d{4}$/;
    if (typeof value === 'string' && ddmmyyyySlash.test(value.trim())) {
      const [day, month, year] = value.trim().split('/').map(Number);
      return `${day.toString().padStart(2, '0')}-${monthNames[month - 1]}-${year}`;
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) return value;

    const day = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();

    return `${day.toString().padStart(2, '0')}-${monthNames[month]}-${year}`;
  }

  isDateField(label: string = '', key: string = ''): boolean {
    const lower = (label + ' ' + key).toLowerCase();
    return (
      lower.includes('date') ||
      lower.includes('joining') ||
      lower.includes('request') ||
      lower.includes('due')
    );
  }

  getGrandTotal(): number {
    if (!this.tableConfig || !this.tableConfig.showTotal) return 0;
    const tableData = this.getTableData();
    if (tableData.length === 0) return 0;
    const totalColumn = this.tableConfig.columns.find((col) => col.calculate);
    if (!totalColumn) return 0;
    return tableData.reduce((sum, row) => {
      const value = this.getCellValue(row, totalColumn);
      return sum + (Number(value) || 0);
    }, 0);
  }

  getAlignmentClass(align?: string): string {
    switch (align) {
      case 'right': return 'text-right';
      case 'center': return 'text-center';
      default: return 'text-left';
    }
  }

  getColumnTotal(columnKey: string): number {
    if (columnKey === 'total' && this.grandTotal > 0) {
      return this.grandTotal;
    }
    const tableData = this.getTableData();
    if (tableData.length === 0) return 0;
    const column = this.tableConfig?.columns.find((col) => col.key === columnKey);
    if (!column) return 0;
    return tableData.reduce((sum, row) => {
      const value = this.getCellValue(row, column);
      return sum + (Number(value) || 0);
    }, 0);
  }

  shouldShowTotal(column: TableColumn): boolean {
    return column.showSum === true;
  }

  debugState(): void { }
}
