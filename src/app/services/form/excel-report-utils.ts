import type { Cell } from 'exceljs';

export const REPORT_COLORS = {
  titleText:    'FF1E3A8A',
  titleBg:      'FFeff6ff',
  headerText:   'FFFFFFFF',
  headerBg:     'FF2563EB',
  headerBorder: 'FF1D4ED8',
  filterText:   'FF475569',
  filterBg:     'FFf8fafc',
  dataBorder:   'FFE2E8F0',
  dataRowEven:  'FFFFFFFF',
  dataRowOdd:   'FFF8FAFC',
  totalText:    'FF0f172a',
  totalBg:      'FFE2E8F0',
  totalBorder:  'FF94a3b8',
} as const;

export const fmtDate = (d: string): string => {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
};

export function applyTitleCellStyle(cell: Cell): void {
  cell.font      = { bold: true, size: 14, color: { argb: REPORT_COLORS.titleText } };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: REPORT_COLORS.titleBg } };
}

export function applyFilterCellStyle(cell: Cell): void {
  cell.font = { size: 9, color: { argb: REPORT_COLORS.filterText } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: REPORT_COLORS.filterBg } };
}

export function applyHeaderCellStyle(cell: Cell): void {
  cell.font      = { bold: true, color: { argb: REPORT_COLORS.headerText }, size: 10 };
  cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: REPORT_COLORS.headerBg } };
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  cell.border    = {
    top:    { style: 'thin', color: { argb: REPORT_COLORS.headerBorder } },
    bottom: { style: 'thin', color: { argb: REPORT_COLORS.headerBorder } },
    left:   { style: 'thin', color: { argb: REPORT_COLORS.headerBorder } },
    right:  { style: 'thin', color: { argb: REPORT_COLORS.headerBorder } },
  };
}

export function applyDataCellStyle(cell: Cell, isEven = true): void {
  cell.font = { size: 10 };
  cell.fill = {
    type: 'pattern', pattern: 'solid',
    fgColor: { argb: isEven ? REPORT_COLORS.dataRowEven : REPORT_COLORS.dataRowOdd },
  };
  cell.border = {
    top:    { style: 'thin', color: { argb: REPORT_COLORS.dataBorder } },
    bottom: { style: 'thin', color: { argb: REPORT_COLORS.dataBorder } },
    left:   { style: 'thin', color: { argb: REPORT_COLORS.dataBorder } },
    right:  { style: 'thin', color: { argb: REPORT_COLORS.dataBorder } },
  };
}

export function applyTotalCellStyle(cell: Cell): void {
  cell.font = { bold: true, size: 10, color: { argb: REPORT_COLORS.totalText } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: REPORT_COLORS.totalBg } };
  cell.border = {
    top:    { style: 'medium', color: { argb: REPORT_COLORS.totalBorder } },
    bottom: { style: 'medium', color: { argb: REPORT_COLORS.totalBorder } },
    left:   { style: 'thin',   color: { argb: REPORT_COLORS.totalBorder } },
    right:  { style: 'thin',   color: { argb: REPORT_COLORS.totalBorder } },
  };
}
 