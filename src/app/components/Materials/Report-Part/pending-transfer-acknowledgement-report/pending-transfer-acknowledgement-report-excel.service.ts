import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PendingTransferAckExcelFilters {
  fromDate: string;
  toDate: string;
  fromProjectName?: string;
  toProjectName?: string;
  siteName?: string;
  materialName?: string;
}

const TOTAL_COLS = 11; // S.No | From Project | From Site | Transfer No | Transfer Date | To Project | Material | Unit | Transfer Qty | Balance Qty | Prepared By

export async function generatePendingTransferAckExcel(
  reportData: any[],
  filters: PendingTransferAckExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Transfer Acknowledgement', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Pending Transfer Acknowledgement Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    '', '',
    `From Project: ${filters.fromProjectName || 'All'}`,
    '',
    `Site: ${filters.siteName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 3);
  ws.mergeCells(2, 4, 2, 5);
  ws.mergeCells(2, 6, 2, 7);
  ws.mergeCells(2, 8, 2, 11);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'From Project', 'From Site', 'Transfer No', 'Transfer Date', 'To Project', 'Material', 'Unit', 'Transfer Qty', 'Balance Qty', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [9, 10].includes(col) ? 'right' : [1, 5, 8].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno         = 1;
  let grandAckQty = 0;
  let grandBalQty = 0;

  reportData.forEach((proj: any) => {
    const fromProjectName = proj.fromProject?.trim() || '-';

    (proj.siteName || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.transfers || []).forEach((transfer: any) => {
        const transferNo   = transfer.transferNo?.trim()  || '-';
        const transferDate = fmtDate(transfer.entryDate   || '');
        const toProject    = transfer.toProject?.trim()   || '-';
        const preparedBy   = transfer.createdBy?.trim()   || '';

        (transfer.materials || []).forEach((mat: any) => {
          const ackQty = Number(mat.ackQty) || 0;
          const balQty = Number(mat.balQty) || 0;

          grandAckQty += ackQty;
          grandBalQty += balQty;

          const row = ws.addRow([
            sno++,
            fromProjectName,
            siteName,
            transferNo,
            transferDate,
            toProject,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            ackQty,
            balQty,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if ([9, 10].includes(col)) {
              cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
              cell.numFmt    = '#,##0.00';
            } else if ([1, 5, 8].includes(col)) {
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
    'GRAND TOTAL', '', '', '', '', '', '', '', grandAckQty, grandBalQty, '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 8);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if ([9, 10].includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // From Project
    { width: 22 },  // From Site
    { width: 16 },  // Transfer No
    { width: 14 },  // Transfer Date
    { width: 22 },  // To Project
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 14 },  // Transfer Qty
    { width: 14 },  // Balance Qty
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
  a.download = 'Pending_Transfer_Acknowledgement_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
