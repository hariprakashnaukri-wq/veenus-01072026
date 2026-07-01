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
  materialHeadName?: string;
  materialSubHead?: string;
}

const TOTAL_COLS = 12; // S.No | Project | Site | Stock No | Date | Material | Unit | Stock Qty | Rate | Amount | Remarks | Prepared By

export async function generateOpeningStockExcel(
  reportResult: any,
  filters: ExcelReportFilters,
): Promise<void> {

  const reportData: any[] = Array.isArray(reportResult)
    ? reportResult
    : (reportResult?.projects ?? []);

  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Opening Stock', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Opening Stock Details']);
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
    `Material Head: ${filters.materialHeadName || 'All'}`,
    `Sub Head: ${filters.materialSubHead || 'All'}`,
    '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 3);
  ws.mergeCells(2, 4, 2, 5);
  ws.mergeCells(2, 9, 2, 12);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Stock No', 'Date', 'Material', 'Unit', 'Stock Qty', 'Rate', 'Amount', 'Remarks', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: col >= 8 && col <= 10 ? 'right' : [1, 4, 5, 7].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno         = 1;
  let grandQty    = 0;
  let grandAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.sites || []).forEach((site: any) => {
      const siteName = site.siteName?.trim() || '-';

      (site.openStocks || []).forEach((stock: any) => {
        const stockNo   = stock.opStockNo?.trim()  || '-';
        const stockDate = fmtDate(stock.entryDt    || '');
        const remarks   = stock.remarks?.trim()    || '';
        const prepBy    = stock.createdBy?.trim()  || '';

        (stock.materials || []).forEach((mat: any) => {
          const qty    = Number(mat.opStockQty) || 0;
          const rate   = Number(mat.rate)       || 0;
          const amount = Number(mat.amount)     || 0;
          grandQty    += qty;
          grandAmount += amount;

          const row = ws.addRow([
            sno++,
            projectName,
            siteName,
            stockNo,
            stockDate,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            qty,
            rate,
            amount,
            remarks,
            prepBy,
          ]);

          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if (col >= 8 && col <= 10) {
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
    grandQty,
    '',
    grandAmount,
    '', '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);

  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
    if (col === 8 || col === 10) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 16 },  // Stock No
    { width: 12 },  // Date
    { width: 40 },  // Material
    { width: 10 },  // Unit
    { width: 14 },  // Stock Qty
    { width: 12 },  // Rate
    { width: 16 },  // Amount
    { width: 30 },  // Remarks
    { width: 20 },  // Prepared By
  ];

  // ── Freeze header rows ────────────────────────────────────────────────────
  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];

  // ── Download ──────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob   = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = 'Opening_Stock_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
