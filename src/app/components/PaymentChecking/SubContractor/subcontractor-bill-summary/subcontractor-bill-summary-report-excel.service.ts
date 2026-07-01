import ExcelJS from 'exceljs';

const numberFormat = '#,##0.00';

export interface SubContractorBillSummaryExcelFilters {
  projectName?: string;
  subContractorName?: string;
  reportTypeName?: string;
  groupByName?: string;
}

export async function generateSubContractorBillSummaryExcel(
  reportGroups: any[],
  filters: SubContractorBillSummaryExcelFilters,
  groupBy: string,
  grandTotalFromApi: any,
): Promise<void> {

  console.log('reportGroups:', reportGroups);
  console.log('filters:', filters);
  console.log('groupBy:', groupBy);
  console.log('grandTotalFromApi:', grandTotalFromApi);

  const isBillWise = groupBy === 'B';

  console.log('isBillWise:', isBillWise);

  try {
    if (isBillWise) {
      console.log('Calling generateBillWiseExcel...');
      await generateBillWiseExcel(
        reportGroups,
        filters,
        grandTotalFromApi
      );
    } else {
      console.log('Calling generateDefaultExcel...');
      await generateDefaultExcel(
        reportGroups,
        filters,
        groupBy,
        grandTotalFromApi
      );
    }

    console.log('Excel generation completed successfully.');
  } catch (error) {
    console.error('Error generating Excel:', error);
    throw error;
  }
}

