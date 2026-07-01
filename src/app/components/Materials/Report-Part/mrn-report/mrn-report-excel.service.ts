import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

interface ReportFilters {
  fromDate:          string;
  toDate:            string;
  projectName?:      string;
  siteName?:         string;
  materialHeadName?: string;
  materialSubHead?:  string;
  materialName?:     string;
}

const TOTAL_COLS = 10; // S.No | Project | Req Ord No | Req Ord Date | Material | Unit | Req Qty | Remarks | Status | Prepared By

export async function generateMrnExcelData(
  reportData: any[],
  filters: ReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Material Request', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Material Request Detailed Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${filters.fromDate} — ${filters.toDate}`,
    '',
    `Project: ${filters.projectName || 'All'}`,
    '',
    `Site: ${filters.siteName || 'All'}`,
    `Material Head: ${filters.materialHeadName || 'All'}`,
    `Material: ${filters.materialName || 'All'}`,
    '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 7, 2, 10);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Req Ord No', 'Req Ord Date', 'Material', 'Unit', 'Req Qty', 'Remarks', 'Status', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: col === 7 ? 'right' : [1, 3, 4, 6, 9].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno      = 1;
  let grandQty = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.requestTypes || []).forEach((req: any) => {
      const reqOrdNo   = req.reqOrdNo?.trim()   || '-';
      const reqOrdDate = fmtDate(req.reqOrdDate || '');
      const preparedBy = req.createdBy?.trim()  || '';

      (req.materials || []).forEach((mat: any) => {
        const qty = Number(mat.reqQty) || 0;
        grandQty += qty;

        const row = ws.addRow([
          sno++,
          projectName,
          reqOrdNo,
          reqOrdDate,
          mat.materialName?.trim() || '-',
          mat.scaleName?.trim()    || '',
          qty,
          mat.remarks?.trim()      || '',
          mat.approveType?.trim()  || '',
          preparedBy,
        ]);
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          applyDataCellStyle(cell);
          if (col === 7) {
            cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
            cell.numFmt    = '#,##0.00';
          } else if ([1, 3, 4, 6, 9].includes(col)) {
            cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
          }
        });
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow(['GRAND TOTAL', '', '', '', '', '', grandQty, '', '', '']);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 6);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 7) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 16 },  // Req Ord No
    { width: 14 },  // Req Ord Date
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Req Qty
    { width: 30 },  // Remarks
    { width: 16 },  // Status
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
  a.download = 'Material_Request_Detailed_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
