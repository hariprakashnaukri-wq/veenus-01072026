import {
  generatePDF,
  PdfConfig,
  esc,
  ReportDefinition,
} from '../../../../../services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface SupplierLedgerReportFilters {
  fromDate: string;
  toDate: string;
  typeDataName?: string;
  type?: string;
  filterTypeName?: string;
  siteName?: string;
  supplierName?: string;
}

export interface SupplierLedgerReportTotals {
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

export function generateSupplierLedgerPDF(
  reportData: any[],
  filters: SupplierLedgerReportFilters,
  totals: SupplierLedgerReportTotals,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  
  const report: ReportDefinition = {
    title: 'Supplier Ledger Report',
    subtitle: 'Supplier Wise Ledger Details',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Supplier_Ledger_Report.pdf',
    reportFooterLabel: 'Supplier Ledger Report',
    config,
    

filters: [
  { label: filters.type === 'C' ? 'Company' : 'Project', value: filters.typeDataName || 'All' },
  // { label: 'Filter Type', value: filters.filterTypeName || 'All' },
  ...(filters.type !== 'C' ? [{ label: 'Site', value: filters.siteName || 'All' }] : []),
  { label: 'Supplier', value: filters.supplierName || 'All' },
],
    colgroupHtml: `
<col style="width:12%"/>
<col style="width:46%"/>
<col style="width:14%"/>
<col style="width:14%"/>
<col style="width:14%"/>`,
    columnHeadersHtml: `
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Date</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Description</th>
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Voucher Type</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Debit</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Credit</th>`,
    tableBodyHtml: buildTableBody(reportData, totals),
  };

  return generatePDF(report);
}

const cellBase = 'font-normal! text-black text-xs!';
const dataCell = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0`;
const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[], totals: SupplierLedgerReportTotals): string {
  let rows = '';

  reportData.forEach((item: any) => {
    const debit = Number(item.debit ?? item.Debit ?? 0);
    const credit = Number(item.credit ?? item.Credit ?? 0);

    rows += `
<tr class="avoid-break">
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.date || '')}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(item.description || '')}</td>
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.vchType || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(debit)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(credit)}</td>
</tr>`;
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right border-l" style="font-weight:700;">Total</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(totals.totalDebit)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(totals.totalCredit)}</td>
</tr>`;

  const closingBalance = Number(totals.closingBalance) || 0;
  const closingDebit = closingBalance < 0 ? Math.abs(closingBalance) : 0;
  const closingCredit = closingBalance >= 0 ? closingBalance : 0;

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-l" style="font-weight:700;">Closing Balance</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(closingDebit)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(closingCredit)}</td>
</tr>`;

  return rows;
}
