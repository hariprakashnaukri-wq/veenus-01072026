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

export interface PendingTransferAckPdfFilters {
  fromDate: string;
  toDate: string;
  fromProjectName?: string;
  toProjectName?: string;
  siteName?: string;
  materialName?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',         'center'),
  th('Material'),
  th('Unit',         'center'),
  th('Transfer Qty', 'right'),
  th('Balance Qty',  'right'),
  th('Prepared By'),
].join('\n');

export function generatePendingTransferAckPDF(
  reportData: any[],
  filters: PendingTransferAckPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Pending Transfer Acknowledgement Report',
    subtitle:          'Transfer Acknowledgement Pending Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Pending_Transfer_Acknowledgement_Report.pdf',
    reportFooterLabel: 'Pending Transfer Acknowledgement Report',
    config,
    filters: [
      { label: 'From Project', value: filters.fromProjectName || 'All' },
      { label: 'To Project',   value: filters.toProjectName   || 'All' },
      { label: 'Material',     value: filters.materialName    || 'All' },
    ],
    colgroupHtml: `
<col style="width:5%"/>
<col style="width:44%"/>
<col style="width:9%"/>
<col style="width:14%"/>
<col style="width:14%"/>
<col style="width:14%"/>`,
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
  let grandAckQty = 0;
  let grandBalQty = 0;

  reportData.forEach((proj: any) => {
    const fromProject = proj.fromProject?.trim() || '-';

    (proj.siteName || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.transfers || []).forEach((transfer: any) => {
        const transferNo = transfer.transferNo?.trim() || '-';
        const entryDate  = fmt(transfer.entryDate      || '');
        const toProject  = transfer.toProject?.trim()  || '-';
        const preparedBy = transfer.createdBy?.trim()  || '';

        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="5"
      style="padding:0; border:none; border-left:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0;">
    <div class="bg-blue-50 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; text-transform:uppercase;">
      From Project : ${esc(fromProject)}
    </div>
    <div class="bg-blue-50/80 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      From Site : ${esc(siteName)}
    </div>
    <div class="bg-blue-50/70 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Transfer No : ${esc(transferNo)} &nbsp;&bull;&nbsp; Transfer Date : ${esc(entryDate)}
    </div>
    <div class="bg-blue-50/60 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      To Project : ${esc(toProject)}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${lastCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(preparedBy)}
  </td>
</tr>`;

        (transfer.materials || []).forEach((mat: any) => {
          const ackQty = Number(mat.ackQty) || 0;
          const balQty = Number(mat.balQty) || 0;

          grandAckQty += ackQty;
          grandBalQty += balQty;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.scaleName || '')}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(ackQty)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(balQty)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
          rows += `</tr>`;
        });
      });
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-r-0" style="font-weight:700; word-break:break-all;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandAckQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandBalQty)}</td>
  <td class="${totalCell} border-r"                                                    style="font-weight:700;"></td>
</tr>`;

  return rows;
}
