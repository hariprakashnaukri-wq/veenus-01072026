import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
} from '../../../../services/form/excel-report-utils';

export interface BoqEstimationExcelFilters {
  projectName: string;
  siteName: string;
  boqMainHeadName?: string;
  boqHeadName?: string;
}

const fmtDec = (v: any): number => Number(v) || 0;

const TOTAL_COLS = 12;
const LAST_COL_LETTER = 'L';

export async function generateBoqEstimationExcel(
  reportData: any[],
  filters: BoqEstimationExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('BOQ Estimation', {
    properties: { defaultColWidth: 14, defaultRowHeight: 18 },
  });

  // Column widths
  ws.getColumn(1).width  = 10;  // Item Code
  ws.getColumn(2).width  = 28;  // Item Description
  ws.getColumn(3).width  = 11;  // BOQ Qty
  ws.getColumn(4).width  = 11;  // Revised Qty
  ws.getColumn(5).width  = 11;  // Net Qty
  ws.getColumn(6).width  = 8;   // Unit
  ws.getColumn(7).width  = 12;  // Rate
  ws.getColumn(8).width  = 14;  // Amount
  ws.getColumn(9).width  = 13;  // Material Rate
  ws.getColumn(10).width = 12;  // Labour Rate
  ws.getColumn(11).width = 12;  // Others Rate
  ws.getColumn(12).width = 13;  // OverHead Rate

  // ── Title ──────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['Project BOQ Estimation Report']);
  ws.mergeCells(`A1:${LAST_COL_LETTER}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filters ────────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Project: ${filters.projectName || '-'}`,
    '', '', '',
    `Site: ${filters.siteName || '-'}`,
    '', '', '',
    `BOQ Main Head: ${filters.boqMainHeadName || 'All'}`,
    '',
    `BOQ Head: ${filters.boqHeadName || 'All'}`,
    '',
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:H2');
  ws.mergeCells('I2:J2');
  ws.mergeCells('K2:L2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // ── Row 3: Main header — "Estimated Details" spans E3:H3, outer cols span rows 3-4
  const mainHeaderRow = ws.addRow([
    'Item Code', 'Item Description', 'BOQ Qty', 'Revised Qty',
    'Estimated Details', '', '', '',
    'Material Rate', 'Labour Rate', 'Others Rate', 'OverHead Rate',
  ]);
  ws.mergeCells('A3:A4');  // Item Code       — rowspan 2
  ws.mergeCells('B3:B4');  // Item Description — rowspan 2
  ws.mergeCells('C3:C4');  // BOQ Qty          — rowspan 2
  ws.mergeCells('D3:D4');  // Revised Qty      — rowspan 2
  ws.mergeCells('E3:H3');  // Estimated Details — colspan 4
  ws.mergeCells('I3:I4');  // Material Rate    — rowspan 2
  ws.mergeCells('J3:J4');  // Labour Rate      — rowspan 2
  ws.mergeCells('K3:K4');  // Others Rate      — rowspan 2
  ws.mergeCells('L3:L4');  // OverHead Rate    — rowspan 2
  mainHeaderRow.eachCell((cell) => applyHeaderCellStyle(cell));
  mainHeaderRow.height = 22;

  // ── Row 4: Sub-header — Net Qty, Unit, Rate, Amount under Estimated Details
  const subHeaderRow = ws.addRow(['', '', '', '', 'Net Qty', 'Unit', 'Rate', 'Amount', '', '', '', '']);
  subHeaderRow.eachCell((cell, colNum) => {
    if (colNum >= 5 && colNum <= 8) applyHeaderCellStyle(cell);
  });
  subHeaderRow.height = 20;

  // ── Data ──────────────────────────────────────────────────────────────────
  let rowIndex = 5;
  let grandTotal = 0;

  const addGroupRow = (label: string, level: 'main' | 'head' | 'sub'): void => {
    const row = ws.addRow([label]);
    ws.mergeCells(`A${rowIndex}:${LAST_COL_LETTER}${rowIndex}`);
    const cell = row.getCell(1);

    if (level === 'main') {
      cell.font      = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
      cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    } else if (level === 'head') {
      cell.font      = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 2 };
    } else {
      cell.font      = { bold: true, size: 9.5, color: { argb: 'FF1E3A8A' } };
      cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBFDBFE' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 3 };
    }
    row.height = 20;
    rowIndex++;
  };

  (reportData || []).forEach((mainHead: any) => {
    const mainHeadName = mainHead.mainHeadName || '-';
    if (mainHeadName !== '-') {
      addGroupRow(mainHeadName.toUpperCase(), 'main');
    }

    (mainHead.headName || []).forEach((head: any) => {
      const headLabel = [head.headSeqNo, head.headName].filter(Boolean).join('  ');
      addGroupRow(headLabel, 'head');

      (head.subName || []).forEach((sub: any) => {
        const subLabel = [sub.subSeqNo, sub.subName].filter(Boolean).join('  ');
        addGroupRow(subLabel, 'sub');

        (sub.level3Name || []).forEach((lvl3: any) => {
           const l3SeqNo  = lvl3.category?.[0]?.l3SeqNo || '-';
          const l3Name   = lvl3.level3Name || '-';
          const totalAmt = Number(lvl3.totalAmount) || 0;
          grandTotal    += totalAmt;

          (lvl3.category || []).forEach((cat: any, catIdx: number) => {
            const isEven = rowIndex % 2 === 0;
            const dataRow = ws.addRow([
              catIdx === 0 ? l3SeqNo : '',
              catIdx === 0 ? l3Name  : '',
              fmtDec(cat.l3Qty),
              fmtDec(cat.lRevisQty),
              fmtDec(cat.lNetQty),
              cat.l3ScaleName || '-',
              fmtDec(cat.l3Rate),
              fmtDec(cat.amount),
              fmtDec(cat.materialRate),
              fmtDec(cat.labourRate),
              fmtDec(cat.otherRate),
              fmtDec(cat.overHeadRate),
            ]);

            dataRow.eachCell((cell, colNum) => {
              applyDataCellStyle(cell, isEven);
              if (colNum >= 3) {
                cell.alignment = { horizontal: 'right', vertical: 'middle' };
                cell.numFmt = '#,##0.00';
              } else {
                cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
              }
              if (colNum === 6) {
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.numFmt = '@';
              }
            });
            dataRow.height = 18;
            rowIndex++;
          });

          // Sub-total row
          const subTotalRow = ws.addRow([
            '', 'Sub Total', '', '', '', '', '',
            totalAmt,
            '', '', '', '',
          ]);
          ws.mergeCells(`A${rowIndex}:G${rowIndex}`);
          subTotalRow.getCell(1).value = 'Sub Total';
          subTotalRow.getCell(1).alignment = { horizontal: 'right' };
          subTotalRow.eachCell((cell, colNum) => {
            applyTotalCellStyle(cell);
            if (colNum === 8) {
              cell.numFmt = '#,##0.00';
              cell.alignment = { horizontal: 'right' };
            }
          });
          subTotalRow.height = 18;
          rowIndex++;
        });
      });
    });
  });

  // ── Grand Total ──────────────────────────────────────────────────────────
  const gtRow = ws.addRow(['', '', '', '', '', '', 'GRAND TOTAL', grandTotal, '', '', '', '']);
  ws.mergeCells(`A${rowIndex}:G${rowIndex}`);
  gtRow.getCell(1).value = 'GRAND TOTAL';
  gtRow.eachCell((cell, colNum) => {
    cell.font      = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    cell.alignment = { horizontal: colNum === 1 ? 'right' : 'right', vertical: 'middle' };
    if (colNum === 8) {
      cell.numFmt = '#,##0.00';
    }
  });
  gtRow.height = 22;

  // ── Download ──────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob   = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href     = url;
  link.download = 'Project_BOQ_Estimation_Report.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
