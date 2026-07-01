// src/app/components/Accounts/Voucher/cash-book-reports/office-cash-book-report-pdf.service.ts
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
  companyName?: string;
}

export function generateOfficeCashBookPDF(
  reportData: any[],
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title: 'Office Cash Book Report',
    subtitle: 'Office Cash Book Details',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Office_Cash_Book_Report.pdf',
    reportFooterLabel: 'Office Cash Book Report',
    config,
    filters: [
      { label: 'Company', value: filters.companyName || 'All' },
    ],
    colgroupHtml: `
<col style="width:10%"/>
<col style="width:28%"/>
<col style="width:10%"/>
<col style="width:15%"/>
<col style="width:11%"/>
<col style="width:11%"/>
<col style="width:18%"/>`,
    columnHeadersHtml: `
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Date</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Description</th>
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Voc Type</th>
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Voc No</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Debit</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Credit</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Remarks</th>`,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-black text-xs!';
const dataCell  = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0`;
const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[]): string {
  let rows = '';
  let grandDebit = 0;
  let grandCredit = 0;

  reportData.forEach((item: any) => {
    const debit = Number(item.debit || 0);
    const credit = Number(item.credit || 0);
    grandDebit += debit;
    grandCredit += credit;

    rows += `
<tr class="avoid-break">
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.date || '')}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(item.description || '')}</td>
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.vchType || '')}</td>
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.vchNo || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(debit)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(credit)}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}">${esc(item.remarks || '')}</td>
</tr>`;
  });

  rows += `
<tr class="avoid-break">
  <td colspan="4" class="${totalCell} text-right uppercase tracking-wide border-l" style="font-weight:700;">CLOSING BALANCE</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandDebit)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700; word-break:break-all;">${fmtDec(grandCredit)}</td>
  <td class="${totalCell} border-l border-r border-slate-200" style="font-weight:700;"></td>
</tr>`;

  return rows;
}
