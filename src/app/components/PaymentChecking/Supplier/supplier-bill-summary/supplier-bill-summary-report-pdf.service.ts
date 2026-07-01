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

export interface SupplierBillSummaryFilters {
  projectName?: string;
  supplierName?: string;
  reportTypeName?: string;
  groupByName?: string;
}

export function generateSupplierBillSummaryPDF(
  reportGroups: any[],
  filters: SupplierBillSummaryFilters,
  reportType: number,
  groupBy: string,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {

  const isProjectWise = (groupBy || 'P') === 'P';
  const childLabel = isProjectWise ? 'Supplier Name' : 'Project Name';

  const report: ReportDefinition = {
    title: 'Supplier Bill Summary Report',
    subtitle: isProjectWise ? 'Project Wise Summary' : 'Supplier Wise Summary',
    filename: 'Supplier_Bill_Summary_Report.pdf',
    reportFooterLabel: 'Supplier Bill Summary Report',
    config,

    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Supplier', value: filters.supplierName || 'All' },
      { label: 'Group By', value: filters.groupByName || 'Project Wise' },
      { label: 'Report Type', value: filters.reportTypeName || 'All Details' },
    ],

    colgroupHtml: `
<col style="width:22%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:13%"/>`,

    columnHeadersHtml: `
<tr>
  <th style="padding:4px 6px; text-align:left;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">${esc(childLabel)}</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Bill Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Advance Issued</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Advance Deduction</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Balance Advance Deduction</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Net Pay Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Payment Issued</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Payment Balance</th>
</tr>`,

    tableBodyHtml: buildTableBody(reportGroups),
  };

  return generatePDF(report);
}

const cellBase = 'text-black text-xs!';
const dataCell = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0 font-normal!`;
const groupHeaderCell = 'text-blue-800 bg-blue-50 border border-blue-200 px-2 py-[5px]';
const groupTotalCell = 'text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';
const grandTotalCell = 'text-white bg-blue-800 border border-blue-900 px-2 py-[6px]';

const COL_COUNT = 8;

function buildTableBody(groups: any[]): string {
  let rows = '';

  const grandTotal = {
    billAmount: 0,
    advanceAmount: 0,
    advanceDeductionAmount: 0,
    balanceAdvanceAmount: 0,
    netPayAmount: 0,
    payIssueAmount: 0,
    balancePayIssueAmount: 0,
  };

  groups.forEach((grp: any) => {

// ── Group header row (Project / Supplier name) — bold, right aligned ──
rows += `
<tr class="avoid-break">
  <td colspan="${COL_COUNT}" class="${groupHeaderCell}" style="font-weight:700; text-align:left;">${esc(grp.groupName || '')}</td>
</tr>`;

    // ── Child rows ──────────────────────────────────────────────────────────
    grp.children.forEach((c: any) => {
      rows += `
<tr class="avoid-break">
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(c.name || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.billAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.advanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.advanceDeductionAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.balanceAdvanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.netPayAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.payIssueAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums" style="font-weight:600;">${fmtDec(c.balancePayIssueAmount)}</td>
</tr>`;
    });

// ── Group total row ────────────────────────────────────────────────────
rows += `
<tr class="avoid-break">
  <td class="${groupTotalCell} text-right border-l" style="font-weight:700;">Group Total</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grp.totalBillAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grp.totalAdvanceAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grp.totalAdvanceDeductionAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grp.totalBalanceAdvanceAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grp.totalNetPayAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-slate-200" style="font-weight:700;">${fmtDec(grp.totalPayIssueAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-r border-slate-200" style="font-weight:700;">${fmtDec(grp.totalBalancePayIssueAmount)}</td>
</tr>`;

    // accumulate grand totals
    grandTotal.billAmount += Number(grp.totalBillAmount) || 0;
    grandTotal.advanceAmount += Number(grp.totalAdvanceAmount) || 0;
    grandTotal.advanceDeductionAmount += Number(grp.totalAdvanceDeductionAmount) || 0;
    grandTotal.balanceAdvanceAmount += Number(grp.totalBalanceAdvanceAmount) || 0;
    grandTotal.netPayAmount += Number(grp.totalNetPayAmount) || 0;
    grandTotal.payIssueAmount += Number(grp.totalPayIssueAmount) || 0;
    grandTotal.balancePayIssueAmount += Number(grp.totalBalancePayIssueAmount) || 0;
  });

// ── Grand total row ────────────────────────────────────────────────────────
rows += `
<tr class="avoid-break">
  <td class="${grandTotalCell} text-right" style="font-weight:700;">Grand Total</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.billAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.advanceAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.advanceDeductionAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.balanceAdvanceAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.netPayAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.payIssueAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(grandTotal.balancePayIssueAmount)}</td>
</tr>`;

  return rows;
}