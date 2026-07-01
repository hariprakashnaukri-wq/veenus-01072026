import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
} from '../../../../services/form/excel-report-utils';

export interface MaterialRateListExcelFilters {
  materialHeadName?: string;
  materialName?: string;
}

const TOTAL_COLS = 9; // S.No | Last Billed Date | Material Name | Scale | Rate | S-GST % | C-GST % | Net Rate | Prepared By

export async function generateMaterialRateListExcel(
  reportData: any[],
  filters: MaterialRateListExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Material Rate List', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Material Rate List Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Material Head: ${filters.materialHeadName || 'All'}`,
    '', '', '', '',
    `Material: ${filters.materialName || 'All'}`,
    '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 5);
  ws.mergeCells(2, 6, 2, 9);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Last Billed Date', 'Material Name', 'Scale',
    'Rate', 'S-GST %', 'C-GST %', 'Net Rate', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [5, 6, 7, 8].includes(col) ? 'right' : [1, 2, 4].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno = 1;

  reportData.forEach((item: any) => {
    const row = ws.addRow([
      sno++,
      item.BillDate      || '',
      (item.MaterialName || '').trim(),
      (item.ScaleName    || '').trim(),
      Number(item.Rate    ?? 0),
      Number(item.SGSTPer ?? 0),
      Number(item.CGSTPer ?? 0),
      Number(item.Netrate ?? 0),
      (item.CreatedBy    || '').trim(),
    ]);

    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if ([5, 6, 7, 8].includes(col)) {
        cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
        cell.numFmt    = '#,##0.00';
      } else if ([1, 2, 4].includes(col)) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 18 },  // Last Billed Date
    { width: 40 },  // Material Name
    { width: 14 },  // Scale
    { width: 14 },  // Rate
    { width: 12 },  // S-GST %
    { width: 12 },  // C-GST %
    { width: 14 },  // Net Rate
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
  a.download = 'Material_Rate_List_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
