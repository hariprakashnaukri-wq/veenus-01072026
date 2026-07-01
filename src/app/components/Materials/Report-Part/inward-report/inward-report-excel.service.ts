import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface InwardExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

const TOTAL_COLS = 16; // S.No | Project | Supplier | GRN No | GRN Date | Material | PO No | Inward No | DC No | DC Date | Unit | Inward Qty | Rate | Amount | Remarks | Prepared By

export async function generateInwardReportExcel(
  reportData: any[],
  filters: InwardExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws       = workbook.addWorksheet('Inward Report', {
    properties: { defaultColWidth: 15, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  ws.addRow(['Inward Report']);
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
    '', '', '', '', '',
  ]);
  ws.mergeCells(2, 1,  2, 2);
  ws.mergeCells(2, 3,  2, 4);
  ws.mergeCells(2, 5,  2, 6);
  ws.mergeCells(2, 7,  2, 8);
  ws.mergeCells(2, 9,  2, 10);
  ws.mergeCells(2, 11, 2, 16);
  filterRow.eachCell(c => applyFilterCellStyle(c));
  filterRow.height = 18;

  // ── Column headers ────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Supplier', 'GRN No', 'GRN Date', 'Material', 'PO No',
    'Inward No', 'DC No', 'DC Date', 'Unit', 'Inward Qty', 'Rate', 'Amount', 'Remarks', 'Prepared By',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = {
      horizontal: [12, 13, 14].includes(col) ? 'right' : [1, 5, 8, 9, 10, 11].includes(col) ? 'center' : 'left',
      vertical:   'middle',
      wrapText:   true,
    };
  });
  hRow.height = 22;

  // ── Data rows ─────────────────────────────────────────────────────────────
  let sno      = 1;
  let grandQty = 0;
  let grandAmt = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierName = supplierData.supplierName?.trim() || '-';
      const preparedBy   = supplierData.createdBy?.trim()    || '';

      (supplierData.transfers || []).forEach((transfer: any) => {
        const grnNo   = transfer.reqOrdNo?.trim()    || '-';
        const grnDate = fmtDate(transfer.approveDate || '');
        const remarks = String(transfer.remarks      || '');

        (transfer.materials || []).forEach((mat: any) => {
          const qty  = Number(mat.qty)    || 0;
          const rate = Number(mat.rate)   || 0;
          const amt  = Number(mat.amount) || 0;

          grandQty += qty;
          grandAmt += amt;

          const row = ws.addRow([
            sno++,
            projectName,
            supplierName,
            grnNo,
            grnDate,
            mat.materialName?.trim()  || '-',
            mat.pur_ord_No?.trim()    || '-',
            mat.manualInwNo?.trim()   || '-',
            mat.dcNo?.trim()          || '-',
            fmtDate(mat.dcDate        || ''),
            mat.scaleName?.trim()     || '-',
            qty,
            rate,
            amt,
            remarks,
            preparedBy,
          ]);
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if ([12, 13, 14].includes(col)) {
              cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
              cell.numFmt    = '#,##0.00';
            } else if ([1, 5, 8, 9, 10, 11].includes(col)) {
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
    'GRAND TOTAL', '', '', '', '', '', '', '', '', '', '', grandQty, '', grandAmt, '', '',
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 11);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 12 || col === 14) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt    = '#,##0.00';
    }
  });

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7  },  // S.No
    { width: 22 },  // Project
    { width: 25 },  // Supplier
    { width: 14 },  // GRN No
    { width: 12 },  // GRN Date
    { width: 30 },  // Material
    { width: 18 },  // PO No
    { width: 18 },  // Inward No
    { width: 12 },  // DC No
    { width: 13 },  // DC Date
    { width: 10 },  // Unit
    { width: 13 },  // Inward Qty
    { width: 13 },  // Rate
    { width: 14 },  // Amount
    { width: 24 },  // Remarks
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
  a.download = 'Inward_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
