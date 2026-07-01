import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PendingTransferExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialName?: string;
}

const TOTAL_COLS = 12; // S.No | Project | Site | Approval No | Approve Date | Material | From Project | Unit | Approved Qty | TFR Qty | Bal Qty | Prepared By

export async function generatePendingTransferExcel(
  reportData: any[],
  filters: PendingTransferExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Pending Transfer Details', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Pending Transfer Details Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    '', '',
    `Project: ${filters.projectName || 'All'}`,
    '',
    `Site: ${filters.siteName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 3);
  ws.mergeCells(2, 4, 2, 5);
  ws.mergeCells(2, 6, 2, 7);
  ws.mergeCells(2, 8, 2, 12);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Approval No', 'Approve Date', 'Material', 'From Project', 'Unit', 'Approved Qty', 'TFR Qty', 'Bal Qty', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [9, 10, 11].includes(col) ? 'right' : [1, 4, 5, 8].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno         = 1;
  let grandAppQty = 0;
  let grandTfrQty = 0;
  let grandBalQty = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.siteName || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.transfers || []).forEach((transfer: any) => {
        const reqOrdNo    = transfer.reqOrdNo?.trim()    || '-';
        const approveDate = transfer.approveDate?.trim() || '';
        const preparedBy  = transfer.createdBy?.trim()   || '';

        (transfer.materials || []).forEach((mat: any) => {
          const appQty = Number(mat.appQty) || 0;
          const tfrQty = Number(mat.poQty)  || 0;
          const balQty = Number(mat.balQty) || 0;

          grandAppQty += appQty;
          grandTfrQty += tfrQty;
          grandBalQty += balQty;

          const row = ws.addRow([
            sno++,
            projectName,
            siteName,
            reqOrdNo,
            approveDate,
            mat.materialName?.trim()    || '-',
            mat.fromProjectName?.trim() || '-',
            mat.scaleName?.trim()       || '',
            appQty,
            tfrQty,
            balQty,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if ([9, 10, 11].includes(col)) {
              cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
              cell.numFmt    = '#,##0.00';
            } else if ([1, 4, 5, 8].includes(col)) {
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
    'GRAND TOTAL', '', '', '', '', '', '', '', grandAppQty, grandTfrQty, grandBalQty, '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 8);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if ([9, 10, 11].includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 16 },  // Approval No
    { width: 14 },  // Approve Date
    { width: 36 },  // Material
    { width: 22 },  // From Project
    { width: 10 },  // Unit
    { width: 14 },  // Approved Qty
    { width: 14 },  // TFR Qty
    { width: 14 },  // Bal Qty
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
  a.download = 'Pending_Transfer_Details_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
