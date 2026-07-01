import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface InwardListExcelFilters {
  projectName?: string;
  fromDate: string;
  toDate: string;
}

const TOTAL_COLS = 12; // S.No | Inward No | Inward Date | Site Name | Supplier Name | PO No | PO Date | Invoice No | Invoice Date | Remarks | Received By | Prepared By

export async function generateInwardListExcel(
  reportData: any[],
  filters: InwardListExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Inward List', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Inward List Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    '', '', '', '', '',
    `Project: ${filters.projectName || 'All'}`,
    '', '', '', '', '',
  ]);
  ws.mergeCells(2, 1,  2, 6);
  ws.mergeCells(2, 7,  2, 12);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Inward No', 'Inward Date', 'Site Name', 'Supplier Name',
    'PO No', 'PO Date', 'Invoice No', 'Invoice Date', 'Remarks', 'Received By', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [1, 2, 3, 6, 7, 8, 9].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno = 1;

  reportData.forEach((item: any) => {
    const row = ws.addRow([
      sno++,
      item.InwardNo        || '',
      item.InWardDate      || item.InwardDate || '',
      item.SiteName        || '',
      item.SupplierName    || '',
      item.OrderNo         || '',
      item.OrderDate       || '',
      item.InvoiceNo       || '',
      item.InvoiceDate     || '',
      item.Remarks         || '',
      item.ReceivedBy      || '',
      item.CreatedBy       || '',
    ]);

    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if ([1, 2, 3, 6, 7, 8, 9].includes(col)) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 6  },  // S.No
    { width: 16 },  // Inward No
    { width: 14 },  // Inward Date
    { width: 25 },  // Site Name
    { width: 28 },  // Supplier Name
    { width: 14 },  // PO No
    { width: 13 },  // PO Date
    { width: 14 },  // Invoice No
    { width: 14 },  // Invoice Date
    { width: 24 },  // Remarks
    { width: 20 },  // Received By
    { width: 20 },  // Prepared By
  ];

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];

  // ── Download ──────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob   = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = 'Inward_List_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
