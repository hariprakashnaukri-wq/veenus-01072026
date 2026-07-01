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

export interface RateBillSummaryFilters {
  projectName?: string;
  subContractorName?: string;
  reportType: string;   // 'P' = Project Wise, 'S' = Subcontractor Wise, 'B' = Bill Wise
  reportOption: string; // '1' = All Details, '2' = Only Adv Balance
}

// ── Shared cell styles ────────────────────────────────────────────────────────
const cellBase = 'font-normal!';
const firstCell = `${cellBase} border-t border-r border-slate-200`;
const otherCell = `${cellBase} border-t border-l border-r border-slate-200`;
const tdStyleName = 'color:#000;padding:3px 2px 3px 4px;word-break:break-word;';
// NOTE: intentionally NOT white-space:nowrap. On narrower pages (A4/Letter/Legal portrait)
// some numeric columns aren't wide enough for large formatted amounts (e.g. "1,23,804.00").
// With nowrap, the browser doesn't shrink or wrap that text — it overflows sideways and
// visually overlaps the next cell (e.g. "1,23,804.000.00"). Allowing wrap means a number
// that doesn't fit drops to a second line instead of bleeding into the neighboring column.
// Cells that already fit on one line (true for every column at A3 width) are unaffected.
const tdStyleNum = 'color:#000;padding:3px 2px;text-align:right;white-space:normal;word-break:break-word;overflow-wrap:break-word;';
const totalStyle = 'font-weight:700;color:#0f172a;background:#f1f5f9;padding:3px 2px 3px 4px;';
const totalNumStyle = 'font-weight:700;color:#0f172a;background:#f1f5f9;padding:3px 2px;text-align:right;white-space:normal;word-break:break-word;overflow-wrap:break-word;';

const COL_COUNT_DEFAULT = 16;
const COL_COUNT_BILL = 6;

const thBase = `class="font-bold border border-blue-800 bg-blue-700 text-white"`;
const th = (label: string, align = 'center', wrap = true, extraStyle = '') =>
  `<th ${thBase} style="padding:3px 2px;text-align:${align};font-weight:700;line-height:1.3;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}${extraStyle}">${label}</th>`;

// ── Column group (16-column) ──────────────────────────────────────────────────
const colgroupHtml = `
<col style="width:12%"/>
<col style="width:7.0%"/>
<col style="width:5.5%"/>
<col style="width:5.5%"/>
<col style="width:5.8%"/>
<col style="width:5.5%"/>
<col style="width:5.5%"/>
<col style="width:5.0%"/>
<col style="width:5.0%"/>
<col style="width:5.0%"/>
<col style="width:5.5%"/>
<col style="width:5.5%"/>
<col style="width:5.5%"/>
<col style="width:8.2%"/>
<col style="width:6.5%"/>
<col style="width:9.5%"/>`;

// ── Column group (6-column Bill-Wise) ──────────────────────────────────────────
const billWiseColgroupHtml = `
<col style="width:20%"/>
<col style="width:20%"/>
<col style="width:20%"/>
<col style="width:13%"/>
<col style="width:13%"/>
<col style="width:14%"/>`;

