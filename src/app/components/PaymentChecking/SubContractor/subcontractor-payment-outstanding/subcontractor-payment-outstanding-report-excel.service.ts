import ExcelJS from 'exceljs';

const numberFormat = '#,##0.00';

export interface SubContractorConsolidatedExcelFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  projectName?: string;
}

export async function generateSubContractorConsolidatedExcel(
  reportData: any[],
  grandTotal: any,
  filters: SubContractorConsolidatedExcelFilters,
): Promise<void> {

  const columnAlign: ('left' | 'center' | 'right')[] = [
    'center', // S.No
    'left',   // Sub-Contractor
    'right',  // Op Amount
    'right',  // Bill Amount
    'right',  // Issue Amount
    'right',  // TDS Deducted
    'right',  // TDS Paid
    'right',  // Holding Amt (Retention)
    'right',  // Issued Amt (Retention)
    'right',  // Holding Amt (GST)
    'right',  // Issued Amt (GST)
    'right',  // Balance Amount
  ];

  const columnWidths = [8, 28, 14, 14, 14, 14, 14, 18, 18, 16, 16, 16];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('SubContractor Consolidated', {
    properties: { defaultRowHeight: 18 },
  });

  // ── Row 1 — Group header with merged cells ────────────────────────────────
  const groupRow = ws.addRow([
    '', '', '',
    'Bill Details', '',
    'TDS Details', '',
    'Retention Details', '',
    'GST Hold Details', '',
    'Overall',
  ]);

  ws.mergeCells(1, 1, 1, 3);
  ws.mergeCells(1, 4, 1, 5);
  ws.mergeCells(1, 6, 1, 7);
  ws.mergeCells(1, 8, 1, 9);
  ws.mergeCells(1, 10, 1, 11);

//   const groupColors: { [col: number]: string } = {
//     1:  'FF7DD3FC',  // sky-300
//     4:  'FFFBCFE8',  // pink-200
//     6:  'FFE9D5FF',  // purple-200
//     8:  'FFFED7AA',  // orange-200
//     10: 'FFD1FAE5',  // green-200
//     12: 'FF3B82F6',  // blue-500
//   };

  const groupColors: { [col: number]: string } = {
  1:  'FFD1E9FF',  // light blue — all same
  4:  'FFD1E9FF',
  6:  'FFD1E9FF',
  8:  'FFD1E9FF',
  10: 'FFD1E9FF',
  12: 'FFD1E9FF',
};

  groupRow.eachCell({ includeEmpty: true }, (cell, colIndex) => {
    const colorCol = ([1, 4, 6, 8, 10, 12] as number[]).slice().reverse().find(c => colIndex >= c) ?? 1;
    cell.font = { bold: true, size: 9, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: groupColors[colorCol] } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FF1D4ED8' } },
      bottom: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      left:   { style: 'thin', color: { argb: 'FF1D4ED8' } },
      right:  { style: 'thin', color: { argb: 'FF1D4ED8' } },
    };
  });
  groupRow.height = 20;

  // ── Row 2 — Individual column headers ─────────────────────────────────────
  const headerLabels = [
    'S.No', 'Sub-Contractor', 'Op Amount',
    'Bill Amount', 'Issue Amount',
    'TDS Deducted', 'TDS Paid',
    'Holding Amt', 'Issued Amt',
    'Holding Amt', 'Issued Amt',
    'Balance Amount',
  ];

//   const headerBgColors: { [col: number]: string } = {
//     1:  'FF7DD3FC',
//     2:  'FF7DD3FC',
//     3:  'FF7DD3FC',
//     4:  'FFFBCFE8',
//     5:  'FFFBCFE8',
//     6:  'FFE9D5FF',
//     7:  'FFE9D5FF',
//     8:  'FFFED7AA',
//     9:  'FFFED7AA',
//     10: 'FFD1FAE5',
//     11: 'FFD1FAE5',
//     12: 'FF3B82F6',
//   };

const headerBgColors: { [col: number]: string } = {
  1:  'FF1D4ED8 ',
  2:  'FFD1E9FF',
  3:  'FFD1E9FF',
  4:  'FFD1E9FF',
  5:  'FFD1E9FF',
  6:  'FFD1E9FF',
  7:  'FFD1E9FF',
  8:  'FFD1E9FF',
  9:  'FFD1E9FF',
  10: 'FFD1E9FF',
  11: 'FFD1E9FF',
  12: 'FFD1E9FF',
};

  const headerRow = ws.addRow(headerLabels);
  headerRow.eachCell((cell, colIndex) => {
   cell.font = { bold: true, size: 9, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerBgColors[colIndex] ?? 'FF7DD3FC' } };
    cell.alignment = { horizontal: colIndex === 2 ? 'left' : 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FF1D4ED8' } },
      bottom: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      left:   { style: 'thin', color: { argb: 'FF1D4ED8' } },
      right:  { style: 'thin', color: { argb: 'FF1D4ED8' } },
    };
  });
  headerRow.height = 22;

  // ── Data Rows ─────────────────────────────────────────────────────────────
  reportData.forEach((item: any, index: number) => {
    const rowData = [
      item.sNo ?? (index + 1),
      item.labourName || '',
      Number(item.openingAmount) || 0,
      Number(item.workAmount) || 0,
      Number(item.issuePaymentAmount) || 0,
      Number(item.tdsAmount) || 0,
      Number(item.tdsPaidAmount) || 0,
      Number(item.whaAmount) || 0,
      Number(item.whaIssuedAmount) || 0,
      Number(item.gstAmount) || 0,
      Number(item.gstIssuedAmount) || 0,
      Number(item.balanceAmount) || 0,
    ];

    const row = ws.addRow(rowData);
    const isEven = index % 2 === 0;

    row.eachCell((cell, colIndex) => {
      const align = columnAlign[colIndex - 1] ?? 'left';
      cell.font = { size: 10 };
      cell.alignment = { horizontal: align, vertical: 'top', wrapText: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF8FAFC' },
      };
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left:   { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right:  { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
      if (colIndex - 1 >= 2) {
        cell.numFmt = numberFormat;
      }
    });
  });

  // ── Grand Total Row ───────────────────────────────────────────────────────
  const grandTotalRow = ws.addRow([
    '', 'Total',
    Number(grandTotal.openingAmount) || 0,
    Number(grandTotal.workAmount) || 0,
    Number(grandTotal.issuePaymentAmount) || 0,
    Number(grandTotal.tdsAmount) || 0,
    Number(grandTotal.tdsPaidAmount) || 0,
    Number(grandTotal.whaAmount) || 0,
    Number(grandTotal.whaIssuedAmount) || 0,
    Number(grandTotal.gstAmount) || 0,
    Number(grandTotal.gstIssuedAmount) || 0,
    Number(grandTotal.balanceAmount) || 0,
  ]);

  grandTotalRow.eachCell((cell, colIndex) => {
    const align = columnAlign[colIndex - 1] ?? 'left';
    cell.font = { bold: true, size: 10 };
    cell.alignment = { horizontal: align, vertical: 'middle' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left:   { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right:  { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
    if (colIndex - 1 >= 2) {
      cell.numFmt = numberFormat;
    }
  });

  // ── Column Widths ─────────────────────────────────────────────────────────
  ws.columns.forEach((col, i) => {
    col.width = columnWidths[i] ?? 14;
  });

  // ── Freeze both header rows ───────────────────────────────────────────────
  ws.views = [{ state: 'frozen', ySplit: 2 }];

  // ── Export ────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'SubContractor_Consolidated_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}