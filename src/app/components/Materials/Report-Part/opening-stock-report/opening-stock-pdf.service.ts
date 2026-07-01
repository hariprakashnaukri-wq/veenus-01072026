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
  materialHeadName?: string;
  materialSubHead?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',      'center'),
  th('Material'),
  th('Unit',      'center'),
  th('Stock Qty', 'right'),
  th('Rate',      'right'),
  th('Amount',    'right'),
  th('Remarks'),
  th('Prepared By'),
].join('\n');

export async function generateOpeningStockPDF(
  reportResult: any,
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {

  const report: ReportDefinition = {
    title: 'Opening Stock Details',
    subtitle: 'Material Inventory Report',

    fromDate: filters.fromDate,
    toDate:   filters.toDate,

    filename: 'Opening_Stock_Report.pdf',

    reportFooterLabel: 'Opening Stock Report',

    config,

    filters: [
      { label: 'Project',           value: filters.projectName       || 'All' },
      { label: 'Site',              value: filters.siteName          || 'All' },
      { label: 'Material Head',     value: filters.materialHeadName  || 'All' },
      { label: 'Material Sub Head', value: filters.materialSubHead   || 'All' },
    ],

    colgroupHtml: `
<col style="width:5%"/>   <!-- S.No      -->
<col style="width:28%"/>  <!-- Material  -->
<col style="width:7%"/>   <!-- Unit      -->
<col style="width:9%"/>   <!-- Stock Qty -->
<col style="width:10%"/>  <!-- Rate      -->
<col style="width:12%"/>  <!-- Amount    -->
<col style="width:19%"/>  <!-- Remarks   -->
<col style="width:10%"/>  <!-- Prepared By -->`,

    columnHeadersHtml,

    tableBodyHtml: buildTableBody(
      reportResult.projects,
      reportResult.netTotalQty,
      reportResult.netTotalAmount,
    ),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-slate-500! text-[9px]! leading-none!';
const firstCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const lastCell  = `${cellBase} border-t-0 border-b border-l border-r border-slate-200`;

function buildTableBody(
  projects:        any[],
  netTotalQty:     number,
  netTotalAmount:  number,
): string {
  let rows       = '';
  let sno        = 1;   
  let grandQty   = 0;
  let grandAmount= 0;

  // ── Level 1: Project loop ─────────────────────────────────────────────────
  projects.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    // ── Level 2: Site loop ──────────────────────────────────────────────────
    (proj.sites || []).forEach((site: any) => {
      const siteName = site.siteName?.trim() || '-';

      // ── Level 3: Stock entry loop ─────────────────────────────────────────
      (site.openStocks || []).forEach((stock: any) => {
        const stockNo      = stock.opStockNo?.trim()   || '-';
        const stockDate    = fmt(stock.entryDt         || '');
        const stockRemarks = stock.remarks?.trim()     || '';
        const preparedBy   = stock.createdBy?.trim()   || '';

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
      OPS No : ${esc(stockNo)} &nbsp;&bull;&nbsp; Date : ${esc(stockDate)}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${otherCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(stockRemarks)}
  </td>
  <td class="text-left px-2 py-[3px] ${lastCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(preparedBy)}
  </td>
</tr>`;

        (stock.materials || []).forEach((mat: any) => {
          const qty    = Number(mat.opStockQty) || 0;
          const rate   = Number(mat.rate)       || 0;
          const amount = Number(mat.amount)     || 0;

          // Accumulate for grand total
          grandQty    += qty;
          grandAmount += amount;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.scaleName || '')}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(qty)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(rate)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(amount)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}"></td>`;  // Remarks (stock-level value shown in group header)
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;   // Prepared By (shown in group header)
          rows += `</tr>`;
        });
      });
    });
  }); 

  const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100  border-b border-slate-200 px-2 py-[4px]';
  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-r-0 "style="font-weight:700; word-break:break-all;" >GRAND TOTAL</td>
 <td class="${totalCell} text-right border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandQty)}</td>
  <td class="${totalCell}  border-r-0"></td>
  <td class="${totalCell} text-right tabular-nums border-r-0 " style="font-weight:700; word-break:break-all;">${fmtDec(grandAmount)}</td>
  <td class="${totalCell}  border-r-0"></td>
  <td class="${totalCell} border-r">${''}</td>
</tr>`;

  return rows;
}
