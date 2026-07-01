import ExcelJS from 'exceljs';

const numberFormat = '#,##0.00';

export interface SupplierPaymentOutstandingExcelFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  projectName?: string;
  siteName?: string;
}

export async function generateSupplierPaymentOutstandingExcel(
  reportData: any[],
  filters: SupplierPaymentOutstandingExcelFilters,
): Promise<void> {

  const columnAlign: ('left' | 'center' | 'right')[] = [
    'center', // S.No
    'left',   // Supplier Name
    'right',  // OP Balance
    'right',  // Invoice Amount
    'right',  // Return Amount
    'right',  // Issued Amount
    'right',  // Balance Amount
    'right',  // TDS Deducted
    'right',  // TDS Paid
    'right',  // TDS Balance
    'right',  // Balance
  ];

  const columnWidths = [8, 28, 14, 14, 14, 14, 14, 14, 14, 14, 14];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Supplier Payment Outstanding', {
    properties: { defaultRowHeight: 18 },
  });

  // ── Row 1 — Group header with merged cells ────────────────────────────────
  const groupRow = ws.addRow([
    '', '', '',           // S.No, Supplier Name, OP Balance
    'Invoice Details', '', '', '',  // colspan 4
    'TDS Details', '', '',          // colspan 3
    'OverAll',                      // colspan 1
  ]);

  ws.mergeCells(1, 1, 1, 3);   // S.No + Supplier Name + OP Balance
  ws.mergeCells(1, 4, 1, 7);   // Invoice Details
  ws.mergeCells(1, 8, 1, 10);  // TDS Details
  // col 11 = OverAll (single)

  const groupBgColors: { [col: number]: string } = {
    1:  'FFD1E9FF',  // light blue — blank
    4:  'FFD1E9FF',  // Invoice Details
    8:  'FFD1E9FF',  // TDS Details
    11: 'FFD1E9FF',  // OverAll
  };

  groupRow.eachCell({ includeEmpty: true }, (cell, colIndex) => {
    const colorCol = ([1, 4, 8, 11] as number[]).slice().reverse().find(c => colIndex >= c) ?? 1;
    cell.font = { bold: true, size: 9, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: groupBgColors[colorCol] } };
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
    'S.No', 'Supplier Name', 'OP Balance',
    'Invoice Amount', 'Return Amount', 'Issued Amount', 'Balance Amount',
    'TDS Deducted', 'TDS Paid', 'TDS Balance',
    'Balance',
  ];

  const headerRow = ws.addRow(headerLabels);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 9, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1E9FF' } };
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
  const totals = {
    openingBalance: 0,
    billAmount: 0,
    returnAmount: 0,
    advanceAmount: 0,
    balanceAmount: 0,
    tdsAmount: 0,
    tdsPaidAmount: 0,
    tdsBalanceAmount: 0,
    totalBalanceAmount: 0,
  };

  reportData.forEach((item: any, index: number) => {
    totals.openingBalance     += Number(item.openingBalance) || 0;
    totals.billAmount         += Number(item.billAmount) || 0;
    totals.returnAmount       += Number(item.returnAmount) || 0;
    totals.advanceAmount      += Number(item.advanceAmount) || 0;
    totals.balanceAmount      += Number(item.balanceAmount) || 0;
    totals.tdsAmount          += Number(item.tdsAmount) || 0;
    totals.tdsPaidAmount      += Number(item.tdsPaidAmount) || 0;
    totals.tdsBalanceAmount   += Number(item.tdsBalanceAmount) || 0;
    totals.totalBalanceAmount += Number(item.totalBalanceAmount) || 0;

    const rowData = [
      item.sNo ?? (index + 1),
      item.supplierName || '',
      Number(item.openingBalance) || 0,
      Number(item.billAmount) || 0,
      Number(item.returnAmount) || 0,
      Number(item.advanceAmount) || 0,
      Number(item.balanceAmount) || 0,
      Number(item.tdsAmount) || 0,
      Number(item.tdsPaidAmount) || 0,
      Number(item.tdsBalanceAmount) || 0,
      Number(item.totalBalanceAmount) || 0,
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

  // ── Total Row ─────────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    '', 'Total',
    totals.openingBalance,
    totals.billAmount,
    totals.returnAmount,
    totals.advanceAmount,
    totals.balanceAmount,
    totals.tdsAmount,
    totals.tdsPaidAmount,
    totals.tdsBalanceAmount,
    totals.totalBalanceAmount,
  ]);

  totalRow.eachCell((cell, colIndex) => {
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
  a.download = 'Supplier_Payment_Outstanding_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}