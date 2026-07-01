import {
    generatePDF,
    PdfConfig,
    esc,
    ReportDefinition,
} from '../../../../../app/services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
    const n = Number(v) || 0;
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface SupplierPaymentOutstandingFilters {
    fromDate: string;
    toDate: string;
    companyName?: string;
    projectName?: string;
    siteName?: string;
}

export function generateSupplierPaymentOutstandingPDF(
    reportData: any[],
    filters: SupplierPaymentOutstandingFilters,
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {

    const report: ReportDefinition = {
        title: 'Supplier Payment Outstanding Details',
        subtitle: 'Supplier Wise Outstanding Summary',
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        filename: 'Supplier_Payment_Outstanding_Report.pdf',
        reportFooterLabel: 'Supplier Payment Outstanding Report',
        config,

        filters: [
            { label: 'Company', value: filters.companyName || 'All' },
            { label: 'Project', value: filters.projectName || 'All' },
            { label: 'Site', value: filters.siteName || 'All' },
        ],

        colgroupHtml: `
<col style="width:5%"/>
<col style="width:18%"/>
<col style="width:10%"/>
<col style="width:10%"/>
<col style="width:10%"/>
<col style="width:10%"/>
<col style="width:10%"/>
<col style="width:9%"/>
<col style="width:9%"/>
<col style="width:9%"/>
<col style="width:9%"/>`,

        columnHeadersHtml: `
<tr>
  <th colspan="3" style="padding:4px 6px;" class="border border-blue-800 bg-sky-300"></th>
  <th colspan="4" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Invoice Details</th>
  <th colspan="3" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Details</th>
  <th colspan="1" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-500 text-white">OverAll</th>
</tr>
<tr>
  <th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-sky-300 text-gray-900">S.No</th>
  <th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-sky-300 text-gray-900">Supplier Name</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-sky-300 text-gray-900">OP Balance</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Invoice Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Return Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Issued Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Balance Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Deducted</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Paid</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Balance</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-500 text-white">Balance</th>
</tr>`,

        tableBodyHtml: buildTableBody(reportData),
    };

    return generatePDF(report);
}

const cellBase = 'font-normal! text-black text-xs!';
const dataCell = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0`;
const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[]): string {
    let rows = '';

    const totals = {
        openingBalance: 0,
        billAmount: 0,
        advanceAmount: 0,
        returnAmount: 0,
        tdsAmount: 0,
        tdsPaidAmount: 0,
        balanceAmount: 0,
        excessAmount: 0,
        tdsBalanceAmount: 0,
        totalBalanceAmount: 0,
    };

    reportData.forEach((item: any) => {
        totals.openingBalance += Number(item.openingBalance) || 0;
        totals.billAmount += Number(item.billAmount) || 0;
        totals.advanceAmount += Number(item.advanceAmount) || 0;
        totals.returnAmount += Number(item.returnAmount) || 0;
        totals.tdsAmount += Number(item.tdsAmount) || 0;
        totals.tdsPaidAmount += Number(item.tdsPaidAmount) || 0;
        totals.balanceAmount += Number(item.balanceAmount) || 0;
        totals.excessAmount += Number(item.excessAmount) || 0;
        totals.tdsBalanceAmount += Number(item.tdsBalanceAmount) || 0;
        totals.totalBalanceAmount += Number(item.totalBalanceAmount) || 0;

rows += `
<tr class="avoid-break">
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.sNo)}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(item.supplierName || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.openingBalance)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.billAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.returnAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.advanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.balanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.tdsAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.tdsPaidAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.tdsBalanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums" style="font-weight:600;">${fmtDec(item.totalBalanceAmount)}</td>
</tr>`;
    });

rows += `
<tr class="avoid-break">
  <td colspan="2" class="${totalCell} text-right border-l" style="font-weight:700;">Total</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.openingBalance)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.billAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.returnAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.advanceAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.balanceAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.tdsAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.tdsPaidAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(totals.tdsBalanceAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r border-slate-200" style="font-weight:700;">${fmtDec(totals.totalBalanceAmount)}</td>
</tr>`;

    return rows;
}