import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  HostListener,
  ElementRef,
  QueryList,
  ViewChildren,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ViewModalComponent, ModalColumn, TableConfig } from '../modal/view-modal/view-modal';
import { DeleteModalComponent } from '../modal/delete-modal/delete-modal';
import { ExportModalComponent, ExportType } from '../modal/export-modal/export-modal';
import { ExportService, ExportColumn } from '../../../services/form/export.service';
import { FirstRowField } from '../modal/view-modal/view-modal';
import { StockModal } from '../modal/stock-modal/stock-modal';
import { FilterPipe } from '../../../pipes/filter.pipe';
import { NumericDirective } from '../../../directives/numeric.directive';
import { MenuRights, MenuRightsService } from '../../../services/menu/menu.rights.service';
import { Subscription } from 'rxjs';

export interface TableColumn {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'currency' | 'date' | 'checkbox' | 'datetime' | 'action';
  sortable?: boolean;
  hide?: boolean;
  hideFromDelete?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  wrapText?: boolean;
  imageSize?: 'normal' | 'large' | 'xl';
  editable?: boolean;
  disabled?: boolean | ((row: any) => boolean);
  inputType?: 'text' | 'number';
  inputPlaceholder?: string;
fullText?: boolean;
  wrapMode?: 'comma' | 'normal';
  actions?: TableColumnAction[];
}

export interface TableColumnAction {
  type: string;
  icon?: string;
  iconSvg?: string;
  colorClass?: string;
  tooltip?: string;
  show?: (row: any) => boolean;
  action?: (row: any) => void;
}

export interface ExportButton {
  icon: string;
  label: string;
  action: string;
  textColor: string;
}

export interface ActionButton {
  type: string;
  label: string;
  icon?: string;
  iconSvg?: string;
  colorClass?: string;
  show?: (row: any) => boolean;
  tooltip?: string;

}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ViewModalComponent,
    DeleteModalComponent,
    ExportModalComponent,
    StockModal,
    FilterPipe,
    NumericDirective,
  ],
  templateUrl: './app-data-table.html',
  styles: [
    `
      :host {
        display: block;
      }
      @keyframes fadeUp {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      .animate-fade-up {
        animation: fadeUp 0.15s ease-out forwards;
      }

      input[disabled] {
      background-color: #f3f4f6 !important;
      color: #6b7280 !important;
      cursor: not-allowed !important;
      opacity: 0.85;
    }
    `,
  ],
})
export class DataTableComponent implements OnInit, OnChanges {
  @Input() columns: TableColumn[] = [];
  @Input() columnTotals: { [key: string]: number } = {};
  @Input() data: any[] = [];
  @Input() imageSize: 'normal' | 'large' | 'xl' = 'normal';
  @Input() exportButtons: ExportButton[] = [
    { icon: 'pdf', label: 'PDF', action: 'pdf', textColor: 'text-[#D14747]' },
    { icon: 'excel', label: 'Excel', action: 'excel', textColor: 'text-[#007B3E]' },
    { icon: 'csv', label: 'CSV', action: 'csv', textColor: 'text-[#2A66E6]' },
    { icon: 'print', label: 'Print', action: 'print', textColor: 'text-[#585858]' },
    { icon: 'copy', label: 'Copy', action: 'copy', textColor: 'text-[#0633FF]' },
  ];
  @Input() showCheckboxColumn: boolean = false;
  @Input() selectedRows: any[] = [];
  @Input() showActionColumn = true;
  @Input() showPrintButton = false;
  @Input() showMailButton = false;
  @Input() hideExportBackground = false;
  @Input() showFilterRow = true;
  @Input() showViewButton = true;
  @Input() showEditButton = true;
  @Input() showDeleteButton = true;
  @Input() customActions: ActionButton[] = [];
  @Input() actionOrder: ('view' | 'edit' | 'delete' | 'print' | 'mail' | 'custom')[] = [
    'view',
    'edit',
    'delete',
    'print',
    'mail',
    'custom',
  ];
  @Input() visibleActions: string[] = [
    'view',
    'edit',
    'delete',
    'print',
    'mail',
    'custom',
    'verify',
    'approve',
    'revert',
    'cancel',
    'stock',
    'save',
  ];
  @Input() showPagination = false;
  @Input() pageSize = 5;
  @Input() customFilterColumn = 'projectName';
  @Input() customFilterColumnType: 'text' | 'date' | 'select' | 'number' = 'text';
  @Input() filterableColumns: string[] = [];
  @Input() showFilterableColumns = true;
  @Input() showFilterable = true;
  @Input() showTotalRow = false;
  @Input() totalAmount: number | null = null;
  @Input() totalColumnKey = 'total';
  @Input() viewModalFirstRowConfig: FirstRowField[] | null = null;
  @Input() viewModalTableConfig: TableConfig | null = null;
  @Input() viewModalOpen = false;
  @Input() viewModalLoading = false;
  @Input() externalModalControl: boolean = false;
  @Input() modalGrandTotal: number = 0;
  @Input() viewModalTableTitle: string = 'Material Details';
  @Input() filterMode: 'internal' | 'external' = 'internal';
  @Input() externalFilterDropdowns: {
    options: { value: string; label: string }[];
    label: string;
    selectedLabel: string;
    searchText?: string;
    isOpen?: boolean;
  }[] = [];


  // Dot Menu settings
  @Input() showDotMenu: boolean = false;
  @Input() dotMenuOrder: string[] = [];

  @Input() externalFromDate: string = '';
  @Input() externalToDate: string = '';
  @Input() externalMaxDate: string = '';
  @Input() deleteDisplayKeys: string[] = [];

  @Input() filterDropdownOptions: { value: string; label: string }[] = [];
  @Input() filterDropdownLabel: string = 'Project';
  @Input() filterDropdownSelectedLabel: string = '';

  @Output() selectedRowsChange = new EventEmitter<any[]>();
  @Output() externalFromDateChange = new EventEmitter<string>();
  @Output() externalToDateChange = new EventEmitter<string>();
  @Output() filterSearch = new EventEmitter<void>();
  @Output() filterDropdownSelect = new EventEmitter<{ value: string; label: string }>();
  @Output() filterDropdownClear = new EventEmitter<void>();

  @Output() print = new EventEmitter<any>();
  @Output() cancel = new EventEmitter<any>();
  @Output() mail = new EventEmitter<any>();
  @Output() export = new EventEmitter<string>();
  @Output() entriesChanged = new EventEmitter<number>();
  @Output() searchChanged = new EventEmitter<string>();
  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() view = new EventEmitter<any>();
  @Output() customAction = new EventEmitter<{ action: string; row: any }>();
  @Output() pageChanged = new EventEmitter<number>();
  @Output() stockAction = new EventEmitter<any>();
  @Output() cellValueChange = new EventEmitter<{ row: any; key: string; value: any }>();
  @Output() imageClick = new EventEmitter<{ imageUrl: string; row: any }>();
  @Output() externalFilterDropdownSelect = new EventEmitter<{
    dropdownIndex: number;
    option: { value: string; label: string }
  }>();
  @Output() externalFilterDropdownClear = new EventEmitter<{ dropdownIndex: number }>();
  @ViewChildren('menuButton') menuButtons!: QueryList<ElementRef>;
  activeActionMenuRow: any = null;

  activeMobileMenuRow: any = null;
  mobileMenuX = 0;
  mobileMenuY = 0;
  focusedCell: { rowId: string; key: string } | null = null;

  activeOverflowRow: any = null;
  overflowPopoverTop = 0;
  overflowPopoverLeft = 0;
  overflowOpenUpward = true;
  editedCellValues: { [rowId: string]: { [key: string]: any } } = {};
  activeExternalDropdownIndex: number | null = null;
  externalDropdownSearchTexts: string[] = [];
  selectedRowMaterialsData: any[] = [];
  cancelModalOpen = false;
  selectedRowForCancel: any = null;
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage: string = '';
  deleteSuccessMessage: string = '';
  private pageSizeInitialized = false;

