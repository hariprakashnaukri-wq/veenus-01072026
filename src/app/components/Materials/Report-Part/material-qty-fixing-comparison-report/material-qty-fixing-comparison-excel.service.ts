import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
} from '../../../../services/form/excel-report-utils';

export interface Filters {
  projectName?: string;
}

const TOTAL_COLS = 11; // S.No | Descriptions | UOM | Qty Fixing | Req Qty | PO Qty | Qty++ | Qty-- | Inw Qty | Bal Qty | Prepared By

export async function generateMaterialQtyFixingComparisonExcel(
  reportData: any[],
  filters: Filters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Qty Fixing Comparison', {
    properties: { defaultColWidth: 14, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Material Qty Fixing Comparison']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Project: ${filters.projectName || 'All'}`,
    ...Array(TOTAL_COLS - 1).fill(''),
  ]);
  ws.mergeCells(2, 1, 2, TOTAL_COLS);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Descriptions', 'UOM',
    'Qty Fixing', 'Req Qty', 'PO Qty',
    'Qty ++', 'Qty --', 'Inw Qty', 'Bal Qty',
    'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: col >= 4 && col <= 10 ? 'right' : col === 1 ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno          = 1;
  let grandQtyFix  = 0;
  let grandReqQty  = 0;
  let grandPoQty   = 0;
  let grandAddQty  = 0;
  let grandLessQty = 0;
  let grandInwQty  = 0;
  let grandBalQty  = 0;

  reportData.forEach((item: any) => {
    const qtyFixing = Number(item.QtyFixing || 0);
    const reqQty    = Number(item.ReqQty    || 0);
    const poQty     = Number(item.POQty     || 0);
    const addQty    = Number(item.addQty    || 0);
    const lessQty   = Number(item.lessQty   || 0);
    const inwQty    = Number(item.InwQty    || 0);
    const balQty    = Number(item.BalQty    || 0);

    grandQtyFix  += qtyFixing;
    grandReqQty  += reqQty;
    grandPoQty   += poQty;
    grandAddQty  += addQty;
    grandLessQty += lessQty;
    grandInwQty  += inwQty;
    grandBalQty  += balQty;

    const row = ws.addRow([
      sno++,
      item.MaterialName || '',
      item.ScaleName    || '',
      qtyFixing,
      reqQty,
      poQty,
      addQty,
      lessQty,
      inwQty,
      balQty,
      item.CreatedBy    || '',
    ]);

    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if (col >= 4 && col <= 10) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt    = '#,##0.00';
      } else if (col === 1) {
        cell.alignment = { horizontal: 'center', vertical: 'top' };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '',
    grandQtyFix, grandReqQty, grandPoQty,
    grandAddQty, grandLessQty, grandInwQty, grandBalQty,
    '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 3);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col >= 4 && col <= 10) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 6  },  // S.No
    { width: 40 },  // Descriptions
    { width: 10 },  // UOM
    { width: 14 },  // Qty Fixing
    { width: 14 },  // Req Qty
    { width: 14 },  // PO Qty
    { width: 12 },  // Qty ++
    { width: 12 },  // Qty --
    { width: 14 },  // Inw Qty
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
  a.download = 'Material_Qty_Fixing_Comparison.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
