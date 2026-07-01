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

const SIGNATURE_FOOTER_HTML = `
<div style="background:#f8fafc; border:1px solid #e2e8f0; border-top:3px solid #1d4ed8; border-radius:0 0 4px 4px; padding:10px 16px 8px; margin-top:20px;">
  <div style="font-size:7px; font-weight:700; color:#1d4ed8; text-transform:uppercase; letter-spacing:0.12em; margin-bottom:8px;">Authorized Signatures</div>
  <div style="display:flex; gap:0;">
    <div style="flex:1; padding:0 14px 0 0; border-right:1px dashed #cbd5e1;">
      <div style="height:36px;"></div>
      <div style="border-top:1.5px solid #475569; padding-top:5px; margin-top:2px;">
        <div style="font-size:8.5px; font-weight:700; color:#1e293b;">Prepared By</div>
        <div style="font-size:7px; color:#94a3b8; margin-top:1px;">Name &amp; Designation</div>
      </div>
    </div>
    <div style="flex:1; padding:0 14px 0 14px; border-right:1px dashed #cbd5e1;">
      <div style="height:36px;"></div>
      <div style="border-top:1.5px solid #475569; padding-top:5px; margin-top:2px;">
        <div style="font-size:8.5px; font-weight:700; color:#1e293b;">Checked By</div>
        <div style="font-size:7px; color:#94a3b8; margin-top:1px;">Name &amp; Designation</div>
      </div>
    </div>
    <div style="flex:1; padding:0 14px 0 14px;">
      <div style="height:36px;"></div>
      <div style="border-top:1.5px solid #475569; padding-top:5px; margin-top:2px;">
        <div style="font-size:8.5px; font-weight:700; color:#1e293b;">MD / Director</div>
        <div style="font-size:7px; color:#94a3b8; margin-top:1px;">Name &amp; Seal</div>
      </div>
    </div>
  </div>
</div>`;

export interface WeeklyPaymentReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  subcontractorName?: string;
  reportTypeName?: string;
}

const th = (label: string, align = 'left', wrap = false) =>
  `<th style="padding:3px 4px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;color:#fff;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}">${label}</th>`;

const cellBase  = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyle     = 'font-size:9px;color:#000;padding:5px 4px;';
const tdStyleWrap = 'font-size:9px;color:#000;padding:5px 4px;word-break:break-word;';
const tdStyleNum  = 'font-size:9px;color:#000;padding:5px 4px;text-align:right;';

const totalStyle    = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;';
const totalNumStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

