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

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  supplierName?: string;
  reportType?: string;
}

const SUPPLIER_COL_COUNT = 12;
const DETAILED_COL_COUNT = 13;

const supplierColgroupHtml = `
<col style="width:7%"/>   <!-- Invoice No -->
<col style="width:7%"/>   <!-- Invoice Date -->
<col style="width:14%"/>  <!-- Project Name -->
<col style="width:11%"/>  <!-- Site Name -->
<col style="width:12%"/>  <!-- Supplier Name -->
<col style="width:8%"/>   <!-- Due Date -->
<col style="width:5%"/>   <!-- CrDays -->
<col style="width:5%"/>   <!-- Delay -->
<col style="width:9%"/>   <!-- Net Amount -->
<col style="width:8%"/>   <!-- Paid Amount -->
<col style="width:7%"/>   <!-- Bal Amount -->
<col style="width:7%"/>   <!-- Prepared By -->`;

const detailedColgroupHtml = `
<col style="width:4%"/>   <!-- S.No -->
<col style="width:7%"/>   <!-- Invoice No -->
<col style="width:8%"/>   <!-- Invoice Date -->
<col style="width:12%"/>  <!-- Project Name -->
<col style="width:10%"/>  <!-- Site Name -->
<col style="width:12%"/>  <!-- Supplier Name -->
<col style="width:7%"/>   <!-- Due Date -->
<col style="width:5%"/>   <!-- CrDays -->
<col style="width:5%"/>   <!-- Delay -->
<col style="width:7%"/>   <!-- Net Amount -->
<col style="width:7%"/>   <!-- Paid Amount -->
<col style="width:7%"/>   <!-- Bal Amount -->
<col style="width:9%"/>   <!-- Prepared By -->`;

const th = (label: string, align = 'left', wrap = false) =>
  `<th style="padding:3px 4px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;color:#fff;bg-blue-700 ;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}" >${label}</th>`;

const supplierColumnHeadersHtml = [
  th('Invoice No',    'left',   true),
  th('Invoice Date',  'center', true),
  th('Project Name',  'left',   true),
  th('Site Name',     'left',   true),
  th('Supplier Name', 'left',   true),
  th('Due Date',      'center', true),
  th('CrDays',        'center'),
  th('Delay',         'center'),
  th('Net Amount',    'right',  true),
  th('Paid Amount',   'right',  true),
  th('Bal Amount',    'right',  true),
  th('Prepared By',   'left',   true),
].join('\n');

const detailedColumnHeadersHtml = [
  th('S.No',          'center'),
  th('Invoice No',    'left',   true),
  th('Invoice Date',  'center', true),
  th('Project Name',  'left',   true),
  th('Site Name',     'left',   true),
  th('Supplier Name', 'left',   true),
  th('Due Date',      'center', true),
  th('CrDays',        'center'),
  th('Delay',         'center'),
  th('Net Amount',    'right',  true),
  th('Paid Amount',   'right',  true),
  th('Bal Amount',    'right',  true),
  th('Prepared By',   'left',   true),
].join('\n');

