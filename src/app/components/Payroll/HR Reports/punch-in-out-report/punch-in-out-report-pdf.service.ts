import {
  generatePDF,
  PdfConfig,
  esc,
  ReportDefinition,
} from '../../../../services/form/report-pdf-generator';

export interface PunchInOutPdfFilters {
  fromDate: string;
  toDate: string;
  companyName?: string;
  staffName?: string;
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

// Staff Wise: 11 cols (no Emp No, no Staff Name — shown in group header)
const STAFF_COL_COUNT = 11;
// Date Wise: 13 cols (Punch No + Employee Name + Emp No + ...)
const DATE_COL_COUNT = 13;

const staffColgroupHtml = `
<col style="width:6%"/>   <!-- Date -->
<col style="width:11%"/>  <!-- Designation ↓ was 12% -->
<col style="width:9%"/>   <!-- Punch In Location ↓ was 10% -->
<col style="width:11%"/>  <!-- Punch In Address ↓ was 12% -->
<col style="width:7%"/>   <!-- Punch In -->
<col style="width:7%"/>   <!-- Punch Out -->
<col style="width:6%"/>   <!-- Punch Out Date -->
<col style="width:9%"/>   <!-- Punch Out Location ↓ was 10% -->
<col style="width:11%"/>  <!-- Punch Out Address ↓ was 12% -->
<col style="width:11%"/>  <!-- Today Task ↑ was 9% -->
<col style="width:12%"/>  <!-- Tomorrow Task ↑ was 9% -->`;

const dateColgroupHtml = `
<col style="width:7%"/>   <!-- Punch No -->
<col style="width:8%"/>   <!-- Employee Name -->
<col style="width:8%"/>   <!-- Emp No -->
<col style="width:7%"/>   <!-- Designation -->
<col style="width:7%"/>   <!-- Punch In Location -->
<col style="width:9%"/>   <!-- Punch In Address -->
<col style="width:6%"/>   <!-- Punch In -->
<col style="width:6%"/>   <!-- Punch Out -->
<col style="width:6%"/>   <!-- Punch Out Date -->
<col style="width:7%"/>   <!-- Punch Out Location -->
<col style="width:9%"/>   <!-- Punch Out Address -->
<col style="width:10%"/>  <!-- Today Task -->
<col style="width:10%"/>  <!-- Tomorrow Task -->`;

const th = (label: string, align = 'left', wrap = false) =>
  `<th style="padding:3px 4px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;color:#fff;bg-blue-700 ;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}" >${label}</th>`;
const staffColumnHeadersHtml = [
  th('Punch In Date', 'left', true),
  th('Designation'),
  th('Punch In Location','left', true),
  th('Punch In Address', 'left', true),
  th('Punch In Time', 'left', true),
  th('Punch Out Time', 'left', true),
  th('Punch Out Date', 'left', true),
  th('Punch Out Location','left', true),
  th('Punch Out Address', 'left', true),
  th('Today Task'),
  th('Tomorrow Task', 'left', true),
].join('\n');

const dateColumnHeadersHtml = [
  th('Punch No', 'left', true).replace('padding:3px 4px', 'padding:3px 4px 3px 12px'),
  th('Employee Name', 'left', true),
  th('Emp No', 'left', true),
  th('Designation', 'left', true),
  th('Punch In Location', 'left', true),
  th('Punch In Address', 'left', true),
  th('Punch In Time', 'left', true),
  th('Punch Out Time', 'left', true),
  th('Punch Out Date', 'left', true),
  th('Punch Out Location', 'left', true),
  th('Punch Out Address', 'left', true),
  th('Today Task', 'left', true),
  th('Tomorrow Task', 'left', true),
].join('\n');

export function generatePunchInOutPDF(
  reportData: any[],
  filters: PunchInOutPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 9 },
): Promise<void> {
  const isStaffWise = filters.reportType === 'S';

  const report: ReportDefinition = {
    title: 'Punch In & Out Report',
    subtitle: isStaffWise ? 'Employee Wise' : 'Date Wise',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Punch_In_Out_Report.pdf',
    reportFooterLabel: 'Punch In & Out Report',
    config,
    filters: [
      { label: 'Company', value: filters.companyName || 'All' },
      { label: 'Employee', value: filters.staffName || 'All' },
      { label: 'Report Type', value: isStaffWise ? 'Employee Wise' : 'Date Wise' },
    ],
    colgroupHtml: isStaffWise ? staffColgroupHtml : dateColgroupHtml,
    columnHeadersHtml: isStaffWise ? staffColumnHeadersHtml : dateColumnHeadersHtml,
    tableBodyHtml: isStaffWise
      ? buildStaffWiseBody(reportData, true)
      : buildDateWiseBody(reportData, true),
  };

  return generatePDF(report);
}

const cellBase = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

