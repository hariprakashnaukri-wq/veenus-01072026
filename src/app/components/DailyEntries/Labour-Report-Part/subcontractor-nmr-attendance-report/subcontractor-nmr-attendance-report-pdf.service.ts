import {
  generatePDF,
  PdfConfig,
  esc,
  ReportDefinition,
} from '../../../../services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  labourName?: string;
  workType?: string;
}

const COL_COUNT = 11;

const colgroupHtml = `
<col style="width:16%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:9%"/>
<col style="width:8%"/>
<col style="width:9%"/>
<col style="width:8%"/>
<col style="width:9%"/>
<col style="width:11%"/>`;

const th = (label: string, align = 'left', wrap = false, paddingLeft = 4) =>
  `<th style="padding:3px 4px 3px ${paddingLeft}px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;color:#fff;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}">${label}</th>`;

const columnHeadersHtml = [
  th('Category', 'left', false, 12),
  th('Nos', 'right'),
  th('Rate', 'right'),
  th('Extra', 'right'),
  th('MOR OT Hrs', 'right', true),
  th('MOR OT Amt', 'right', true),
  th('EVE OT Hrs', 'right', true),
  th('EVE OT Amt', 'right', true),
  th('Extra Amt', 'right', true),
  th('Amount', 'right'),
  th('Remarks', 'left'),
].join('\n');

export function generateSubContAttPDF(
  reportData: any[],
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
  preOpenedWin?: Window | null,
): Promise<void> {
  const report: ReportDefinition = {
    title: 'Subcontractor NMR Attendance Report',
    subtitle: 'Sub Contractor Attendance Details',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Subcontractor_NMR_Attendance_Report.pdf',
    reportFooterLabel: 'Subcontractor NMR Attendance Report',
    config,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Site', value: filters.siteName || 'All' },
      { label: 'Labour', value: filters.labourName || 'All' },
      { label: 'Work Type', value: filters.workType || 'All' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report, preOpenedWin);
}

const cellBase = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyle = 'font-size:9px;color:#000;padding:5px 4px;';
const tdStyleWrap = 'font-size:9px;color:#000;padding:5px 4px;word-break:break-word;';
const tdStyleNum = 'font-size:9px;color:#000;padding:5px 4px;text-align:right;';

const totalStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;';
const totalNumStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

function buildTableBody(reportData: any[]): string {
  let rows = '';
  let grandAmt = 0;
  let grandMorOtAmt = 0;
  let grandEveOtAmt = 0;
  let grandNos = 0;

  reportData.forEach((proj: any) => {


    const projectName = proj.projectName?.trim() || '-';

    rows += `
        <tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
          <td colspan="${COL_COUNT}"
              style="padding:0; border:none; border-top:1px solid #e2e8f0;">
            <div class="bg-blue-50 px-3 py-[7px]"
                style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
              Project : ${esc(projectName)}
            </div>
          </td>
        </tr>`;

    (proj.labrAttnDate || []).forEach((dateGroup: any) => {
      const attnDate = dateGroup.labrAttnDate || '-';
      rows += `
          <tr class="avoid-break group-header" style="page-break-inside:avoid;">
            <td colspan="${COL_COUNT}"
                style="padding:0; border:none; border-top:1px solid #e2e8f0;">
              <div class="bg-blue-50/80 px-3 py-[6px]"
                  style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
                Date : ${esc(attnDate)}
              </div>
            </td>
          </tr>`;

      (dateGroup.transfers || []).forEach((transfer: any) => {
        const labour = transfer.labour || {};
        const labourName = labour.labourName?.trim() || '-';
        const labrattnNo = labour.labrattnNo || '-';
        const workshift = labour.workshift?.trim() || '-';

        rows += `
            <tr class="avoid-break group-header" style="page-break-inside:avoid;">
              <td colspan="${COL_COUNT}"
                  style="padding:0; border:none; border-top:1px solid #e2e8f0;">
                <div class="bg-blue-50/60 px-3 py-[5px]"
                    style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
                  <span style="font-weight:500;">No:</span> ${esc(labrattnNo)}
                  &nbsp;&nbsp;&bull;&nbsp;&nbsp;
                  <span style="font-weight:500;">Labour Name:</span> ${esc(labourName)}
                  &nbsp;&nbsp;&bull;&nbsp;&nbsp;
                  <span style="font-weight:500;">Workshift:</span> ${esc(workshift)}
                </div>
              </td>
            </tr>`;

        (transfer.category || []).forEach((cat: any) => {
          const nos = Number(cat.nos) || 0;
          const rate = Number(cat.rate) || 0;
          const extra = Number(cat.extra) || 0;
          const morotHrs = Number(cat.morotHrs) || 0;
          const morotAmt = Number(cat.morotAmt) || 0;
          const eveotHrs = Number(cat.eveotHrs) || 0;
          const eveotAmt = Number(cat.eveotAmt) || 0;
          const extraAmt = Number(cat.extraAmt) || 0;
          const amount = Number(cat.amount) || 0;
          const remark = cat.remark || '';

          grandAmt += amount;
          grandMorOtAmt += morotAmt;
          grandEveOtAmt += eveotAmt;
          grandNos += nos;

          rows += `
            <tr class="bg-white avoid-break">
              <td class="text-left  ${firstCell}" style="${tdStyleWrap}padding-left:12px;">${esc(cat.categoryName || '-')}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(nos)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(rate)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(extra)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(morotHrs)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(morotAmt)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(eveotHrs)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(eveotAmt)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(extraAmt)}</td>
              <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(amount)}</td>
              <td class="text-left  ${otherCell}" style="${tdStyleWrap}">${esc(remark)}</td>
            </tr>`;
        });
      });

    });
  });



  rows += `
      <tr class="avoid-break">
        <td style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
        <td style="${totalNumStyle}">${fmtDec(grandNos)}</td>
        <td style="${totalStyle}"></td>
        <td style="${totalStyle}"></td>
        <td style="${totalStyle}"></td>
        <td style="${totalNumStyle}">${fmtDec(grandMorOtAmt)}</td>
        <td style="${totalStyle}"></td>
        <td style="${totalNumStyle}">${fmtDec(grandEveOtAmt)}</td>
        <td style="${totalStyle}"></td>
        <td style="${totalNumStyle}">${fmtDec(grandAmt)}</td>
        <td style="${totalStyle}"></td>
      </tr>`;

  return rows;
}
