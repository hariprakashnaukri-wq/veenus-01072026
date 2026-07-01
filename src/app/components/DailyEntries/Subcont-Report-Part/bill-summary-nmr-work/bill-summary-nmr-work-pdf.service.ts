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

export interface NMRBillSummaryFilters {
  projectName?: string;
  subContractorName?: string;
  reportType: string;   // 'P' = Project Wise, 'S' = Subcontractor Wise
  reportOption: string; // '0' = All, '1' = Only Adv Balance
}

// ── Shared cell styles ────────────────────────────────────────────────────────
const cellBase = 'font-normal!';
const firstCell = `${cellBase} border-t border-r border-slate-200`;
const otherCell = `${cellBase} border-t border-l border-r border-slate-200`;
const tdStyleWrap = 'font-size:9px;color:#000;padding:5px 4px;word-break:break-word;';
const tdStyleName = 'font-size:12px;color:#000;padding:5px 4px 5px 12px;word-break:break-word;';
const tdStyleNum = 'font-size:12px;color:#000;padding:5px 4px;text-align:right;white-space:nowrap;';
const totalStyle = 'font-size:11px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;';
const totalNumStyle = 'font-size:11px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;white-space:nowrap;';

const COL_COUNT = 16;

const thBase = `class="font-bold border border-blue-800 bg-blue-700 text-white"`;
const th = (label: string, align = 'center', wrap = true, extraStyle = '') =>
  `<th ${thBase} style="padding:3px 4px;text-align:${align};font-size:12px;font-weight:700;line-height:1.3;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}${extraStyle}">${label}</th>`;

// ── Column group ──────────────────────────────────────────────────────────────
const colgroupHtml = `
<col style="width:13%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.8%"/>
<col style="width:5.4%"/>`;

// ── Column headers ────────────────────────────────────────────────────────────
function buildColumnHeaders(reportType: string): string {
  const nameCol = reportType === 'S' ? 'Project Name' : 'Sub-Contractor Name';
  const col6 = reportType === 'S' ? 'REBATE' : 'RETENTION';
  return [
    th(nameCol, 'left', true, 'padding-left:12px;'),
    th('Bill Amt', 'right', true),
    th('Advance Issued', 'right', true),
    th('Advance Deduction', 'right', true),
    th('Balance Advance Deduction', 'right', true),
    th(col6, 'right', true),
    th('TDS', 'right', false),
    th('SGST', 'right', false),
    th('CGST', 'right', false),
    th('IGST', 'right', false),
    th('Debit Amt (Penalty)', 'right', true),
    th('Material Debit Amt', 'right', true),
    th('Credit Amt', 'right', true),
    th('Net Pay Amt', 'right', true),
    th('Payment Issued', 'right', true),
    th('Payment Balance', 'right', true),
  ].join('\n');
}

// ── Numeric accumulator ───────────────────────────────────────────────────────
interface Totals {
  netBillAmount: number; netAdvanceIssued: number; netAdvanceDeduction: number;
  netBalanceAdvanceDeduction: number; col6: number; netTDS: number;
  netSGST: number; netCGST: number; netIGST: number;
  netDebitAmount: number; netMaterialDebitAmount: number; netCreditAmount: number;
  netPayAmount: number; netPaymentIssued: number; netPaymentBalance: number;
}

function zeroTotals(): Totals {
  return {
    netBillAmount: 0, netAdvanceIssued: 0, netAdvanceDeduction: 0,
    netBalanceAdvanceDeduction: 0, col6: 0, netTDS: 0,
    netSGST: 0, netCGST: 0, netIGST: 0,
    netDebitAmount: 0, netMaterialDebitAmount: 0, netCreditAmount: 0,
    netPayAmount: 0, netPaymentIssued: 0, netPaymentBalance: 0,
  };
}

