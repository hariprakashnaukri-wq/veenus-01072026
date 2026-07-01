import {
  generatePDF,
  PdfConfig,
  esc,
  ReportDefinition,
} from '../../../../services/form/report-pdf-generator';

export interface InwardListFilters {
  projectName?: string;
  fromDate: string;
  toDate: string;
}

const COL_COUNT = 12;

const colgroupHtml = `
<col style="width:4%"/>   <!-- S.No -->
<col style="width:9%"/>   <!-- Inward No -->
<col style="width:8%"/>   <!-- Inward Date -->
<col style="width:12%"/>  <!-- Site Name -->
<col style="width:12%"/>  <!-- Supplier Name -->
<col style="width:10%"/>  <!-- PO No -->
<col style="width:7%"/>   <!-- PO Date -->
<col style="width:7%"/>   <!-- Invoice No -->
<col style="width:8%"/>   <!-- Invoice Date -->
<col style="width:9%"/>   <!-- Remarks -->
<col style="width:9%"/>   <!-- Received By -->
<col style="width:9%"/>   <!-- Prepared By -->`;

const th = (label: string, align = 'left', wrap = false) =>
  `<th style="padding:6px 4px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;color:#fff;bg-blue-700 ;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}" >${label}</th>`;

const columnHeadersHtml = [
  th('S.No',          'center'),
  th('Inward No',     'center'),
  th('Inward Date',   'center', true),
  th('Site Name',     'left',   true),
  th('Supplier Name', 'left',   true),
  th('PO No',         'center'),
  th('PO Date',       'center', true),
  th('Invoice No',    'center'),
  th('Invoice Date',  'center', true),
  th('Remarks',       'left',   true),
  th('Received By',   'left',   true),
 th('Prepared By',   'left',   true),
].join('\n');

export function generateInwardListPDF(
  reportData: any[],
  filters: InwardListFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Inward List Report',
    subtitle:          'Material Inward Register',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Inward_List_Report.pdf',
    reportFooterLabel: 'Inward List Report',
    config,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyle       = 'font-size:9px;color:#000;padding:5px 4px;';
const tdStyleNowrap = 'font-size:9px;color:#000;padding:5px 6px;white-space:nowrap;';
const tdStyleWrap   = 'font-size:9px;color:#000;padding:5px 4px;word-break:break-word;';
const tdStyleDate   = 'font-size:9px;color:#000;padding:5px 2px;white-space:nowrap;text-align:center;';

function buildTableBody(reportData: any[]): string {
  let rows = '';
  let sno  = 1;

  reportData.forEach((item: any) => {
    rows += `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyleNowrap}">${sno++}</td>
  <td class="text-center ${otherCell}" style="${tdStyleWrap};text-align:left;">${esc(item.InwardNo || '')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(item.InWardDate || item.InwardDate || '')}</td>
  <td class="text-left  ${otherCell}" style="${tdStyleWrap}">${esc(item.SiteName || '')}</td>
  <td class="text-left  ${otherCell}" style="${tdStyleWrap}">${esc(item.SupplierName || '')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleWrap};text-align:center;">${esc(item.OrderNo || '')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(item.OrderDate || '')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleWrap};text-align:center;">${esc(item.InvoiceNo || '')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(item.InvoiceDate || '')}</td>
  <td class="text-left  ${otherCell}" style="${tdStyleWrap}">${esc(item.Remarks || '')}</td>
  <td class="text-left  ${otherCell}" style="${tdStyleWrap}">${esc(item.ReceivedBy || '')}</td>
 <td class="text-left  ${otherCell}" style="${tdStyleWrap};border-right:1px solid #e2e8f0;">${esc(item.CreatedBy || '')}</td>
</tr>`;
  });

  return rows;
}
