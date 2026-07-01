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

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialName?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',          'center'),
  th('Material Name'),
  th('Unit',          'center'),
  th('Qty',           'right'),
  th('Rate',          'right'),
  th('Amount',        'right'),
  th('Prepared By'),
].join('\n');

export function generateQtyRateFixingPDF(
  reportData: any[],
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {

  const report: ReportDefinition = {
    title:             'Qty Rate Fixing Report',
    subtitle:          'Material Qty Rate Fixing Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Qty_Rate_Fixing_Report.pdf',
    reportFooterLabel: 'Qty Rate Fixing Report',
    config,
    filters: [
      { label: 'Project',  value: filters.projectName  || 'All' },
      { label: 'Site',     value: filters.siteName     || 'All' },
      { label: 'Material', value: filters.materialName || 'All' },
    ],
    colgroupHtml: `
<col style="width:5%"/>
<col style="width:30%"/>
<col style="width:7%"/>
<col style="width:10%"/>
<col style="width:12%"/>
<col style="width:18%"/>
<col style="width:18%"/>`,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase      = 'font-normal! text-slate-500! text-[9px]! leading-none!';
const firstCell     = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const otherCell     = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const lastCell      = `${cellBase} border-t-0 border-b border-l border-r border-slate-200`;

const siteTotalCell     = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r-0 border-slate-200 px-2 py-[4px]';
const siteTotalLastCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r  border-slate-200 px-2 py-[4px]';
const projTotalCell     = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r-0 border-slate-200 px-2 py-[4px]';
const projTotalLastCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r  border-slate-200 px-2 py-[4px]';

const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[]): string {
  let rows     = '';
  let sno      = 1;
  let grandQty = 0;
  let grandAmt = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.site || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.transfers || []).forEach((transfer: any) => {
        const entryNo    = transfer.transferNo?.trim() || '-';
        const entryDate  = fmt(transfer.entryDate      || '');
        const fixType    = transfer.fixType?.trim()    || '';
        const preparedBy = transfer.createdBy?.trim()  || '';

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
      Site : ${esc(siteName)}
    </div>
    <div class="bg-blue-50/60 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Transfer No : ${esc(entryNo)} &nbsp;&bull;&nbsp; Date : ${esc(entryDate)}${fixType ? ` &nbsp;&bull;&nbsp; ${esc(fixType)}` : ''}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${lastCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(preparedBy)}
  </td>
</tr>`;

        (transfer.materials || []).forEach((mat: any) => {
          const qty  = Number(mat.qty)    || 0;
          const rate = Number(mat.rate)   || 0;
          const amt  = Number(mat.amount) || 0;
          grandQty += qty;
          grandAmt += amt;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(String(mat.scaleName ?? ''))}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(qty)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(rate)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(amt)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
          rows += `</tr>`;
        });
      });

    
      rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" class="${siteTotalCell} text-right uppercase tracking-wide" style="word-break:break-all;">${esc(siteName)} Total</td>
  <td class="${siteTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(siteData.siteTotalQty ?? 0)}</td>
  <td class="${siteTotalCell}"></td>
  <td class="${siteTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(siteData.siteTotalAmount ?? 0)}</td>
  <td class="${siteTotalLastCell}"></td>
</tr>`;
    });


    rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" class="${projTotalCell} text-right uppercase tracking-wide" style="word-break:break-all;">${esc(projectName)} Total</td>
  <td class="${projTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(proj.projectTotalQty ?? 0)}</td>
  <td class="${projTotalCell}"></td>
  <td class="${projTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(proj.projectTotalAmount ?? 0)}</td>
  <td class="${projTotalLastCell}"></td>
</tr>`;
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-r-0"style="font-weight:700; word-break:break-all;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandQty)}</td>
  <td class="${totalCell} border-r-0"></td>
  <td class="${totalCell} text-right tabular-nums border-r-0" style="font-weight:700; word-break:break-all;">${fmtDec(grandAmt)}</td>
  <td class="${totalCell} border-r"></td>
</tr>`;

  return rows;
}
