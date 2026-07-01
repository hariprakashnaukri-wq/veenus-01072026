// src/app/components/modal/export-modal/export-modal.component.ts
import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  SimpleChanges,
  Inject,
  DOCUMENT,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExportColumn } from '../../../../services/form/export.service';
import { ROUTE_TO_TITLE_MAP } from '../../../../../../data/menuRouteMap';
import { Router } from '@angular/router';

export type ExportType = 'pdf' | 'excel' | 'csv' | 'print' | 'copy';

@Component({
  selector: 'app-export-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './export-modal.html',
})

export class ExportModalComponent implements OnInit {
  @Input() isOpen = false;
  @Input() columns: ExportColumn[] = [];
  @Input() exportType: ExportType = 'pdf';
    @Input() defaultPageSize: 'a4' | 'a3' | 'letter' | 'legal' = 'a4';

  // Optional: fallback if not auto-detected
  @Input() currentRoute: string = '';

  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<{ columns: ExportColumn[]; options: any }>();

  localColumns: ExportColumn[] = [];
  filename = '';
  orientation: 'portrait' | 'landscape' = 'landscape';
  pageSize: 'a4' | 'a3' | 'letter' | 'legal' = 'a4';
  fontSize = 10;
  selectAll = true;
  searchTerm = '';
  today = new Date();

  constructor(private router: Router, @Inject(DOCUMENT) private document: Document) {}

  ngOnInit(): void {
    this.updateFilenameFromUrl();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue || changes['currentRoute']) {
      this.updateFilenameFromUrl();
    }

    if (this.isOpen && this.columns.length > 0) {
      this.localColumns = this.columns.map((col) => ({ ...col, selected: true }));
      this.selectAll = true;
      this.searchTerm = '';
           this.pageSize = this.defaultPageSize;
    }
  }

  private updateFilenameFromUrl(): void {
    // 1. Get current URL path (e.g. /company-creation-list)
    let path = this.currentRoute || this.router.url.split('?')[0].replace(/^\//, '') || 'dashboard';

    // 2. Try exact match first
    let pageTitle = ROUTE_TO_TITLE_MAP[path];

    // 3. Fallback: try matching without "-list", "-creation", etc.
    if (!pageTitle) {
      const cleanPath = path
        .replace(/-list$/, '')
        .replace(/-creation$/, '')
        .replace(/-entry$/, '')
        .replace(/-approval$/, '');
      pageTitle = ROUTE_TO_TITLE_MAP[cleanPath];
    }

    // 4. Final fallback: convert path to title case
    if (!pageTitle) {
      pageTitle = path
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }

    // 5. Clean for filename
    const cleanTitle = pageTitle
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    const dateStr = this.today.toISOString().slice(0, 10); // YYYY-MM-DD

    this.filename = `${cleanTitle}_Record_${dateStr}`;
  }

  private generateFilename(): void {
    let pageTitle = ROUTE_TO_TITLE_MAP[this.currentRoute] || 'Record';

    // Fallback: convert route like "company-creation-list" → "Company Creation List"
    if (pageTitle === 'Record' && this.currentRoute) {
      pageTitle = this.currentRoute
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }

    const cleanTitle = pageTitle
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    const dateStr = this.today.toISOString().slice(0, 10);

    this.filename = `${cleanTitle}_Record_${dateStr}`;
  }

  get exportTypeLabel(): string {
    const labels: { [key in ExportType]: string } = {
      pdf: 'PDF',
      excel: 'Excel',
      csv: 'CSV',
      print: 'Print',
      copy: 'Copy to Clipboard',
    };
    return labels[this.exportType];
  }

  get filteredColumns(): ExportColumn[] {
    if (!this.searchTerm) return this.localColumns;

    const term = this.searchTerm.toLowerCase();
    return this.localColumns.filter(
      (col) => col.label.toLowerCase().includes(term) || col.key.toLowerCase().includes(term)
    );
  }

  get selectedCount(): number {
    return this.localColumns.filter((col) => col.selected).length;
  }

  get canExport(): boolean {
    return this.selectedCount > 0;
  }

  toggleSelectAll() {
    this.selectAll = !this.selectAll;
    this.localColumns.forEach((col) => (col.selected = this.selectAll));
  }

  toggleColumn(column: ExportColumn) {
    column.selected = !column.selected;
    this.updateSelectAllState();
  }

  private updateSelectAllState() {
    this.selectAll = this.localColumns.every((col) => col.selected);
  }

  onClose() {
    this.close.emit();
  }

  onConfirm() {
    if (!this.canExport) return;

    const options = {
      filename: this.filename,
      orientation: this.orientation,
      pageSize: this.pageSize,
      fontSize: this.fontSize,
      titleForPdf: `${
        ROUTE_TO_TITLE_MAP[this.currentRoute] || 'Record'
      } - ${this.today.toLocaleDateString('en-GB')}`,
    };

    this.confirm.emit({
      columns: this.localColumns.filter((col) => col.selected),
      options,
    });
    this.close.emit();
  }

  stopPropagation(event: Event) {
    event.stopPropagation();
  }
}
