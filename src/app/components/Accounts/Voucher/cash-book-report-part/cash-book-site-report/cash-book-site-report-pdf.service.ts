// src/app/components/Accounts/Voucher/cash-book-reports/cash-book-site-report-pdf.service.ts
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

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  paidFrom?: string;
}

export interface ReportTotals {
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

export function generateCashBookSitePDF(
  reportData: any[],
  filters: ReportFilters,
  totals: ReportTotals,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title: 'Cash Book Site Report',
    subtitle: 'Site Wise Cash Book Details',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Cash_Book_Site_Report.pdf',
    reportFooterLabel: 'Cash Book Site Report',
    config,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Paid From', value: filters.paidFrom || 'Petty Cash' },
    ],
colgroupHtml: `
<col style="width:10%"/>
<col style="width:30%"/>
<col style="width:15%"/>
<col style="width:12%"/>
<col style="width:12%"/>
<col style="width:21%"/>`,
    columnHeadersHtml: `
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Date</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Description</th>
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Voc Type</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Debit</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Credit</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Remarks</th>`,
    tableBodyHtml: buildTableBody(reportData, totals),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-black text-xs!';
const dataCell  = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0`;
const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[], totals: ReportTotals): string {
  let rows = '';

  reportData.forEach((item: any) => {
    const debit = Number(item.debit || item.Debit || 0);
    const credit = Number(item.credit || item.Credit || 0);

    rows += `
<tr class="avoid-break">
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.date || '')}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(item.description || '')}</td>
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.vchType || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(debit)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(credit)}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}">${esc(item.remarks || '')}</td>
</tr>`;
  });


  const closingBalance = Number(totals.closingBalance) || 0;
  const closingDebit = closingBalance < 0 ? Math.abs(closingBalance) : 0;
  const closingCredit = closingBalance >= 0 ? closingBalance : 0;

  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${totalCell} text-right uppercase tracking-wide border-l" style="font-weight:700;">Closing Balance</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(closingDebit)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(closingCredit)}</td>
  <td class="${totalCell} border-l border-r border-slate-200" style="font-weight:700;"></td>
</tr>`;

  return rows;
}
