import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface MrnTrackerExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialName?: string;
}

const ALL_HEADERS: Record<string, string> = {
  projectName:     'Project Name',
  siteName:        'Site Name',
  mrnNo:           'MRN No',
  sno:             'S.No',
  material:        'Material',
  unit:            'Unit',
  reqQty:          'Req Qty',
  mrnDate:         'MRN Date',
  mrnTime:         'MRN Time',
  mrnPreparedBy:   'MRN Prepared By',
  verifyDate:      'Verified Date',
  verifyTime:      'Verified Time',
  verifyBy:        'Verified By',
  preAppovedDate:  'Pre-Approved Date',
  preApprovedTime: 'Pre-Approved Time',
  preApprovedBy:   'Pre-Approved By',
  approveDate:     'Approved Date',
  approvedTime:    'Approved Time',
  approvedBy:      'Approved By',
  appQty:          'App Qty',
  poDate:          'PO Date',
  poTime:          'PO Time',
  poNo:            'PO No',
  poQty:           'PO Qty',
  poBy:            'PO By',
  poVerifyDate:    'PO Verify Date',
  poVerifyTime:    'PO Verify Time',
  poVerifyBy:      'PO Verify By',
  poAppDate:       'PO App Date',
  poAppBy:         'PO App By',
  invoiceDate:     'Invoice Date',
  invoiceNo:       'Invoice No',
  inwardDate:      'Inward Date',
  inwardNo:        'Inward No',
  inwQty:          'Inw Qty',
  inwardBy:        'Inward By',
};

const COLUMN_WIDTHS: Record<string, number> = {
  projectName:     22,
  siteName:        22,
  mrnNo:           20,
  sno:             7,
  material:        26,
  unit:            10,
  reqQty:          10,
  mrnDate:         14,
  mrnTime:         12,
  mrnPreparedBy:   18,
  verifyDate:      14,
  verifyTime:      12,
  verifyBy:        18,
  preAppovedDate:  16,
  preApprovedTime: 14,
  preApprovedBy:   18,
  approveDate:     14,
  approvedTime:    12,
  approvedBy:      18,
  appQty:          10,
  poDate:          14,
  poTime:          12,
  poNo:            20,
  poQty:           10,
  poBy:            18,
  poVerifyDate:    16,
  poVerifyTime:    14,
  poVerifyBy:      18,
  poAppDate:       14,
  poAppBy:         18,
  invoiceDate:     14,
  invoiceNo:       16,
  inwardDate:      14,
  inwardNo:        16,
  inwQty:          10,
  inwardBy:        18,
};

const RIGHT_ALIGN_KEYS = new Set(['reqQty', 'appQty', 'poQty', 'inwQty']);
const CENTER_ALIGN_KEYS = new Set(['sno', 'unit', 'mrnTime', 'verifyTime', 'preApprovedTime', 'approvedTime', 'poTime', 'poVerifyTime']);

export async function generateMrnTrackerExcel(
  reportData: any[],
  selectedColumns: string[],
  filters: MrnTrackerExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('MRN Request Tracker', {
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
  const titleRow = ws.addRow(['MRN Request Tracker Report']);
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
    `Project: ${filters.projectName || 'All'}`,
    ...Array(quarterLen - 1).fill(''),
    `Site: ${filters.siteName || 'All'}`,
    ...Array(quarterLen - 1).fill(''),
    `Material: ${filters.materialName || 'All'}`,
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
  reportData.forEach((rowData: any) => {
    const row = ws.addRow(
      selectedColumns.map(col => {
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
  a.download = 'MRN_Request_Tracker_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
