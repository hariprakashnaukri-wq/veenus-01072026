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

export interface PendingInwardPdfFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialName?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',       'center'),
  th('Material'),
  th('Unit',       'center'),
  th('PO Qty',     'right'),
  th('Inward Qty', 'right'),
  th('Bal Qty',    'right'),
  th('Delay Days', 'right'),
  th('Prepared By'),
].join('\n');

export function generatePendingInwardPDF(
  reportData: any[],
  filters: PendingInwardPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Pending Inward Details Report',
    subtitle:          'Pending PO Inward Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Pending_Inward_Details_Report.pdf',
    reportFooterLabel: 'Pending Inward Details Report',
    config,
    filters: [
      { label: 'Project',  value: filters.projectName  || 'All' },
      { label: 'Site',     value: filters.siteName     || 'All' },
      { label: 'Material', value: filters.materialName || 'All' },
    ],
    colgroupHtml: `
<col style="width:5%"/>
<col style="width:27%"/>
<col style="width:7%"/>
<col style="width:11%"/>
<col style="width:12%"/>
<col style="width:12%"/>
<col style="width:12%"/>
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
  let rows           = '';
  let sno            = 1;
  let grandPoQty     = 0;
  let grandInwardQty = 0;
  let grandBalQty    = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.site || []).forEach((siteData: any) => {
      const siteName = siteData.siteName?.trim() || '-';

      (siteData.supplier || []).forEach((supplierData: any) => {
        const supplierName = supplierData.supplierName?.trim() || '-';

        (supplierData.transfers || []).forEach((transfer: any) => {
          const poNo       = transfer.pono?.trim()              || '-';
          const poDate     = fmt(transfer.purchaseOrdDate       || '');
          const preparedBy = transfer.createdBy?.trim()         || '';

          rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="7"
      style="padding:0; border:none; border-left:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0;">
    <div class="bg-blue-50 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; text-transform:uppercase;">
      Project : ${esc(projectName)}
    </div>
    <div class="bg-blue-50/80 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Site : ${esc(siteName)}
    </div>
    <div class="bg-blue-50/70 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Supplier : ${esc(supplierName)}
    </div>
    <div class="bg-blue-50/60 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      PO No : ${esc(poNo)} &nbsp;&bull;&nbsp; PO Date : ${esc(poDate)}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${lastCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(preparedBy)}
  </td>
</tr>`;

          (transfer.materials || []).forEach((mat: any) => {
            const poQty     = Number(mat.qty)       || 0;
            const inwardQty = Number(mat.grnQty)    || 0;
            const balQty    = Number(mat.balQty)    || 0;
            const delayDays = Number(mat.delayDays) || 0;

            grandPoQty     += poQty;
            grandInwardQty += inwardQty;
            grandBalQty    += balQty;

            rows += `<tr class="bg-white avoid-break">`;
            rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
            rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
            rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.scaleName || '')}</td>`;
            rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(poQty)}</td>`;
            rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(inwardQty)}</td>`;
            rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(balQty)}</td>`;
            rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${delayDays}</td>`;
            rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
            rows += `</tr>`;
          });
        });
      });
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-r-0" style="font-weight:700; word-break:break-all;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandPoQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandInwardQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandBalQty)}</td>
  <td class="${totalCell} border-r-0"                                                  style="font-weight:700;"></td>
  <td class="${totalCell} border-r"                                                    style="font-weight:700;"></td>
</tr>`;

  return rows;
}
