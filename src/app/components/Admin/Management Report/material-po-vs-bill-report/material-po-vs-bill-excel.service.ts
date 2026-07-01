import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PoVsBillExcelFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
}

const ALL_HEADERS: Record<string, string> = {
  sno:          'S.No',
  companyName:  'Company Name',
  projectName:  'Project Name',
  siteName:     'Site Name',
  supplierName: 'Supplier',
  poNo:         'PO No',
  poDate:       'PO Date',
  poAmount:     'PO Amount',
  inwardNo:     'Inward No',
  inwardDate:   'Inward Date',
  invoiceNo:    'Invoice No',
  invoiceDate:  'Invoice Date',
  swPaymentNo:  'Sw Entry No',
  billAmount:   'Bill Amount',
  diffAmount:   'Diff. Amount',
};

const COLUMN_WIDTHS: Record<string, number> = {
  sno:          7,
  companyName:  22,
  projectName:  22,
  siteName:     22,
  supplierName: 24,
  poNo:         20,
  poDate:       14,
  poAmount:     14,
  inwardNo:     20,
  inwardDate:   14,
  invoiceNo:    20,
  invoiceDate:  14,
  swPaymentNo:  22,
  billAmount:   14,
  diffAmount:   14,
};

const RIGHT_ALIGN_KEYS = new Set(['poAmount', 'billAmount', 'diffAmount']);
const CENTER_ALIGN_KEYS = new Set(['sno', 'poDate', 'inwardDate', 'invoiceDate']);

export async function generatePoVsBillExcel(
  reportData: any[],
  selectedColumns: string[],
  filters: PoVsBillExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('PO vs Bill Report', {
    properties: { defaultColWidth: 16, defaultRowHeight: 18 },
  });

  const colCount = selectedColumns.length;
  const colLetter = (n: number) => {
    let s = '';
    while (n > 0) {
      const r = (n - 1) % 26;
      s = String.fromCharCode(65 + r) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  };
  const lastCol = colLetter(colCount);

  // ── Title ─────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['Material PO vs Bill Report']);
  ws.mergeCells(`A1:${lastCol}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filters ───────────────────────────────────────────────────────────────
  const quarterLen = Math.ceil(colCount / 4);
  const half = quarterLen * 2;
  const threeQ = quarterLen * 3;

  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    ...Array(quarterLen - 1).fill(''),
    `Company: ${filters.companyName || 'All'}`,
    ...Array(quarterLen - 1).fill(''),
    `Project: ${filters.projectName || 'All'}`,
    ...Array(quarterLen - 1).fill(''),
    `Supplier: ${filters.supplierName || 'All'}`,
    ...Array(colCount - threeQ - 1).fill(''),
  ]);
  if (quarterLen > 1) {
    ws.mergeCells(`A2:${colLetter(quarterLen)}2`);
    ws.mergeCells(`${colLetter(quarterLen + 1)}2:${colLetter(half)}2`);
    ws.mergeCells(`${colLetter(half + 1)}2:${colLetter(threeQ)}2`);
    ws.mergeCells(`${colLetter(threeQ + 1)}2:${lastCol}2`);
  }
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // ── Headers ───────────────────────────────────────────────────────────────
  const headerRow = ws.addRow(selectedColumns.map(col => ALL_HEADERS[col] ?? col));
  headerRow.eachCell(cell => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // ── Data Rows ──────────────────────────────────────────────────────────────
  reportData.forEach((rowData: any, index: number) => {
    const row = ws.addRow(
      selectedColumns.map(col => {
        if (col === 'sno') return index + 1;
        const v = rowData[col];
        return v === null || v === undefined ? '-' : v;
      })
    );

    row.eachCell((cell, colNumber) => {
      applyDataCellStyle(cell);
      const col = selectedColumns[colNumber - 1];
      if (RIGHT_ALIGN_KEYS.has(col)) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
      } else if (CENTER_ALIGN_KEYS.has(col) || col === 'sno') {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Column Widths ─────────────────────────────────────────────────────────
  ws.columns = selectedColumns.map(col => ({ width: COLUMN_WIDTHS[col] ?? 16 }));
  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // ── Export ────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Material_PO_vs_Bill_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