  private menuRightsService = inject(MenuRightsService);
  menuRights: MenuRights = { allowAdd: true, allowEdit: true, allowDelete: true, allowView: true };
  private rightsSub!: Subscription;

  toggleMobileMenu(event: MouseEvent, row: any): void {
    event.stopPropagation();

    if (this.activeMobileMenuRow === row) {
      this.activeMobileMenuRow = null;
      return;
    }

    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const menuHeight = 150;
    const menuWidth = 144;

    // Decide: open downward or upward
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight;

    this.mobileMenuY = openUpward ? rect.top - menuHeight - 4 : rect.bottom + 4;

    this.mobileMenuX = Math.max(4, rect.right - menuWidth);

    this.activeMobileMenuRow = row;
    this.cdr.detectChanges();
  }

  // ─── Helpers ──────────────────────────────────────────────
  private getRowKey(row: any): string {
    return JSON.stringify(row);
  }

  isRowSelected(row: any): boolean {
    const key = this.getRowKey(row);
    return this.selectedRows.some((r) => this.getRowKey(r) === key);
  }

  isAllSelected(): boolean {
    return (
      this.paginatedData.length > 0 && this.paginatedData.every((row) => this.isRowSelected(row))
    );
  }

  isIndeterminate(): boolean {
    const selectedOnPage = this.paginatedData.filter((row) => this.isRowSelected(row)).length;
    return selectedOnPage > 0 && selectedOnPage < this.paginatedData.length;
  }

  // ─── Actions ──────────────────────────────────────────────
  toggleRowSelection(row: any): void {
    const key = this.getRowKey(row);
    if (this.isRowSelected(row)) {
      this.selectedRows = this.selectedRows.filter((r) => this.getRowKey(r) !== key);
    } else {
      this.selectedRows = [...this.selectedRows, row];
    }
    this.selectedRowsChange.emit([...this.selectedRows]);
  }

  toggleSelectAll(): void {
    if (this.isAllSelected()) {
      const pageKeys = new Set(this.paginatedData.map((r) => this.getRowKey(r)));
      this.selectedRows = this.selectedRows.filter((r) => !pageKeys.has(this.getRowKey(r)));
    } else {
      const existingKeys = new Set(this.selectedRows.map((r) => this.getRowKey(r)));
      const toAdd = this.paginatedData.filter((r) => !existingKeys.has(this.getRowKey(r)));
      this.selectedRows = [...this.selectedRows, ...toAdd];
    }
    this.selectedRowsChange.emit([...this.selectedRows]);
  }

  clearSelection(): void {
    this.selectedRows = [];
    this.selectedRowsChange.emit([]);
  }

  closeMobileMenu(): void {
    this.activeMobileMenuRow = null;
  }

  toggleOverflowMenu(event: MouseEvent, row: any): void {
    event.stopPropagation();
    if (this.activeOverflowRow === row) {
      this.activeOverflowRow = null;
      return;
    }
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const rowIndex = this.paginatedData.indexOf(row);
    this.overflowOpenUpward = rowIndex >= 3;
    this.overflowPopoverTop = rect.top;
    this.overflowPopoverLeft = rect.right;
    this.activeOverflowRow = row;
    this.cdr.detectChanges();
  }

  closeOverflowMenu(): void {
    this.activeOverflowRow = null;
  }

  isActionVisible(slot: string): boolean {
    return this.visibleActions.includes(slot);
  }

  isActionOverflow(slot: string): boolean {
    return !this.visibleActions.includes(slot);
  }

  getCellValue(row: any, key: string): any {
    const val = this.editedCellValues[JSON.stringify(row)]?.[key] ?? row[key];
    return val;
  }

onCellInputChange(row: any, key: string, value: any): void {
  const rowId = JSON.stringify(row);
  if (!this.editedCellValues[rowId]) {
    this.editedCellValues[rowId] = {};
  }
  this.editedCellValues[rowId][key] = value;
  this.cellValueChange.emit({ row, key, value });
  // NO cdr.detectChanges() here
}

  getOverflowActions(
    row: any,
  ): { slot: string; label: string; colorClass: string; iconHtml: string }[] {
    const result: { slot: string; label: string; colorClass: string; iconHtml: string }[] = [];

    for (const slot of this.actionOrder) {
      if (this.visibleActions.includes(slot)) continue;

      if (slot === 'view' && this.effectiveShowView) {
        result.push({
          slot,
          label: 'View',
          colorClass: 'text-green-600',
          iconHtml: this.icons['view'],
        });
      } else if (slot === 'edit' && this.effectiveShowEdit) {
        result.push({
          slot,
          label: 'Edit',
          colorClass: 'text-blue-600',
          iconHtml: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
        });
      } else if (slot === 'delete' && this.effectiveShowDelete) {
        result.push({
          slot,
          label: 'Delete',
          colorClass: 'text-red-600',
          iconHtml: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-8 0h8"/><path d="M5 6h14l-1.5 14.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 6z"/></svg>`,
        });
      } else if (slot === 'print' && this.showPrintButton) {
        result.push({
          slot,
          label: 'Print',
          colorClass: 'text-gray-600',
          iconHtml: this.icons['print-button'],
        });
      } else if (slot === 'mail' && this.showMailButton) {
        result.push({
          slot,
          label: 'Mail',
          colorClass: 'text-purple-600',
          iconHtml: this.icons['mail-button'],
        });
      } else if (slot === 'custom' && this.customActions?.length > 0) {
        for (const action of this.customActions) {
          const isVisible = this.visibleActions.includes(action.type);
          const isAllowed = this.isCustomActionAllowed(action);
          if (!isVisible && isAllowed && (!action.show || action.show(row))) {
            result.push({
              slot: action.type,
              label: action.label,
              colorClass: action.colorClass || 'text-gray-600',
              iconHtml: action.iconSvg || (action.icon ? this.icons[action.icon] : '') || '',
            });
          }
        }
      }
    }

    return result;
  }

  isCheckboxColumn(key: string): boolean {
    const col = this.columns.find((c) => c.key === key);
    return col?.type === 'checkbox';
  }

  formatIndianNumberSimple(value: any, colType: string = 'text'): string {
    if (value == null || value === '') return '-';

    // console.log('Formatting value:', value, 'as type:', colType);

    const num = typeof value === 'string' ? parseFloat(value) : Number(value);
    if (isNaN(num)) return String(value);

    const isNegative = num < 0;
    const absoluteNum = Math.abs(num);

    let formatted = '';

    // 👉 Plain number (NO commas)
    if (colType === 'number') {
      formatted = absoluteNum.toFixed(2);
    }

    // 👉 Currency (Indian comma format + 2 decimals e.g. 1,22,000.00)
    else if (colType === 'currency') {
      formatted = absoluteNum.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }

    // 👉 Default (just return value)
    else {
      formatted = String(value);
    }

    // console.log('Formatted number:', formatted);
    return isNegative ? `-${formatted}` : formatted;
  }

  shouldShowDecimals(col: TableColumn): boolean {
    return col.type === 'currency'; // only currency always shows .00
  }

