// src/app/components/Accounts/Voucher/cash-book-reports/office-cash-book-report-excel.service.ts
import ExcelJS from 'exceljs';
import { applyTitleCellStyle, applyFilterCellStyle, applyHeaderCellStyle, applyDataCellStyle, applyTotalCellStyle, fmtDate } from  '../../../../../services/form/excel-report-utils';

export interface ExcelReportFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
}

export async function generateOfficeCashBookExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();

  const ws = workbook.addWorksheet('Office Cash Book', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // Title
  const titleRow = ws.addRow(['Office Cash Book Report']);
  ws.mergeCells('A1:G1');
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // Filters
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '',
    `Company: ${filters.companyName || 'All'}`,
    '', ''
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:G2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // Headers
  const headers = [
    'Date',
    'Description',
    'Vch Type',
    'Vch No',
    'Debit',
    'Credit',
    'Remarks',
  ];

  const headerRow = ws.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // Data
  let grandDebit = 0;
  let grandCredit = 0;

  reportData.forEach((item: any) => {
    const debit = Number(item.debit || item.Debit || 0);
    const credit = Number(item.credit || item.Credit || 0);

    grandDebit += debit;
    grandCredit += credit;

    const row = ws.addRow([
      item.date || item.Date || '',
      item.description || item.Description || '',
      item.vchType || item.VchType || '',
      item.vchNo || item.VchNo || '',
      debit,
      credit,
      item.remarks || item.Remarks || '',
    ]);

    row.eachCell((cell, colNumber) => {
      applyDataCellStyle(cell);
      if (colNumber === 5 || colNumber === 6) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt = '#,##0.00';
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // Grand Total
  const totalRow = ws.addRow(['Grand Total', '', '', '', grandDebit, grandCredit, '']);
  ws.mergeCells(`A${totalRow.number}:D${totalRow.number}`);

  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 5 || col === 6) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    }
  });

  // Column Widths
  ws.columns = [
    { width: 14 }, // Date
    { width: 30 }, // Description
    { width: 12 }, // Vch Type
    { width: 14 }, // Vch No
    { width: 16 }, // Debit
    { width: 16 }, // Credit
    { width: 30 }, // Remarks
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // Export
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Office_Cash_Book_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}