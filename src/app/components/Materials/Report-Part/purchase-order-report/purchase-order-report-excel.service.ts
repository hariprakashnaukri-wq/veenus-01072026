import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PurchaseOrderExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

// keep for component import compatibility
export interface PurchaseOrderSummary {}

const TOTAL_COLS = 14; // S.No | Project | Supplier | PO No | PO Date | Material | Unit | Qty | Rate | Amount | Tax % | Tax Amount | Net Amount | Prepared By

export async function generatePurchaseOrderExcel(
  result: any,
  filters: PurchaseOrderExcelFilters,
  _summary: PurchaseOrderSummary = {},
): Promise<void> {
  const reportData: any[] = result?.projects ?? [];
  const overallNetAmount  = Number(result?.overallNetAmount ?? 0);

  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Purchase Order', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Purchase Order Report']);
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
    `Supplier: ${filters.supplierName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 7, 2, 8);
  ws.mergeCells(2, 9, 2, 14);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Supplier', 'PO No', 'PO Date', 'Material', 'Unit', 'Qty', 'Rate', 'Amount', 'Tax %', 'Tax Amount', 'Net Amount', 'Prepared By',
  ]);
  const numericCols = [8, 9, 10, 11, 12, 13];
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: numericCols.includes(col) ? 'right' : [1, 4, 5, 7].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno            = 1;
  let grandQty       = 0;
  let grandAmount    = 0;
  let grandTaxAmount = 0;
  let grandNetAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierLabel = supplierData.supplierName?.trim() || '-';

      (supplierData.transfers || []).forEach((transfer: any) => {
        const purOrdNo   = transfer.purOrdNo?.trim()       || '-';
        const poDate     = fmtDate(transfer.purchaseOrdDate || '');
        const preparedBy = transfer.createdBy?.trim()      || '';

        (transfer.materials || []).forEach((mat: any) => {
          const qty       = Number(mat.qty)       || 0;
          const rate      = Number(mat.rate)      || 0;
          const amount    = qty * rate;
          const taxPer    = Number(mat.taxPer)    || 0;
          const taxAmount = Number(mat.taxAmount) || 0;
          const netAmount = Number(mat.netAmount) || 0;

          grandQty       += qty;
          grandAmount    += amount;
          grandTaxAmount += taxAmount;
          grandNetAmount += netAmount;

          const row = ws.addRow([
            sno++,
            projectName,
            supplierLabel,
            purOrdNo,
            poDate,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            qty,
            rate,
            amount,
            taxPer,
            taxAmount,
            netAmount,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if (numericCols.includes(col)) {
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
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '', '',
    grandQty, '', grandAmount, '', grandTaxAmount, overallNetAmount || grandNetAmount, '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if ([8, 10, 12, 13].includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 25 },  // Supplier
    { width: 16 },  // PO No
    { width: 12 },  // PO Date
    { width: 36 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Qty
    { width: 12 },  // Rate
    { width: 16 },  // Amount
    { width: 8  },  // Tax %
    { width: 16 },  // Tax Amount
    { width: 16 },  // Net Amount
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
  a.download = 'Purchase_Order_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
