import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PendingPoExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

const TOTAL_COLS = 13; // S.No | Project | Site | Req Ord No | Req Ord Date | Material | Unit | Req Qty | App Qty | PO Qty | Balance Qty | Delay Days | Prepared By

export async function generatePendingPoExcel(
  reportData: any[],
  filters: PendingPoExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Pending PO Report', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Pending PO Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    '',
    `Project: ${filters.projectName || 'All'}`,
    '',
    `Site: ${filters.siteName || 'All'}`,
    '',
    `Material Head: ${filters.materialHeadName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 7, 2, 8);
  ws.mergeCells(2, 9, 2, 13);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Req Ord No', 'Req Ord Date', 'Material', 'Unit', 'Req Qty', 'App Qty', 'PO Qty', 'Balance Qty', 'Delay Days', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [8, 9, 10, 11, 12].includes(col) ? 'right' : [1, 4, 5, 7].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno         = 1;
  let grandReqQty = 0;
  let grandAppQty = 0;
  let grandPoQty  = 0;
  let grandBalQty = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.site || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.transfers || []).forEach((transfer: any) => {
        const reqOrdNo   = transfer.reqOrdNo?.trim()   || '-';
        const reqOrdDate = transfer.reqOrdDate?.trim() || '';
        const preparedBy = transfer.createdBy?.trim()  || '';

        (transfer.materials || []).forEach((mat: any) => {
          const reqQty    = Number(mat.reqQty)    || 0;
          const appQty    = Number(mat.appQty)    || 0;
          const poQty     = Number(mat.poQty)     || 0;
          const balQty    = Number(mat.balQty)    || 0;
          const delayDays = Number(mat.delayDays) || 0;

          grandReqQty += reqQty;
          grandAppQty += appQty;
          grandPoQty  += poQty;
          grandBalQty += balQty;

          const row = ws.addRow([
            sno++,
            projectName,
            siteName,
            reqOrdNo,
            reqOrdDate,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            reqQty,
            appQty,
            poQty,
            balQty,
            delayDays,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if ([8, 9, 10, 11, 12].includes(col)) {
              cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
              cell.numFmt    = col === 12 ? '#,##0' : '#,##0.00';
            } else if ([1, 4, 5, 7].includes(col)) {
              cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
            } else {
              cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            }
          });
        });
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '', '', grandReqQty, grandAppQty, grandPoQty, grandBalQty, '', '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if ([8, 9, 10, 11].includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 16 },  // Req Ord No
    { width: 14 },  // Req Ord Date
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Req Qty
    { width: 12 },  // App Qty
    { width: 12 },  // PO Qty
    { width: 14 },  // Balance Qty
    { width: 12 },  // Delay Days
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
  a.download = 'Pending_PO_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