// ── Column headers ────────────────────────────────────────────────────────────
function buildColumnHeaders(reportType: string): string {
  const nameCol = reportType === 'S' ? 'Project Name' : 'Sub-Contractor Name';
  const col6 = reportType === 'S' ? 'REBATE' : 'RETENTION';
  return [
    th(nameCol, 'left', true, 'padding-left:4px;'),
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

function buildBillWiseHeaders(): string {
  return [
    th('SubContractor Name', 'left', true, 'padding-left:4px;'),
    th('Project Name', 'left', true),
    th('Bill No', 'left', true),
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

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT_DEFAULT}" style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]" style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Project Name : ${esc(projName)}
    </div>
  </td>
</tr>`;

    (proj.subcontractor || []).forEach((item: any) => {
      accRow(grand, item);
      rows += dataRow(item.subcontractorName?.trim() || '-', item);
    });

    // Subtotal Row for Project
    const projTotals = {
      netBillAmount: Number(proj.netBillAmount ?? proj.billAmount) || 0,
      netAdvanceIssued: Number(proj.netAdvanceIssued ?? proj.advanceIssued) || 0,
      netAdvanceDeduction: Number(proj.netAdvanceDeduction ?? proj.advanceDeduction) || 0,
      netBalanceAdvanceDeduction: Number(proj.netBalanceAdvanceDeduction ?? proj.balanceAdvanceDeduction) || 0,
      col6: Number(proj.netRebate ?? proj.retention ?? proj.netRetention) || 0,
      netTDS: Number(proj.netTDS ?? proj.tds) || 0,
      netSGST: Number(proj.netSGST ?? proj.sgst) || 0,
      netCGST: Number(proj.netCGST ?? proj.cgst) || 0,
      netIGST: Number(proj.netIGST ?? proj.igst) || 0,
      netDebitAmount: Number(proj.netDebitAmount ?? proj.debitAmount) || 0,
      netMaterialDebitAmount: Number(proj.netMaterialDebitAmount ?? proj.materialDebitAmount) || 0,
      netCreditAmount: Number(proj.netCreditAmount ?? proj.creditAmount) || 0,
      netPayAmount: Number(proj.netPayAmount) || 0,
      netPaymentIssued: Number(proj.netPaymentIssued ?? proj.paymentIssued) || 0,
      netPaymentBalance: Number(proj.netPaymentBalance ?? proj.paymentBalance) || 0,
    };

    const hasValues = Object.values(projTotals).some(v => v !== 0);
    if (!hasValues) {
      (proj.subcontractor || []).forEach((item: any) => {
        accRow(projTotals, item);
      });
    }

    rows += totalRow('Total', projTotals);
  });

  rows += totalRow('GRAND TOTAL', grand);
  return rows;
}

// ── Subcontractor Wise table body ─────────────────────────────────────────────
function buildSubcontractorWiseBody(reportData: any[]): string {
  let rows = '';
  const grand = zeroTotals();

  reportData.forEach((sub: any) => {
    const subName = sub.subcontractName?.trim() || sub.subcontractorName?.trim() || sub.subContractorName?.trim() || '-';

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT_DEFAULT}" style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]" style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Sub-Contractor : ${esc(subName)}
    </div>
  </td>
</tr>`;

    (sub.projects || []).forEach((item: any) => {
      accRow(grand, item);
      rows += dataRow(item.projectName?.trim() || '-', item);
    });

    // Subtotal Row for Subcontractor
    const subTotals = {
      netBillAmount: Number(sub.netBillAmount ?? sub.billAmount) || 0,
      netAdvanceIssued: Number(sub.netAdvanceIssued ?? sub.advanceIssued) || 0,
      netAdvanceDeduction: Number(sub.netAdvanceDeduction ?? sub.advanceDeduction) || 0,
      netBalanceAdvanceDeduction: Number(sub.netBalanceAdvanceDeduction ?? sub.balanceAdvanceDeduction) || 0,
      col6: Number(sub.netRebate ?? sub.retention ?? sub.netRetention) || 0,
      netTDS: Number(sub.netTDS ?? sub.tds) || 0,
      netSGST: Number(sub.netSGST ?? sub.sgst) || 0,
      netCGST: Number(sub.netCGST ?? sub.cgst) || 0,
      netIGST: Number(sub.netIGST ?? sub.igst) || 0,
      netDebitAmount: Number(sub.netDebitAmount ?? sub.debitAmount) || 0,
      netMaterialDebitAmount: Number(sub.netMaterialDebitAmount ?? sub.materialDebitAmount) || 0,
      netCreditAmount: Number(sub.netCreditAmount ?? sub.creditAmount) || 0,
      netPayAmount: Number(sub.netPayAmount) || 0,
      netPaymentIssued: Number(sub.netPaymentIssued ?? sub.paymentIssued) || 0,
      netPaymentBalance: Number(sub.netPaymentBalance ?? sub.paymentBalance) || 0,
    };

    const hasValues = Object.values(subTotals).some(v => v !== 0);
    if (!hasValues) {
      (sub.projects || []).forEach((item: any) => {
        accRow(subTotals, item);
      });
    }

    rows += totalRow('Total', subTotals);
  });

  rows += totalRow('GRAND TOTAL', grand);
  return rows;
}

// ── Bill Wise table body ───────────────────────────────────────────────────────
function buildBillWiseBody(reportData: any[]): string {
  let rows = '';
  const grand = { netPayAmount: 0, paymentIssued: 0, paymentBalance: 0 };

  reportData.forEach((sub: any) => {
    const subName = sub.subcontractName?.trim() || sub.subcontractorName?.trim() || sub.subContractorName?.trim() || '-';

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT_BILL}" style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]" style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Sub-Contractor : ${esc(subName)}
    </div>
  </td>
</tr>`;

    let subNetPay = 0;
    let subPaymentIssued = 0;
    let subPaymentBalance = 0;

    const projects = sub.project || sub.projects || sub.subcontractor || [];

    projects.forEach((proj: any) => {
      const projName = proj.projectName?.trim() || '-';
      const bills = proj.materials || proj.bills || [proj];

      bills.forEach((bill: any) => {
        const billNo = bill.billNo || bill.workNo || bill.billNumber || bill.worknumber || '-';
        const netPay = Number(bill.netPayAmount) || 0;
        const payIssued = Number(bill.payIssueAmount ?? bill.paymentIssued ?? bill.paymentIssuedAmount ?? bill.payIssuedAmount) || 0;
        const payBal = Number(bill.balanceAmount ?? bill.paymentBalance ?? bill.payBalanceAmount ?? (netPay - payIssued)) || 0;

        subNetPay += netPay;
        subPaymentIssued += payIssued;
        subPaymentBalance += payBal;

        grand.netPayAmount += netPay;
        grand.paymentIssued += payIssued;
        grand.paymentBalance += payBal;

        rows += `
<tr class="bg-white avoid-break">
  <td class="text-left ${firstCell}" style="${tdStyleName}"></td>
  <td class="text-left ${otherCell}" style="${tdStyleName}">${esc(projName)}</td>
  <td class="text-left ${otherCell}" style="${tdStyleName}">${esc(billNo)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netPay)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(payIssued)}</td>
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(payBal)}</td>
</tr>`;
      });
    });

    // Subtotal row for this subcontractor
    rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" style="${totalStyle}text-align:right;">Total</td>
  <td style="${totalNumStyle}">${fmtDec(subNetPay)}</td>
  <td style="${totalNumStyle}">${fmtDec(subPaymentIssued)}</td>
  <td style="${totalNumStyle}">${fmtDec(subPaymentBalance)}</td>
</tr>`;
  });

  // Grand Total row
  rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" style="${totalStyle}text-align:right;font-weight:700;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(grand.netPayAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(grand.paymentIssued)}</td>
  <td style="${totalNumStyle}">${fmtDec(grand.paymentBalance)}</td>
