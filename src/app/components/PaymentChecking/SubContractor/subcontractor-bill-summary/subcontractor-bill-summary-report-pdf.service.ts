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

const cellBase = 'text-black text-xs!';
const dataCell = `${cellBase} border-t border-l border-slate-200 border-r-0 border-b-0 font-normal!`;
const groupHeaderCell = 'text-blue-800 bg-blue-50 border border-blue-200 px-2 py-[5px]';
const groupTotalCell = 'text-slate-900 bg-slate-100 border-b border-slate-200 px-2 py-[4px]';
const grandTotalCell = 'text-white bg-blue-800 border border-blue-900 px-2 py-[6px]';

const COL_COUNT_DEFAULT = 17;
const COL_COUNT_BILL = 6;

export interface SubContractorBillSummaryFilters {
  projectName?: string;
  subContractorName?: string;
  reportTypeName?: string;
  groupByName?: string;
}

export function generateSubContractorBillSummaryPDF(
  reportGroups: any[],
  filters: SubContractorBillSummaryFilters,
  reportType: number,
  groupBy: string,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
  grandTotal?: any,
): Promise<void> {

  // ── Robust Bill Wise detection ───────────────────────────────────────────

  const dataLooksBillWise =
    Array.isArray(reportGroups) &&
    reportGroups.length > 0 &&
    Array.isArray(reportGroups[0]?.projects);

  const isBillWise = groupBy === 'B' || dataLooksBillWise;
  const isProjectWise = !isBillWise && groupBy === 'P';

  const subtitle = isBillWise
    ? 'Bill Wise Summary'
    : isProjectWise
      ? 'Project Wise Summary'
      : 'SubContractor Wise Summary';

  // ── Bill Wise: 6-column layout ────────────────────────────────────────────
  const billWiseColgroupHtml = `
<col style="width:20%"/>
<col style="width:20%"/>
<col style="width:20%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:14%"/>`;

  const billWiseHeaderHtml = `
<tr>
  <th style="padding:4px 6px; text-align:left;"  class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">SubContractor Name</th>
  <th style="padding:4px 6px; text-align:left;"  class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Project Name</th>
  <th style="padding:4px 6px; text-align:left;"  class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Bill No</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Net Pay Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Payment Issued</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Payment Balance</th>
</tr>`;

  // ── Default: 17-column layout ─────────────────────────────────────────────
  const defaultColgroupHtml = `
<col style="width:10%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:5%"/>
<col style="width:5%"/>
<col style="width:5%"/>
<col style="width:5%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>
<col style="width:6%"/>`;

  const defaultHeaderHtml = `
<tr>
  <th style="padding:4px 6px; text-align:left;"  class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Sub-Contractor Name</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Bill Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Advance Issued</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Advance Deduction</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Balance Adv Deduction</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">RETENTION</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">TDS</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">SGST</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">CGST</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">IGST</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">GST HOLD</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Debit Amt (Penalty)</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Material Debit Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Credit Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Net Pay Amt</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Payment Issued</th>
  <th style="padding:4px 6px; text-align:right;" class="text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Payment Balance</th>
</tr>`;

  const resolvedConfig: PdfConfig = isBillWise ? { ...config, pageSize: 'a4' } : config;

  const report: ReportDefinition = {
    title: 'SubContractor Bill Summary Report',
    subtitle,
    filename: 'SubContractor_Bill_Summary_Report.pdf',
    reportFooterLabel: 'SubContractor Bill Summary Report',
    config: resolvedConfig,

    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'SubContractor', value: filters.subContractorName || 'All' },
      { label: 'Group By', value: filters.groupByName || 'Project Wise' },
      { label: 'Report Type', value: filters.reportTypeName || 'All Details' },
    ],

    colgroupHtml: isBillWise ? billWiseColgroupHtml : defaultColgroupHtml,
    columnHeadersHtml: isBillWise ? billWiseHeaderHtml : defaultHeaderHtml,
    tableBodyHtml: isBillWise
      ? buildBillWiseTableBody(reportGroups, grandTotal)
      : buildTableBody(reportGroups, grandTotal),
  };

  return generatePDF(report);
}

