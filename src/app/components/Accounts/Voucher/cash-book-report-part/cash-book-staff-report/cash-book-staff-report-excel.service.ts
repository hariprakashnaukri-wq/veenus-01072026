// src/app/components/Accounts/Voucher/cash-book-reports/cash-book-staff-report-excel.service.ts
import ExcelJS from 'exceljs';
import { applyTitleCellStyle, applyFilterCellStyle, applyHeaderCellStyle, applyDataCellStyle, applyTotalCellStyle, fmtDate } from '../../../../../services/form/excel-report-utils';

export interface ExcelReportFilters {
  fromDate: string;
  toDate: string;
  staffName?: string;
}

export interface ExcelReportTotals {
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

export async function generateCashBookStaffExcel(
  reportData: any[],
  filters: ExcelReportFilters,
  totals: ExcelReportTotals,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();

  const ws = workbook.addWorksheet('Cash Book Staff', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // Title
  const titleRow = ws.addRow(['Cash Book Staff Report']);
  ws.mergeCells('A1:G1');
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // Filters
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '',
    `Staff : ${filters.staffName || 'All'}`,
    '', ''
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:G2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 20;

  // Headers
  const headers = [
    'S.No',
    'Date',
    'Description',
    'Vch Type',
    'Debit',
    'Credit',
    'Remarks'
  ];

  const headerRow = ws.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // Data Rows
  let sno = 1;

  reportData.forEach((item: any) => {
    const debit = Number(item.debit || item.Debit || 0);
    const credit = Number(item.credit || item.Credit || 0);

    const row = ws.addRow([
      sno++,
      item.date || item.Date || '',
      item.description || item.Description || '',
      item.vchType || item.VchType || '',
      debit,
      credit,
      item.remarks || item.Remarks || '',
    ]);

    row.eachCell((cell, colNumber) => {
      applyDataCellStyle(cell);
      if (colNumber === 5 || colNumber === 6) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt = '#,##0.00';
      } else if (colNumber === 1) {
        cell.alignment = { horizontal: 'center' };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // Total
  const totalRow = ws.addRow(['', '', '', '', totals.totalDebit, totals.totalCredit, '']);
  ws.mergeCells(`A${totalRow.number}:D${totalRow.number}`);

  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 5 || col === 6) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    }
  });

  // Closing Balance
  const closingBalance = Number(totals.closingBalance) || 0;
  const closingDebit = closingBalance < 0 ? Math.abs(closingBalance) : 0;
  const closingCredit = closingBalance >= 0 ? closingBalance : 0;

  const closingRow = ws.addRow(['Closing Balance', '', '', '', closingDebit, closingCredit, '']);
  ws.mergeCells(`A${closingRow.number}:D${closingRow.number}`);

  closingRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 5 || col === 6) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    }
  });

  // Column Widths
  ws.columns = [
    { width: 8 },   // S.No
    { width: 14 },  // Date
    { width: 30 },  // Description
    { width: 12 },  // Vch Type
    { width: 16 },  // Debit
    { width: 16 },  // Credit
    { width: 35 },  // Remarks
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // Export
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Cash_Book_Staff_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}