import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface MRNExcelReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
  materialSubHead?: string;
  materialName?: string;
  approvalType?: string;
}

const TOTAL_COLS = 12; // S.No | Project | Site | Req Ord No | Req Ord Date | Material | Unit | Req Qty | App Qty | App Type | Remarks | Prepared By

export async function generateMRNApprovalExcel(
  reportData: any[],
  filters: MRNExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('MRN Approval Report', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Material Request - Approval Detailed Report']);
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
    '',
    `Material: ${filters.materialName || 'All'}`,
    `Approval Type: ${filters.approvalType || 'All'}`,
    '', '', '', '',
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 9, 2, 12);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Req Ord No', 'Req Ord Date', 'Material', 'Unit', 'Req Qty', 'App Qty', 'App Type', 'Remarks', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: (col === 8 || col === 9) ? 'right' : [1, 4, 5, 7, 10].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno         = 1;
  let grandReqQty = 0;
  let grandAppQty = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.requestTypes || []).forEach((req: any) => {
      const siteName   = req.siteName?.trim()   || '-';
      const reqOrdNo   = req.reqOrdNo?.trim()    || '-';
      const reqOrdDate = fmtDate(req.reqOrdDate  || '');
      const remarks    = req.remarks?.trim()     || '';
      const preparedBy = req.createdBy?.trim()   || '';

      (req.materials || []).forEach((mat: any) => {
        const reqQty = Number(mat.reqQty) || 0;
        const appQty = Number(mat.Qty)    || 0;
        grandReqQty += reqQty;
        grandAppQty += appQty;

        const row = ws.addRow([
          sno++,
          projectName,
          siteName,
          reqOrdNo,
          reqOrdDate,
          mat.materialName?.trim()    || '-',
          mat.scaleName?.trim()       || '',
          reqQty,
          appQty,
          mat.approveTypeName?.trim() || '',
          remarks,
          preparedBy,
        ]);
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          applyDataCellStyle(cell);
          if (col === 8 || col === 9) {
            cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
            cell.numFmt    = '#,##0.00';
          } else if ([1, 4, 5, 7, 10].includes(col)) {
            cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
          }
        });
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow(['GRAND TOTAL', '', '', '', '', '', '', grandReqQty, grandAppQty, '', '', '']);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 8 || col === 9) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 16 },  // Req Ord No
    { width: 14 },  // Req Ord Date
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Req Qty
    { width: 12 },  // App Qty
    { width: 20 },  // App Type
    { width: 32 },  // Remarks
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
  a.download = 'MRN_Approval_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
