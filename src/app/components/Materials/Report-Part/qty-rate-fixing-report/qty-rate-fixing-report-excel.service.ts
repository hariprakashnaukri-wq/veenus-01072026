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
  materialName?: string;
}

const TOTAL_COLS = 12; // S.No | Project | Site | Transfer No | Date | Fix Type | Material Name | Unit | Qty | Rate | Amount | Prepared By

export async function generateQtyRateFixingExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Qty Rate Fixing', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Qty Rate Fixing Report']);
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
    `Material: ${filters.materialName || 'All'}`,
    '', '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 7, 2, 12);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Transfer No', 'Date', 'Fix Type', 'Material Name', 'Unit', 'Qty', 'Rate', 'Amount', 'Prepared By',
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
  let grandQty    = 0;
  let grandAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.site || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.transfers || []).forEach((transfer: any) => {
        const transferNo = transfer.transferNo?.trim() || '-';
        const entryDate  = fmtDate(transfer.entryDate  || '');
        const fixType    = transfer.fixType?.trim()    || '';
        const preparedBy = transfer.createdBy?.trim()  || '';

        (transfer.materials || []).forEach((mat: any) => {
          const qty    = Number(mat.qty)    || 0;
          const rate   = Number(mat.rate)   || 0;
          const amount = Number(mat.amount) || 0;
          grandQty    += qty;
          grandAmount += amount;

          const row = ws.addRow([
            sno++,
            projectName,
            siteName,
            transferNo,
            entryDate,
            fixType,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            qty,
            rate,
            amount,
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
    'GRAND TOTAL', '', '', '', '', '', '', '', grandQty, '', grandAmount, '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 8);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 9 || col === 11) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 16 },  // Transfer No
    { width: 12 },  // Date
    { width: 14 },  // Fix Type
    { width: 38 },  // Material Name
    { width: 10 },  // Unit
    { width: 14 },  // Qty
    { width: 14 },  // Rate
    { width: 18 },  // Amount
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
  a.download = 'Qty_Rate_Fixing_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
