import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface ExcelReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  supplierName?: string;
  reportType?: string; // 'D' = Detailed, 'S' = Supplier Wise
}

// 15 cols: S.No | PO No | Bill Entry No | Invoice No | Invoice Date | Project Name | Site Name |
//          Supplier Name | Due Date | CrDays | Delay | Net Amount | Paid Amount | Bal Amount | Prepared By
const TOTAL_COLS  = 15;
const numericCols = [12, 13, 14];
const centerCols  = [1, 5, 9, 10, 11];

const HEADERS = [
  'S.No', 'PO No', 'Bill Entry No', 'Invoice No', 'Invoice Date', 'Project Name', 'Site Name',
  'Supplier Name', 'Due Date', 'CrDays', 'Delay', 'Net Amount', 'Paid Amount', 'Bal Amount', 'Prepared By',
];

const COLUMN_WIDTHS = [
  { width: 7  },  // S.No
  { width: 16 },  // PO No
  { width: 16 },  // Bill Entry No
  { width: 16 },  // Invoice No
  { width: 14 },  // Invoice Date
  { width: 26 },  // Project Name
  { width: 22 },  // Site Name
  { width: 26 },  // Supplier Name
  { width: 14 },  // Due Date
  { width: 10 },  // CrDays
  { width: 10 },  // Delay
  { width: 16 },  // Net Amount
  { width: 16 },  // Paid Amount
  { width: 16 },  // Bal Amount
  { width: 22 },  // Prepared By
];

function addReportHeader(ws: ExcelJS.Worksheet, title: string, filters: ExcelReportFilters): void {
  // Title
  ws.addRow([title]);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // Filter row
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`, '', '', '', '',
    `Project: ${filters.projectName || 'All'}`, '', '', '', '',
    `Supplier: ${filters.supplierName || 'All'}`, '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 5);
  ws.mergeCells(2, 6, 2, 10);
  ws.mergeCells(2, 11, 2, 15);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // Column headers
  const hRow = ws.addRow(HEADERS);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: numericCols.includes(col) ? 'right' : centerCols.includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;
}

function styleDataRow(row: ExcelJS.Row): void {
  row.eachCell({ includeEmpty: true }, (cell, col) => {
    applyDataCellStyle(cell);
    if (numericCols.includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
      cell.numFmt    = '#,##0.00';
    } else if (centerCols.includes(col)) {
      cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
    } else {
      cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
    }
  });
}

function buildBillRow(bill: any, sno: number, preparedBy: string): any[] {
  return [
    sno,
    bill.poNo?.trim()        || '-',
    bill.billEntryNo?.trim() || '-',
    bill.invoiceNo    || '-',
    bill.invoiceDate  || '-',
    bill.projectName  || '-',
    bill.siteName     || '-',
    bill.supplierName || '-',
    bill.dueDate      || '-',
    bill.crDays       ?? '-',
    bill.delayCounts  ?? '-',
    Number(bill.netAmount)  || 0,
    Number(bill.paidAmount) || 0,
    Number(bill.balAmount)  || 0,
    preparedBy,
  ];
}

function addGrandTotalRow(ws: ExcelJS.Worksheet, netAmt: number, paidAmt: number, balAmt: number): void {
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '', '', '', '', '', '',
    netAmt, paidAmt, balAmt, '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 11);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (numericCols.includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });
}

// ── Detailed mode ─────────────────────────────────────────────────────────────

async function buildDetailedSheet(
  ws: ExcelJS.Worksheet,
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  addReportHeader(ws, 'Supplier Bill Summary Report — Detailed', filters);

  let sno          = 1;
  let grandNetAmt  = 0;
  let grandPaidAmt = 0;
  let grandBalAmt  = 0;

  (reportData || []).forEach((bill: any) => {
    const netAmt  = Number(bill.netAmount)  || 0;
    const paidAmt = Number(bill.paidAmount) || 0;
    const balAmt  = Number(bill.balAmount)  || 0;

    grandNetAmt  += netAmt;
    grandPaidAmt += paidAmt;
    grandBalAmt  += balAmt;

    const row = ws.addRow(buildBillRow(bill, sno++, bill.createdBy?.trim() || ''));
    styleDataRow(row);
  });

  addGrandTotalRow(ws, grandNetAmt, grandPaidAmt, grandBalAmt);
  ws.columns = COLUMN_WIDTHS;
}

// ── Supplier Wise mode ────────────────────────────────────────────────────────

async function buildSupplierWiseSheet(
  ws: ExcelJS.Worksheet,
  reportResult: any,
  filters: ExcelReportFilters,
): Promise<void> {
  addReportHeader(ws, 'Supplier Bill Summary Report — Supplier Wise', filters);

  const suppliers: any[] = reportResult?.suppliers || [];
  const netTotal          = reportResult?.netTotal  || {};

  let sno = 1;

  suppliers.forEach((supplier: any) => {
    const preparedBy = supplier.createdBy?.trim() || '';

    (supplier.bills || []).forEach((bill: any) => {
      const row = ws.addRow(buildBillRow(bill, sno++, preparedBy));
      styleDataRow(row);
    });
  });

  addGrandTotalRow(
    ws,
    Number(netTotal.netAmount  ?? 0),
    Number(netTotal.paidAmount ?? 0),
    Number(netTotal.balAmount  ?? 0),
  );
  ws.columns = COLUMN_WIDTHS;
}

// ── Entry point ───────────────────────────────────────────────────────────────
export async function generateSupplierBillSummaryExcel(
  reportData: any,
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook       = new ExcelJS.Workbook();
  const isSupplierWise = filters.reportType === 'S';

  const ws = workbook.addWorksheet('Supplier Bill Summary', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  if (isSupplierWise) {
    await buildSupplierWiseSheet(ws, reportData, filters);
  } else {
    await buildDetailedSheet(ws, reportData, filters);
  }

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];

  // ── Download ──────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob   = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = 'Supplier_Bill_Summary_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
