import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface PunchInOutExcelFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  staffName?: string;
  reportType: string;
}

// Staff Wise: S.No + 11 cols = 12 total
const STAFF_LAST_COL = 'L';
// Date Wise: S.No + 13 cols = 14 total
const DATE_LAST_COL = 'N';

const fmtDisplayDate = (iso: string): string => {
  if (!iso || iso === '-') return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export async function generatePunchInOutExcel(
  reportData: any[],
  filters: PunchInOutExcelFilters,
): Promise<void> {
  const isStaffWise = filters.reportType === 'S';
  const lastCol = isStaffWise ? STAFF_LAST_COL : DATE_LAST_COL;
  const showCompany = !filters.companyName || filters.companyName === 'All';

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Punch In Out', {
    properties: { defaultColWidth: 18, defaultRowHeight: 18 },
  });

  // ── Title ─────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['Punch In & Out Report']);
  ws.mergeCells(`A1:${lastCol}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filters ───────────────────────────────────────────────────────────────
  if (isStaffWise) {
    const filterRow = ws.addRow([
      `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
      '', '',
      `Company: ${filters.companyName || 'All'}`,
      '', '',
      `Staff: ${filters.staffName || 'All'}`,
      '', '',
      `Report Type: Employee Wise`,
      '', '',
    ]);
    ws.mergeCells('A2:C2');
    ws.mergeCells('D2:F2');
    ws.mergeCells('G2:I2');
    ws.mergeCells('J2:L2');
    filterRow.eachCell(applyFilterCellStyle);
    filterRow.height = 18;
  } else {
    const filterRow = ws.addRow([
      `Period : ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
      '', '', '',
      `Company: ${filters.companyName || 'All'}`,
      '', '',
      `Staff: ${filters.staffName || 'All'}`,
      '', '',
      `Report Type: Date Wise`,
      '', '', '',
    ]);
    ws.mergeCells('A2:D2');
    ws.mergeCells('E2:G2');
    ws.mergeCells('H2:J2');
    ws.mergeCells('K2:N2');
    filterRow.eachCell(applyFilterCellStyle);
    filterRow.height = 18;
  }

  // ── Headers ───────────────────────────────────────────────────────────────
  const staffHeaders = [
    'S.No', 'Punch In Date', 'Designation', 'Punch In Location', 'Punch In Address',
    'Punch In Time', 'Punch Out Time', 'Punch Out Date', 'Punch Out Location', 'Punch Out Address',
    'Today Task', 'Tomorrow Task',
  ];

  const dateHeaders = [
    'S.No', 'Punch No', 'Employee Name', 'Emp No', 'Designation', 'Punch In Location', 'Punch In Address',
    'Punch In Time', 'Punch Out Time', 'Punch Out Date', 'Punch Out Location', 'Punch Out Address',
    'Today Task', 'Tomorrow Task',
  ];

  const headerRow = ws.addRow(isStaffWise ? staffHeaders : dateHeaders);
  headerRow.eachCell((cell) => applyHeaderCellStyle(cell));
  headerRow.height = 22;

  // ── Data Rows ─────────────────────────────────────────────────────────────
  let sno = 1;

  const addStaffDetailRow = (d: any) => {
    const row = ws.addRow([
      sno++,
      fmtDisplayDate(d.punchInDate || ''),
      (d.designation || '').trim(),
      (d.punchInLocation || '').trim(),
      (d.punchINProjectAddress || '').trim(),
      d.punchIn || '',
      d.punchOut || '',
      fmtDisplayDate(d.punchOutDate || ''),
      (d.punchOutLocation || '').trim(),
      (d.punchOutProjectAddress || '').trim(),
      (d.todayTask || '').trim(),
      (d.tomorrowTask || '').trim(),
    ]);
    row.eachCell((cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 2 || col === 6 || col === 7 || col === 8) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  };

  const addDateDetailRow = (d: any) => {
    const row = ws.addRow([
      sno++,
      d.punchNo || '',
      (d.staffName || '').trim(),
      d.empNo || '',
      (d.designation || '').trim(),
      (d.punchInLocation || '').trim(),
      (d.punchINProjectAddress || '').trim(),
      d.punchIn || '',
      d.punchOut || '',
      fmtDisplayDate(d.punchOutDate || ''),
      (d.punchOutLocation || '').trim(),
      (d.punchOutProjectAddress || '').trim(),
      (d.todayTask || '').trim(),
      (d.tomorrowTask || '').trim(),
    ]);
    row.eachCell((cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 8 || col === 9 || col === 10) {
        cell.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      }
    });
  };

  const colCount = isStaffWise ? 12 : 14;

  const addCompanyHeaderRow = (companyName: string) => {
    const emptyArr = Array(colCount).fill('');
    emptyArr[0] = `Company : ${companyName}`;
    const row = ws.addRow(emptyArr);
    ws.mergeCells(`A${row.number}:${lastCol}${row.number}`);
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

  const addGroupHeaderRow = (label: string) => {
    const emptyArr = Array(colCount).fill('');
    emptyArr[0] = label;
    const row = ws.addRow(emptyArr);
    ws.mergeCells(`A${row.number}:${lastCol}${row.number}`);
    const cell = row.getCell(1);
    cell.font = { bold: false, size: 10.5, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEff6FF' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFB0C4DE' } },
      bottom: { style: 'thin', color: { argb: 'FFB0C4DE' } },
    };
    row.height = 18;
  };

  if (isStaffWise) {
    reportData.forEach((companyGroup: any) => {
      if (showCompany) addCompanyHeaderRow((companyGroup.companyName || '').trim());
      (companyGroup.staffs || []).forEach((staffGroup: any) => {
        addGroupHeaderRow(`Employee : ${(staffGroup.staffName || '').trim()}`);
        (staffGroup.details || []).forEach(addStaffDetailRow);
      });
    });
  } else {
    reportData.forEach((companyGroup: any) => {
      if (showCompany) addCompanyHeaderRow((companyGroup.companyName || '').trim());
      (companyGroup.dates || []).forEach((dateGroup: any) => {
        addGroupHeaderRow(`Punch In Date : ${dateGroup.punchInDate || ''}`);
        (dateGroup.details || []).forEach(addDateDetailRow);
      });
    });
  }

  // ── Column Widths ─────────────────────────────────────────────────────────
  if (isStaffWise) {
    ws.columns = [
      { width: 7 },   // S.No
      { width: 14 },  // Punch In Date
      { width: 18 },  // Designation
      { width: 24 },  // Punch In Location
      { width: 40 },  // Punch In Address
      { width: 16 },  // Punch In Time
      { width: 16 },  // Punch Out Time
      { width: 16 },  // Punch Out Date
      { width: 24 },  // Punch Out Location
      { width: 40 },  // Punch Out Address
      { width: 24 },  // Today Task
      { width: 24 },  // Tomorrow Task
    ];
  } else {
    ws.columns = [
      { width: 7 },   // S.No
      { width: 16 },  // Punch No
      { width: 22 },  // Employee Name
      { width: 18 },  // Emp No
      { width: 18 },  // Designation
      { width: 24 },  // Punch In Location
      { width: 40 },  // Punch In Address
      { width: 16 },  // Punch In Time
      { width: 16 },  // Punch Out Time
      { width: 16 },  // Punch Out Date
      { width: 24 },  // Punch Out Location
      { width: 40 },  // Punch Out Address
      { width: 24 },  // Today Task
      { width: 24 },  // Tomorrow Task
    ];
  }

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  // ── Export ────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Punch_In_Out_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
