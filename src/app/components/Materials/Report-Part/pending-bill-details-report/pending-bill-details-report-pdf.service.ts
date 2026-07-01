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

const fmtNullable = (v: any): string => {
  if (v === null || v === undefined) return '-';
  const n = Number(v);
  if (isNaN(n)) return '-';
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',        'center'),
  th('Material'),
  th('Unit',        'center'),
  th('PO Qty',      'right'),
  th('PO Amt',      'right'),
  th('IN Qty',      'right'),
  th('Bill Qty',    'right'),
  th('Bill Amt',    'right'),
  th('Bal Qty',     'right'),
  th('Bal Amt',     'right'),
  th('Prepared By'),
].join('\n');

export function generatePendingBillDetailsPDF(
  reportData: any[],
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Pending Bill Details Report',
    subtitle:          'Purchase Order Pending Bill Summary',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Pending_Bill_Details_Report.pdf',
    reportFooterLabel: 'Pending Bill Details Report',
    config,
    filters: [
      { label: 'Project',       value: filters.projectName      || 'All' },
      { label: 'Site',          value: filters.siteName         || 'All' },
      { label: 'Supplier',      value: filters.supplierName     || 'All' },
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Material Sub',  value: filters.materialSubName  || 'All' },
      { label: 'Material',      value: filters.materialName     || 'All' },
    ],
    colgroupHtml: `
<col style="width:4%"/>
<col style="width:19%"/>
<col style="width:6%"/>
<col style="width:8%"/>
<col style="width:9%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:9%"/>
<col style="width:7%"/>
<col style="width:9%"/>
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
  let rows         = '';
  let sno          = 1;
  let grandPoQty   = 0;
  let grandPoAmt   = 0;
  let grandInQty   = 0;
  let grandBillQty = 0;
  let grandBillAmt = 0;
  let grandBalQty  = 0;
  let grandBalAmt  = 0;

  reportData.forEach((siteData: any) => {
    const siteName = siteData.siteName?.trim() || '-';

    (siteData.supplierName || []).forEach((supplierData: any) => {
      const supplierName = supplierData.supplierName?.trim() || '-';

      (supplierData.transfers || []).forEach((transfer: any) => {
        const poNo       = transfer.purchaseOrdNo?.trim() || '-';
        const poDate     = transfer.purchaseOrdDate
          ? new Date(transfer.purchaseOrdDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
          : '-';
        const preparedBy = transfer.createdBy?.trim() || '';

        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="10"
      style="padding:0; border:none; border-left:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0;">
    <div class="bg-blue-50 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; text-transform:uppercase;">
      Site : ${esc(siteName)}
    </div>
    <div class="bg-blue-50/80 py-[7px] px-2"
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
          const poQty   = Number(mat.qty)     || 0;
          const poAmt   = Number(mat.rate)    || 0;
          const inQty   = Number(mat.inqty)   || 0;
          const billQty = Number(mat.billQty) || 0;
          const billAmt = Number(mat.billAmt) || 0;
          const balQty  = mat.balQty !== null && mat.balQty !== undefined ? Number(mat.balQty) : null;
          const balAmt  = mat.balAmt !== null && mat.balAmt !== undefined ? Number(mat.balAmt) : null;

          grandPoQty   += poQty;
          grandPoAmt   += poAmt;
          grandInQty   += inQty;
          grandBillQty += billQty;
          grandBillAmt += billAmt;
          if (balQty !== null) grandBalQty += balQty;
          if (balAmt !== null) grandBalAmt += balAmt;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
rows += `<td class="text-center px-2 py-[3px] ${otherCell}" style="word-break:break-word;">${esc(mat.scaleName || '-')}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtDec(poQty)}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtDec(poAmt)}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtDec(inQty)}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtDec(billQty)}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtDec(billAmt)}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtNullable(balQty)}</td>`;
rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums" style="word-break:break-word;">${fmtNullable(balAmt)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
          rows += `</tr>`;
        });
      });
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-r-0" style="font-weight:700; word-break:break-all;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandPoQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandPoAmt)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandInQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandBillQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandBillAmt)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandBalQty)}</td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                          style="font-weight:700; word-break:break-all;">${fmtDec(grandBalAmt)}</td>
  <td class="${totalCell} border-r"                                                    style="font-weight:700;"></td>
</tr>`;

  return rows;
}
