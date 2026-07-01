import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface BoqRevisedExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
}

const TOTAL_COLS   = 13;
const LAST_COL_LTR = 'M';

export async function generateBoqRevisedExcel(
  reportData: any[],
  filters: BoqRevisedExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('BOQ Revised', {
    properties: { defaultColWidth: 16, defaultRowHeight: 18 },
  });

  // Column widths
  ws.getColumn(1).width  = 7;   // S.No
  ws.getColumn(2).width  = 20;  // Revise No
  ws.getColumn(3).width  = 14;  // Revise Date
  ws.getColumn(4).width  = 28;  // Project Name
  ws.getColumn(5).width  = 28;  // Site Name
  ws.getColumn(6).width  = 12;  // Seq No
  ws.getColumn(7).width  = 36;  // Item Description
  ws.getColumn(8).width  = 10;  // Unit
  ws.getColumn(9).width  = 12;  // BOQ Qty
  ws.getColumn(10).width = 12;  // Rate
  ws.getColumn(11).width = 13;  // Revised Qty
  ws.getColumn(12).width = 14;  // Approved Qty
  ws.getColumn(13).width = 16;  // Revised Amt

  // ── Title ──────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['BOQ Revised Report']);
  ws.mergeCells(`A1:${LAST_COL_LTR}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filters ────────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '',
    `Project: ${filters.projectName || 'All'}`,
    '', '', '',
    `Site: ${filters.siteName || 'All'}`,
    '',
    `Material Head: ${filters.materialHeadName || 'All'}`,
    '', '',
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:H2');
  ws.mergeCells('I2:J2');
  ws.mergeCells('K2:M2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // ── Headers ────────────────────────────────────────────────────────────────
  const headerRow = ws.addRow([
    'S.No', 'Revise No', 'Revise Date', 'Project Name', 'Site Name',
    'Seq No', 'Item Description', 'Unit',
    'BOQ Qty', 'Rate', 'Revised Qty', 'Approved Qty', 'Revised Amt',
  ]);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // ── Data Rows ──────────────────────────────────────────────────────────────
  let sno      = 1;
  let grandAmt = 0;

  (reportData || []).forEach((row: any) => {
    const boqQty     = Number(row.BOQQty     ?? row.boqQty     ?? 0);
    const rate       = Number(row.Rate       ?? row.rate       ?? 0);
    const reviseQty  = Number(row.ReviseQty  ?? row.reviseQty  ?? 0);
    const approveQty = Number(row.ApproveQty ?? row.approveQty ?? 0);
    const revisedAmt = approveQty * rate;

    grandAmt += revisedAmt;

    const dataRow = ws.addRow([
      sno++,
      (row.ReviseNo      || row.reviseNo      || '-').toString().trim(),
      (row.ReviseDate    || row.reviseDate    || '').toString().trim(),
      (row.ProjectName   || row.projectName   || '').toString().trim(),
      (row.SiteName      || row.siteName      || '').toString().trim(),
      (row.SeqNo         || row.seqNo         || '').toString().trim(),
      (row.Fulldescription || row.fulldescription || '').toString().trim(),
      (row.ScaleName     || row.scaleName     || '').toString().trim(),
      boqQty,
      rate,
      reviseQty,
      approveQty,
      revisedAmt,
    ]);

    const isEven = sno % 2 === 0;
    dataRow.eachCell((cell, colNum) => {
      applyDataCellStyle(cell, isEven);
      if (colNum === 1 || colNum === 6) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else if (colNum >= 9) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt = '#,##0.00';
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Grand Total ────────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'Grand Total', '', '', '', '', '', '', '', '', '', '', '', grandAmt,
  ]);
  ws.mergeCells(`A${totalRow.number}:L${totalRow.number}`);
  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1)  cell.alignment = { horizontal: 'right' };
    if (col === 13) { cell.alignment = { horizontal: 'right' }; cell.numFmt = '#,##0.00'; }
  });

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // ── Export ─────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob   = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href     = url;
  link.download = 'BOQ_Revised_Report.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
