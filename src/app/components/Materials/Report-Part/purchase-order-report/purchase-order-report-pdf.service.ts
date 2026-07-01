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

export interface PurchaseOrderPdfFilters {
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
  th('Qty',         'right'),
  th('Rate',        'right'),
  th('Amount',      'right'),
  th('Tax %',       'right'),
  th('Tax Amount',  'right'),
  th('Net Amount',  'right'),
  th('Prepared By'),
].join('\n');

export function generatePurchaseOrderPDF(
  result: any,
  filters: PurchaseOrderPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Purchase Order Report',
    subtitle:          'Purchase Order Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Purchase_Order_Report.pdf',
    reportFooterLabel: 'Purchase Order Report',
    config,
    filters: [
      { label: 'Project',   value: filters.projectName      || 'All' },
      { label: 'Site',      value: filters.siteName         || 'All' },
      { label: 'Supplier',  value: filters.supplierName     || 'All' },
      { label: 'Mat. Head', value: filters.materialHeadName || 'All' },
      { label: 'Mat. Sub',  value: filters.materialSubName  || 'All' },
      { label: 'Material',  value: filters.materialName     || 'All' },
    ],
    colgroupHtml: `
<col style="width:4%"/>
<col style="width:22%"/>
<col style="width:6%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:9%"/>
<col style="width:6%"/>
<col style="width:11%"/>
<col style="width:12%"/>
<col style="width:16%"/>`,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(result.projects ?? [], result.overallNetAmount ?? 0),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-slate-500! text-[9px]! leading-none!';
const firstCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const lastCell  = `${cellBase} border-t-0 border-b border-l border-r border-slate-200`;

const suppTotalCell     = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r-0 border-slate-200 px-2 py-[4px]';
const suppTotalLastCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r  border-slate-200 px-2 py-[4px]';
const projTotalCell     = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r-0 border-slate-200 px-2 py-[4px]';
const projTotalLastCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-l border-r  border-slate-200 px-2 py-[4px]';

const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[], overallNetAmount: number): string {
  let rows           = '';
  let sno            = 1;
  let grandQty       = 0;
  let grandAmount    = 0;
  let grandTaxAmount = 0;
  let grandNetAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName  = proj.projectName?.trim() || '-';
    let projQty        = 0;
    let projAmount     = 0;
    let projTaxAmount  = 0;
    let projNetAmount  = 0;

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierLabel  = supplierData.supplierName?.trim() || '-';
      const suppNetTotal   = Number(supplierData.supplierwiseTotal) || 0;
      let suppQty          = 0;
      let suppAmount       = 0;
      let suppTaxAmount    = 0;

      (supplierData.transfers || []).forEach((transfer: any) => {
        const purOrdNo        = transfer.purOrdNo || '-';
        const purchaseOrdDate = transfer.purchaseOrdDate ? fmt(transfer.purchaseOrdDate) : '';
        const preparedBy      = transfer.createdBy?.trim() || '';

        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="9"
      style="padding:0; border:none; border-left:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0;">
    <div class="bg-blue-50 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; text-transform:uppercase;">
      Project : ${esc(projectName)}
    </div>
    <div class="bg-blue-50/80 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Supplier : ${esc(supplierLabel)}
    </div>
    <div class="bg-blue-50/60 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      PO No : ${esc(purOrdNo)} &nbsp;&bull;&nbsp; PO Date : ${esc(purchaseOrdDate)}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${lastCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(preparedBy)}
  </td>
</tr>`;

        (transfer.materials || []).forEach((mat: any) => {
          const qty       = Number(mat.qty)       || 0;
          const rate      = Number(mat.rate)      || 0;
          const amount    = qty * rate;
          const taxPer    = Number(mat.taxPer)    || 0;
          const taxAmount = Number(mat.taxAmount) || 0;
          const netAmount = Number(mat.netAmount) || 0;

          suppQty        += qty;
          suppAmount     += amount;
          suppTaxAmount  += taxAmount;
          projQty        += qty;
          projAmount     += amount;
          projTaxAmount  += taxAmount;
          projNetAmount  += netAmount;
          grandQty       += qty;
          grandAmount    += amount;
          grandTaxAmount += taxAmount;
          grandNetAmount += netAmount;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.scaleName || '')}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(qty)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(rate)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(amount)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(taxPer)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(taxAmount)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(netAmount)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
          rows += `</tr>`;
        });
      });

    
      rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" class="${suppTotalCell} text-right uppercase tracking-wide" style="word-break:break-all;">${esc(supplierLabel)} Total</td>
  <td class="${suppTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(suppQty)}</td>
  <td class="${suppTotalCell}"></td>
  <td class="${suppTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(suppAmount)}</td>
  <td class="${suppTotalCell}"></td>
  <td class="${suppTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(suppTaxAmount)}</td>
  <td class="${suppTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(suppNetTotal)}</td>
  <td class="${suppTotalLastCell}"></td>
</tr>`;
    });


    rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" class="${projTotalCell} text-right uppercase tracking-wide" style="word-break:break-all;">${esc(projectName)} Total</td>
  <td class="${projTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(projQty)}</td>
  <td class="${projTotalCell}"></td>
  <td class="${projTotalCell} text-right tabular-nums"  style="word-break:break-all;">${fmtDec(projAmount)}</td>
  <td class="${projTotalCell}"></td>
  <td class="${projTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(projTaxAmount)}</td>
  <td class="${projTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(projNetAmount)}</td>
  <td class="${projTotalLastCell}"></td>
</tr>`; 
  });

rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-l" style="font-weight:700;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandQty)}</td>
  <td class="${totalCell} border-l border-slate-200" style="font-weight:700;"></td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandAmount)}</td>
  <td class="${totalCell} border-l border-slate-200" style="font-weight:700;"></td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandTaxAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(overallNetAmount)}</td>
  <td class="${totalCell} border-l border-r border-slate-200" style="font-weight:700;"></td>
</tr>`;

  return rows;
}
