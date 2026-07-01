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

export interface InwardReportFilters {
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
  th('S.No',       'center'),
  th('Material'),
  th('PO No',      'center'),
  th('Inward No',  'center'),
  th('DC No',      'center'),
  th('DC Date',    'center'),
  th('Unit',       'center'),
  th('Inward Qty', 'right'),
  th('Rate',       'right'),
  th('Amount',     'right'),
  th('Remarks'),
  th('Prepared By'),
].join('\n');

export function generateInwardReportPDF(
  reportData: any[],
  filters: InwardReportFilters,
  netTotal: number,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Inward Report',
    subtitle:          'Material Inward Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Inward_Report.pdf',
    reportFooterLabel: 'Inward Report',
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
<col style="width:16%"/>
<col style="width:10%"/>
<col style="width:9%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:6%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:10%"/>
<col style="width:7%"/>`,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData, netTotal),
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

function buildTableBody(reportData: any[], netTotal: number): string {
  let rows     = '';
  let sno      = 1;
  let grandQty = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierName = supplierData.supplierName?.trim() || '-';
      const preparedBy   = supplierData.createdBy?.trim()    || '';

      let suppQty = 0;
      let suppAmt = 0;

      (supplierData.transfers || []).forEach((transfer: any) => {
        const grnNo       = transfer.reqOrdNo?.trim()      || '-';
        const approveDate = fmt(transfer.approveDate       || '');

        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="10"
      style="padding:0; border:none; border-left:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0;">
    <div class="bg-blue-50 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; text-transform:uppercase;">
      Project : ${esc(projectName)}
    </div>
    <div class="bg-blue-50/80 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      Supplier : ${esc(supplierName)}
    </div>
    <div class="bg-blue-50/60 py-[7px] px-2"
         style="font-size:13px; font-weight:500; color:#000; border-top:1px solid #e2e8f0; text-transform:uppercase;">
      GRN No : ${esc(grnNo)} &nbsp;&bull;&nbsp; Date : ${esc(approveDate)}
    </div>
  </td>
  <td class="text-left px-2 py-[3px] ${otherCell}"
      style="border-top:none; border-bottom:1px solid #e2e8f0; word-break:break-word; overflow-wrap:break-word; vertical-align:top;">
    ${esc(String(transfer.remarks || ''))}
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

          suppQty  += qty;
          suppAmt  += amt;
          grandQty += qty;

          rows += `<tr class="bg-white avoid-break">`;
          rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.materialName?.trim() || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.pur_ord_No?.trim() || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(mat.manualInwNo?.trim() || '-')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.dcNo?.trim() || '-')}</td>`;
          rows += `<td class="text-center px-1 py-[3px] ${otherCell}">${fmt(mat.dcDate || '')}</td>`;
          rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(mat.scaleName?.trim() || '-')}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(qty)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(rate)}</td>`;
          rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(amt)}</td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${otherCell}"></td>`;
          rows += `<td class="text-left   px-2 py-[3px] ${lastCell}"></td>`;
          rows += `</tr>`;
        });
      });

      rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="7" class="${suppTotalCell} text-right uppercase tracking-wide" style="word-break:break-all;">${esc(supplierName)} Total</td>
  <td class="${suppTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(suppQty)}</td>
  <td class="${suppTotalCell}"></td>
  <td class="${suppTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(suppAmt)}</td>
  <td class="${suppTotalCell}"></td>
  <td class="${suppTotalLastCell}"></td>
</tr>`;
    });

    const projectTotal = Number(proj.projectTotal) || 0;
    rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="9" class="${projTotalCell} text-right uppercase tracking-wide" style="word-break:break-all;">${esc(projectName)} Total</td>
  <td class="${projTotalCell} text-right tabular-nums" style="word-break:break-all;">${fmtDec(projectTotal)}</td>
  <td class="${projTotalCell}"></td>
  <td class="${projTotalLastCell}"></td>
</tr>`;
  });

  rows += `
<tr class="avoid-break">
  <td colspan="7" class="${totalCell} text-right uppercase tracking-wide border-r-0" style="font-weight:700; word-break:break-all;">GRAND TOTAL</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r-0 border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandQty)}</td>
  <td class="${totalCell} border-r-0"                                                   style="font-weight:700;"></td>
  <td class="${totalCell} text-right tabular-nums border-r-0"                           style="font-weight:700; word-break:break-all;">${fmtDec(netTotal)}</td>
  <td class="${totalCell} border-r-0"                                                   style="font-weight:700;"></td>
  <td class="${totalCell} border-r"                                                     style="font-weight:700;"></td>
</tr>`;

  return rows;
}
