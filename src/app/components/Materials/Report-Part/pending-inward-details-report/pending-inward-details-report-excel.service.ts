import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PendingInwardExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialName?: string;
}

const TOTAL_COLS = 13; // S.No | Project | Site | Supplier | PO No | PO Date | Material | Unit | PO Qty | Inward Qty | Bal Qty | Delay Days | Prepared By

export async function generatePendingInwardExcel(
  reportData: any[],
  filters: PendingInwardExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Pending Inward Details', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Pending Inward Details Report']);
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
    '', '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 3);
  ws.mergeCells(2, 4, 2, 5);
  ws.mergeCells(2, 6, 2, 7);
  ws.mergeCells(2, 8, 2, 13);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Supplier', 'PO No', 'PO Date', 'Material', 'Unit', 'PO Qty', 'Inward Qty', 'Bal Qty', 'Delay Days', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    const numericCols = [9, 10, 11, 12];
    cell.alignment = {
      horizontal: numericCols.includes(col) ? 'right' : [1, 5, 6, 8].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno            = 1;
  let grandPoQty     = 0;
  let grandInwardQty = 0;
  let grandBalQty    = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.site || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.supplier || []).forEach((supplierData: any) => {
        const supplierName = supplierData.supplierName?.trim() || '-';

        (supplierData.transfers || []).forEach((transfer: any) => {
          const poNo       = transfer.pono?.trim()              || '-';
          const poDate     = fmtDate(transfer.purchaseOrdDate   || '');
          const preparedBy = transfer.createdBy?.trim()         || '';

          (transfer.materials || []).forEach((mat: any) => {
            const poQty     = Number(mat.qty)       || 0;
            const inwardQty = Number(mat.grnQty)    || 0;
            const balQty    = Number(mat.balQty)    || 0;
            const delayDays = Number(mat.delayDays) || 0;

            grandPoQty     += poQty;
            grandInwardQty += inwardQty;
            grandBalQty    += balQty;

            const row = ws.addRow([
              sno++,
              projectName,
              siteName,
              supplierName,
              poNo,
              poDate,
              mat.materialName?.trim() || '-',
              mat.scaleName?.trim()    || '',
              poQty,
              inwardQty,
              balQty,
              delayDays,
              preparedBy,
            ]);
            row.eachCell({ includeEmpty: true }, (cell, col) => {
              applyDataCellStyle(cell);
              if (col >= 9 && col <= 12) {
                cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
                cell.numFmt    = col === 12 ? '#,##0' : '#,##0.00';
              } else if ([1, 5, 6, 8].includes(col)) {
                cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
              } else {
                cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
              }
            });
          });
        });
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '', '', '', grandPoQty, grandInwardQty, grandBalQty, '', '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 8);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 9 || col === 10 || col === 11) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 25 },  // Supplier
    { width: 16 },  // PO No
    { width: 12 },  // PO Date
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 14 },  // PO Qty
    { width: 14 },  // Inward Qty
    { width: 14 },  // Bal Qty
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
  a.download = 'Pending_Inward_Details_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