  getFormattedTotal(): string {
    if (this.totalAmount === null) return '';
    return this.totalAmount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  handleOverflowClick(slot: string, row: any): void {
    this.closeOverflowMenu();
    switch (slot) {
      case 'view':
        this.onView(row);
        break;
      case 'edit':
        this.onEdit(row);
        break;
      case 'delete':
        this.onDelete(row);
        break;
      case 'print':
        this.onPrint(row);
        break;
      case 'mail':
        this.onMail(row);
        break;
      default:
        this.customAction.emit({ action: slot, row });
        break;
    }
  }

  toggleActionMenu(row: any): void {
    this.activeActionMenuRow = this.activeActionMenuRow === row ? null : row;
  }

  closeActionMenu(): void {
    this.activeActionMenuRow = null;
  }



  // Update document click handler
  @HostListener('document:click')
  onDocumentClick(): void {
    this.activeMobileMenuRow = null;
    this.activeActionMenuRow = null;
    this.activeOverflowRow = null;
    this.activeExternalDropdownIndex = null; // Close dropdowns
    this.cdr.detectChanges();
  }

  entriesPerPage = 5;
  searchTerm = '';
  filteredData: any[] = [];
  paginatedData: any[] = [];
  filterValue = '';
  activeFilters: { type: string; label: string; value: string }[] = [];
  filterFromDate = '';
  filterToDate = '';
  customFilterValue = '';
  customFilterOptions: string[] = [];
  selectedRowForView: any = null;
  deleteModalOpen = false;
  exportModalOpen = false;
  selectedRowForDelete: any = null;
  dropdownOpen = false;
  dropdownSearchText = '';
  filteredDropdownOptions: string[] = [];
  externalDropdownOpen = false;
  externalDropdownSearchText = '';
  currentPage = 1;
  isLoading = true;
  isDataLoaded = false;
  currentExportType: ExportType = 'pdf';
  exportColumns: ExportColumn[] = [];

  isStockModalOpen = false;
  stockModalData: any[] = [];
  loadingStockData = false;

  private icons: { [key: string]: string } = {
    pdf: `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M11.5756 20.5557C11.3179 20.5557 11.1443 20.5809 11.0547 20.6061V22.2555C11.1611 22.2808 11.2941 22.2878 11.4776 22.2878C12.1483 22.2878 12.5613 21.9489 12.5613 21.3762C12.5613 20.8637 12.2057 20.5557 11.5756 20.5557ZM16.4582 20.5725C16.1781 20.5725 15.9961 20.5977 15.8883 20.6229V24.2775C15.9961 24.3027 16.1697 24.3027 16.3266 24.3027C17.4706 24.3111 18.2155 23.681 18.2155 22.348C18.2239 21.1858 17.5448 20.5725 16.4582 20.5725Z" fill="#D14747"/>
<path d="M19.6034 2.80029H8.40154C7.65881 2.80029 6.9465 3.09534 6.42131 3.62053C5.89612 4.14572 5.60107 4.85803 5.60107 5.60076V28.0045C5.60107 28.7472 5.89612 29.4595 6.42131 29.9847C6.9465 30.5099 7.65881 30.805 8.40154 30.805H25.2043C25.9471 30.805 26.6594 30.5099 27.1846 29.9847C27.7098 29.4595 28.0048 28.7472 28.0048 28.0045V11.2017L19.6034 2.80029ZM13.2996 22.6696C12.8669 23.0757 12.2284 23.2577 11.4849 23.2577C11.3407 23.2604 11.1965 23.252 11.0536 23.2325V25.2292H9.80177V19.7179C10.3667 19.6339 10.9375 19.5955 11.5087 19.6031C12.2886 19.6031 12.8431 19.7515 13.2169 20.0498C13.5726 20.3326 13.8134 20.7961 13.8134 21.3422C13.812 21.8911 13.63 22.3546 13.2996 22.6696ZM18.6302 24.5669C18.0421 25.0556 17.1474 25.288 16.0538 25.288C15.3985 25.288 14.935 25.246 14.62 25.204V19.7193C15.1851 19.6371 15.7558 19.5983 16.3269 19.6031C17.3868 19.6031 18.0758 19.7935 18.6134 20.1996C19.1945 20.6309 19.5586 21.3184 19.5586 22.3055C19.5586 23.3739 19.1679 24.1118 18.6302 24.5669ZM23.8041 20.6813H21.659V21.9569H23.6641V22.9847H21.659V25.2306H20.3903V19.6451H23.8041V20.6813ZM19.6034 12.6019H18.2032V5.60076L25.2043 12.6019H19.6034Z" fill="#D14747"/>
</svg>
`,
    excel: `<svg width="28" height="33" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M29.769 17.5606H24.4244V14.8883H29.769V17.5606ZM29.769 19.0875H24.4244V21.7598H29.769V19.0875ZM29.769 6.48975H24.4244V9.16199H29.769V6.48975ZM29.769 10.689H24.4244V13.3612H29.769V10.689ZM29.769 23.2868H24.4244V25.9591H29.769V23.2868ZM33.4605 28.555C33.3078 29.349 32.3534 29.3681 31.7159 29.3949H19.8434V32.8306H17.4727L0 29.7765V3.05785L17.5759 0H19.8434V3.04255H31.3074C31.9526 3.06927 32.6627 3.02345 33.2238 3.409C33.617 3.97399 33.5789 4.69172 33.6056 5.34067L33.5903 25.2146C33.5713 26.3255 33.6934 27.4594 33.4605 28.555ZM13.9988 22.5653C12.9452 20.4275 11.8725 18.3049 10.8226 16.1671C11.861 14.0866 12.8841 11.9984 13.9034 9.91024C13.0368 9.95225 12.1702 10.0057 11.3075 10.0668C10.6623 11.6357 9.91024 13.1628 9.40635 14.7852C8.93679 13.2544 8.31456 11.7808 7.74576 10.2882C6.90588 10.334 6.06601 10.3836 5.2262 10.4332C6.11182 12.3879 7.05481 14.3156 7.91372 16.2817C6.90208 18.1904 5.95535 20.1259 4.97422 22.0461C5.81022 22.0805 6.64629 22.1149 7.4823 22.1263C8.07788 20.6069 8.81845 19.1448 9.33763 17.5949C9.80338 19.2594 10.5936 20.7978 11.2426 22.3897C12.1626 22.4546 13.0787 22.5119 13.9988 22.5653ZM31.7849 4.85562H19.8434V6.48975H22.8975V9.16199H19.8434V10.689H22.8975V13.3612H19.8434V14.8883H22.8975V17.5606H19.8434V19.0875H22.8975V21.7598H19.8434V23.2868H22.8975V25.9591H19.8434V27.7245H31.7849V4.85562Z" fill="#007B3E"/>
</svg>
`,
    csv: `<svg width="26" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_398_8614)">
<path d="M14.7025 8.92649V0H1.57526C0.702305 0 0 0.702305 0 1.57526V32.0303C0 32.9033 0.702305 33.6056 1.57526 33.6056H23.6289C24.5019 33.6056 25.2042 32.9033 25.2042 32.0303V10.5018H16.2777C15.4113 10.5018 14.7025 9.79288 14.7025 8.92649ZM8.4014 18.3781C8.4014 18.6682 8.16642 18.9032 7.87631 18.9032H7.35123C6.771 18.9032 6.30105 19.3731 6.30105 19.9533V22.0537C6.30105 22.6339 6.771 23.1039 7.35123 23.1039H7.87631C8.16642 23.1039 8.4014 23.3388 8.4014 23.6289V24.6791C8.4014 24.9692 8.16642 25.2042 7.87631 25.2042H7.35123C5.61122 25.2042 4.2007 23.7937 4.2007 22.0537V19.9533C4.2007 18.2133 5.61122 16.8028 7.35123 16.8028H7.87631C8.16642 16.8028 8.4014 17.0378 8.4014 17.3279V18.3781ZM11.3071 25.2042H10.5018C10.2116 25.2042 9.97666 24.9692 9.97666 24.6791V23.6289C9.97666 23.3388 10.2116 23.1039 10.5018 23.1039H11.3071C11.6976 23.1039 11.9904 22.8741 11.9904 22.6693C11.9904 22.584 11.9411 22.4948 11.8512 22.4173L10.4145 21.1853C9.85852 20.7114 9.53953 20.038 9.53953 19.3383C9.53953 17.9403 10.7879 16.8035 12.3231 16.8035H13.1272C13.4173 16.8035 13.6523 17.0384 13.6523 17.3285V18.3787C13.6523 18.6688 13.4173 18.9038 13.1272 18.9038H12.3218C11.9313 18.9038 11.6386 19.1335 11.6386 19.3383C11.6386 19.4236 11.6878 19.5129 11.7777 19.5904L13.2145 20.8223C13.7704 21.2962 14.0894 21.9697 14.0894 22.6693C14.0901 24.0667 12.8423 25.2042 11.3071 25.2042ZM16.8028 17.3279V18.6931C16.8028 20.0236 17.1769 21.3297 17.853 22.4265C18.529 21.3304 18.9032 20.0236 18.9032 18.6931V17.3279C18.9032 17.0378 19.1381 16.8028 19.4282 16.8028H20.4784C20.7685 16.8028 21.0035 17.0378 21.0035 17.3279V18.6931C21.0035 21.0219 20.1581 23.2148 18.6222 24.8688C18.424 25.0821 18.1451 25.2042 17.853 25.2042C17.5609 25.2042 17.2819 25.0821 17.0837 24.8688C15.5478 23.2148 14.7025 21.0219 14.7025 18.6931V17.3279C14.7025 17.0378 14.9374 16.8028 15.2275 16.8028H16.2777C16.5678 16.8028 16.8028 17.0378 16.8028 17.3279ZM24.7448 6.89177L18.319 0.459452C18.0236 0.16409 17.6233 0 17.2032 0H16.8028V8.4014H25.2042V8.00102C25.2042 7.58751 25.0401 7.18714 24.7448 6.89177Z" fill="#2A66E6"/>
</g>
<defs>
<clipPath id="clip0_398_8614">
<rect width="25.2042" height="33.6056" fill="white"/>
</clipPath>
</defs>
</svg>
`,
    print: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M11.2017 29.4049C10.4316 29.4049 9.77252 29.1309 9.22456 28.5829C8.67661 28.035 8.40216 27.3755 8.40123 26.6044V23.804H5.60076C4.83063 23.804 4.17159 23.53 3.62363 22.982C3.07567 22.4341 2.80123 21.7745 2.80029 21.0035V15.4026C2.80029 14.2124 3.20869 13.2149 4.0255 12.4103C4.8423 11.6056 5.83413 11.2028 7.00099 11.2019H26.6043C27.7945 11.2019 28.7924 11.6047 29.598 12.4103C30.4036 13.2159 30.8059 14.2133 30.805 15.4026V21.0035C30.805 21.7736 30.531 22.4331 29.983 22.982C29.4351 23.5309 28.7756 23.8049 28.0045 23.804H25.204V26.6044C25.204 27.3745 24.93 28.0341 24.3821 28.5829C23.8341 29.1318 23.1746 29.4058 22.4036 29.4049H11.2017ZM25.204 9.80162H8.40123V7.00115C8.40123 6.23102 8.67567 5.57198 9.22456 5.02402C9.77345 4.47606 10.4325 4.20162 11.2017 4.20068H22.4036C23.1737 4.20068 23.8332 4.47513 24.3821 5.02402C24.931 5.57291 25.205 6.23196 25.204 7.00115V9.80162ZM25.204 17.5029C25.6008 17.5029 25.9335 17.3685 26.2024 17.0996C26.4712 16.8308 26.6052 16.4985 26.6043 16.1027C26.6033 15.7069 26.4689 15.3745 26.201 15.1057C25.9331 14.8369 25.6008 14.7024 25.204 14.7024C24.8073 14.7024 24.475 14.8369 24.2071 15.1057C23.9391 15.3745 23.8047 15.7069 23.8038 16.1027C23.8029 16.4985 23.9373 16.8313 24.2071 17.101C24.4768 17.3708 24.8092 17.5048 25.204 17.5029ZM11.2017 26.6044H22.4036V21.0035H11.2017V26.6044Z" fill="#585858"/>
</svg>
`,
    copy: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M26.7793 31.5051H12.0769C10.8235 31.5051 9.62148 31.0072 8.73523 30.1209C7.84897 29.2347 7.35107 28.0327 7.35107 26.7793V12.0769C7.35107 10.8235 7.84897 9.62148 8.73523 8.73523C9.62148 7.84897 10.8235 7.35107 12.0769 7.35107H26.7793C28.0327 7.35107 29.2347 7.84897 30.1209 8.73523C31.0072 9.62148 31.5051 10.8235 31.5051 12.0769V26.7793C31.5051 28.0327 31.0072 29.2347 30.1209 30.1209C29.2347 31.0072 28.0327 31.5051 26.7793 31.5051Z" fill="#0633FF"/>
<path d="M10.502 5.25087H25.9842C25.6575 4.33015 25.0538 3.53309 24.2562 2.96902C23.4585 2.40496 22.5058 2.10152 21.5288 2.10034H6.82637C5.57302 2.10034 4.37099 2.59824 3.48474 3.48449C2.59848 4.37075 2.10059 5.57277 2.10059 6.82613V21.5286C2.10177 22.5056 2.4052 23.4582 2.96927 24.2559C3.53334 25.0536 4.3304 25.6572 5.25111 25.9839V10.5017C5.25111 9.10912 5.80433 7.77354 6.78906 6.78881C7.77379 5.80408 9.10937 5.25087 10.502 5.25087Z" fill="#0633FF"/>
</svg>`,

    verify: `<svg width="23" height="23" viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M16.5552 19.4062L19.8854 16.1L18.8792 15.0937L16.5552 17.3698L15.6208 16.4354L14.6146 17.4656L16.5552 19.4062ZM5.75 8.625H17.25V6.70833H5.75V8.625ZM17.25 22.0417C15.9243 22.0417 14.7944 21.5743 13.8604 20.6396C12.9263 19.7049 12.459 18.5751 12.4583 17.25C12.4577 15.9249 12.925 14.7951 13.8604 13.8604C14.7957 12.9257 15.9256 12.4583 17.25 12.4583C18.5744 12.4583 19.7046 12.9257 20.6406 13.8604C21.5766 14.7951 22.0436 15.9249 22.0417 17.25C22.0397 18.5751 21.5724 19.7052 20.6396 20.6406C19.7068 21.5759 18.577 22.0429 17.25 22.0417ZM2.875 21.0833V4.79167C2.875 4.26458 3.06283 3.81353 3.4385 3.4385C3.81417 3.06347 4.26522 2.87564 4.79167 2.875H18.2083C18.7354 2.875 19.1868 3.06283 19.5625 3.4385C19.9381 3.81417 20.1256 4.26522 20.125 4.79167V11.1885C19.8215 11.0448 19.5101 10.925 19.1906 10.8292C18.8712 10.7333 18.5437 10.6615 18.2083 10.6135V4.79167H4.79167V18.2562H10.6135C10.6934 18.7514 10.8173 19.2226 10.9854 19.6698C11.1534 20.117 11.3729 20.5403 11.6437 20.9396L11.5 21.0833L10.0625 19.6458L8.625 21.0833L7.1875 19.6458L5.75 21.0833L4.3125 19.6458L2.875 21.0833ZM5.75 16.2917H10.6135C10.6615 15.9562 10.7333 15.6288 10.8292 15.3094C10.925 14.9899 11.0448 14.6785 11.1885 14.375H5.75V16.2917ZM5.75 12.4583H12.5542C13.1611 11.8674 13.868 11.4 14.675 11.0563C15.4819 10.7126 16.3402 10.541 17.25 10.5417H5.75V12.4583Z"  fill="#22C55E"/>
</svg>
`,
    revert: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 14L4 9M4 9L9 4M4 9H14C17.3137 9 20 11.6863 20 15C20 18.3137 17.3137 21 14 21H12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

    'print-button': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 9V2H18V9M6 18H4C3.46957 18 2.96086 17.7893 2.58579 17.4142C2.21071 17.0391 2 16.5304 2 16V11C2 10.4696 2.21071 9.96086 2.58579 9.58579C2.96086 9.21071 3.46957 9 4 9H20C20.5304 9 21.0391 9.21071 21.4142 9.58579C21.7893 9.96086 22 10.4696 22 11V16C22 16.5304 21.7893 17.0391 21.4142 17.4142C21.0391 17.7893 20.5304 18 20 18H18M6 14H18V22H6V14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,

    'mail-button': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 8L10.89 13.26C11.2187 13.4793 11.6049 13.5963 12 13.5963C12.3951 13.5963 12.7813 13.4793 13.11 13.26L21 8M5 19H19C19.5304 19 20.0391 18.7893 20.4142 18.4142C20.7893 18.0391 21 17.5304 21 17V7C21 6.46957 20.7893 5.96086 20.4142 5.58579C20.0391 5.21071 19.5304 5 19 5H5C4.46957 5 3.96086 5.21071 3.58579 5.58579C3.21071 5.96086 3 6.46957 3 7V17C3 17.5304 3.21071 18.0391 3.58579 18.4142C3.96086 18.7893 4.46957 19 5 19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
    'cancel-action': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18"/>
  <line x1="6" y1="6" x2="18" y2="18"/>
</svg>`,
    'delete-action': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M19 7L18.1327 19.1425C18.0579 20.1891 17.187 21 16.1378 21H7.86224C6.81296 21 5.94208 20.1891 5.86732 19.1425L5 7M10 11V17M14 11V17M15 7V4C15 3.44772 14.5523 3 14 3H10C9.44772 3 9 3.44772 9 4V7M4 7H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
    view: `                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>`,

    stock: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
    save: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
  <path d="M19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H16L21 8V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21Z"/>
  <polyline points="17 21 17 13 7 13 7 21"/>
  <polyline points="7 3 7 8 15 8"/>
</svg>`,

    toggle_off: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="1" y="6" width="22" height="12" rx="6" stroke="currentColor" stroke-width="2"/>
  <circle cx="7" cy="12" r="3.5" fill="currentColor"/>
</svg>`,

    add_to_photos: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
  <rect x="3" y="7" width="13" height="13" rx="1"/>
  <path d="M8 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V16"/>
  <line x1="9.5" y1="10.5" x2="9.5" y2="16.5"/>
  <line x1="6.5" y1="13.5" x2="12.5" y2="13.5"/>
</svg>`,
  };

  constructor(
    public sanitizer: DomSanitizer,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit() {
    if (this.pageSize) {
      this.entriesPerPage = this.pageSize;
      this.pageSizeInitialized = true;
    }

    this.rightsSub = this.menuRightsService.rights$.subscribe((rights) => {
      this.menuRights = rights;
      this.cdr.detectChanges();
    });

    this.initializeTable();
    this.setupClickListener();
    this.prepareExportColumns();
  }

  ngOnDestroy(): void {
    this.rightsSub?.unsubscribe();
  }

  get effectiveShowView(): boolean {
    return this.showViewButton && this.menuRights.allowView;
  }

  get effectiveShowEdit(): boolean {
    return this.showEditButton && this.menuRights.allowEdit;
  }

  get effectiveShowDelete(): boolean {
    return this.showDeleteButton && this.menuRights.allowDelete;
  }

  getRowSerialNumber(row: any): number {
    const index = this.paginatedData.indexOf(row);
    return (this.currentPage - 1) * this.entriesPerPage + index + 1;
  }

  get viewModalHeaderFields(): FirstRowField[] {
    // Priority 1: If parent provided viewModalFirstRowConfig, use it
    if (this.viewModalFirstRowConfig && this.viewModalFirstRowConfig.length > 0) {
      return this.viewModalFirstRowConfig;
    }

    // Fallback: use columns (excluding sno)
    if (this.selectedRowForView && this.columns.length > 0) {
      return this.columns
        .filter((col) => col.key.toLowerCase() !== 'sno')
        .map((col) => ({
          label: col.label,
          value: this.selectedRowForView[col.key] ?? '-',
        }));
    }

    return [];
  }

  handleColumnAction(action: any, row: any, event: Event): void {
    event.stopPropagation();

    if (action.show && !action.show(row)) return;

    switch (action.type) {
      case 'view':
        this.onView(row);
        break;
      case 'edit':
        this.onEdit(row);
        break;
      case 'delete':
        this.onDelete(row);
        break;
      case 'print':
        this.onPrint(row);
        break;
      case 'mail':
        this.onMail(row);
        break;
      default:
        this.customAction.emit({ action: action.type, row });
        break;
    }
  }

  isCustomActionAllowed(action: ActionButton): boolean {
    const rightsMap: { [key: string]: keyof MenuRights } = {
      // allowEdit
      'verify': 'allowEdit',
      'approve': 'allowEdit',
      'save': 'allowEdit',
      'toggle_off': 'allowEdit',

      // allowDelete
      'delete-action': 'allowDelete',
      'cancel-action': 'allowDelete',

      'stock': 'allowView',
      'view': 'allowView',
      'viewDetails': 'allowView',

      // allowAdd
      'add_to_photos': 'allowAdd',

    };

    // Check by action type first, then fall back to icon
    const requiredRight = rightsMap[action.type] || (action.icon ? rightsMap[action.icon] : null);
    return requiredRight ? this.menuRights[requiredRight] : true;
  }

  // numberic column keys
  isNumericColumn(key: string): boolean {
    const numericColumns = [
      'total',
      'amount',
      'qty',
      'quantity',
      'price',
      'rate',
      'balQty',
      'reqQty',
      'approvalQty',
      'opStockQty',
    ];
    return numericColumns.includes(key);
  }

  // Check if column is an image column
  isImageColumn(key: string): boolean {
    const imageColumns = ['logoBase64', 'logo', 'image', 'companyLogo', 'inImage', 'outImage'];
    return imageColumns.includes(key);
  }

  isStatusColumn(key: string): boolean {
    const statusColumns = [
      'siteStatus',
      'projectStatus',
      'status',
      'active',
      'activeStatus',
      'approveStatus',
      'appStatus',
      'approveStatusDisplay',
      'verifyStatus',
    ];
    return statusColumns.includes(key);
  }

  onCancel(row: any) {
    this.selectedRowForCancel = row;
    this.cancelModalOpen = true;
  }

  confirmCancel() {
    if (this.selectedRowForCancel) {
      this.cancel.emit(this.selectedRowForCancel);
      this.closeCancelModal();
    }
  }

  closeCancelModal() {
    this.cancelModalOpen = false;
    this.selectedRowForCancel = null;
  }

  getStatusClass(value: string): string {
    if (!value) return '';

    const statusValue = value.toString().toLowerCase().trim();

    if (statusValue === 'approved') {
      return 'bg-green-100 text-green-700';
    }
    if (statusValue === 'unapproved') {
      return 'bg-red-100 text-red-700';
    }
    if (statusValue === 'pending approval') {
      return 'bg-blue-100 text-blue-700';
    }
    if (statusValue === 'pending verification') {
      return 'bg-yellow-100 text-yellow-800';
    }
    if (statusValue === 'verified') {
      return 'bg-blue-100 text-blue-700';
    }
    if (statusValue === 'in-progress') {
      return 'bg-yellow-100 text-yellow-800';
    }

    if (statusValue === 'completed' || statusValue === 'complete' || statusValue === 'done') {
      return 'bg-blue-100 text-blue-800';
    }
    if (statusValue === 'ongoing' || statusValue === 'running') {
      return 'bg-green-100 text-green-700';
    }

    if (statusValue === 'dropped' || statusValue === 'cancelled' || statusValue === 'canceled') {
      return 'bg-red-100 text-red-700';
    }
    if (
      statusValue === 'y' ||
      statusValue === 'active' ||
      statusValue === 'true' ||
      statusValue === '1'
    ) {
      return 'bg-green-100 text-green-700';
    }

    if (
      statusValue === 'n' ||
      statusValue === 'inactive' ||
      statusValue === 'false' ||
      statusValue === '0'
    ) {
      return 'bg-red-100 text-red-700';
    }

    if (statusValue === 'pending' || statusValue === 'waiting' || statusValue === 'in-progress') {
      return 'bg-yellow-100 text-yellow-800';
    }

    // console.log('statusValue :', statusValue);

    return 'bg-gray-100 text-gray-800';
  }

  getStatusDotClass(value: string): string {
    if (!value) return 'bg-gray-400';
    const s = value.toString().toLowerCase().trim();

    if (
      s === 'approved' ||
      s === 'active' ||
      s === 'y' ||
      s === 'ongoing' ||
      s === 'running' ||
      s === 'true' ||
      s === '1'
    ) {
      return 'bg-green-600';
    }
    if (
      s === 'verified' ||
      s === 'completed' ||
      s === 'complete' ||
      s === 'done' ||
      s === 'pending approval'
    ) {
      return 'bg-blue-600';
    }
    if (s === 'in-progress' || s === 'pending' || s === 'waiting' || s === 'pending verification') {
      return 'bg-yellow-500';
    }
    if (
      s === 'rejected' ||
      s === 'cancelled' ||
      s === 'canceled' ||
      s === 'dropped' ||
      s === 'unapproved' ||
      s === 'inactive' ||
      s === 'n' ||
      s === 'false' ||
      s === '0'
    ) {
      return 'bg-red-600';
    }
    return 'bg-gray-400';
  }

  getStatusText(value: string): string {
    if (!value) return '';

    const statusValue = value.toString().toLowerCase().trim();

    // Project-specific statuses - display as is with proper capitalization
    if (statusValue === 'ongoing') return 'Ongoing';
    if (statusValue === 'dropped') return 'Dropped';
    if (statusValue === 'completed' || statusValue === 'complete' || statusValue === 'done')
      return 'Completed';
    if (statusValue === 'in-progress') return 'In-Progress';
    if (statusValue === 'verified') return 'Verified';
    if (statusValue === 'approved') return 'Approved';
    if (statusValue === 'pending verification') return 'Pending Verification';
    if (statusValue === 'pending approval') return 'Pending Approval';
    if (statusValue === 'rejected') return 'Rejected';
    if (statusValue === 'unapproved') return 'Unapproved';

    // Active status (for other status columns)
    if (
      statusValue === 'y' ||
      statusValue === 'running' ||
      statusValue === 'active' ||
      statusValue === 'true' ||
      statusValue === '1'
    ) {
      return 'Active';
    }

    if (statusValue === 'cancelled' || statusValue === 'canceled') return 'Cancelled';
    if (
      statusValue === 'n' ||
      statusValue === 'inactive' ||
      statusValue === 'false' ||
      statusValue === '0'
    ) {
      return 'Inactive';
    }

    return value;
  }

  isActiveStatus(value: string): boolean {
    if (!value) return false;
    const statusValue = value.toString().toLowerCase().trim();
    return (
      statusValue === 'y' ||
      statusValue === 'approved' ||
      statusValue === 'ongoing' ||
      statusValue === 'running' ||
      statusValue === 'active' ||
      statusValue === 'true' ||
      statusValue === '1'
    );
  }

  // private debugPagination(caller: string): void {
  //   console.group(`[Pagination] ${caller}`);
  //   console.log('currentPage:', this.currentPage);
  //   console.log('entriesPerPage:', this.entriesPerPage, '(type:', typeof this.entriesPerPage, ')');
  //   console.log('filteredData.length:', this.filteredData.length);
  //   console.log('paginatedData.length:', this.paginatedData.length);
  //   console.log('totalPages:', this.getTotalPages());
  //   console.log(
  //     'slice:',
  //     (this.currentPage - 1) * Number(this.entriesPerPage),
  //     '→',
  //     this.currentPage * Number(this.entriesPerPage),
  //   );
  //   console.groupEnd();
  // }

  // AFTER - ngOnChanges
  ngOnChanges() {
    this.isLoading = false;
    this.isDataLoaded = true;

    if (!this.pageSizeInitialized) {
      this.entriesPerPage = this.pageSize; // ← only runs ONCE on first load
      this.pageSizeInitialized = true;
    }


    this.applyAllFilters(false);
    this.prepareExportColumns();
  }

  onStock(row: any) {
    this.isStockModalOpen = true;
    this.loadingStockData = true;
    this.stockModalData = [];

    this.stockAction.emit(row);
  }

  onPrint(row: any) {
    this.print.emit(row);
  }

  onMail(row: any) {
    this.mail.emit(row);
  }

  openStockModalWithData(data: any[]) {
    this.stockModalData = data;
    this.loadingStockData = false;
    this.cdr.detectChanges();
  }

  closeStockModal() {
    this.isStockModalOpen = false;
    this.stockModalData = [];
    this.loadingStockData = false;
  }

  updateStockData(data: any[], loading: boolean = false) {
    this.stockModalData = data;
    this.loadingStockData = loading;
    this.cdr.detectChanges();
  }

  handleActionClick(action: ActionButton, row: any): void {
    this.closeActionMenu();

    // Handle built-in actions
    switch (action.type) {
      case 'view':
        this.onView(row);
        break;
      case 'edit':
        this.onEdit(row);
        break;
      case 'delete':
        this.onDelete(row);
        break;
      case 'stock':
        this.onStock(row);
        break;
      // default:
      //   if (action.type === 'normal') {
      //     this.customAction.emit(row);
      //   } else {
      //     this.customAction.emit({ action: action.type, row });
      //   }
      //   break;
      default:
        this.customAction.emit({ action: action.type, row });
        break;
    }
  }

  shouldShowTotal(columnKey: string): boolean {
    return this.showTotalRow && columnKey === this.totalColumnKey && this.totalAmount !== null;
  }

  // 2b. Add this method to check if it's the column before the total column:
  isColumnBeforeTotal(columnKey: string): boolean {
    if (!this.showTotalRow || !this.totalColumnKey) return false;

    const visibleColumns = this.columns.filter((col) => !col.hide);
    const totalColumnIndex = visibleColumns.findIndex((col) => col.key === this.totalColumnKey);
    const currentColumnIndex = visibleColumns.findIndex((col) => col.key === columnKey);

    return totalColumnIndex > 0 && currentColumnIndex === totalColumnIndex - 1;
  }

  // Helper to dynamically position the independent total cell under the TOTAL column
  getTotalColumnLeftOffset(): number {
    if (!this.showTotalRow || !this.totalColumnKey) return 0;

    const table = document.querySelector('table');
    if (!table) return 0;

    const visibleColumns = this.columns.filter((col) => !col.hide);
    const totalIndex = visibleColumns.findIndex((col) => col.key === this.totalColumnKey);
    if (totalIndex === -1) return 0;

    const headerCells = table.querySelectorAll('thead th');
    let offset = 0;

    for (let i = 0; i < totalIndex && i < headerCells.length; i++) {
      const cell = headerCells[i] as HTMLElement;
      offset += cell.offsetWidth;
    }

    return offset;
  }

  private prepareExportColumns() {
    this.exportColumns = this.columns
      .filter((col) => !col.hide)
      .map((col) => ({
        key: col.key,
        label: col.label,
        selected: true,
      }));
  }

  private initializeTable() {
    this.filteredData = [];
    this.paginatedData = [];
    this.isLoading = false;
    this.isDataLoaded = true;
    this.processData(); // ← always run, safe even with empty data
  }

  private processData() {
    this.applyAllFilters();
  }

  onNumericKeypress(event: KeyboardEvent): void {
    const char = event.key;
    // Allow: digits, one dot, backspace, arrow keys, tab, delete
    const allowedKeys = [
      'Backspace',
      'Tab',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
    ];
    if (allowedKeys.includes(char)) return;

    const input = event.target as HTMLInputElement;
    // Allow only one decimal point
    if (char === '.') {
      if (input.value.includes('.')) event.preventDefault();
      return;
    }

    // Block anything that's not a digit
    if (!/^\d$/.test(char)) {
      event.preventDefault();
    }
  }

  onNumericPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text') ?? '';
    // Allow only valid decimal numbers
    if (!/^\d*\.?\d*$/.test(pasted)) {
      event.preventDefault();
    }
  }

  private setupClickListener() {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        if (!target.closest('.dropdown-container')) {
          this.dropdownOpen = false;
          this.dropdownSearchText = '';
        }
        if (!target.closest('.external-dropdown-container')) {
          this.externalDropdownOpen = false;
          this.externalDropdownSearchText = '';
        }
      });
    }
  }

  getIcon(name: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.icons[name]);
  }

  get modalColumns(): ModalColumn[] {
    return this.columns
      .filter((col) => col.key.toLowerCase() !== 'sno' && col.key.toLowerCase() !== 'logobase64')
      .map((col) => ({ key: col.key, label: col.label }));
  }

  get deleteItemDetails(): { label: string; value: string }[] {
    if (!this.selectedRowForDelete) return [];

    // If parent specified keys, use those
    if (this.deleteDisplayKeys && this.deleteDisplayKeys.length > 0) {
      return this.deleteDisplayKeys
        .map((key) => {
          const col = this.columns.find((c) => c.key === key);
          if (!col) return null;
          const rawValue = this.selectedRowForDelete[col.key];
          const value = this.isStatusColumn(col.key)
            ? this.getStatusText(rawValue)
            : rawValue != null && rawValue !== ''
              ? String(rawValue)
              : '-';
          return { label: col.label, value };
        })
        .filter((item): item is { label: string; value: string } => item !== null);
    }

    // Fallback: original generic logic
    const details: { label: string; value: string }[] = [];
    const snoColumn = this.columns.find((col) => col.key.toLowerCase() === 'sno');
    if (snoColumn && this.selectedRowForDelete[snoColumn.key]) {
      details.push({
        label: snoColumn.label,
        value: this.selectedRowForDelete[snoColumn.key] || '-',
      });
    }
    const otherDetails = this.columns
      .filter((col) => {
        const key = col.key.toLowerCase();
        return key !== 'sno' && !this.isImageColumn(col.key) && !col.hideFromDelete;
      })
      .slice(0, 3)
      .map((col) => {
        const rawValue = this.selectedRowForDelete[col.key];
        const value = this.isStatusColumn(col.key) ? this.getStatusText(rawValue) : rawValue || '-';
        return { label: col.label, value };
      });
    details.push(...otherDetails);
    return details;
  }


  forceRefresh(): void {
    this.cdr.detectChanges();
  }

  isColumnDisabled(col: TableColumn, row: any): boolean {
    if (typeof col.disabled === 'function') {
      return col.disabled(row);
    }
    return !!col.disabled;
  }

  onEntriesChange() {
    this.entriesPerPage = Number(this.entriesPerPage);
    this.currentPage = 1;
    this.entriesChanged.emit(this.entriesPerPage);
    this.applyAllFilters(false);
  }

  onSearch() {
    this.applyAllFilters();
  }

  getCustomFilterLabel(): string {
    const column = this.columns.find((col) => col.key === this.customFilterColumn);
    return column?.label || 'Filter by Project';
  }

  getPrimaryColumn(): string {
    const primary = this.columns.find(
      col => !col.hide && col.key !== 'sno' && col.type !== 'checkbox' && !this.isImageColumn(col.key)
    );
    return primary?.key ?? '';
  }

  getFirstVisibleTextColumn() {
    return this.columns.find(
      col => !col.hide && col.key !== 'sno' && col.type !== 'checkbox' && !this.isImageColumn(col.key)
    );
  }

  getCustomFilterType(): 'text' | 'date' | 'select' | 'number' {
    if (this.customFilterColumn === 'projectName') {
      this.customFilterColumnType = 'select';
      this.updateFilterOptions();
      return 'select';
    }

    if (this.filterableColumns.includes(this.customFilterColumn)) {
      return 'date';
    }

    const columnTypes: { [key: string]: 'text' | 'date' | 'select' | 'number' } = {
      startingDate: 'date',
      status: 'select',
      projectStatus: 'select',
    };

    this.customFilterColumnType = columnTypes[this.customFilterColumn] || 'text';

    if (this.customFilterColumnType === 'select') {
      this.updateFilterOptions();
    }

    return this.customFilterColumnType;
  }

  private updateFilterOptions() {
    this.customFilterOptions = [
      ...new Set(
        this.data
          .map((row) => row[this.customFilterColumn])
          .filter(Boolean)
          .sort(),
      ),
    ];
    this.filteredDropdownOptions = [...this.customFilterOptions];
  }

  toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.dropdownOpen = !this.dropdownOpen;
    if (this.dropdownOpen) {
      this.dropdownSearchText = '';
      this.filteredDropdownOptions = [...this.customFilterOptions];
    }
  }

  onDropdownSearch(): void {
    const searchTerm = this.dropdownSearchText.toLowerCase();
    this.filteredDropdownOptions = this.customFilterOptions.filter((option) =>
      option.toLowerCase().includes(searchTerm),
    );
  }

  selectDropdownOption(option: string, event: Event): void {
    event.stopPropagation();
    this.customFilterValue = option;
    this.dropdownOpen = false;
    this.dropdownSearchText = '';
  }

  clearDropdownValue(): void {
    this.customFilterValue = '';
  }

  getSelectedLabel(): string {
    return this.customFilterValue || '';
  }

  // AFTER
  applyAllFilters(resetPage: boolean = true) {
    let data = [...this.data];

    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      data = data.filter((row) =>
        this.columns.some((col) =>
          String(row[col.key] || '')
            .toLowerCase()
            .includes(term),
        ),
      );
    }

    if (this.filterFromDate) {
      const from = new Date(this.filterFromDate);
      data = data.filter((row) => {
        const rowDate = new Date(row.startingDate || row.date);
        return rowDate >= from;
      });
    }

    if (this.filterToDate) {
      const to = new Date(this.filterToDate);
      to.setHours(23, 59, 59, 999);
      data = data.filter((row) => {
        const rowDate = new Date(row.startingDate || row.date);
        return rowDate <= to;
      });
    }

    if (this.customFilterValue) {
      data = data.filter((row) =>
        String(row[this.customFilterColumn] || '')
          .toLowerCase()
          .includes(this.customFilterValue.toString().toLowerCase()),
      );
    }

    this.filteredData = [...data];
    if (resetPage) {
      this.currentPage = 1;
    }
    this.updatePagination();
  }

  applyFilter() {
    this.activeFilters = [];

    if (this.filterFromDate) {
      this.activeFilters.push({
        type: 'fromDate',
        label: 'From: ' + this.filterFromDate,
        value: this.filterFromDate,
      });
    }

    if (this.filterToDate) {
      this.activeFilters.push({
        type: 'toDate',
        label: 'To: ' + this.filterToDate,
        value: this.filterToDate,
      });
    }

    if (this.customFilterValue) {
      const columnLabel =
        this.columns.find((col) => col.key === this.customFilterColumn)?.label ||
        this.customFilterColumn;
      this.activeFilters.push({
        type: 'custom',
        label: `${columnLabel}: ${this.customFilterValue}`,
        value: this.customFilterValue,
      });
    }

    this.applyAllFilters();
  }

  removeFilter(filter: { type: string; label: string; value: string }) {
    if (filter.type === 'fromDate') this.filterFromDate = '';
    else if (filter.type === 'toDate') this.filterToDate = '';
    else if (filter.type === 'custom') this.customFilterValue = '';

    this.activeFilters = this.activeFilters.filter((f) => f !== filter);
    this.applyAllFilters();
  }

  clearFilter() {
    this.filterFromDate = '';
    this.filterToDate = '';
    this.customFilterValue = '';
    this.activeFilters = [];
    this.applyAllFilters();
  }


  // Toggle specific dropdown
  toggleExternalDropdown(index: number, event?: Event): void {
    if (event) event.stopPropagation();

    // Toggle the clicked dropdown
    if (this.activeExternalDropdownIndex === index) {
      this.activeExternalDropdownIndex = null;
    } else {
      this.activeExternalDropdownIndex = index;
    }

    this.cdr.detectChanges();
  }


  // Update select method to clear search
  selectExternalDropdownOption(index: number, option: { value: string; label: string }): void {
    this.externalFilterDropdownSelect.emit({ dropdownIndex: index, option });
    this.activeExternalDropdownIndex = null;
    this.externalDropdownSearchTexts[index] = '';
    this.cdr.detectChanges();
  }

  // Update clear method to clear search
  clearExternalDropdown(index: number): void {
    this.externalFilterDropdownClear.emit({ dropdownIndex: index });
    this.activeExternalDropdownIndex = null;
    this.externalDropdownSearchTexts[index] = '';
    this.cdr.detectChanges();
  }


  onExternalFromDateChange(): void {
    this.externalFromDateChange.emit(this.externalFromDate);
  }

  onExternalToDateChange(): void {
    this.externalToDateChange.emit(this.externalToDate);
  }

  onExternalSearch(): void {
    this.filterSearch.emit();
  }

  updatePagination() {
    const perPage = Number(this.entriesPerPage) || 5;
    const start = (this.currentPage - 1) * perPage;
    const end = start + perPage;
    this.paginatedData = [...this.filteredData.slice(start, end)];
    // this.debugPagination('updatePagination'); // ← ADD
    this.cdr.detectChanges();
  }

  // Updated export handler
  onExport(action: string) {
    this.currentExportType = action as ExportType;
    this.exportModalOpen = true;
  }

  handleDeleteResponse(success: boolean, errorMessage?: string, successMessage?: string) {
    if (success) {
      this.deleteStatus = 'success';
      this.deleteSuccessMessage = successMessage || '';
    } else {
      this.deleteStatus = 'error';
      this.deleteErrorMessage = errorMessage || 'Failed to delete. Please try again.';
    }
  }

  getColumnTotal(key: string): string | null {
    if (!this.showTotalRow) return null;
    if (!(key in this.columnTotals)) return null;
    if (this.columnTotals[key] === null || this.columnTotals[key] === undefined) return null; // ← add this
    return this.columnTotals[key].toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  formatDateTime(value: any): string {
    if (!value) return '—';

    try {
      const date = new Date(value);
      if (isNaN(date.getTime())) return String(value);

      const day = String(date.getDate()).padStart(2, '0');
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[date.getMonth()];
      const year = date.getFullYear();

      let hours = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;

      return `${day}-${month}-${year} ${hours}:${minutes} ${ampm}`;
    } catch (error) {
      console.error('DateTime formatting error:', error);
      return String(value);
    }
  }

  // Handle export confirmation from modal
  onExportConfirm(event: { columns: ExportColumn[]; options: any }) {
    const { columns, options } = event;

    switch (this.currentExportType) {
      case 'pdf':
        this.exportService.exportToPDF(this.filteredData, columns, options);
        break;
      case 'excel':
        this.exportService.exportToExcel(this.filteredData, columns, options);
        break;
      case 'csv':
        this.exportService.exportToCSV(this.filteredData, columns, options);
        break;
      case 'print':
        this.exportService.printTable(this.filteredData, columns, options);
        break;
      case 'copy':
        this.exportService.copyToClipboard(this.filteredData, columns).then((success) => {
          if (success) {
            // You can add a toast notification here
            console.log('Data copied to clipboard!');
          }
        });
        break;
    }

    this.exportModalOpen = false;
  }

  closeExportModal() {
    this.exportModalOpen = false;
  }

  onEdit(row: any) {
    this.edit.emit(row);
  }

  onDelete(row: any) {
    this.selectedRowForDelete = row;
    this.deleteModalOpen = true;
  }

  onView(row: any) {
    if (this.externalModalControl) {
      this.view.emit(row);
    } else {
      this.selectedRowForView = row;
      this.viewModalOpen = true;
      this.view.emit(row);
    }
  }

  closeViewModal() {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
  }

  confirmDelete() {
    this.deleteStatus = 'deleting';
    this.delete.emit(this.selectedRowForDelete);
  }

  closeDeleteModal() {
    this.deleteModalOpen = false;
    this.selectedRowForDelete = null;
    this.deleteStatus = 'idle';
    this.deleteErrorMessage = '';
  }

  onCustomAction(actionType: string, row: any) {
    this.customAction.emit({ action: actionType, row });
  }

  onImageClick(imageUrl: string, row: any) {
    this.imageClick.emit({ imageUrl, row });
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredData.length / this.entriesPerPage);
  }

  getPageNumbers(): (number | string)[] {
    const totalPages = this.getTotalPages();
    const pages: (number | string)[] = [];

    if (totalPages <= 3) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (this.currentPage === 1) {
        pages.push(1, 2, '...', totalPages);
      } else if (this.currentPage === totalPages) {
        pages.push(1, '...', totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', this.currentPage, '...', totalPages);
      }
    }

    return pages;
  }

  isCurrentPage(page: number | string): boolean {
    return typeof page === 'number' && page === this.currentPage;
  }

  isEllipsis(page: number | string): boolean {
    return page === '...';
  }

  goToPage(page: number | string) {
    console.log(
      '[goToPage] clicked page:',
      page,
      '| current:',
      this.currentPage,
      '| total:',
      this.getTotalPages(),
    );
    if (typeof page === 'string') return;
    const totalPages = this.getTotalPages();
    if (page >= 1 && page <= totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.updatePagination();
      this.pageChanged.emit(this.currentPage);
      this.cdr.detectChanges();
    } else {
      console.warn(
        '[goToPage] BLOCKED — page:',
        page,
        'totalPages:',
        totalPages,
        'currentPage:',
        this.currentPage,
      );
    }
  }

  getStartIndex(): number {
    return this.filteredData.length === 0 ? 0 : (this.currentPage - 1) * this.entriesPerPage + 1;
  }

  getEndIndex(): number {
    const end = this.currentPage * this.entriesPerPage;
    return Math.min(end, this.filteredData.length);
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.applyAllFilters();
  }

  formatDate(value: any): string {
    if (!value) return '-';

    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    // Helper function to pad day with leading zero
    const padDay = (day: number): string => {
      return day.toString().padStart(2, '0');
    };

    // Handle "YYYY-MM-DD"
    const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/;
    if (typeof value === 'string' && isoDateOnly.test(value.trim())) {
      const [year, month, day] = value.trim().split('-').map(Number);
      return `${padDay(day)}-${monthNames[month - 1]}-${year}`;
    }

    // ✅ Handle "DD-MM-YYYY"
    const ddmmyyyy = /^\d{2}-\d{2}-\d{4}$/;
    if (typeof value === 'string' && ddmmyyyy.test(value.trim())) {
      const [day, month, year] = value.trim().split('-').map(Number);
      return `${padDay(day)}-${monthNames[month - 1]}-${year}`;
    }

    // ✅ Handle "DD/MM/YYYY"
    const ddmmyyyySlash = /^\d{2}\/\d{2}\/\d{4}$/;
    if (typeof value === 'string' && ddmmyyyySlash.test(value.trim())) {
      const [day, month, year] = value.trim().split('/').map(Number);
      return `${padDay(day)}-${monthNames[month - 1]}-${year}`;
    }

    // Fallback for full ISO datetime strings like "2026-03-04T00:00:00"
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;

    const day = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();

    return `${padDay(day)}-${monthNames[month]}-${year}`;
  }


isDateColumn(key: string, label?: string): boolean {
    const lowerKey = key.toLowerCase().trim();
    const lowerLabel = (label || '').toLowerCase().trim();

    return (
      lowerKey.includes('date') ||
      lowerKey.includes('createddt') ||
      lowerKey.includes('created') ||
      lowerKey.includes('time') ||
      lowerLabel.includes('date') ||
      lowerLabel.includes('date & time') ||
      lowerLabel.includes('datetime') ||
      lowerLabel === 'date & time'
    );
  }

  // ↓↓↓ ADD THIS NEW METHOD ↓↓↓
  splitByComma(value: any): string[] {
    if (value == null) return ['-'];
    return String(value)
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

}