// ── Bill Wise body: SubContractor as group header, Project Name as a normal column ──
function buildBillWiseTableBody(result: any[], grandTotal?: any): string {
  let rows = '';

  (result || []).forEach((sub: any) => {
    const subContractorName = sub?.subContractorName || '';

    // SubContractor group header (full width) — the only grouping row
    rows += `
<tr class="avoid-break">
  <td colspan="${COL_COUNT_BILL}" class="${groupHeaderCell}" style="font-weight:700; text-align:left;">${esc(subContractorName)}</td>
</tr>`;

    (sub?.projects || []).forEach((proj: any) => {
      const projectName = proj?.projectName || '';

      (proj?.bills || []).forEach((bill: any) => {
        rows += `
<tr class="avoid-break">
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;"></td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(projectName)}</td>
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(bill?.workNo || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(bill?.netPayAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(bill?.payIssuedAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums" style="font-weight:600;">${fmtDec(bill?.payBalanceAmount)}</td>
</tr>`;
      });
    });

    // SubContractor subtotal — same look as Project/SubContractor wise group totals
    rows += `
<tr class="avoid-break">
  <td colspan="3" class="${groupTotalCell} text-right border-l" style="font-weight:700;">Total</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(sub?.totalNetPayAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(sub?.totalPayIssuedAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-r" style="font-weight:700;">${fmtDec(sub?.totalPayBalanceAmount)}</td>
</tr>`;
  });

  // Grand Total
  const g = grandTotal ?? {};
  rows += `
<tr class="avoid-break">
  <td colspan="3" class="${grandTotalCell} text-right" style="font-weight:700;">Grand Total</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.netPayAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.netPayIssuedAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.netPayBalanceAmount)}</td>
</tr>`;

  return rows;
}

// ── Default (P/S) body ────────────────────────────────────────────────────────
function buildTableBody(groups: any[], grandTotal?: any): string {
  let rows = '';

  (groups || []).forEach((grp: any) => {
    rows += `
<tr class="avoid-break">
  <td colspan="${COL_COUNT_DEFAULT}" class="${groupHeaderCell}" style="font-weight:700; text-align:left;">${esc(grp.groupName || '')}</td>
</tr>`;

    (grp.children || []).forEach((c: any) => {
      rows += `
<tr class="avoid-break">
  <td class="text-left px-2 py-[6px] ${dataCell}" style="word-break:break-word;">${esc(c.name || '')}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.billAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.advanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.advanceDeductionAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.advanceBalanceAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.whaAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.tdsAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.sgstAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.cgstAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.igstAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.holdAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.debitAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.materialDebitAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.creditAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.netPayAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums">${fmtDec(c.payIssuedAmount)}</td>
  <td class="text-right px-2 py-[6px] ${dataCell} tabular-nums" style="font-weight:600;">${fmtDec(c.payBalanceAmount)}</td>
</tr>`;
    });

    rows += `
<tr class="avoid-break">
  <td class="${groupTotalCell} text-right border-l" style="font-weight:700;">Total</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalBillAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalAdvanceAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalAdvanceDeductionAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalAdvanceBalanceAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalWHAAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalTDSAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalSGSTAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalCGSTAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalIGSTAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalHOLDAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalDebitAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalMaterialDebitAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalCreditAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalNetPayAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l" style="font-weight:700;">${fmtDec(grp.totalPayIssuedAmount)}</td>
  <td class="${groupTotalCell} text-right tabular-nums border-l border-r" style="font-weight:700;">${fmtDec(grp.totalPayBalanceAmount)}</td>
</tr>`;
  });

  const g = grandTotal ?? {};
  rows += `
<tr class="avoid-break">
  <td class="${grandTotalCell} text-right" style="font-weight:700;">Grand Total</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.billAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.advanceAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.advanceDeductionAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.advanceBalanceAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.whaAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.tdsAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.sgstAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.cgstAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.igstAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.holdAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.debitAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.materialDebitAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.creditAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.netPayAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.payIssuedAmount)}</td>
  <td class="${grandTotalCell} text-right tabular-nums" style="font-weight:700;">${fmtDec(g.payBalanceAmount)}</td>
</tr>`;

  return rows;
}