// Shared inline style for all cells
const tdStyle = 'font-size:9px;color:#000;line-height:1.2;padding:2px 4px;';
const tdStyleNowrap = 'font-size:9px;color:#000;line-height:1.2;padding:2px 6px;white-space:nowrap;';
const tdStyleWrap = 'font-size:9px;color:#000;line-height:1.2;padding:2px 4px;word-break:break-word;';
const tdStyleBreakAll = 'font-size:9px;color:#000;line-height:1.2;padding:2px 4px;word-break:break-all;';
// Add this one-off style for Punch Out Date cell only
const tdStyleDate = 'font-size:9px;color:#000;line-height:1.2;padding:2px 2px;white-space:nowrap;text-align:center;';
const tdStyleAddress = 'font-size:9px;color:#000;line-height:1.2;padding:6px 4px;word-break:break-word;';

function staffDetailRow(d: any): string {
  return `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyleNowrap}">${esc(fmtDate(d.punchInDate || ''))}</td>
  <td class="text-left ${otherCell}"  style="${tdStyle}">${esc(d.designation || '-')}</td>
  <td class="text-left ${otherCell}"  style="${tdStyleWrap}">${esc(d.punchInLocation || '-')}</td>
   <td class="text-left ${otherCell}" style="${tdStyleAddress}">${esc(d.punchINProjectAddress || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(d.punchIn || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(d.punchOut || '-')}</td>
 <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(fmtDate(d.punchOutDate || ''))}</td>
  <td class="text-left ${otherCell}"  style="${tdStyleWrap}">${esc(d.punchOutLocation || '-')}</td>
   <td class="text-left ${otherCell}" style="${tdStyleAddress}">${esc(d.punchOutProjectAddress || '-')}</td>
  <td class="text-left ${otherCell}"  style="${tdStyleWrap}">${esc(d.todayTask || '-')}</td>
 <td class="text-left ${otherCell}"  style="${tdStyleWrap};border-right:1px solid #e2e8f0;">${esc(d.tomorrowTask || '-')}</td>
</tr>`;
}

function dateDetailRow(d: any): string {
  return `
<tr class="bg-white avoid-break">
  <td class="text-left ${firstCell}" style="${tdStyleBreakAll}padding-left:12px;">${esc(d.punchNo || '-')}</td>
  <td class="text-left ${otherCell}" style="${tdStyle}">${esc(d.staffName || '-')}</td>
  <td class="text-left ${otherCell}" style="${tdStyleBreakAll}">${esc(d.empNo || '-')}</td>
  <td class="text-left ${otherCell}" style="${tdStyle}">${esc(d.designation || '-')}</td>
  <td class="text-left ${otherCell}" style="${tdStyleWrap}">${esc(d.punchInLocation || '-')}</td>
   <td class="text-left ${otherCell}" style="${tdStyleAddress}">${esc(d.punchINProjectAddress || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(d.punchIn || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(d.punchOut || '-')}</td>
<td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(fmtDate(d.punchOutDate || ''))}</td>
  <td class="text-left ${otherCell}" style="${tdStyleWrap}">${esc(d.punchOutLocation || '-')}</td>
  <td class="text-left ${otherCell}" style="${tdStyleAddress}">${esc(d.punchOutProjectAddress || '-')}</td>
  <td class="text-left ${otherCell}" style="${tdStyleWrap}">${esc(d.todayTask || '-')}</td>
<td class="text-left ${otherCell}" style="${tdStyleWrap};border-right:1px solid #e2e8f0;">${esc(d.tomorrowTask || '-')}</td>
</tr>`;
}

function buildStaffWiseBody(reportData: any[], showCompany = true): string {
  let rows = '';

  reportData.forEach((companyGroup: any) => {
    const companyName = (companyGroup.companyName || '').trim() || '-';

    if (showCompany) {
      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${STAFF_COL_COUNT}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:600; color:#1e3a5f;">
      Company : ${esc(companyName)}
    </div>
  </td>
</tr>`;
    }

    (companyGroup.staffs || []).forEach((staffGroup: any) => {
      const staffName = (staffGroup.staffName || '').trim() || '-';

      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${STAFF_COL_COUNT}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50/80 px-3 py-[6px]"
         style="font-size:11px; font-weight:600; color:#334155;">
      Employee : ${esc(staffName)}
    </div>
  </td>
</tr>`;

      (staffGroup.details || []).forEach((d: any) => {
        rows += staffDetailRow(d);
      });
    });
  });

  return rows;
}

function buildDateWiseBody(reportData: any[], showCompany = true): string {
  let rows = '';

  reportData.forEach((companyGroup: any) => {
    const companyName = (companyGroup.companyName || '').trim() || '-';

    if (showCompany) {
      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${DATE_COL_COUNT}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:600; color:#1e3a5f;">
      Company : ${esc(companyName)}
    </div>
  </td>
</tr>`;
    }

    (companyGroup.dates || []).forEach((dateGroup: any) => {
      const displayDate = dateGroup.punchInDate || '';

      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${DATE_COL_COUNT}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50/80 px-3 py-[6px]"
         style="font-size:11px; font-weight:600; color:#334155;">
      Punch In Date : ${esc(displayDate)}
    </div>
  </td>
</tr>`;

      (dateGroup.details || []).forEach((d: any) => {
        rows += dateDetailRow(d);
      });
    });
  });

  return rows;
}
