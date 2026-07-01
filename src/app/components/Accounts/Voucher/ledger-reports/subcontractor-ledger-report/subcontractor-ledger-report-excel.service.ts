import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../../services/form/excel-report-utils';

export interface SubContractorLedgerExcelFilters {
  fromDate: string;
  toDate: string;
  type?: string;
  filterTypeName?: string;
  siteName?: string;
  subContractorName?: string;
  typeOfWorkName?: string;
}

export interface SubContractorLedgerExcelTotals {
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

const TOTAL_COLS = 6; // S.No | Date | Description | Voucher Type | Debit | Credit

export async function generateSubContractorLedgerExcel(
  reportData: any[],
  filters: SubContractorLedgerExcelFilters,
  totals: SubContractorLedgerExcelTotals,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('SubContractor Ledger', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['SubContractor Ledger Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '',
    `Type : ${filters.type === 'C' ? 'Company' : 'Project'}`,
    `Site : ${filters.siteName || 'All'}`,
    `SubContractor : ${filters.subContractorName || 'All'}`,
    `Type of Work : ${filters.typeOfWorkName || 'All'}`,
  ]);
  ws.mergeCells(2, 1, 2, 2);
  filterRow.eachCell((c) => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow(['S.No', 'Date', 'Description', 'Voucher Type', 'Debit', 'Credit']);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [5, 6].includes(col) ? 'right' : [1, 2, 4].includes(col) ? 'center' : 'left',
      vertical: 'middle',
      wrapText: true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno = 1;

  reportData.forEach((item: any) => {
    const debit = Number(item.debit ?? item.Debit ?? 0);
    const credit = Number(item.credit ?? item.Credit ?? 0);

    const row = ws.addRow([
      sno++,
      item.date || '',
      (item.description || '').trim(),
      (item.vchType || '').trim(),
      debit,
      credit,
    ]);

    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if ([5, 6].includes(col)) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt = '#,##0.00';
      } else if ([1, 2, 4].includes(col)) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Total row ─────────────────────────────────────────────────────────────
  const totalRow = ws.addRow(['', '', '', 'Total', totals.totalDebit, totals.totalCredit]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 4);
  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if ([5, 6].includes(col)) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    } else {
      cell.alignment = { horizontal: 'right' };
    }
  });

  // ── Closing balance row ───────────────────────────────────────────────────
  const closingBalance = Number(totals.closingBalance) || 0;
  const closingDebit = closingBalance < 0 ? Math.abs(closingBalance) : 0;
  const closingCredit = closingBalance >= 0 ? closingBalance : 0;

  const closingRow = ws.addRow(['', '', '', 'Closing Balance', closingDebit, closingCredit]);
  ws.mergeCells(closingRow.number, 1, closingRow.number, 4);
  closingRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if ([5, 6].includes(col)) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    } else {
      cell.alignment = { horizontal: 'right' };
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7 },  // S.No
    { width: 14 }, // Date
    { width: 45 }, // Description
    { width: 16 }, // Voucher Type
    { width: 16 }, // Debit
    { width: 16 }, // Credit
  ];

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];

  // ── Download ──────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'SubContractor_Ledger_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
