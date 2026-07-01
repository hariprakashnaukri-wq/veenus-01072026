import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PunchInOutWorkingsExcelFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  employeeName?: string;
  reportType: string;
}

// Both Date Wise and Employee Wise: S.No + 12 cols = 13 total
const LAST_COL = 'M';

const fmtDisplayDate = (iso: string): string => {
  if (!iso || iso === '-') return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export async function generatePunchInOutWorkingsExcel(
  reportData: any[],
  filters: PunchInOutWorkingsExcelFilters,
): Promise<void> {
  const isEmployeeWise = filters.reportType === 'E';

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Punch In Out Workings', {
    properties: { defaultColWidth: 16, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['Punch In Out Working Report']);
  ws.mergeCells(`A1:${LAST_COL}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filters ───────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '',
    `Company: ${filters.companyName || 'All'}`,
    '', '', '',
    `Employee: ${filters.employeeName || 'All'}`,
    '',
    `Report Type: ${isEmployeeWise ? 'Employee Wise' : 'Date Wise'}`,
    '',
    '',
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:H2');
  ws.mergeCells('I2:J2');
  ws.mergeCells('K2:M2');
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // ── Headers ───────────────────────────────────────────────────────────────
  const dateHeaders = [
    'S.No', 'Employee Name', 'Designation',
    'Punch In', 'Punch Out', 'Holiday',
    'Working Hrs', 'Net Hrs', 'Net Mins',
    'OT Hrs', 'OT Mins', 'Late Hrs', 'Late Mins',
  ];

  const empHeaders = [
    'S.No', 'Date', 'Designation',
    'Punch In', 'Punch Out', 'Holiday',
    'Working Hrs', 'Net Hrs', 'Net Mins',
    'OT Hrs', 'OT Mins', 'Late Hrs', 'Late Mins',
  ];

  const headerRow = ws.addRow(isEmployeeWise ? empHeaders : dateHeaders);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // ── Data Rows ─────────────────────────────────────────────────────────────
  let sno = 1;

  const addDateDetailRow = (d: any) => {
    const row = ws.addRow([
      sno++,
      (d.employeeName || '').trim(),
      (d.designation || '').trim(),
      d.punchIn || '',
      d.punchOut || '',
      d.isHoliDay ? 'Yes' : 'No',
      d.workingHrs ?? '',
      d.netHrs ?? '',
      d.netMins ?? '',
      d.otHrs ?? '',
      d.otMins ?? '',
      d.lateHrs ?? '',
      d.lateMins ?? '',
    ]);
    row.eachCell((cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 4 || col === 5 || col === 6 || (col >= 7 && col <= 13)) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  };

  const addEmpDetailRow = (d: any) => {
    const row = ws.addRow([
      sno++,
      fmtDisplayDate(d.date || ''),
      (d.designation || '').trim(),
      d.punchIn || '',
      d.punchOut || '',
      d.isHoliDay ? 'Yes' : 'No',
      d.workingHrs ?? '',
      d.netHrs ?? '',
      d.netMins ?? '',
      d.otHrs ?? '',
      d.otMins ?? '',
      d.lateHrs ?? '',
      d.lateMins ?? '',
    ]);
    row.eachCell((cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 2 || col === 4 || col === 5 || col === 6 || (col >= 7 && col <= 13)) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  };

  const addGroupHeaderRow = (label: string) => {
    const emptyArr = Array(13).fill('');
    emptyArr[0] = label;
    const row = ws.addRow(emptyArr);
    ws.mergeCells(`A${row.number}:${LAST_COL}${row.number}`);
    const cell = row.getCell(1);
    cell.font = { bold: true, size: 11, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFB0C4DE' } },
      bottom: { style: 'thin', color: { argb: 'FFB0C4DE' } },
    };
    row.height = 20;
  };

  if (isEmployeeWise) {
    reportData.forEach((group: any) => {
      addGroupHeaderRow(`Employee : ${(group.employeeName || '').trim()}`);
      (group.details || []).forEach(addEmpDetailRow);
    });
  } else {
    reportData.forEach((group: any) => {
      addGroupHeaderRow(`Date : ${fmtDisplayDate(group.punchInDate || '')}`);
      (group.details || []).forEach(addDateDetailRow);
    });
  }

  // ── Column Widths ─────────────────────────────────────────────────────────
  ws.columns = [
    { width: 7 },   // S.No
    { width: 22 },  // Employee Name / Date
    { width: 18 },  // Designation
    { width: 14 },  // Punch In
    { width: 14 },  // Punch Out
    { width: 10 },  // Holiday
    { width: 13 },  // Working Hrs
    { width: 11 },  // Net Hrs
    { width: 11 },  // Net Mins
    { width: 11 },  // OT Hrs
    { width: 11 },  // OT Mins
    { width: 11 },  // Late Hrs
    { width: 11 },  // Late Mins
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // ── Export ────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Punch_In_Out_Working_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