function accRow(t: Totals, item: any): void {
  t.netBillAmount += Number(item.billAmount) || 0;
  t.netAdvanceIssued += Number(item.advanceIssued) || 0;
  t.netAdvanceDeduction += Number(item.advanceDeduction) || 0;
  t.netBalanceAdvanceDeduction += Number(item.balanceAdvanceDeduction) || 0;
  t.col6 += Number(item.retention) || 0;
  t.netTDS += Number(item.tds) || 0;
  t.netSGST += Number(item.sgst) || 0;
  t.netCGST += Number(item.cgst) || 0;
  t.netIGST += Number(item.igst) || 0;
  t.netDebitAmount += Number(item.debitAmount) || 0;
  t.netMaterialDebitAmount += Number(item.materialDebitAmount) || 0;
  t.netCreditAmount += Number(item.creditAmount) || 0;
  t.netPayAmount += Number(item.netPayAmount) || 0;
  t.netPaymentIssued += Number(item.paymentIssued) || 0;
  t.netPaymentBalance += Number(item.paymentBalance) || 0;
}

function totalRow(label: string, t: Totals): string {
  return `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">${esc(label)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netBillAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netAdvanceIssued)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netAdvanceDeduction)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netBalanceAdvanceDeduction)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.col6)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netTDS)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netSGST)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netCGST)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netIGST)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netDebitAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netMaterialDebitAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netCreditAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netPayAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netPaymentIssued)}</td>
  <td style="${totalNumStyle}">${fmtDec(t.netPaymentBalance)}</td>
</tr>`;
}

function dataRow(nameVal: string, item: any): string {
  return `
<tr class="bg-white avoid-break">
  <td class="text-left  ${firstCell}" style="${tdStyleName}">${esc(nameVal)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.billAmount)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.advanceIssued)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.advanceDeduction)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.balanceAdvanceDeduction)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.retention)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.tds)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.sgst)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.cgst)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.igst)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.debitAmount)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.materialDebitAmount)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.creditAmount)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.netPayAmount)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.paymentIssued)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(item.paymentBalance)}</td>
</tr>`;
}

// ── Project Wise table body ───────────────────────────────────────────────────
function buildProjectWiseBody(reportData: any[]): string {
  let rows = '';
  const grand = zeroTotals();

  reportData.forEach((proj: any) => {
    const projName = proj.projectName?.trim() || '-';
    const projTotals = zeroTotals();

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT}" style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]" style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Project Name : ${esc(projName)}
    </div>
  </td>
</tr>`;

    (proj.subcontractor || []).forEach((item: any) => {
      accRow(grand, item);
      rows += dataRow(item.subcontractorName?.trim() || '-', item);
    });
  });

  rows += totalRow('GRAND TOTAL', grand);
  return rows;
}

// ── Subcontractor Wise table body ─────────────────────────────────────────────
function buildSubcontractorWiseBody(reportData: any[]): string {
  let rows = '';
  const grand = zeroTotals();

  reportData.forEach((sub: any) => {
    const subName = sub.subcontractName?.trim() || '-';
    const subTotals = zeroTotals();

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT}" style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]" style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Sub-Contractor : ${esc(subName)}
    </div>
  </td>
</tr>`;

    (sub.projects || []).forEach((item: any) => {
      accRow(grand, item);
      rows += dataRow(item.projectName?.trim() || '-', item);
    });
  });

  rows += totalRow('GRAND TOTAL', grand);
  return rows;
}

// ── Entry point ───────────────────────────────────────────────────────────────
export function generateNMRBillSummaryWorkPDF(
  reportData: any[],
  filters: NMRBillSummaryFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 9 },
): Promise<void> {
  const isProjectWise = filters.reportType !== 'S';
  const subtitle = isProjectWise ? 'Project Wise Summary' : 'Subcontractor Wise Summary';

  const report: ReportDefinition = {
    title: 'SubContractor Bill Summary — NMR Work Reports',
    subtitle,
    filename: `SubContractor_NMR_Bill_Summary_${isProjectWise ? 'ProjectWise' : 'SubcontractorWise'}.pdf`,
    reportFooterLabel: 'Subcontractor NMR Bill Summary',
    config,
    showDateBadge: false,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Sub-Contractor', value: filters.subContractorName || 'All' },
      { label: 'Report Type', value: isProjectWise ? 'Project Wise' : 'Subcontractor Wise' },
      { label: 'Report Option', value: filters.reportOption === '1' ? 'Only Adv Balance' : 'All' },
    ],
    colgroupHtml,
    columnHeadersHtml: buildColumnHeaders(filters.reportType),
    tableBodyHtml: isProjectWise
      ? buildProjectWiseBody(reportData)
      : buildSubcontractorWiseBody(reportData),
  };

  return generatePDF(report);
}
