import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PendingApprovalExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

const TOTAL_COLS = 9; // S.No | Site | Req No | Req Date | Due Date | Material | Unit | Req Qty | Prepared By

export async function generatePendingApprovalExcel(
  reportData: any[],
  filters: PendingApprovalExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Pending Approval Report', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Pending Approval Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    `Project: ${filters.projectName || 'All'}`,
    `Site: ${filters.siteName || 'All'}`,
    `Material Head: ${filters.materialHeadName || 'All'}`,
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '',
  ]);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow(['S.No', 'Site', 'Req No', 'Req Date', 'Due Date', 'Material', 'Unit', 'Req Qty', 'Prepared By']);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: col === 8 ? 'right' : [1, 3, 4, 5, 7].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno         = 1;
  let grandReqQty = 0;

  reportData.forEach((transfer: any) => {
    const siteName   = transfer.siteName?.trim()  || '-';
    const reqOrdNo   = transfer.reqOrdNo?.trim()  || '-';
    const reqOrdDate = fmtDate(transfer.reqOrdDate || '');
    const reqDueDate = fmtDate(transfer.reqDueDate || '');
    const preparedBy = transfer.createdBy?.trim()  || '';

    (transfer.materials || []).forEach((mat: any) => {
      const reqQty = Number(mat.reqQty) || 0;
      grandReqQty += reqQty;

      const row = ws.addRow([
        sno++,
        siteName,
        reqOrdNo,
        reqOrdDate,
        reqDueDate,
        mat.materialName?.trim() || '-',
        mat.scaleName?.trim()    || '',
        reqQty,
        preparedBy,
      ]);
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        applyDataCellStyle(cell);
        if (col === 8) {
          cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
          cell.numFmt    = '#,##0.00';
        } else if ([1, 3, 4, 5, 7].includes(col)) {
          cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
        }
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow(['GRAND TOTAL', '', '', '', '', '', '', grandReqQty, '']);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 8) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Site
    { width: 16 },  // Req No
    { width: 12 },  // Req Date
    { width: 12 },  // Due Date
    { width: 42 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Req Qty
    { width: 22 },  // Prepared By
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
  a.download = 'Pending_Approval_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
