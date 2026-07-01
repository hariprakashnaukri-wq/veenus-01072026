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
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

const TOTAL_COLS = 15; // S.No | Site | Supplier | PO No | PO Date | Material | Unit | PO Qty | PO Amt | IN Qty | Bill Qty | Bill Amt | Bal Qty | Bal Amt | Prepared By

export async function generatePendingBillDetailsExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Pending Bill Details', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Pending Bill Details Report']);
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
    `Material Head: ${filters.materialHeadName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 7, 2, 8);
  ws.mergeCells(2, 9, 2, 10);
  ws.mergeCells(2, 11, 2, 15);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Site', 'Supplier', 'PO No', 'PO Date', 'Material', 'Unit',
    'PO Qty', 'PO Amt', 'IN Qty', 'Bill Qty', 'Bill Amt', 'Bal Qty', 'Bal Amt', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [8, 9, 10, 11, 12, 13, 14].includes(col) ? 'right' : [1, 4, 5, 7].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno          = 1;
  let grandPoQty   = 0;
  let grandPoAmt   = 0;
  let grandInQty   = 0;
  let grandBillQty = 0;
  let grandBillAmt = 0;
  let grandBalQty  = 0;
  let grandBalAmt  = 0;

  reportData.forEach((siteData: any) => {
    const siteName = siteData.siteName?.trim() || '-';

    (siteData.supplierName || []).forEach((supplierData: any) => {
      const supplierName = supplierData.supplierName?.trim() || '-';

      (supplierData.transfers || []).forEach((transfer: any) => {
        const poNo       = transfer.purchaseOrdNo?.trim()   || '-';
        const poDate     = fmtDate(transfer.purchaseOrdDate || '');
        const preparedBy = transfer.createdBy?.trim()       || '';

        (transfer.materials || []).forEach((mat: any) => {
          const poQty   = Number(mat.qty)     || 0;
          const poAmt   = Number(mat.rate)    || 0;
          const inQty   = Number(mat.inqty)   || 0;
          const billQty = Number(mat.billQty) || 0;
          const billAmt = Number(mat.billAmt) || 0;
          const balQty  = mat.balQty != null ? Number(mat.balQty) : null;
          const balAmt  = mat.balAmt != null ? Number(mat.balAmt) : null;

          grandPoQty   += poQty;
          grandPoAmt   += poAmt;
          grandInQty   += inQty;
          grandBillQty += billQty;
          grandBillAmt += billAmt;
          if (balQty !== null) grandBalQty += balQty;
          if (balAmt !== null) grandBalAmt += balAmt;

          const row = ws.addRow([
            sno++,
            siteName,
            supplierName,
            poNo,
            poDate,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            poQty,
            poAmt,
            inQty,
            billQty,
            billAmt,
            balQty ?? '',
            balAmt ?? '',
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if ([8, 9, 10, 11, 12, 13, 14].includes(col)) {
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
    'GRAND TOTAL', '', '', '', '', '', '', grandPoQty, grandPoAmt, grandInQty, grandBillQty, grandBillAmt, grandBalQty, grandBalAmt, '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if ([8, 9, 10, 11, 12, 13, 14].includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Site
    { width: 25 },  // Supplier
    { width: 16 },  // PO No
    { width: 12 },  // PO Date
    { width: 32 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // PO Qty
    { width: 14 },  // PO Amt
    { width: 12 },  // IN Qty
    { width: 12 },  // Bill Qty
    { width: 14 },  // Bill Amt
    { width: 12 },  // Bal Qty
    { width: 14 },  // Bal Amt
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
  a.download = 'Pending_Bill_Details_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
