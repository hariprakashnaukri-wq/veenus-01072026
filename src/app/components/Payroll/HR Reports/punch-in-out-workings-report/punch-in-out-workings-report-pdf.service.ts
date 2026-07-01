import {
  generatePDF,
  PdfConfig,
  esc,
  ReportDefinition,
} from '../../../../services/form/report-pdf-generator';

export interface PunchInOutWorkingsPdfFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  employeeName?: string;
  reportType: string;
}

const fmtDate = (iso: string): string => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

// Date Wise: S.No + 11 cols = 12 total (group by date, show employee name in rows)
const DATE_COL_COUNT = 12;
// Employee Wise: S.No + 11 cols = 12 total (group by employee, show date in rows)
const EMP_COL_COUNT = 12;

const dateColgroupHtml = `
<col style="width:4%"/>
<col style="width:15%"/>
<col style="width:13%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:10%"/>`;

const empColgroupHtml = `
<col style="width:4%"/>
<col style="width:12%"/>
<col style="width:11%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:15%"/>`;

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const dateColumnHeadersHtml = [
  th('S.No', 'center'),
  th('Employee Name'),
  th('Designation'),
  th('Punch In', 'center'),
  th('Punch Out', 'center'),
  th('Working Hrs', 'center'),
  th('Net Hrs', 'center'),
  th('Net Mins', 'center'),
  th('OT Hrs', 'center'),
  th('OT Mins', 'center'),
  th('Late Hrs', 'center'),
  th('Late Mins', 'center'),
].join('\n');

const empColumnHeadersHtml = [
  th('S.No', 'center'),
  th('Date', 'center'),
  th('Designation'),
  th('Punch In', 'center'),
  th('Punch Out', 'center'),
  th('Working Hrs', 'center'),
  th('Net Hrs', 'center'),
  th('Net Mins', 'center'),
  th('OT Hrs', 'center'),
  th('OT Mins', 'center'),
  th('Late Hrs', 'center'),
  th('Late Mins', 'center'),
].join('\n');

export function generatePunchInOutWorkingsPDF(
  reportData: any[],
  filters: PunchInOutWorkingsPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<void> {
  const isEmployeeWise = filters.reportType === 'E';

  const report: ReportDefinition = {
    title: 'Punch In Out Working Report',
    subtitle: isEmployeeWise ? 'Employee Wise' : 'Date Wise',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Punch_In_Out_Working_Report.pdf',
    reportFooterLabel: 'Punch In Out Working Report',
    config,
    filters: [
      { label: 'Company', value: filters.companyName || 'All' },
      { label: 'Employee', value: filters.employeeName || 'All' },
      { label: 'Report Type', value: isEmployeeWise ? 'Employee Wise' : 'Date Wise' },
    ],
    colgroupHtml: isEmployeeWise ? empColgroupHtml : dateColgroupHtml,
    columnHeadersHtml: isEmployeeWise ? empColumnHeadersHtml : dateColumnHeadersHtml,
    tableBodyHtml: isEmployeeWise
      ? buildEmployeeWiseBody(reportData)
      : buildDateWiseBody(reportData),
  };

  return generatePDF(report);
}

const cellBase = 'font-normal! text-black text-xs!';
const firstCell = `${cellBase} border-t border-l-0 border-slate-200 border-r-0 border-b-0`;
const otherCell = `${cellBase} border-t border-l  border-slate-200 border-r-0 border-b-0`;

let snoCounter = 0;

function dateDetailRow(d: any): string {
  snoCounter++;
  return `
<tr class="bg-white avoid-break">
  <td class="text-center px-1 py-[3px] ${firstCell}">${snoCounter}</td>
  <td class="text-left   px-2 py-[3px] ${otherCell}">${esc(d.employeeName || '-')}</td>
  <td class="text-left   px-2 py-[3px] ${otherCell}">${esc(d.designation || '-')}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${esc(d.punchIn || '-')}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${esc(d.punchOut || '-')}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.workingHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.netHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.netMins ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.otHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.otMins ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.lateHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.lateMins ?? '-'}</td>
</tr>`;
}

function empDetailRow(d: any): string {
  snoCounter++;
  return `
<tr class="bg-white avoid-break">
  <td class="text-center px-1 py-[3px] ${firstCell}">${snoCounter}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${esc(fmtDate(d.date || ''))}</td>
  <td class="text-left   px-2 py-[3px] ${otherCell}">${esc(d.designation || '-')}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${esc(d.punchIn || '-')}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${esc(d.punchOut || '-')}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.workingHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.netHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.netMins ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.otHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.otMins ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.lateHrs ?? '-'}</td>
  <td class="text-center px-2 py-[3px] ${otherCell}">${d.lateMins ?? '-'}</td>
</tr>`;
}

function buildDateWiseBody(reportData: any[]): string {
  let rows = '';
  snoCounter = 0;

  reportData.forEach((group: any) => {
    const displayDate = fmtDate(group.punchInDate || '');

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${DATE_COL_COUNT}" class="bg-blue-50 text-black px-3 py-[6px]"
      style="font-size:11px; font-weight:600; letter-spacing:0.03em; border:none; border-top:1px solid #e2e8f0;">
    Date : ${esc(displayDate)}
  </td>
</tr>`;

    (group.details || []).forEach((d: any) => {
      rows += dateDetailRow(d);
    });
  });

  return rows;
}

function buildEmployeeWiseBody(reportData: any[]): string {
  let rows = '';
  snoCounter = 0;

  reportData.forEach((group: any) => {
    const empName = (group.employeeName || '').trim() || '-';

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${EMP_COL_COUNT}" class="bg-blue-50 text-black px-3 py-[6px]"
      style="font-size:11px; font-weight:600; letter-spacing:0.03em; border:none; border-top:1px solid #e2e8f0;">
    Employee : ${esc(empName)}
  </td>
</tr>`;

    (group.details || []).forEach((d: any) => {
      rows += empDetailRow(d);
    });
  });

  return rows;
}
