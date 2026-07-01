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
  siteName?: string;
  labourName?: string;
  workType?: string;
}

export async function generateSubContAttExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();

  const ws = workbook.addWorksheet('SubCont NMR Attendance', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // ── Title ──────────────────────────────────────────────────────────────────
  const totalCols = 17;
  const titleRow = ws.addRow(['Subcontractor NMR Attendance Report']);
  ws.mergeCells(`A1:Q1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filters ────────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '', '',
    `Project: ${filters.projectName || 'All'}`,
    '', '', '', '',
    `Site: ${filters.siteName || 'All'}`,
    '', '', '',
    `Labour: ${filters.labourName || 'All'}`,
    '',
    `Work Type: ${filters.workType || 'All'}`,
  ]);
  ws.mergeCells('A2:E2');
  ws.mergeCells('F2:I2');
  ws.mergeCells('J2:M2');
  ws.mergeCells('N2:P2');
  ws.mergeCells('Q2:Q2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // ── Headers ────────────────────────────────────────────────────────────────
  const headers = [
    'S.No',
    'Project Name',
    'Site Name',
    'Labour Name',
    'Labour Attn No',
    'Date',
    'Category Name',
    'Nos',
    'Rate',
    'Extra',
    'MOR OT Hrs',
    'MOR OT Amt',
    'EVE OT Hrs',
    'EVE OT Amt',
    'Extra Amt',
    'Amount',
    'Remark',
  ];

  const headerRow = ws.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // ── Data Rows ──────────────────────────────────────────────────────────────
  let sno = 1;
  let grandAmt = 0;
  let grandMorOtAmt = 0;
  let grandEveOtAmt = 0;
  let grandExtraAmt = 0;

  reportData.forEach((rowData: any) => {
    const nos = Number(rowData.Nos ?? 0);
    const rate = Number(rowData.Rate ?? 0);
    const extra = Number(rowData.Extra ?? 0);
    const morotHrs = Number(rowData.MOROTHrs ?? 0);
    const morotAmt = Number(rowData.MOROTAmt ?? 0);
    const eveotHrs = Number(rowData.EVEOTHrs ?? 0);
    const eveotAmt = Number(rowData.EVEOTAmt ?? 0);
    const extraAmt = Number(rowData.ExtraAmt ?? 0);
    const amount = Number(rowData.Amount ?? 0);

    grandAmt += amount;
    grandMorOtAmt += morotAmt;
    grandEveOtAmt += eveotAmt;
    grandExtraAmt += extraAmt;

    const row = ws.addRow([
      sno++,
      (rowData.ProjectName || '').trim(),
      (rowData.SiteName || '').trim(),
      (rowData.LabourName || '').trim(),
      rowData.labrattnNo || '',
      rowData.LabrAttnDate || '',
      (rowData.CategoryName || '').trim(),
      nos,
      rate,
      extra,
      morotHrs,
      morotAmt,
      eveotHrs,
      eveotAmt,
      extraAmt,
      amount,
      rowData.Remark || '',
    ]);

    row.eachCell((cell, colNumber) => {
      applyDataCellStyle(cell);
      const numericCols = [8, 9, 10, 11, 12, 13, 14, 15, 16];
      if (numericCols.includes(colNumber)) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt = '#,##0.00';
      } else if (colNumber === 1) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Grand Total ────────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'Grand Total',
    '', '', '', '', '', '',
    '', '', '',
    '',
    grandMorOtAmt,
    '',
    grandEveOtAmt,
    grandExtraAmt,
    grandAmt,
    '',
  ]);
  ws.mergeCells(`A${totalRow.number}:K${totalRow.number}`);

  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right' };
    const numericCols = [12, 14, 15, 16];
    if (numericCols.includes(col)) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = '#,##0.00';
    }
  });

  // ── Column Widths ──────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7 },   // S.No
    { width: 28 },  // Project Name
    { width: 24 },  // Site Name
    { width: 22 },  // Labour Name
    { width: 18 },  // Labour Attn No
    { width: 14 },  // Date
    { width: 18 },  // Category Name
    { width: 8 },   // Nos
    { width: 12 },  // Rate
    { width: 8 },   // Extra
    { width: 13 },  // MOR OT Hrs
    { width: 13 },  // MOR OT Amt
    { width: 13 },  // EVE OT Hrs
    { width: 13 },  // EVE OT Amt
    { width: 12 },  // Extra Amt
    { width: 14 },  // Amount
    { width: 30 },  // Remark
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // ── Export ─────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Subcontractor_NMR_Attendance_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
