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
  fromProject?: string;
  toProject?: string;
  siteName?: string;
  materialHeadName?: string;
  materialSubHead?: string;
  materialName?: string;
}

const TOTAL_COLS = 10; // S.No | From Project | To Project | Transfer No | Transfer Date | Material | Unit | Qty | Remarks | Prepared By

export async function generateTransferBetweenProjectExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Transfer Between Projects', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Transfer Between Projects Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    '',
    `From Project: ${filters.fromProject || 'All'}`,
    '',
    `To Project: ${filters.toProject || 'All'}`,
    '',
    `Site: ${filters.siteName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 7, 2, 8);
  ws.mergeCells(2, 9, 2, 10);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'From Project', 'To Project', 'Transfer No', 'Transfer Date', 'Material', 'Unit', 'Qty', 'Remarks', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: col === 8 ? 'right' : [1, 4, 5, 7].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno      = 1;
  let grandQty = 0;

  reportData.forEach((fromProjData: any) => {
    const fromProjectName = fromProjData.fromProjectName?.trim() || '-';

    (fromProjData.toProject || []).forEach((toProjData: any) => {
      const toProjectName = toProjData.toProjectName?.trim() || '-';

      (toProjData.transfers || []).forEach((transfer: any) => {
        const transferNo   = transfer.transferNo?.trim()                         || '-';
        const transferDate = fmtDate(transfer.entryDate                          || '');
        const remarks      = (transfer.remarks   || transfer.Remarks   || '').trim();
        const preparedBy   = (transfer.createdBy || transfer.employeeName || '').trim();

        (transfer.materials || []).forEach((mat: any) => {
          const qty = Number(mat.qty) || 0;
          grandQty += qty;

          const row = ws.addRow([
            sno++,
            fromProjectName,
            toProjectName,
            transferNo,
            transferDate,
            mat.materialName?.trim()                        || '-',
            (mat.scaleName   || mat.ScaleName || '').trim() || '',
            qty,
            remarks,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if (col === 8) {
              cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
              cell.numFmt    = '#,##0.00';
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
  const totalRow = ws.addRow(['GRAND TOTAL', '', '', '', '', '', '', grandQty, '', '']);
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
    { width: 22 },  // From Project
    { width: 22 },  // To Project
    { width: 16 },  // Transfer No
    { width: 14 },  // Transfer Date
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Qty
    { width: 32 },  // Remarks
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
  a.download = 'Transfer_Between_Projects_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
