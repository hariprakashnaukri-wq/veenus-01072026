import ExcelJS from 'exceljs';

export interface ExcelReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  labourName?: string;
  workType?: string;
}

export interface ExcelGrandTotals {
  grandWagesAmt: number;
  grandOtHours: number;
  grandTotalOTAmt: number;
  grandTotalAmt: number;
}

interface PivotCell {
  day: number;
  otHrs: number;
  otAmt: number;
  total: number;
}

interface PivotRow {
  contractor: string;
  site: string;
  categoryName: string;
  rate: number;
  labourNames: Set<string>;
  dateMap: Map<string, PivotCell>;
  totalDay: number;
  totalOtHrs: number;
  totalOtAmt: number;
  grandTotal: number;
}

function buildPivotData(reportData: any[]): { rowMap: Map<string, PivotRow>; allDates: string[] } {
  const rowMap = new Map<string, PivotRow>();
  const dateSet = new Set<string>();

  reportData.forEach((contractor: any) => {
    const contractorName = contractor.subContractor?.trim() || '-';
    (contractor.siteName || []).forEach((siteGroup: any) => {
      const siteName = siteGroup.siteName?.trim() || '-';
      (siteGroup.transfers || []).forEach((transfer: any) => {
        const cat = transfer.category || {};
        const categoryName = cat.categoryName?.trim() || '-';
        const labourName = cat.labourName?.trim() || '-';
        const dateRaw: string = cat.labrAttn_Date || '';
        const date = dateRaw ? dateRaw.split('T')[0] : '';
        const rate = Number(cat.rate) || 0;
        const total = Number(cat.total) || 0;
        const otAmt = Number(cat.otAmt) || 0;
        const otHrs = Number(cat.otHrs) || 0;
        const day = Number(cat.nos) || 0;

        if (date) dateSet.add(date);

        const rowKey = `${contractorName}|||${siteName}|||${categoryName}`;
        if (!rowMap.has(rowKey)) {
          rowMap.set(rowKey, {
            contractor: contractorName,
            site: siteName,
            categoryName,
            rate,
            labourNames: new Set<string>(),
            dateMap: new Map<string, PivotCell>(),
            totalDay: 0,
            totalOtHrs: 0,
            totalOtAmt: 0,
            grandTotal: 0,
          });
        }
        const row = rowMap.get(rowKey)!;
        row.labourNames.add(labourName);
        if (date) {
          const existing = row.dateMap.get(date);
          if (existing) {
            existing.day += day;
            existing.otHrs += otHrs;
            existing.otAmt += otAmt;
            existing.total += total;
          } else {
            row.dateMap.set(date, { day, otHrs, otAmt, total });
          }
        }
      });
    });
  });

  rowMap.forEach((row) => {
    row.totalDay = 0; row.totalOtHrs = 0; row.totalOtAmt = 0; row.grandTotal = 0;
    row.dateMap.forEach((cell) => {
      row.totalDay += cell.day;
      row.totalOtHrs += cell.otHrs;
      row.totalOtAmt += cell.otAmt;
      row.grandTotal += cell.total;
    });
  });

  return { rowMap, allDates: Array.from(dateSet).sort() };
}

function groupByContractorSite(rowMap: Map<string, PivotRow>): Map<string, { contractor: string; sites: Map<string, PivotRow[]> }> {
  const contractorMap = new Map<string, { contractor: string; sites: Map<string, PivotRow[]> }>();
  rowMap.forEach((row) => {
    if (!contractorMap.has(row.contractor)) {
      contractorMap.set(row.contractor, { contractor: row.contractor, sites: new Map() });
    }
    const cGroup = contractorMap.get(row.contractor)!;
    if (!cGroup.sites.has(row.site)) cGroup.sites.set(row.site, []);
    cGroup.sites.get(row.site)!.push(row);
  });
  return contractorMap;
}

function fmtShortDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}`;
}

function fmtDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

const HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2D64E5' } };
const SUBHEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4B7BF5' } };
const CONTRACTOR_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F0FE' } };
const SITE_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
const TOTAL_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
};

function applyBorder(cell: ExcelJS.Cell) {
  cell.border = THIN_BORDER;
}

function numFmt(cell: ExcelJS.Cell) {
  cell.numFmt = '#,##0.00';
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
  applyBorder(cell);
}

export async function generateSubContWeeklyExcel(
  reportData: any[],
  filters: ExcelReportFilters,
  grandTotals: ExcelGrandTotals,
): Promise<void> {
  const { rowMap, allDates } = buildPivotData(reportData);
  const contractorMap = groupByContractorSite(rowMap);

  const isRate = (filters.workType || '').toUpperCase() === 'RATE';
  const reportTitle = isRate
    ? 'SubContractor Weekly Rate Report'
    : 'SubContractor Weekly NMR Report';
  const filename = isRate
    ? 'Subcontractor_Rate_Weekly_Report.xlsx'
    : 'Subcontractor_NMR_Weekly_Report.xlsx';

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Weekly Report', {
    properties: { defaultRowHeight: 16 },
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  // Total columns: 1 (Category/Labour) + dates*2 + 5 (No of Labours, Wages/Day, OT Hrs, OT Amt, Total Amt)
  const totalCols = 1 + allDates.length * 2 + 5;
  const lastCol = totalCols;

  const colLetter = (n: number) => {
    let s = '';
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  };

  // ── Row 1: Title ───────────────────────────────────────────────────────────
  ws.addRow([reportTitle]);
  ws.mergeCells(`A1:${colLetter(lastCol)}1`);
  const titleCell = ws.getCell('A1');
  titleCell.font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.border = THIN_BORDER;
  ws.getRow(1).height = 26;

  // ── Row 2: Filters ─────────────────────────────────────────────────────────
  const filterCells = Array(lastCol).fill('');
  const sec = Math.floor(lastCol / 4);
  filterCells[0] = `Period: ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`;
  filterCells[sec] = `Project: ${filters.projectName || 'All'}`;
  filterCells[sec * 2] = `Site: ${filters.siteName || 'All'}`;
  filterCells[sec * 3] = `Labour: ${filters.labourName || 'All'} | Work Type: ${filters.workType || 'All'}`;
  ws.addRow(filterCells);
  ws.mergeCells(2, 1, 2, sec);
  ws.mergeCells(2, sec + 1, 2, sec * 2);
  ws.mergeCells(2, sec * 2 + 1, 2, sec * 3);
  ws.mergeCells(2, sec * 3 + 1, 2, lastCol);
  const filterRow = ws.getRow(2);
  filterRow.eachCell((cell) => {
    cell.font = { bold: true, size: 9, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });
  ws.getRow(2).height = 18;

  // ── Row 3: Column Headers ──────────────────────────────────────────────────
  const header1: any[] = ['Category / Labour'];
  allDates.forEach((d) => { header1.push(fmtShortDate(d)); header1.push(''); });
  header1.push('No of Labours', 'Wages/Day', 'Total OT Hrs', 'Total OT Amt', 'Total Amt');
  ws.addRow(header1);

  const header1Row = ws.getRow(3);
  header1Row.height = 22;
  // Merge date pairs and summary cells
  let col = 2;
  allDates.forEach(() => {
    ws.mergeCells(3, col, 3, col + 1);
    col += 2;
  });
  header1Row.eachCell((cell) => {
    cell.font = { bold: true, size: 9, color: { argb: 'FFFFFFFF' } };
    cell.fill = HEADER_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  // ── Row 4: Sub-Headers (Day / OT under each date) ─────────────────────────
  const header2: any[] = [''];
  allDates.forEach(() => { header2.push('Day', 'OT'); });
  header2.push('', '', '', '', '');
  ws.addRow(header2);

  const header2Row = ws.getRow(4);
  header2Row.height = 18;
  header2Row.eachCell((cell) => {
    cell.font = { bold: true, size: 8, color: { argb: 'FFFFFFFF' } };
    cell.fill = SUBHEADER_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  // ── Data Rows ──────────────────────────────────────────────────────────────
  let totLabours = 0;
  let totNos = 0;
  let totWages = 0;
  let totOtHrs = 0;
  let totOtAmt = 0;
  let totAmt = 0;

  contractorMap.forEach(({ contractor, sites }) => {
    // Contractor header row
    const contractorRowData = [contractor, ...Array(lastCol - 1).fill('')];
    ws.addRow(contractorRowData);
    const cRow = ws.lastRow!;
    ws.mergeCells(cRow.number, 1, cRow.number, lastCol);
    cRow.height = 18;
    cRow.getCell(1).font = { bold: true, size: 9, color: { argb: 'FF1D4ED8' } };
    cRow.getCell(1).fill = CONTRACTOR_FILL;
    cRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    cRow.getCell(1).border = THIN_BORDER;

    sites.forEach((rows, siteName) => {
      // Site header row
      const siteRowData = [`   ${siteName}`, ...Array(lastCol - 1).fill('')];
      ws.addRow(siteRowData);
      const sRow = ws.lastRow!;
      ws.mergeCells(sRow.number, 1, sRow.number, lastCol);
      sRow.height = 16;
      sRow.getCell(1).font = { bold: true, size: 8, color: { argb: 'FF374151' } };
      sRow.getCell(1).fill = SITE_FILL;
      sRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle', indent: 2 };
      sRow.getCell(1).border = THIN_BORDER;

      rows.forEach((row) => {
        const rowData: any[] = [`      ${row.categoryName}`];
        allDates.forEach((d) => {
          const cell = row.dateMap.get(d);
          rowData.push(cell ? cell.day : '', cell ? cell.otHrs : '');
        });
        rowData.push(
          row.totalDay,
          row.rate,
          row.totalOtHrs,
          row.totalOtAmt,
          row.grandTotal,
        );
        ws.addRow(rowData);
        const dataRow = ws.lastRow!;
        dataRow.height = 15;
        dataRow.eachCell((cell, colNum) => {
          cell.border = THIN_BORDER;
          cell.font = { size: 8 };
          if (colNum === 1) {
            cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 3 };
          } else {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
            if (cell.value !== '' && cell.value !== null && cell.value !== undefined) {
              cell.numFmt = '#,##0.00';
            }
          }
        });

        totLabours += row.labourNames.size;
        totNos += row.totalDay;
        totWages += row.rate;
        totOtHrs += row.totalOtHrs;
        totOtAmt += row.totalOtAmt;
        totAmt += row.grandTotal;
      });
    });
  });

  // ── Grand Total Row ────────────────────────────────────────────────────────
  const grandRowData: any[] = ['Grand Total'];
  allDates.forEach((d) => {
    let day = 0; let ot = 0;
    contractorMap.forEach(({ sites }) => {
      sites.forEach((rows) => {
        rows.forEach((row) => {
          const cell = row.dateMap.get(d);
          if (cell) { day += cell.day; ot += cell.otHrs; }
        });
      });
    });
    grandRowData.push(day, ot);
  });
  grandRowData.push(totNos, grandTotals.grandWagesAmt, grandTotals.grandOtHours, grandTotals.grandTotalOTAmt, grandTotals.grandTotalAmt);

  ws.addRow(grandRowData);
  const grandRow = ws.lastRow!;
  grandRow.height = 18;
  grandRow.eachCell((cell, colNum) => {
    cell.font = { bold: true, size: 9, color: { argb: 'FFFFFFFF' } };
    cell.fill = TOTAL_FILL;
    cell.border = THIN_BORDER;
    if (colNum === 1) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      if (cell.value !== '' && cell.value !== null && cell.value !== undefined) {
        cell.numFmt = '#,##0.00';
      }
    }
  });

  // ── Column Widths ──────────────────────────────────────────────────────────
  ws.getColumn(1).width = 28;
  let c = 2;
  allDates.forEach(() => {
    ws.getColumn(c).width = 8;
    ws.getColumn(c + 1).width = 8;
    c += 2;
  });
  ws.getColumn(c).width = 12;     // No of Labours
  ws.getColumn(c + 1).width = 12; // Wages/Day
  ws.getColumn(c + 2).width = 12; // Total OT Hrs
  ws.getColumn(c + 3).width = 13; // Total OT Amt
  ws.getColumn(c + 4).width = 13; // Total Amt

  // ── Export ─────────────────────────────────────────────────────────────────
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
