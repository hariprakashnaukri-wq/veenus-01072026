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
  subContractorName?: string;
  usageType?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

const TOTAL_COLS = 10; // S.No | Project | Site | Expense No | Date | Sub Contractor | Material | Unit | Qty | Remarks | Prepared By

export async function generateExpenseReportExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Expense Report', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Expense Report']);
  ws.mergeCells(1, 1, 1, TOTAL_COLS + 1);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;

  // ── Filter row ────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    '',
    `Project: ${filters.projectName || 'All'}`,
    `Site: ${filters.siteName || 'All'}`,
    `Sub Contractor: ${filters.subContractorName || 'All'}`,
    `Usage Type: ${filters.usageType || 'All'}`,
    `Material: ${filters.materialName || 'All'}`,
  ]);
  ws.mergeCells(2, 1, 2, 2);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Expense No', 'Date', 'Sub Contractor',
    'Material', 'Unit', 'Qty', 'Remarks', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: col === 9 ? 'right' : col === 1 ? 'center' : 'left',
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

    (proj.site || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.expense || []).forEach((exp: any) => {
        const expenseNo     = exp.expenseNo?.trim()         || '-';
        const entryDate     = fmtDate(exp.entryDt           || '');
        const preparedBy    = exp.createdBy?.trim()         || '';
        const subContractor = exp.subcontractorName?.trim() || '';

        (exp.materials || []).forEach((mat: any) => {
          const qty     = Number(mat.qty) || 0;
          const remarks = mat.remarks?.trim() || '';
          grandQty += qty;

          const row = ws.addRow([
            sno++,
            projectName,
            siteName,
            expenseNo,
            entryDate,
            subContractor,
            mat.materialName?.trim() || '-',
            mat.scaleName?.trim()    || '',
            qty,
            remarks,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if (col === 9) {
              cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
              cell.numFmt    = '#,##0.00';
            } else if (col === 1) {
              cell.alignment = { horizontal: 'center', vertical: 'top' };
            } else {
              cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            }
          });
        });
      });
    });
  });

  // ── Grand total row ───────────────────────────────────────────────────────
  const totalRow = ws.addRow(['GRAND TOTAL', '', '', '', '', '', '', '', grandQty, '', '']);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 8);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 9) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 22 },  // Site
    { width: 16 },  // Expense No
    { width: 12 },  // Date
    { width: 25 },  // Sub Contractor
    { width: 38 },  // Material
    { width: 10 },  // Unit
    { width: 12 },  // Qty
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
  a.download = 'Expense_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
