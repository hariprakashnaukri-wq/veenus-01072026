import { generatePDF, PdfConfig, esc, ReportDefinition } from '../../../../services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
    const n = Number(v) || 0;
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface SubContractorConsolidatedFilters {
    fromDate: string;
    toDate: string;
    companyName?: string;
    projectName?: string;
}

export function generateSubContractorConsolidatedPDF(
    reportData: any[],
    grandTotal: any,
    filters: SubContractorConsolidatedFilters,
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {

    const report: ReportDefinition = {
        title: 'SubContractor Consolidated Report',
        subtitle: 'SubContractor Wise Consolidated Summary',
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        filename: 'SubContractor_Consolidated_Report.pdf',
        reportFooterLabel: 'SubContractor Consolidated Report',
        config,

        filters: [
            { label: 'Company', value: filters.companyName || 'All' },
            { label: 'Project', value: filters.projectName || 'All' },
        ],

        colgroupHtml: `
<col style="width:4%"/>
<col style="width:14%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:9%"/>`,

        columnHeadersHtml: `
<tr>
  <th colspan="3" style="padding:4px 6px;" class="border border-blue-800 bg-sky-300"></th>
  <th colspan="2" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Bill Details</th>
  <th colspan="2" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Details</th>
  <th colspan="2" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-orange-200 text-gray-900">Retention Details</th>
  <th colspan="2" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-green-200 text-gray-900">GST Hold Details</th>
  <th colspan="1" style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-500 text-white">Overall</th>
</tr>
<tr>
  <th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-sky-300 text-gray-900">S.No</th>
  <th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-sky-300 text-gray-900">Sub-Contractor</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-sky-300 text-gray-900">Op Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Bill Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-pink-200 text-gray-900">Issue Amount</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Deducted</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-purple-200 text-gray-900">TDS Paid</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-orange-200 text-gray-900">Holding Amt</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-orange-200 text-gray-900">Issued Amt</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-green-200 text-gray-900">Holding Amt</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-green-200 text-gray-900">Issued Amt</th>
  <th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-500 text-white">Balance Amount</th>
</tr>`,

        tableBodyHtml: buildTableBody(reportData, grandTotal),
    };

    return generatePDF(report);
}

const cellBase = 'font-normal! text-black text-xs!';
const dataCell = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0`;
const totalCell = 'font-bold! text-[9px]! text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';

function buildTableBody(reportData: any[], grandTotal: any): string {
    let rows = '';

    reportData.forEach((item: any) => {
        rows += `
<tr class="avoid-break">
  <td class="text-center px-2 py-[6px] ${dataCell}">${esc(item.sNo)}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(item.labourName)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.openingAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.workAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.issuePaymentAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.tdsAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.tdsPaidAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.whaAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.whaIssuedAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.gstAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(item.gstIssuedAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums" style="font-weight:600;">${fmtDec(item.balanceAmount)}</td>
</tr>`;
    });

    rows += `
<tr class="avoid-break">
  <td colspan="2" class="${totalCell} text-right border-l" style="font-weight:700;">Total</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.openingAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.workAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.issuePaymentAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.tdsAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.tdsPaidAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.whaAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.whaIssuedAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.gstAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.gstIssuedAmount)}</td>
  <td class="${totalCell} text-right tabular-nums border-l border-r border-slate-200" style="font-weight:700;">${fmtDec(grandTotal.balanceAmount)}</td>
</tr>`;

    return rows;
}