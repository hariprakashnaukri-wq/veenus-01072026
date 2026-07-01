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

export interface BoqEstimationReportFilters {
  projectName: string;
  siteName: string;
  boqMainHeadName?: string;
  boqHeadName?: string;
}

// 12 data columns:
// 1:ItemCode  2:ItemDesc  3:BOQQty  4:RevisedQty
// 5:NetQty  6:Unit  7:Rate  8:Amount
// 9:MaterialRate  10:LabourRate  11:OthersRate  12:OverHeadRate
const COL_COUNT = 12;

// ── Cell helpers — same pattern as subcontractor-nmr-attendance-report ────────
const cellBase  = 'font-normal! text-black text-xs!';
const firstCell = `${cellBase} border-t border-l-0 border-slate-200 border-r-0 border-b-0`;
const otherCell = `${cellBase} border-t border-l  border-slate-200 border-r-0 border-b-0`;

// ── Shared th class — same as attendance report headers ──────────────────────
const TH_CLS = 'text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white';

export function generateBoqEstimationPDF(
  reportData: any[],
  filters: BoqEstimationReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Project BOQ Estimation Report',
    subtitle:          'BOQ Estimation Details',
    filename:          'Project_BOQ_Estimation_Report.pdf',
    reportFooterLabel: 'Project BOQ Estimation Report',
    showDateBadge:     false,
    config,
    filters: [
      { label: 'Project',       value: filters.projectName     || '-'   },
      { label: 'Site',          value: filters.siteName        || '-'   },
      { label: 'BOQ Main Head', value: filters.boqMainHeadName || 'All' },
      { label: 'BOQ Head',      value: filters.boqHeadName     || 'All' },
    ],
    colgroupHtml: `
<col style="width:5%"/>
<col style="width:22%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:5%"/>
<col style="width:8%"/>
<col style="width:9%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:7%"/>
<col style="width:9%"/>`,
    // ── Group header row — "Estimated Details" spans Net Qty/Unit/Rate/Amount ─
    columnGroupHeaderHtml: `
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px;"></th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px;"></th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px;"></th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px;"></th>
<th colspan="4" class="${TH_CLS}" style="background:#1e3a8a; text-align:center; padding:4px 4px; letter-spacing:0.06em;">Estimated Details</th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px; text-align:center;">Material</th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px; text-align:center;">Labour</th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px; text-align:center;">Others</th>
<th class="${TH_CLS}" style="background:#1e3a8a; padding:4px 4px; text-align:center;">OverHead</th>`,
    // ── Flat single-row header (page-break-safe — no rowspan/colspan) ──────
    columnHeadersHtml: `
<th class="${TH_CLS}" style="padding:4px 4px; text-align:left;">Item<br/>Code</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:left;">Item Description</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">BOQ<br/>Qty</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Revised<br/>Qty</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Net Qty</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center; ">Unit</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Rate</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Amount</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Rate</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Rate</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Rate</th>
<th class="${TH_CLS}" style="padding:4px 4px; text-align:center;">Rate</th>`,
    tableBodyHtml: buildTableBody(reportData),
  };
  return generatePDF(report);
}

