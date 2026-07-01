import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface WorkOrderExcelFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  subContractorName?: string;
  preparedByName?: string;
}

const LAST_COL = 'H';
const COL_COUNT = 8;

export async function generateWorkOrderExcel(
  reportData: any[],
  filters: WorkOrderExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Work Order Report', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['Work Order Report']);
  ws.mergeCells(`A1:${LAST_COL}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filter Row 1: Period, Project, Site ───────────────────────────────────
  const filterRow1 = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '',
    `Project: ${filters.projectName || 'All'}`,
    '', '',
    `Site: ${filters.siteName || 'All'}`,
    '',
  ]);
  ws.mergeCells('A2:C2');
  ws.mergeCells('D2:F2');
  ws.mergeCells('G2:H2');
  filterRow1.eachCell(applyFilterCellStyle);
  filterRow1.height = 18;

  // ── Filter Row 2: Sub-Contractor, Prepared By ────────────────────────────
  const filterRow2 = ws.addRow([
    `Sub-Contractor: ${filters.subContractorName || 'All'}`,
    '', '', '',
    `Prepared By: ${filters.preparedByName || 'All'}`,
    '', '', '',
  ]);
  ws.mergeCells('A3:D3');
  ws.mergeCells('E3:H3');
  filterRow2.eachCell(applyFilterCellStyle);
  filterRow2.height = 18;

  // ── Headers ───────────────────────────────────────────────────────────────
  const headers = [
    'S.No', 'BOQ Code', 'Sub Item', 'Description of Work',
    'Qty', 'Unit', 'Rate', 'Amount',
  ];
  const headerRow = ws.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // ── Helpers ───────────────────────────────────────────────────────────────
  let sno = 1;
  let grandQty = 0;
  let grandAmount = 0;

  const colLetter = (n: number) => String.fromCharCode(64 + n);

  const applyGroupBg = (cell: ExcelJS.Cell, bg: string) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFB0C4DE' } },
      bottom: { style: 'thin', color: { argb: 'FFB0C4DE' } },
    };
  };

  /**
   * startColNum  — 1-based column where the label cell starts (default: 1 = A)
   * rightStartCol — 1-based column where the right-value section starts;
   *                 if provided, label merges startColNum..(rightStartCol-1)
   *                 and right value merges rightStartCol..COL_COUNT
   *                 defaults to COL_COUNT (single right cell = H)
   */
  const addGroupRow = (
    label: string,
    level: 1 | 2 | 3 | 4,
    rightNumValue?: number,
    rightStrValue?: string,
    startColNum = 1,
    rightStartCol = COL_COUNT,
  ) => {
    const emptyArr = Array(COL_COUNT).fill('');
    emptyArr[startColNum - 1] = label;
    const row = ws.addRow(emptyArr);

    const bgColors: Record<number, string> = {
      1: 'FFDBEAFE',
      2: 'FFE8F4FE',
      3: 'FFF0F7FF',
      4: 'FFF1F5F9',
    };
    const fontSizes: Record<number, number> = { 1: 11, 2: 10.5, 3: 10, 4: 9.5 };
    const bg = bgColors[level];

    const hasRight = rightNumValue !== undefined || rightStrValue !== undefined;
    const labelEndCol = hasRight ? rightStartCol - 1 : COL_COUNT;

    // Merge label cells
    if (startColNum < labelEndCol) {
      ws.mergeCells(`${colLetter(startColNum)}${row.number}:${colLetter(labelEndCol)}${row.number}`);
    }

    // Style empty leading cells (before startColNum)
    for (let c = 1; c < startColNum; c++) {
      applyGroupBg(row.getCell(c), bg);
    }

    const cell = row.getCell(startColNum);
    cell.font = { bold: true, size: fontSizes[level], color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFB0C4DE' } },
      bottom: { style: 'thin', color: { argb: 'FFB0C4DE' } },
    };
    row.height = level === 1 ? 22 : level === 2 ? 20 : 18;

    if (hasRight) {
      // Merge right section if it spans more than one column
      if (rightStartCol < COL_COUNT) {
        ws.mergeCells(`${colLetter(rightStartCol)}${row.number}:${LAST_COL}${row.number}`);
      }
      const rightCell = row.getCell(rightStartCol);
      rightCell.value = rightNumValue !== undefined ? rightNumValue : rightStrValue!;
      if (rightNumValue !== undefined) rightCell.numFmt = '#,##0.00';
      rightCell.font = { bold: true, size: 9, color: { argb: 'FF334155' } };
      rightCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      rightCell.alignment = { horizontal: rightNumValue !== undefined ? 'right' : 'left', vertical: 'middle' };
      rightCell.border = {
        top: { style: 'thin', color: { argb: 'FFB0C4DE' } },
        bottom: { style: 'thin', color: { argb: 'FFB0C4DE' } },
      };
    }
  };

  // ── Data Rows ─────────────────────────────────────────────────────────────
  reportData.forEach((proj: any) => {
    addGroupRow(`PROJECT : ${(proj.projectName || '').trim() || '-'}`, 1);

    (proj.subcontractName || []).forEach((sub: any) => {
      addGroupRow(`Sub-Contractor : ${(sub.subcontractName || '').trim() || '-'}`, 2);

      (sub.workOrderNo || []).forEach((wo: any) => {
        const woNo = (wo.workOrderNo || '').trim() || '-';
        const entryDate = wo.entryDate || '';
        const entryType = (wo.entryTypeName || '').trim();
        const woLabel = `Work Order : ${woNo}  •  ${entryDate}`;
        addGroupRow(woLabel, 3, undefined, entryType && entryType !== '-' ? entryType : undefined, 1, 5);

        (wo.headItemName || []).forEach((head: any) => {
          const headTotal = Number(head.totalAmount) || 0;
          addGroupRow(
            `Head Item : ${(head.headItemName || '').trim() || '-'}`,
            4,
            headTotal,
            undefined,
            3,  // start from Sub Item column (C)
          );

          (head.category || []).forEach((cat: any) => {
            const qty = Number(cat.qty) || 0;
            const rate = Number(cat.rate) || 0;
            const amount = Number(cat.amount) || 0;

            grandQty += qty;
            grandAmount += amount;

            const row = ws.addRow([
              sno++,
              (cat.boqCode || '').trim(),
              (cat.subItem || '').trim(),
              (cat.level3Item || '').trim(),
              qty,
              (cat.unitName || '').trim(),
              rate,
              amount,
            ]);

            row.eachCell((cell, col) => {
              applyDataCellStyle(cell);
              if (col === 1) {
                cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
              } else if (col === 5 || col === 7 || col === 8) {
                cell.alignment = { horizontal: 'right', vertical: 'top', wrapText: true };
                cell.numFmt = '#,##0.00';
              } else if (col === 6) {
                cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
              } else {
                cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
              }
            });
          });
        });
      });
    });
  });

  // ── Grand Total ────────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'Grand Total', '', '', '', grandQty, '', '', grandAmount,
  ]);
  ws.mergeCells(`A${totalRow.number}:D${totalRow.number}`);

  totalRow.eachCell((cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col === 5 || col === 8) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt = '#,##0.00';
    }
  });
  totalRow.height = 22;

  // ── Column Widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7 },   // S.No
    { width: 16 },  // BOQ Code
    { width: 18 },  // Sub Item
    { width: 38 },  // Description of Work
    { width: 14 },  // Qty
    { width: 12 },  // Unit
    { width: 16 },  // Rate
    { width: 18 },  // Amount
  ];

  ws.views = [{ state: 'frozen', ySplit: 4 }];

  // ── Export ────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Work_Order_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
