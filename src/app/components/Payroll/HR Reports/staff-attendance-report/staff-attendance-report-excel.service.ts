import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';

export interface AttendanceExcelFilters {
  fromDate: string;
  toDate: string;
  companyName: string;
  type: string;
}

function colLetter(n: number): string {
  let result = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    result = String.fromCharCode(65 + r) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

export async function generateStaffAttendanceExcel(
  reportData: any[],
  filters: AttendanceExcelFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Staff Attendance', {
    properties: { defaultColWidth: 12, defaultRowHeight: 18 },
  });

  const showCompany = !filters.companyName;

  const firstEmp = reportData.length && (reportData[0].employees || []).length
    ? reportData[0].employees[0]
    : null;
  const allDates: string[] = firstEmp
    ? Object.keys(firstEmp.days || {}).sort()
    : [];

  const FIXED = 3;   // S.No, EMP Code, Employee Name
  const SUMMARY = 2; // Salary Days + Leave Days
  const totalCols = FIXED + allDates.length + SUMMARY;
  const lastCol = colLetter(totalCols);

  // ── Title ───────────────────────────────────────────────────────────────────
  const titleRow = ws.addRow(['Staff Attendance Report']);
  ws.mergeCells(`A1:${lastCol}1`);
  applyTitleCellStyle(titleRow.getCell(1));
  titleRow.height = 28;

  // ── Filter row ─────────────────────────────────────────────────────────────
  const filterRow = ws.addRow([
    `Company: ${filters.companyName || ''}`,
    '', '',
    `Period: ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '',
  ]);
  ws.mergeCells(`A2:C2`);
  ws.mergeCells(`D2:${lastCol}2`);
  filterRow.eachCell(applyFilterCellStyle);
  filterRow.height = 18;

  // ── Month group header row ─────────────────────────────────────────────────
  const monthGroups: { label: string; count: number }[] = [];
  allDates.forEach((d) => {
    const dt = new Date(d);
    const label = dt.toLocaleString('en-IN', { month: 'short', year: 'numeric' });
    if (!monthGroups.length || monthGroups[monthGroups.length - 1].label !== label) {
      monthGroups.push({ label, count: 1 });
    } else {
      monthGroups[monthGroups.length - 1].count++;
    }
  });

  const groupHeaderValues: (string | null)[] = ['S.No', 'EMP Code', 'Employee Name'];
  monthGroups.forEach((mg) => {
    groupHeaderValues.push(mg.label);
    for (let i = 1; i < mg.count; i++) groupHeaderValues.push(null);
  });
  groupHeaderValues.push('Salary Days', 'Leave Days');

  const groupRow = ws.addRow(groupHeaderValues);
  let colCursor = FIXED + 1;
  monthGroups.forEach((mg) => {
    if (mg.count > 1) {
      ws.mergeCells(3, colCursor, 3, colCursor + mg.count - 1);
    }
    colCursor += mg.count;
  });
  groupRow.eachCell((cell) => {
    applyHeaderCellStyle(cell);
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  groupRow.height = 22;

  // ── Day number header row ──────────────────────────────────────────────────
  const dayHeaders: (string | number)[] = ['', '', ''];
  allDates.forEach((d) => {
    const dt = new Date(d);
    dayHeaders.push(String(dt.getDate()).padStart(2, '0'));
  });
  dayHeaders.push('', '');

  const dayHeaderRow = ws.addRow(dayHeaders);
  dayHeaderRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    if (col > FIXED && col <= FIXED + allDates.length) {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });
  dayHeaderRow.height = 20;

  // ── Data rows ──────────────────────────────────────────────────────────────
  let sno = 1;

  const addCompanyRow = (companyName: string) => {
    const emptyArr = Array(totalCols).fill('');
    emptyArr[0] = `Company : ${companyName}`;
    const row = ws.addRow(emptyArr);
    ws.mergeCells(`A${row.number}:${lastCol}${row.number}`);
    const cell = row.getCell(1);
    cell.font = { bold: true, size: 11, color: { argb: 'FF1E3A5F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFB0C4DE' } },
    };
    row.height = 20;
  };

  reportData.forEach((companyGroup: any) => {
    if (showCompany) addCompanyRow((companyGroup.companyName || '').trim());

    (companyGroup.employees || []).forEach((emp: any) => {
      const dayValues = allDates.map((d) => emp.days?.[d] || '');

      const row = ws.addRow([
        sno++,
        emp.empCode || '',
        emp.employeeName || '',
        ...dayValues,
        emp.salaryDays ?? 0,
        emp.leaveDays  ?? 0,
      ]);

      row.eachCell((cell, col) => {
        applyDataCellStyle(cell);
        if (col === 1) {
          cell.alignment = { horizontal: 'center', vertical: 'top' };
        } else if (col > FIXED && col <= FIXED + allDates.length) {
          cell.alignment = { horizontal: 'center', vertical: 'top' };
          const status = String(cell.value || '').trim();
          if (status === 'A') cell.font = { ...cell.font, color: { argb: 'FFDC2626' } };
          else if (status === 'P') cell.font = { ...cell.font, color: { argb: 'FF16A34A' } };
          else if (status === 'L') cell.font = { ...cell.font, color: { argb: 'FFD97706' } };
        } else {
          cell.alignment = { horizontal: 'center', vertical: 'top' };
        }
      });
    });
  });

  // ── Column widths ──────────────────────────────────────────────────────────
  ws.columns = [
    { width: 6 },
    { width: 10 },
    { width: 25 },
    ...allDates.map(() => ({ width: 5 })),
    { width: 14 },
    { width: 14 },
  ];

  ws.views = [{ state: 'frozen', xSplit: 3, ySplit: 4 }];

  // ── Export ─────────────────────────────────────────────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Staff_Attendance_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
