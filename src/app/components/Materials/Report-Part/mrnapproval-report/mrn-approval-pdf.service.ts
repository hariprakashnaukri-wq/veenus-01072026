import {
  generatePDF,
  PdfConfig,
  esc,
  fmt,
  ReportDefinition,
} from '../../../../services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
  materialSubHead?: string;
  materialName?: string;
  approvalType?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',        'center'),
  th('Material'),
  th('Unit',        'center'),
  th('Req Qty',     'right'),
  th('App Qty',     'right'),
  th('App Type',    'center'),
  th('Remarks'),
  th('Prepared By'),
].join('\n');

export async function generateMRNApprovalPDF(
  reportData: any[],
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Material Request - Approval Detailed Report',
    subtitle:          'Material Inventory Report',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Material_Request_Approval_Detailed_Report.pdf',
    reportFooterLabel: 'Material Request - Approval Detailed Report',
    config,
    filters: [
      { label: 'Project',          value: filters.projectName      || 'All' },
      { label: 'Site',             value: filters.siteName         || 'All' },
      { label: 'Material Head',    value: filters.materialHeadName || 'All' },
      { label: 'Material SubHead', value: filters.materialSubHead  || 'All' },
      { label: 'Material',         value: filters.materialName     || 'All' },
      { label: 'Approval Type',    value: filters.approvalType     || 'All' },
    ],
    colgroupHtml: `
<col style="width:5%"/>
<col style="width:24%"/>
<col style="width:7%"/>
<col style="width:9%"/>
<col style="width:9%"/>
<col style="width:10%"/>
<col style="width:21%"/>
<col style="width:15%"/>`,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-slate-500! text-[9px]! leading-none!';
const firstCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const lastCell  = `${cellBase} border-t-0 border-b border-l border-r border-slate-200`;

const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[]): string {
  let rows        = '';
  let sno         = 1;
  let grandReqQty = 0;
  let grandAppQty = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    const siteGroups: Record<string, any[]> = {};
    (proj.requestTypes || []).forEach((req: any) => {
      const site = req.siteName || '';
      (siteGroups[site] = siteGroups[site] || []).push(req);
    });

    Object.keys(siteGroups).forEach((siteName) => {
      siteGroups[siteName].forEach((req: any) => {

        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="6"
      style="padding:0; border:none; border-left:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0;">
    <div class="bg-blue-50 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; text-transform:uppercase;">
      Project : ${esc(projectName)}
    </div>
    <div class="bg-blue-50/80 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Site : ${esc(siteName || '-')}
    </div>
    <div class="bg-blue-50/60 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Req Ord No : ${esc(req.reqOrdNo || '-')} &nbsp;&bull;&nbsp; Req Ord Date : ${fmt(req.reqOrdDate || '')}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${otherCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(req.remarks || '')}
  </td>
  <td class="text-left px-2 py-[3px] ${lastCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(req.createdBy || '')}
  </td>
</tr>`;

        (req.materials || []).forEach((mat: any) => {
          const reqQty = Number(mat.reqQty) || 0;
          const appQty = Number(mat.Qty)    || 0;
          grandReqQty += reqQty;
          grandAppQty += appQty;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.scaleName || '')}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(reqQty)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(appQty)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.approveTypeName || '')}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}"></td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
          rows += `</tr>`;
        });
      });
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-r-0 "style="font-weight:700; word-break:break-all;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandReqQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandAppQty)}</td>
  <td class="${totalCell} border-r-0"></td>
  <td class="${totalCell} border-r-0"></td>
  <td class="${totalCell} border-r"></td>
</tr>`;

  return rows;
}
