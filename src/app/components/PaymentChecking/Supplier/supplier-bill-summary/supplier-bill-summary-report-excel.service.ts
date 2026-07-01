import ExcelJS from 'exceljs';

const columnAlign: ('left' | 'center' | 'right')[] = [
  'left',   // Group (Project/Supplier)
  'left',   // Child (Supplier/Project)
  'right',  // Bill Amt
  'right',  // Advance Issued
  'right',  // Advance Deduction
  'right',  // Balance Advance Deduction
  'right',  // Net Pay Amt
  'right',  // Payment Issued
  'right',  // Payment Balance
];

const columnWidths = [24, 24, 14, 14, 16, 20, 14, 14, 14];

const numberFormat = '#,##0.00;(#,##0.00);"-"';

export interface SupplierBillSummaryExcelFilters {
  projectName?: string;
  supplierName?: string;
  reportTypeName?: string;
  groupByName?: string;
}

export async function generateSupplierBillSummaryExcelOne(
  reportGroups: any[],
  filters: SupplierBillSummaryExcelFilters,
  groupBy: string,
): Promise<void> {

  const isProjectWise = (groupBy || 'P') === 'P';
  const groupLabel = isProjectWise ? 'Project Name' : 'Supplier Name';
  const childLabel = isProjectWise ? 'Supplier Name' : 'Project Name';

  const headerLabels = [
    groupLabel,
    childLabel,
    'Bill Amt',
    'Advance Issued',
    'Advance Deduction',
    'Balance Advance Deduction',
    'Net Pay Amt',
    'Payment Issued',
    'Payment Balance',
  ];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Supplier Bill Summary', {
    properties: { defaultRowHeight: 18 },
  });

  // ── Header Row ──────────────────────────────────────────────────────────
  const headerRow = ws.addRow(headerLabels);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FF1D4ED8' } },
      bottom: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      left:   { style: 'thin', color: { argb: 'FF1D4ED8' } },
      right:  { style: 'thin', color: { argb: 'FF1D4ED8' } },
    };
  });
  headerRow.height = 22;

  // ── Data Rows ─────────────────────────────────────────────────────────────
  const grandTotal = {
    billAmount: 0,
    advanceAmount: 0,
    advanceDeductionAmount: 0,
    balanceAdvanceAmount: 0,
    netPayAmount: 0,
    payIssueAmount: 0,
    balancePayIssueAmount: 0,
  };

  let globalIndex = 0;

  reportGroups.forEach((grp: any) => {
    grp.children.forEach((c: any) => {
      const rowData = [
        grp.groupName || '',
        c.name || '',
        Number(c.billAmount) || 0,
        Number(c.advanceAmount) || 0,
        Number(c.advanceDeductionAmount) || 0,
        Number(c.balanceAdvanceAmount) || 0,
        Number(c.netPayAmount) || 0,
        Number(c.payIssueAmount) || 0,
        Number(c.balancePayIssueAmount) || 0,
      ];

      const row = ws.addRow(rowData);
      const isEven = globalIndex % 2 === 0;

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

        // Apply number format to amount columns (index 2..8, 0-based)
        if (colIndex - 1 >= 2) {
          cell.numFmt = numberFormat;
        }
      });

      globalIndex++;
    });

    grandTotal.billAmount += Number(grp.totalBillAmount) || 0;
    grandTotal.advanceAmount += Number(grp.totalAdvanceAmount) || 0;
    grandTotal.advanceDeductionAmount += Number(grp.totalAdvanceDeductionAmount) || 0;
    grandTotal.balanceAdvanceAmount += Number(grp.totalBalanceAdvanceAmount) || 0;
    grandTotal.netPayAmount += Number(grp.totalNetPayAmount) || 0;
    grandTotal.payIssueAmount += Number(grp.totalPayIssueAmount) || 0;
    grandTotal.balancePayIssueAmount += Number(grp.totalBalancePayIssueAmount) || 0;
  });

  // ── Grand Total Row ──────────────────────────────────────────────────────
  const grandTotalRow = ws.addRow([
    'Grand Total',
    '',
    grandTotal.billAmount,
    grandTotal.advanceAmount,
    grandTotal.advanceDeductionAmount,
    grandTotal.balanceAdvanceAmount,
    grandTotal.netPayAmount,
    grandTotal.payIssueAmount,
    grandTotal.balancePayIssueAmount,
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

  // ── Column Widths ──────────────────────────────────────────────────────────
  ws.columns.forEach((col, i) => {
    col.width = columnWidths[i] ?? 16;
  });

  // ── Freeze header row ────────────────────────────────────────────────────
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  // ── Export ───────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Supplier_Bill_Summary_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}