</tr>`;

  return rows;
}

// ── Entry point ───────────────────────────────────────────────────────────────
export function generateRateWorkBillSummaryPDF(
  reportData: any[],
  filters: RateBillSummaryFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 9 },
): Promise<void> {
  const isProjectWise = filters.reportType === 'P';
  const isSubcontractorWise = filters.reportType === 'S';
  const isBillWise = filters.reportType === 'B';

  const subtitle = isProjectWise
    ? 'Project Wise Summary'
    : isSubcontractorWise
      ? 'Subcontractor Wise Summary'
      : 'Bill Wise Summary';

  const reportOptionText = filters.reportOption === '2' ? 'Only Adv Balance' : 'All Details';

  // For Bill Wise report, default to landscape A4 instead of A3 if appropriate, or keep config
  const resolvedConfig: PdfConfig = isBillWise ? { ...config, pageSize: 'a4' as const } : config;

  const orientation = resolvedConfig.orientation || 'landscape';
  const pSize = resolvedConfig.pageSize || 'a3';

  // Scale base size depending on number of columns and page dimensions to prevent overflow.
  // NOTE: below ~6px, headless Chrome/print engines tend to clamp the rendered font size up
  // to a browser-enforced minimum. When that happens the *actual* rendered text is bigger
  // than the size used to size the % column widths, so cells wrap differently and rows drift
  // out of alignment. That's why A3 portrait (5.8px, close to the floor) used to look fine
  // while A4/Letter (4.2px) and Legal (4.6px) misaligned. We now clamp everything to a safe
  // minimum ourselves so the requested size always matches the rendered size.
  const MIN_SAFE_FONT_SIZE = 6;

  let calculatedFontSize = 9;
  if (isBillWise) {
    // Only 6 columns
    calculatedFontSize = orientation === 'landscape' ? 9.5 : 8.0;
  } else {
    // 16 columns report
    if (pSize === 'a3') {
      calculatedFontSize = orientation === 'landscape' ? 9.5 : 6.4;
    } else if (pSize === 'a4' || pSize === 'letter') {
      calculatedFontSize = orientation === 'landscape' ? 8.0 : 5.6;
    } else { // legal, etc.
      calculatedFontSize = orientation === 'landscape' ? 8.0 : 5.8;
    }
  }

  // Allow custom config override if explicitly provided and not default
  if (config.fontSize && config.fontSize !== 9) {
    calculatedFontSize = config.fontSize;
    if (orientation === 'portrait') {
      calculatedFontSize = calculatedFontSize * 0.7; // scaled down for portrait override
    }
  }

  // Never render below the safe floor, regardless of how we got here.
  calculatedFontSize = Math.max(calculatedFontSize, MIN_SAFE_FONT_SIZE);

  const finalConfig: PdfConfig = {
    ...resolvedConfig,
    fontSize: calculatedFontSize,
  };

  const report: ReportDefinition = {
    title: 'SubContractor Bill Summary — Rate Work Reports',
    subtitle,
    filename: `SubContractor_Rate_Bill_Summary_${isProjectWise ? 'ProjectWise' : isSubcontractorWise ? 'SubcontractorWise' : 'BillWise'}.pdf`,
    reportFooterLabel: 'Subcontractor Rate Bill Summary',
    config: finalConfig,
    showDateBadge: false,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Sub-Contractor', value: filters.subContractorName || 'All' },
      { label: 'Report Type', value: subtitle },
      { label: 'Report Option', value: reportOptionText },
    ],
    colgroupHtml: isBillWise ? billWiseColgroupHtml : colgroupHtml,
    columnHeadersHtml: isBillWise ? buildBillWiseHeaders() : buildColumnHeaders(filters.reportType),
    tableBodyHtml: isBillWise
      ? buildBillWiseBody(reportData)
      : isProjectWise
        ? buildProjectWiseBody(reportData)
        : buildSubcontractorWiseBody(reportData),
  };

  return generatePDF(report);
}