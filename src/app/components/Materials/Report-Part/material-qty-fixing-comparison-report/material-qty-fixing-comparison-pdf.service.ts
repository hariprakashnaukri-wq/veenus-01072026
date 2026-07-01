  import {
    generatePDF,
    PdfConfig,
    esc,
    ReportDefinition,
  } from '../../../../services/form/report-pdf-generator';

  const fmtDec = (v: any): string =>
    Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  export interface Filters {
    projectName?: string;
  }

  const th = (label: string, align = 'left') =>
    `<th style="padding:4px 6px;text-align:${align};" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${label}</th>`;

  const columnHeadersHtml = [
    th('S.No',        'center'),
    th('Descriptions'),
    th('UOM',         'center'),
    th('Qty Fixing',  'right'),
    th('Req Qty',     'right'),
    th('PO Qty',      'right'),
    th('Qty ++',      'right'),
    th('Qty --',      'right'),
    th('Inw Qty',     'right'),
    th('Bal Qty',     'right'),
    th('Prepared By'),
  ].join('\n');

  export function generateMaterialQtyFixingComparisonPDF(
    reportData: any[],
    filters: Filters,
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
  ): Promise<void> {
    const report: ReportDefinition = {
      title:             'Material Qty Fixing Comparison',
      subtitle:          'Qty Fixing vs Requirement vs PO vs Inward',
      filename:          'Material_Qty_Fixing_Comparison.pdf',
      reportFooterLabel: 'Material Qty Fixing Comparison',
      showDateBadge:     false,
      config,
      filters: [
        { label: 'Project', value: filters.projectName || 'All' },
      ],
      colgroupHtml: `
  <col style="width:5%"/><col style="width:22%"/><col style="width:7%"/><col style="width:9%"/>
  <col style="width:9%"/><col style="width:9%"/><col style="width:7%"/><col style="width:7%"/>
  <col style="width:7%"/><col style="width:7%"/><col style="width:11%"/>`,
      columnHeadersHtml,
      tableBodyHtml: buildTableBody(reportData),
    };

    return generatePDF(report);
  }

  const cellBase  = 'font-normal! text-slate-500! text-[9px]! leading-none!';
  const firstCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
  const otherCell = `${cellBase} border-t-0 border-b border-l border-slate-200 border-r-0`;
  const lastCell  = `${cellBase} border-t-0 border-b border-l border-r border-slate-200`;

  function buildTableBody(data: any[]): string {
    let rows = '';
    let sno  = 1;

    data.forEach((item: any) => {
      rows += `<tr class="bg-white avoid-break">`;
      rows += `<td class="text-center px-2 py-[3px] ${firstCell}">${sno++}</td>`;
      rows += `<td class="text-left   px-2 py-[3px] ${otherCell}" style="word-break:break-word;overflow-wrap:break-word;">${esc(item.MaterialName || '')}</td>`;
    rows += `<td class="text-center px-2 py-[3px] ${otherCell}" style="word-break:break-word;">${esc(item.ScaleName || '')}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.QtyFixing)}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.ReqQty)}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.POQty)}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.addQty)}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.lessQty)}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.InwQty)}</td>`;
      rows += `<td class="text-right  px-2 py-[3px] ${otherCell} tabular-nums">${fmtDec(item.BalQty)}</td>`;
rows += `<td class="text-left   px-2 py-[3px] ${lastCell}" style="word-break:break-word;">${esc(item.CreatedBy || '')}</td>`;
      rows += `</tr>`;
    });

    return rows;
  }