export function generateSupplierBillSummaryPDF(
  reportResult: any,
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const isSupplierWise = filters.reportType === 'S';

  const report: ReportDefinition = {
    title:             'Supplier Bill Summary Report',
    subtitle:          isSupplierWise ? 'Supplier Wise Bill Details' : 'Detailed Bill Payment Summary',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Supplier_Bill_Summary_Report.pdf',
    reportFooterLabel: 'Supplier Bill Summary Report',
    config,
    filters: [
      { label: 'Project',     value: filters.projectName  || 'All' },
      { label: 'Supplier',    value: filters.supplierName || 'All' },
      { label: 'Report Type', value: isSupplierWise ? 'Supplier Wise' : 'Detailed' },
    ],
    colgroupHtml:      isSupplierWise ? supplierColgroupHtml : detailedColgroupHtml,
    columnHeadersHtml: isSupplierWise ? supplierColumnHeadersHtml : detailedColumnHeadersHtml,
    tableBodyHtml:     isSupplierWise
      ? buildSupplierWiseBody(reportResult)
      : buildDetailedBody(reportResult),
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
const tdStyleNum    = 'font-size:9px;color:#000;padding:5px 4px;text-align:right;';

const totalStyle    = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;';
const totalNumStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

function billGroupHeader(bill: any, colspan: number): string {
  return `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${colspan}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      PO No : ${esc(bill.poNo || '-')}
    </div>
    <div class="bg-blue-50/80 px-3 py-[6px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase; border-top:1px solid #e2e8f0;">
      Bill Entry No : ${esc(bill.billEntryNo || '-')}
    </div>
  </td> 
</tr>`;
}

function billDataRow(bill: any, sno: number | null, preparedBy = ''): string {
  const netAmt  = Number(bill.netAmount)  || 0;
  const paidAmt = Number(bill.paidAmount) || 0;
  const balAmt  = Number(bill.balAmount)  || 0;

  let row = `\n<tr class="bg-white avoid-break">`;
  if (sno !== null) {
    row += `\n  <td class="text-center ${firstCell}" style="${tdStyleNowrap}">${sno}</td>`;
    row += `\n  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(bill.invoiceNo || '-')}</td>`;
  } else {
    row += `\n  <td class="text-left   ${firstCell}" style="${tdStyleWrap}">${esc(bill.invoiceNo || '-')}</td>`;
  }
  row += `\n  <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(bill.invoiceDate || '-')}</td>`;
  row += `\n  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(bill.projectName || '-')}</td>`;
  row += `\n  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(bill.siteName || '-')}</td>`;
  row += `\n  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(bill.supplierName || '-')}</td>`;
  row += `\n  <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(bill.dueDate || '-')}</td>`;
  row += `\n  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(String(bill.crDays ?? '-'))}</td>`;
  row += `\n  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(String(bill.delayCounts ?? '-'))}</td>`;
  row += `\n  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netAmt)}</td>`;
  row += `\n  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(paidAmt)}</td>`;
  row += `\n  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(balAmt)}</td>`;
  row += `\n  <td class="text-left   ${otherCell}" style="${tdStyle}">${esc(preparedBy)}</td>`;
  row += `\n</tr>`;
  return row;
}

function buildDetailedBody(reportData: any[]): string {
  let rows         = '';
  let sno          = 1;
  let grandNetAmt  = 0;
  let grandPaidAmt = 0;
  let grandBalAmt  = 0;

  (reportData || []).forEach((bill: any) => {
    grandNetAmt  += Number(bill.netAmount)  || 0;
    grandPaidAmt += Number(bill.paidAmount) || 0;
    grandBalAmt  += Number(bill.balAmount)  || 0;
    rows += billGroupHeader(bill, DETAILED_COL_COUNT);
    rows += billDataRow(bill, sno++, bill.createdBy?.trim() || '');
  });

  rows += `
<tr class="avoid-break">
  <td colspan="9" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(grandNetAmt)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandPaidAmt)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandBalAmt)}</td>
  <td style="${totalStyle}"></td>
</tr>`;

  return rows;
}

function buildSupplierWiseBody(reportResult: any): string {
  let rows               = '';
  const suppliers: any[] = reportResult?.suppliers || [];
  const netTotal         = reportResult?.netTotal  || {};

  suppliers.forEach((supplier: any) => {
    const supplierName = supplier.supplierName?.trim() || '-';
    const preparedBy   = supplier.createdBy?.trim()    || '';

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${SUPPLIER_COL_COUNT}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:600; color:#1e3a5f;">
      Supplier : ${esc(supplierName)}
    </div>
  </td>
</tr>`;

    (supplier.bills || []).forEach((bill: any) => {
      rows += billGroupHeader(bill, SUPPLIER_COL_COUNT);
      rows += billDataRow(bill, null, preparedBy);
    });

    rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="8" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">${esc(supplierName)} Total</td>
  <td style="${totalNumStyle}">${fmtDec(supplier.supplierTotalNetAmount ?? 0)}</td>
  <td style="${totalNumStyle}">${fmtDec(supplier.supplierTotalPaidAmount ?? 0)}</td>
  <td style="${totalNumStyle}">${fmtDec(supplier.supplierTotalBalAmount ?? 0)}</td>
  <td style="${totalStyle}"></td>
</tr>`;
  });

  rows += `
<tr class="avoid-break">
  <td colspan="8" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal.netAmount ?? 0)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal.paidAmount ?? 0)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal.balAmount ?? 0)}</td>
  <td style="${totalStyle}"></td>
</tr>`;

  return rows;
}