// ── Bill Wise Excel ───────────────────────────────────────────────────────────
async function generateBillWiseExcel(
  result: any[],
  filters: SubContractorBillSummaryExcelFilters,
  grandTotalFromApi: any,
): Promise<void> {

  const headerLabels = [
    'SubContractor Name',
    'Project Name',
    'Bill No',
    'Net Pay Amt',
    'Payment Issued',
    'Payment Balance',
  ];

  const columnWidths = [28, 28, 22, 16, 16, 16];
  const columnAlign: ('left' | 'right')[] = ['left', 'left', 'left', 'right', 'right', 'right'];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Bill Wise Summary', {
    properties: { defaultRowHeight: 18 },
  });

  // Header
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

  let globalIndex = 0;

  result.forEach((sub: any) => {
    sub.projects?.forEach((proj: any) => {
      proj.bills?.forEach((bill: any) => {
        const rowData = [
          sub.subContractorName || '',
          proj.projectName || '',
          bill.workNo || '',
          Number(bill.netPayAmount) || 0,
          Number(bill.payIssuedAmount) || 0,
          Number(bill.payBalanceAmount) || 0,
        ];

        const row = ws.addRow(rowData);
        const isEven = globalIndex % 2 === 0;

        row.eachCell((cell, colIndex) => {
          const align = columnAlign[colIndex - 1] ?? 'left';
          cell.font = { size: 10 };
          cell.alignment = { horizontal: align, vertical: 'top', wrapText: true };
          cell.fill = {
            type: 'pattern', pattern: 'solid',
            fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF8FAFC' },
          };
          cell.border = {
            top:    { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left:   { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right:  { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };
          if (colIndex >= 4) cell.numFmt = numberFormat;
        });

        globalIndex++;
      });
    });

    // SubContractor subtotal row — only total kept per group (project totals removed)
    const subTotalRow = ws.addRow([
      'Total', '', '',
      Number(sub.totalNetPayAmount) || 0,
      Number(sub.totalPayIssuedAmount) || 0,
      Number(sub.totalPayBalanceAmount) || 0,
    ]);
    subTotalRow.eachCell((cell, colIndex) => {
      cell.font = { bold: true, size: 10, color: { argb: 'FF1E3A8A' } };
      cell.alignment = { horizontal: colIndex >= 4 ? 'right' : 'left', vertical: 'middle' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FF93C5FD' } },
        bottom: { style: 'thin', color: { argb: 'FF93C5FD' } },
        left:   { style: 'thin', color: { argb: 'FF93C5FD' } },
        right:  { style: 'thin', color: { argb: 'FF93C5FD' } },
      };
      if (colIndex >= 4) cell.numFmt = numberFormat;
    });
  });

  // Grand Total
  const grandTotalRow = ws.addRow([
    'Grand Total', '', '',
    Number(grandTotalFromApi?.netPayAmount) || 0,
    Number(grandTotalFromApi?.netPayIssuedAmount) || 0,
    Number(grandTotalFromApi?.netPayBalanceAmount) || 0,
  ]);
  grandTotalRow.eachCell((cell, colIndex) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: colIndex >= 4 ? 'right' : 'left', vertical: 'middle' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FF1E3A8A' } },
      bottom: { style: 'thin', color: { argb: 'FF1E3A8A' } },
      left:   { style: 'thin', color: { argb: 'FF1E3A8A' } },
      right:  { style: 'thin', color: { argb: 'FF1E3A8A' } },
    };
    if (colIndex >= 4) cell.numFmt = numberFormat;
  });

  ws.columns.forEach((col, i) => { col.width = columnWidths[i] ?? 16; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  await downloadExcel(workbook, 'SubContractor_Bill_Summary_BillWise_Report.xlsx');
}

// ── Default (P/S) Excel ───────────────────────────────────────────────────────
async function generateDefaultExcel(
  reportGroups: any[],
  filters: SubContractorBillSummaryExcelFilters,
  groupBy: string,
  grandTotalFromApi: any,
): Promise<void> {

  const isProjectWise = (groupBy || 'P') === 'P';
  const groupLabel = isProjectWise ? 'Project Name' : 'SubContractor Name';
  const childLabel = isProjectWise ? 'SubContractor Name' : 'Project Name';

  const headerLabels = [
    groupLabel, childLabel,
    'Bill Amt', 'Advance Issued', 'Advance Deduction', 'Balance Adv Deduction',
    'RETENTION', 'TDS', 'SGST', 'CGST', 'IGST', 'GST HOLD',
    'Debit Amt (Penalty)', 'Material Debit Amt', 'Credit Amt',
    'Net Pay Amt', 'Payment Issued', 'Payment Balance',
  ];

  const columnAlign: ('left' | 'right')[] = [
    'left', 'left',
    'right', 'right', 'right', 'right', 'right', 'right',
    'right', 'right', 'right', 'right', 'right', 'right',
    'right', 'right', 'right', 'right',
  ];

  const columnWidths = [24, 24, 12, 14, 16, 18, 12, 10, 10, 10, 10, 12, 16, 16, 12, 12, 14, 16];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('SubContractor Bill Summary', {
    properties: { defaultRowHeight: 18 },
  });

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

  let globalIndex = 0;

  reportGroups.forEach((grp: any) => {
    grp.children.forEach((c: any) => {
      const rowData = [
        grp.groupName || '', c.name || '',
        Number(c.billAmount) || 0, Number(c.advanceAmount) || 0,
        Number(c.advanceDeductionAmount) || 0, Number(c.advanceBalanceAmount) || 0,
        Number(c.whaAmount) || 0, Number(c.tdsAmount) || 0,
        Number(c.sgstAmount) || 0, Number(c.cgstAmount) || 0,
        Number(c.igstAmount) || 0, Number(c.holdAmount) || 0,
        Number(c.debitAmount) || 0, Number(c.materialDebitAmount) || 0,
        Number(c.creditAmount) || 0, Number(c.netPayAmount) || 0,
        Number(c.payIssuedAmount) || 0, Number(c.payBalanceAmount) || 0,
      ];

      const row = ws.addRow(rowData);
      const isEven = globalIndex % 2 === 0;
      row.eachCell((cell, colIndex) => {
        const align = columnAlign[colIndex - 1] ?? 'left';
        cell.font = { size: 10 };
        cell.alignment = { horizontal: align, vertical: 'top', wrapText: true };
        cell.fill = {
          type: 'pattern', pattern: 'solid',
          fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF8FAFC' },
        };
        cell.border = {
          top:    { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left:   { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right:  { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
        if (colIndex - 1 >= 2) cell.numFmt = numberFormat;
      });
      globalIndex++;
    });
  });

  const grandTotalRow = ws.addRow([
    'Grand Total', '',
    Number(grandTotalFromApi.billAmount) || 0, Number(grandTotalFromApi.advanceAmount) || 0,
    Number(grandTotalFromApi.advanceDeductionAmount) || 0, Number(grandTotalFromApi.advanceBalanceAmount) || 0,
    Number(grandTotalFromApi.whaAmount) || 0, Number(grandTotalFromApi.tdsAmount) || 0,
    Number(grandTotalFromApi.sgstAmount) || 0, Number(grandTotalFromApi.cgstAmount) || 0,
    Number(grandTotalFromApi.igstAmount) || 0, Number(grandTotalFromApi.holdAmount) || 0,
    Number(grandTotalFromApi.debitAmount) || 0, Number(grandTotalFromApi.materialDebitAmount) || 0,
    Number(grandTotalFromApi.creditAmount) || 0, Number(grandTotalFromApi.netPayAmount) || 0,
    Number(grandTotalFromApi.payIssuedAmount) || 0, Number(grandTotalFromApi.payBalanceAmount) || 0,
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
    if (colIndex - 1 >= 2) cell.numFmt = numberFormat;
  });

  ws.columns.forEach((col, i) => { col.width = columnWidths[i] ?? 16; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  await downloadExcel(workbook, 'SubContractor_Bill_Summary_Report.xlsx');
}

// ── Shared download helper ────────────────────────────────────────────────────
async function downloadExcel(workbook: ExcelJS.Workbook, filename: string): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