// ── Table-body builder ────────────────────────────────────────────────────────
function buildTableBody(reportData: any[]): string {
  let rows      = '';
  let grandTotal = 0;

  (reportData || []).forEach((mainHead: any) => {
    const mainHeadName = String(mainHead.mainHeadName ?? '').trim();

    // ── Main Head — full-width group header (like PROJECT row) ───────────
    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT}" class="bg-blue-50 text-black uppercase px-3 py-[7px]"
      style="font-size:11px; font-weight:600; letter-spacing:0.04em; border:none; border-top:1px solid #e2e8f0;">
    ${esc(mainHeadName) || '&nbsp;'}
  </td>
</tr>`;

    (mainHead.headName || []).forEach((head: any) => {
      const headSeqNo = String(head.headSeqNo ?? '').trim();
      const headName  = String(head.headName  ?? '').trim();
      let   headTotal = 0;

      // ── Level 1 (Head) row — seqNo in Item Code col, name in Item Description col
      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td class="bg-blue-50 text-black py-[6px]"
      style="font-size:12px; font-weight:600; padding-left:12px; border-top:1px solid #bfdbfe; border-bottom:1px solid #bfdbfe;">${esc(headSeqNo)}</td>
  <td class="bg-blue-50 text-black py-[6px]"
      style="font-size:10px; font-weight:600; text-align:left; padding-left:12px; border-top:1px solid #bfdbfe; border-bottom:1px solid #bfdbfe; border-left:1px solid #bfdbfe;">${esc(headName)}</td>
  <td colspan="10" class="bg-blue-50"
      style="border-top:1px solid #bfdbfe; border-bottom:1px solid #bfdbfe; border-left:1px solid #bfdbfe;"></td>
</tr>`;

      (head.subName || []).forEach((sub: any) => {
        const subSeqNo = String(sub.subSeqNo ?? '').trim();
        const subName  = String(sub.subName  ?? '').trim();

        // ── Level 2 (Sub) row — indented more than L1 to show hierarchy
        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td class="bg-sky-50 text-black py-[5px]"
      style="font-size:12px; font-weight:600; padding-left:12px; border-top:1px solid #e0f2fe; border-bottom:1px solid #e0f2fe;">${esc(subSeqNo)}</td>
  <td class="bg-sky-50 text-black py-[5px]"
      style="font-size:10px; font-weight:600; text-align:left; padding-left:12px; border-top:1px solid #e0f2fe; border-bottom:1px solid #e0f2fe; border-left:1px solid #e0f2fe;">${esc(subName)}</td>
  <td colspan="10" class="bg-sky-50"
      style="border-top:1px solid #e0f2fe; border-bottom:1px solid #e0f2fe; border-left:1px solid #e0f2fe;"></td>
</tr>`;

        (sub.level3Name || []).forEach((lvl3: any) => {
          const itemCode = String((lvl3.category?.[0]?.l3SeqNo) ?? '').trim();
          const itemDesc = String(lvl3.level3Name ?? '').trim();
          const totalAmt = Number(lvl3.totalAmount) || 0;
          headTotal     += totalAmt;
          grandTotal    += totalAmt;

          (lvl3.category || []).forEach((cat: any, catIdx: number) => {
            const scaleName = String(cat.l3ScaleName ?? '').trim();
            const unitLabel = scaleName === '-' ? '' : scaleName;

            // ── Level 3 (data) row — indented most to show deepest hierarchy
            rows += `
<tr class="bg-white avoid-break">
  <td class="text-left py-[4px] ${firstCell}" style="padding-left:14px;">${catIdx === 0 ? esc(itemCode) : ''}</td>
  <td class="text-left py-[4px] ${otherCell}" style="padding-left:12px; word-break:break-word;">${catIdx === 0 ? esc(itemDesc) : ''}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.l3Qty)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.lRevisQty)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.lNetQty)}</td>
  <td class="text-center px-1 py-[4px] ${otherCell}" style="word-break:break-word; overflow-wrap:break-word;">${esc(unitLabel)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.l3Rate)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.amount)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.materialRate)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.labourRate)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.otherRate)}</td>
  <td class="text-right  px-1 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.overHeadRate)}</td>
</tr>`;
          });
        });

      });

      // ── Tender Item Total per head ────────────────────────────────────────
      rows += `
<tr class="avoid-break">
  <td colspan="7" class="px-3 py-[6px] text-right font-bold text-[10px] text-slate-900 uppercase tracking-wide bg-slate-100 border-t border-slate-300">
    Tender Item Total
  </td>
  <td class="px-1 py-[6px] text-right font-bold text-[10px] text-slate-900 tabular-nums bg-slate-100 border-t border-slate-300">${fmtDec(headTotal)}</td>
  <td colspan="4" class="px-1 py-[6px] bg-slate-100 border-t border-slate-300"></td>
</tr>`;
    });
  });

  // ── Net Total — grand total (same style as Grand Total in attendance report)
  rows += `
<tr class="avoid-break">
  <td colspan="7" class="px-3 py-[8px] text-right font-bold text-[12px] text-slate-900 uppercase tracking-wide bg-slate-100 border-t border-slate-300">
    Net Total
  </td>
  <td class="px-1 py-[8px] text-right font-bold text-[12px] text-slate-900 tabular-nums bg-slate-100 border-t border-slate-300">${fmtDec(grandTotal)}</td>
  <td colspan="4" class="px-1 py-[8px] bg-slate-100 border-t border-slate-300"></td>
</tr>`;

  return rows;
}
