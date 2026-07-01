import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PurchaseBillExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
  billTypeName?: string;
}

const TOTAL_COLS = 17; // S.No | Project | Supplier | Material | Inv No | Inv Date | PO/Req Number | Scale | Qty | Rate | Amount | Tax % | Tax Amount | Net Amount | Net Bill Amt | Bill Type | Prepared By

export async function generatePurchaseBillExcel(
  reportData: any[],
  filters: PurchaseBillExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Purchase Bill Report', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Purchase Bill Report']);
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
    `Supplier: ${filters.supplierName || 'All'}`,
    '',
    `Bill Type: ${filters.billTypeName || 'All'}`,
    '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 3);
  ws.mergeCells(2, 4, 2, 5);
  ws.mergeCells(2, 6, 2, 7);
  ws.mergeCells(2, 8, 2, 9);
  ws.mergeCells(2, 10, 2, 11);
  ws.mergeCells(2, 12, 2, 17);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Supplier', 'Material', 'Inv No', 'Inv Date', 'PO / Req Number',
    'Scale', 'Qty', 'Rate', 'Amount', 'Tax %',
    'Tax Amount', 'Net Amount', 'Net Bill Amt', 'Bill Type', 'Prepared By',
  ]);
  const numericCols = [9, 10, 11, 12, 13, 14, 15];
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: numericCols.includes(col) ? 'right' : [1, 5, 6, 8].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno              = 1;
  let grandQty         = 0;
  let grandAmount      = 0;
  let grandTaxAmount   = 0;
  let grandNetAmount   = 0;
  let grandTotalAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierLabel = supplierData.supplierName?.trim() || '-';
      const preparedBy    = supplierData.createdBy?.trim()    || '';

      (supplierData.transfers || []).forEach((transfer: any) => {
        const qty         = Number(transfer.qty)         || 0;
        const rate        = Number(transfer.rate)        || 0;
        const amount      = Number(transfer.amount)      || 0;
        const taxPer      = Number(transfer.taxPer)      || 0;
        const taxAmount   = Number(transfer.taxAmount)   || 0;
        const netAmount   = Number(transfer.netAmount)   || 0;
        const totalAmount = Number(transfer.totalAmount) || 0;

        grandQty         += qty;
        grandAmount      += amount;
        grandTaxAmount   += taxAmount;
        grandNetAmount   += netAmount;
        grandTotalAmount += totalAmount;

        const row = ws.addRow([
          sno++,
          projectName,
          supplierLabel,
          transfer.materialName?.trim()                   || '-',
          transfer.invoiceNo?.trim()                      || '-',
          fmtDate(transfer.billDate                       || ''),
          transfer.purOrdNo?.trim()                       || '-',
          transfer.scaleName?.trim()                      || '',
          qty,
          rate,
          amount,
          taxPer,
          taxAmount,
          netAmount,
          totalAmount,
          transfer.pobillTypeName?.trim()                 || '-',
          preparedBy,
        ]);
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          applyDataCellStyle(cell);
          if (numericCols.includes(col)) {
            cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
            cell.numFmt    = '#,##0.00';
          } else if ([1, 5, 6, 8].includes(col)) {
            cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
          }
        });
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '', '', '',
    grandQty, '', grandAmount, '', grandTaxAmount, grandNetAmount, grandTotalAmount, '', '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 8);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (numericCols.includes(col)) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 25 },  // Supplier
    { width: 32 },  // Material
    { width: 14 },  // Inv No
    { width: 12 },  // Inv Date
    { width: 22 },  // PO / Req Number
    { width: 10 },  // Scale
    { width: 12 },  // Qty
    { width: 12 },  // Rate
    { width: 14 },  // Amount
    { width: 8  },  // Tax %
    { width: 14 },  // Tax Amount
    { width: 14 },  // Net Amount
    { width: 14 },  // Net Bill Amt
    { width: 16 },  // Bill Type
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
  a.download = 'Purchase_Bill_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