export function generateWeeklyPaymentAllReportPDF(
  reportData: any[],
  filters: WeeklyPaymentReportFilters,
  reportType: number,
  netTotal: any,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
  preOpenedWin?: Window | null,
): Promise<void> {
  const isTopSheet     = reportType === 1;
  const isConsolidated = reportType === 4;

  let colgroupHtml      = '';
  let columnHeadersHtml = '';
  let tableBodyHtml     = '';

  if (isTopSheet) {
    colgroupHtml = `
<col style="width:4%"/>
<col style="width:14%"/>
<col style="width:10%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>`;

    columnHeadersHtml = [
      th('S.No',                'center'),
      th('Contractor Name',     'left',  true),
      th('Nature of Work',      'left',  true),
      th('Bill Amount',         'right', true),
      th('Retention',           'right'),
      th('TDS',                 'right'),
      th('TAX',                 'right'),
      th('Hold Amt',            'right', true),
      th('Adv Ded Amt',         'right', true),
      th('Material Debit Amt',  'right', true),
      th('Penalty Amt',         'right', true),
      th('Credit Amt',          'right', true),
      th('Net Amount',          'right', true),
    ].join('\n');

    tableBodyHtml = buildTopSheetTableBody(reportData, netTotal);

  } else if (isConsolidated) {
    colgroupHtml = `
<col style="width:4%"/>
<col style="width:12%"/>
<col style="width:10%"/>
<col style="width:9%"/>
<col style="width:8%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:8%"/>
<col style="width:8%"/>
<col style="width:7%"/>
<col style="width:8%"/>`;

    columnHeadersHtml = [
      th('S.No',                'center'),
      th('Project',             'left'),
      th('Type of Work',        'left',  true),
      th('System Bill No',      'left',  true),
      th('Amount [NMR+Rate]',   'right', true),
      th('Retention',           'right'),
      th('TDS',                 'right'),
      th('Hold',                'right'),
      th('Tax',                 'right'),
      th('Adv Ded Amt',         'right', true),
      th('Material Debit Amt',  'right', true),
      th('Penalty Amt',         'right', true),
      th('Net Amount',          'right', true),
    ].join('\n');

    tableBodyHtml = buildConsolidatedTableBody(reportData, netTotal);

  } else {
    colgroupHtml      = `<col style="width:100%"/>`;
    columnHeadersHtml = th('Information', 'center');
    tableBodyHtml     = `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyle}padding:16px;">
    Report data for this type will be available once backend support is added.
  </td>
</tr>`;
  }

  const report: ReportDefinition = {
    title:             'Weekly Payment All Report',
    subtitle:          filters.reportTypeName || 'Weekly Payment Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Weekly_Payment_All_Report.pdf',
    reportFooterLabel: 'Weekly Payment All Report',
    config,
    filters: [
      { label: 'Project',       value: filters.projectName       || 'All' },
      { label: 'Subcontractor', value: filters.subcontractorName || 'All' },
      { label: 'Report Type',   value: filters.reportTypeName    || '-'   },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml,
    signatureFooterHtml: SIGNATURE_FOOTER_HTML,
  };

  return generatePDF(report, preOpenedWin);
}

// ─── Type 1: Top Sheet ────────────────────────────────────────────────────────

function buildTopSheetTableBody(reportData: any[], netTotal: any): string {
  let rows = '';
  let sno  = 1;

  const grouped = new Map<string, any[]>();
  reportData.forEach((item: any) => {
    const et = item.entrytype?.trim() || '-';
    if (!grouped.has(et)) grouped.set(et, []);
    grouped.get(et)!.push(item);
  });

  grouped.forEach((contractors, entryType) => {
    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="13"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Type of Work : ${esc(entryType)}
    </div>
  </td>
</tr>`;

    contractors.forEach((contractor: any) => {
      const contractorName = contractor.subcontractName?.trim() || '-';
      const natureOfWork   = contractor.natureOfWork?.trim()    || '-';

      const sites: any[]        = contractor.siteName || [];
      const netBillAmount       = sites.reduce((s: number, x: any) => s + (Number(x.netBillAmount)       || 0), 0);
      const wha                 = sites.reduce((s: number, x: any) => s + (Number(x.wha)                || 0), 0);
      const tds                 = sites.reduce((s: number, x: any) => s + (Number(x.tds)                || 0), 0);
      const tax                 = sites.reduce((s: number, x: any) => s + (Number(x.tax)                || 0), 0);
      const hold                = sites.reduce((s: number, x: any) => s + (Number(x.hold)               || 0), 0);
      const advanceAmount       = sites.reduce((s: number, x: any) => s + (Number(x.advanceAmount)      || 0), 0);
      const materialDebitAmount = sites.reduce((s: number, x: any) => s + (Number(x.materialDebitAmount)|| 0), 0);
      const debitAmount         = sites.reduce((s: number, x: any) => s + (Number(x.debitAmount)        || 0), 0);
      const creditAmount        = sites.reduce((s: number, x: any) => s + (Number(x.creditAmount)       || 0), 0);
      const netPayAmount        = sites.reduce((s: number, x: any) => s + (Number(x.netPayAmount)       || 0), 0);

      rows += `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyle}">${sno++}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}font-size:11px;font-weight:500;">${esc(contractorName)}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(natureOfWork)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netBillAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(wha)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(tds)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(tax)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(hold)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(advanceAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(materialDebitAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(debitAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(creditAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netPayAmount)}</td>
</tr>`;
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="3" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.netBillAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.whaSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.tdsSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.taxSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.holdSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.advanceAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.materialDebitAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.debitAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.creditAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.netPayAmountSum)}</td>
</tr>`;

  return rows;
}

// ─── Type 4: Consolidated ─────────────────────────────────────────────────────

function buildConsolidatedTableBody(reportData: any[], netTotal: any): string {
  let rows = '';
  let sno  = 1;

  reportData.forEach((contractor: any) => {
    const contractorName = contractor.subcontractName?.trim() || '-';

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="13"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Subcontractor : ${esc(contractorName)}
    </div>
  </td>
</tr>`;

    (contractor.projectName || []).forEach((proj: any) => {
      const projectName    = proj.projectName?.trim() || '-';
      const entryType      = proj.entrytype?.trim()   || '-';
      const billNo         = proj.billNo?.trim()      || '-';

      const sites: any[]   = proj.siteName || [];
      const netBillAmount  = sites.reduce((s: number, x: any) => s + (Number(x.netBillAmount)       || 0), 0);
      const wha            = sites.reduce((s: number, x: any) => s + (Number(x.wha)                || 0), 0);
      const tds            = sites.reduce((s: number, x: any) => s + (Number(x.tds)                || 0), 0);
      const hold           = sites.reduce((s: number, x: any) => s + (Number(x.hold)               || 0), 0);
      const tax            = sites.reduce((s: number, x: any) => s + (Number(x.tax)                || 0), 0);
      const advanceAmount  = sites.reduce((s: number, x: any) => s + (Number(x.advanceAmount)      || 0), 0);
      const matDebitAmount = sites.reduce((s: number, x: any) => s + (Number(x.materialDebitAmount)|| 0), 0);
      const debitAmount    = sites.reduce((s: number, x: any) => s + (Number(x.debitAmount)        || 0), 0);
      const netPayAmount   = sites.reduce((s: number, x: any) => s + (Number(x.netPayAmount)       || 0), 0);

      rows += `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyle}">${sno++}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(projectName)}</td>
  <td class="text-left   ${otherCell}" style="${tdStyle}">${esc(entryType)}</td>
  <td class="text-left   ${otherCell}" style="${tdStyle}">${esc(billNo)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netBillAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(wha)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(tds)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(hold)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(tax)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(advanceAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(matDebitAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(debitAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netPayAmount)}</td>
</tr>`;
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="4" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.netBillAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.whaSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.tdsSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.holdSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.taxSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.advanceAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.materialDebitAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.debitAmountSum)}</td>
  <td style="${totalNumStyle}">${fmtDec(netTotal?.netPayAmountSum)}</td>
</tr>`;

  return rows;
}
