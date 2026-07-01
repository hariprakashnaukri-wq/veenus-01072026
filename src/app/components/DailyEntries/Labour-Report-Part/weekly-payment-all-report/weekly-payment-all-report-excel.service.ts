import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface WeeklyPaymentExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  subcontractorName?: string;
  reportTypeName?: string;
}

export async function generateWeeklyPaymentAllReportExcel(
  reportData: any[],
  filters: WeeklyPaymentExcelFilters,
  reportType: number,
  netTotal: any,
): Promise<void> {
  if (reportType === 1) {
    await generateTopSheetExcel(reportData, filters, netTotal);
  } else if (reportType === 4) {
    await generateConsolidatedExcel(reportData, filters, netTotal);
  } else {
    await generateGenericExcel(reportData, filters, reportType);
  }
}

// ─── Type 1: Top Sheet ────────────────────────────────────────────────────────

async function generateTopSheetExcel(
  reportData: any[],
  filters: WeeklyPaymentExcelFilters,
  netTotal: any,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Top Sheet', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // Title
  const totalCols = 13;
  const titleRow = ws.addRow(['Weekly Payment All Report – Top Sheet']);
  ws.mergeCells(`A1:M1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // Filters
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '',
    `Project: ${filters.projectName || 'All'}`,
    '', '', '',
    `Subcontractor: ${filters.subcontractorName || 'All'}`,
    '', '', '', '',
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:H2');
  ws.mergeCells('I2:M2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // Headers
  const headers = [
    'S.No',
    'Contractor Name',
    'Nature of Work',
    'Bill Amount',
    'Retention (WHA)',
    'TDS',
    'TAX',
    'Hold Amt',
    'Adv Ded Amt',
    'Material Debit Amt',
    'Penalty Amt',
    'Credit Amt',
    'Net Amount',
  ];
  const headerRow = ws.addRow(headers);
  headerRow.eachCell(applyHeaderCellStyle);
  headerRow.height = 22;

  let sno = 1;

  reportData.forEach((contractor: any) => {
    const contractorName = contractor.subcontractName?.trim() || '';
    const natureOfWork = contractor.natureOfWork?.trim() || '';

    const sites: any[] = contractor.siteName || [];
    const netBillAmount = sites.reduce((s: number, x: any) => s + (Number(x.netBillAmount) || 0), 0);
    const wha = sites.reduce((s: number, x: any) => s + (Number(x.wha) || 0), 0);
    const tds = sites.reduce((s: number, x: any) => s + (Number(x.tds) || 0), 0);
    const tax = sites.reduce((s: number, x: any) => s + (Number(x.tax) || 0), 0);
    const hold = sites.reduce((s: number, x: any) => s + (Number(x.hold) || 0), 0);
    const advanceAmount = sites.reduce((s: number, x: any) => s + (Number(x.advanceAmount) || 0), 0);
    const materialDebitAmount = sites.reduce((s: number, x: any) => s + (Number(x.materialDebitAmount) || 0), 0);
    const debitAmount = sites.reduce((s: number, x: any) => s + (Number(x.debitAmount) || 0), 0);
    const creditAmount = sites.reduce((s: number, x: any) => s + (Number(x.creditAmount) || 0), 0);
    const netPayAmount = sites.reduce((s: number, x: any) => s + (Number(x.netPayAmount) || 0), 0);

    const row = ws.addRow([
      sno++,
      contractorName,
      natureOfWork,
      netBillAmount,
      wha,
      tds,
      tax,
      hold,
      advanceAmount,
      materialDebitAmount,
      debitAmount,
      creditAmount,
      netPayAmount,
    ]);

    row.eachCell((cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else if (col >= 4 && col <= 13) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt = '#,##0.00';
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // Grand Total
  const totalRow = ws.addRow([
    'Grand Total', '', '',
    Number(netTotal?.netBillAmountSum) || 0,
    Number(netTotal?.whaSum) || 0,
    Number(netTotal?.tdsSum) || 0,
    Number(netTotal?.taxSum) || 0,
    Number(netTotal?.holdSum) || 0,
    Number(netTotal?.advanceAmountSum) || 0,
    Number(netTotal?.materialDebitAmountSum) || 0,
    Number(netTotal?.debitAmountSum) || 0,
    Number(netTotal?.creditAmountSum) || 0,
    Number(netTotal?.netPayAmountSum) || 0,
  ]);
  ws.mergeCells(`A${totalRow.number}:C${totalRow.number}`);
  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right' };
    if (col >= 4 && col <= 13) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    }
  });

  // Column widths
  ws.columns = [
    { width: 7 },   // S.No
    { width: 30 },  // Contractor Name
    { width: 25 },  // Nature of Work
    { width: 18 },  // Bill Amount
    { width: 18 },  // Retention (WHA)
    { width: 14 },  // TDS
    { width: 14 },  // TAX
    { width: 16 },  // Hold Amt
    { width: 18 },  // Adv Ded Amt
    { width: 22 },  // Material Debit Amt
    { width: 18 },  // Penalty Amt
    { width: 18 },  // Credit Amt
    { width: 18 },  // Net Amount
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  await downloadExcel(workbook, 'Weekly_Payment_All_Report_TopSheet.xlsx');
}

// ─── Type 4: Consolidated ─────────────────────────────────────────────────────
// Flat array response – each item is one row; all response fields are shown.

async function generateConsolidatedExcel(
  reportData: any[],
  filters: WeeklyPaymentExcelFilters,
  netTotal: any,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  // 13 data columns + S.No = 14 total → last col letter = N
  const ws = workbook.addWorksheet('Consolidated', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // Title
  const titleRow = ws.addRow(['Weekly Payment All Report – Consolidated']);
  ws.mergeCells('A1:N1');
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // Filters
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '', '',
    `Project: ${filters.projectName || 'All'}`,
    '', '', '', '',
    `Subcontractor: ${filters.subcontractorName || 'All'}`,
    '', '', '',
  ]);
  ws.mergeCells('A2:E2');
  ws.mergeCells('F2:J2');
  ws.mergeCells('K2:N2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // Headers
  const headers = [
    'S.No',
    'Contractor Name',
    'Project Name',
    'Entry Type',
    'Bill No',
    'Amount [NMR+Rate]',
    'Retention (WHA)',
    'TDS',
    'Hold',
    'Tax',
    'Adv Ded Amt',
    'Material Debit Amt',
    'Penalty Amt',
    'Net Pay Amount',
  ];
  const headerRow = ws.addRow(headers);
  headerRow.eachCell(applyHeaderCellStyle);
  headerRow.height = 22;

  // Numeric column indices (1-based): cols 6–14
  const numericCols = new Set([6, 7, 8, 9, 10, 11, 12, 13, 14]);
  let sno = 1;

  reportData.forEach((contractor: any) => {
    const contractorName = contractor.subcontractName?.trim() || '';

    (contractor.projectName || []).forEach((proj: any) => {
      const projectName = proj.projectName?.trim()  || '';
      const entryType   = proj.entrytype?.trim()    || '';
      const billNo      = proj.billNo?.trim()       || '';

      const sites: any[]  = proj.siteName || [];
      const netBillAmount  = sites.reduce((s: number, x: any) => s + (Number(x.netBillAmount)      || 0), 0);
      const wha            = sites.reduce((s: number, x: any) => s + (Number(x.wha)               || 0), 0);
      const tds            = sites.reduce((s: number, x: any) => s + (Number(x.tds)               || 0), 0);
      const hold           = sites.reduce((s: number, x: any) => s + (Number(x.hold)              || 0), 0);
      const tax            = sites.reduce((s: number, x: any) => s + (Number(x.tax)               || 0), 0);
      const advanceAmount  = sites.reduce((s: number, x: any) => s + (Number(x.advanceAmount)     || 0), 0);
      const matDebit       = sites.reduce((s: number, x: any) => s + (Number(x.materialDebitAmount) || 0), 0);
      const debitAmount    = sites.reduce((s: number, x: any) => s + (Number(x.debitAmount)       || 0), 0);
      const netPayAmount   = sites.reduce((s: number, x: any) => s + (Number(x.netPayAmount)      || 0), 0);

      const row = ws.addRow([
        sno++,
        contractorName,
        projectName,
        entryType,
        billNo,
        netBillAmount,
        wha,
        tds,
        hold,
        tax,
        advanceAmount,
        matDebit,
        debitAmount,
        netPayAmount,
      ]);

      row.eachCell((cell, col) => {
        applyDataCellStyle(cell);
        if (col === 1) {
          cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
        } else if (numericCols.has(col)) {
          cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
          cell.numFmt = '#,##0.00';
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
        }
      });
    });
  });

  // Grand Total
  const totalRow = ws.addRow([
    'Grand Total', '', '', '', '',
    Number(netTotal?.netBillAmountSum)       || 0,
    Number(netTotal?.whaSum)                 || 0,
    Number(netTotal?.tdsSum)                 || 0,
    Number(netTotal?.holdSum)                || 0,
    Number(netTotal?.taxSum)                 || 0,
    Number(netTotal?.advanceAmountSum)       || 0,
    Number(netTotal?.materialDebitAmountSum) || 0,
    Number(netTotal?.debitAmountSum)         || 0,
    Number(netTotal?.netPayAmountSum)        || 0,
  ]);
  ws.mergeCells(`A${totalRow.number}:E${totalRow.number}`);
  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right' };
    if (numericCols.has(col)) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    }
  });

  // Column widths
  ws.columns = [
    { width: 7  },  // S.No
    { width: 28 },  // Contractor Name
    { width: 28 },  // Project Name
    { width: 18 },  // Entry Type
    { width: 16 },  // Bill No
    { width: 20 },  // Amount [NMR+Rate]
    { width: 18 },  // Retention (WHA)
    { width: 12 },  // TDS
    { width: 12 },  // Hold
    { width: 12 },  // Tax
    { width: 18 },  // Adv Ded Amt
    { width: 22 },  // Material Debit Amt
    { width: 18 },  // Penalty Amt
    { width: 20 },  // Net Pay Amount
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  await downloadExcel(workbook, 'Weekly_Payment_All_Report_Consolidated.xlsx');
}

// ─── Other types – generic flat export ───────────────────────────────────────

async function generateGenericExcel(
  reportData: any[],
  filters: WeeklyPaymentExcelFilters,
  reportType: number,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Report', {
    properties: { defaultColWidth: 20, defaultRowHeight: 18 },
  });

  const titleRow = ws.addRow([`Weekly Payment All Report – Type ${reportType}`]);
  ws.mergeCells('A1:D1');
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '',
    `Project: ${filters.projectName || 'All'}`,
    `Subcontractor: ${filters.subcontractorName || 'All'}`,
  ]);
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  const infoRow = ws.addRow(['Report data for this type will be provided by backend.', '', '', '']);
  ws.mergeCells(`A3:D3`);
  const cell = infoRow.getCell(1);
  cell.font = { italic: true, color: { argb: 'FF6B7280' } };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.columns = [
    { width: 40 },
    { width: 20 },
    { width: 30 },
    { width: 30 },
  ];

  await downloadExcel(workbook, `Weekly_Payment_All_Report_Type${reportType}.xlsx`);
}

// ─── Helper ──────────────────────────────────────────────────────────────────

async function downloadExcel(workbook: ExcelJS.Workbook, filename: string): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
