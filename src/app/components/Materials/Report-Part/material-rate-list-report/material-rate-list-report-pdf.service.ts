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

export interface MaterialRateListReportFilters {
  materialHeadName?: string;
  materialName?: string;
}

const th = (label: string, align = 'left') =>
  `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

const columnHeadersHtml = [
  th('S.No',            'center'),
  th('Last Billed Date','center'),
  th('Material Name'),
  th('Scale',           'center'),
  th('Rate',            'right'),
  th('S-GST %',         'right'),
  th('C-GST %',         'right'),
  th('Net Rate',        'right'),
  th('Prepared By'),
].join('\n');

export function generateMaterialRateListPDF(
  reportData: any[],
  filters: MaterialRateListReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Material Rate List Report',
    subtitle:          'Material Last Billed Rate Details',
    filename:          'Material_Rate_List_Report.pdf',
    reportFooterLabel: 'Material Rate List Report',
    showDateBadge:     false,
    config,
    filters: [
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Material',      value: filters.materialName     || 'All' },
    ],
    colgroupHtml: `
<col style="width:4%"/>
<col style="width:12%"/>
<col style="width:26%"/>
<col style="width:9%"/>
<col style="width:11%"/>
<col style="width:9%"/>
<col style="width:9%"/>
<col style="width:9%"/>
<col style="width:11%"/>`,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-slate-500! text-[9px]! leading-none!';
const firstCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
const lastCell  = `${cellBase} border-t-0 border-b border-l border-r border-slate-200`;

function buildTableBody(reportData: any[]): string {
  let rows = '';
   let sno = 1;   
  reportData.forEach((item: any) => {
    const netRate = Number(item.Netrate ?? 0);

    rows += `<tr class="bg-white avoid-break">`;
rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
    rows += `<td class="text-center px-2 py-[3px] ${otherCell}">${esc(item.BillDate || '-')}</td>`;
    rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(item.MaterialName || '-')}</td>`;
rows += `<td class="text-center px-2 py-[3px] ${otherCell}" style="word-break:break-word;">${esc(item.ScaleName || '-')}</td>`;
    rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.Rate ?? 0)}</td>`;
    rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.SGSTPer ?? 0)}</td>`;
    rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.CGSTPer ?? 0)}</td>`;
    rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(netRate)}</td>`;
rows += `<td class="text-left   px-2 py-[3px] ${lastCell}" style="word-break:break-word;">${esc(item.CreatedBy || '')}</td>`;
    rows += `</tr>`;
  });

  return rows;
}
