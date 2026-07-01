import { generatePDF, PdfConfig, esc, ReportDefinition } from '../../../../services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

function fmtShortDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}`;
}

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  labourName?: string;
  workType?: string;
}

export interface GrandTotals {
  grandWagesAmt: number;
  grandOtHours: number;
  grandTotalOTAmt: number;
  grandTotalAmt: number;
}

// ─── Shared cell styles — mirrors stock-report-asset-sitewise ──────────────
const cellBase  = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyleNowrap = 'font-size:11px;color:#000;padding:5px 6px;white-space:nowrap;';
const tdStyleNum    = 'font-size:11px;color:#000;padding:5px 4px;text-align:right;white-space:nowrap;';
const totalStyle    = 'font-size:11px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 6px;';
const totalNumStyle = 'font-size:11px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

// ─── Two-row header helpers ────────────────────────────────────────────────
// Row 1 — Category column (rowspan=2, darker blue)
const thCatLabel =
  `<th rowspan="2" style="background:#1e40af;color:#fff;font-weight:700;padding:4px 6px;text-align:left;font-size:11px;line-height:1.3;border-right:1px solid rgba(255,255,255,0.35);vertical-align:middle;">Category / Labour</th>`;

// Row 1 — Date group headers (colspan=2 per date)
const thDateGroup = (label: string) =>
  `<th colspan="2" style="background:#1e40af;color:#fff;font-weight:700;padding:4px 6px;text-align:center;font-size:11px;border-right:1px solid rgba(255,255,255,0.35);">${esc(label)}</th>`;

// Row 1 — Summary columns (rowspan=2)
const thSummary = (label: string) =>
  `<th rowspan="2" style="background:#1e40af;color:#fff;font-weight:700;padding:4px 6px;text-align:center;font-size:11px;line-height:1.3;white-space:normal;word-break:break-word;border-right:1px solid rgba(255,255,255,0.35);vertical-align:middle;">${esc(label)}</th>`;

// Row 2 — Day / OT sub-headers per date
const thSubDay =
  `<th style="background:#1d4ed8;color:#fff;font-weight:700;padding:3px 4px;text-align:center;font-size:10px;border-right:1px solid rgba(255,255,255,0.3);">Day</th>`;
const thSubOT =
  `<th style="background:#1d4ed8;color:#fff;font-weight:700;padding:3px 4px;text-align:center;font-size:10px;border-right:1px solid rgba(255,255,255,0.3);">OT</th>`;

// ─── Data types ────────────────────────────────────────────────────────────
interface PivotCell { day: number; otHrs: number; otAmt: number; total: number; }
interface PivotRow {
  contractor: string;
  site: string;
  categoryName: string;
  rate: number;
  labourNames: Set<string>;
  dateMap: Map<string, PivotCell>;
  totalDay: number;
  totalOtHrs: number;
  totalOtAmt: number;
  grandTotal: number;
}

// ─── Pivot builder ─────────────────────────────────────────────────────────
function buildPivotData(reportData: any[]): { rowMap: Map<string, PivotRow>; allDates: string[] } {
  const rowMap  = new Map<string, PivotRow>();
  const dateSet = new Set<string>();

  reportData.forEach((contractor: any) => {
    const contractorName = contractor.subContractor?.trim() || '-';
    (contractor.siteName || []).forEach((siteGroup: any) => {
      const siteName = siteGroup.siteName?.trim() || '-';
      (siteGroup.transfers || []).forEach((transfer: any) => {
        const cat          = transfer.category || {};
        const categoryName = cat.categoryName?.trim() || '-';
        const labourName   = cat.labourName?.trim()   || '-';
        const dateRaw      = (cat.labrAttn_Date || '') as string;
        const date         = dateRaw ? dateRaw.split('T')[0] : '';
        const rate         = Number(cat.rate)  || 0;
        const total        = Number(cat.total) || 0;
        const otAmt        = Number(cat.otAmt) || 0;
        const otHrs        = Number(cat.otHrs) || 0;
        const day          = Number(cat.nos)   || 0;

        if (date) dateSet.add(date);

        const rowKey = `${contractorName}|||${siteName}|||${categoryName}`;
        if (!rowMap.has(rowKey)) {
          rowMap.set(rowKey, {
            contractor: contractorName,
            site: siteName,
            categoryName,
            rate,
            labourNames: new Set<string>(),
            dateMap: new Map<string, PivotCell>(),
            totalDay: 0, totalOtHrs: 0, totalOtAmt: 0, grandTotal: 0,
          });
        }
        const row = rowMap.get(rowKey)!;
        row.labourNames.add(labourName);
        if (date) {
          const existing = row.dateMap.get(date);
          if (existing) {
            existing.day   += day;
            existing.otHrs += otHrs;
            existing.otAmt += otAmt;
            existing.total += total;
          } else {
            row.dateMap.set(date, { day, otHrs, otAmt, total });
          }
        }
      });
    });
  });

  rowMap.forEach((row) => {
    row.totalDay = 0; row.totalOtHrs = 0; row.totalOtAmt = 0; row.grandTotal = 0;
    row.dateMap.forEach((cell) => {
      row.totalDay   += cell.day;
      row.totalOtHrs += cell.otHrs;
      row.totalOtAmt += cell.otAmt;
      row.grandTotal += cell.total;
    });
  });

  return { rowMap, allDates: Array.from(dateSet).sort() };
}

function groupByContractorSite(
  rowMap: Map<string, PivotRow>,
): Map<string, { contractor: string; sites: Map<string, PivotRow[]> }> {
  const map = new Map<string, { contractor: string; sites: Map<string, PivotRow[]> }>();
  rowMap.forEach((row) => {
    if (!map.has(row.contractor)) {
      map.set(row.contractor, { contractor: row.contractor, sites: new Map() });
    }
    const cGroup = map.get(row.contractor)!;
    if (!cGroup.sites.has(row.site)) cGroup.sites.set(row.site, []);
    cGroup.sites.get(row.site)!.push(row);
  });
  return map;
}

// ─── Main entry point ──────────────────────────────────────────────────────
export function generateSubContWeeklyPDF(
  reportData: any[],
  filters: ReportFilters,
  grandTotals: GrandTotals,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 8 },
  preOpenedWin?: Window | null,
): Promise<void> {
  const { rowMap, allDates } = buildPivotData(reportData);
  const contractorMap        = groupByContractorSite(rowMap);

  const isRate     = (filters.workType || '').toUpperCase() === 'RATE';
  const totalCols  = 1 + allDates.length * 2 + 5;

  // ── Column widths ──────────────────────────────────────────────────────────
  const catPct      = 18;
  const summaryPct  = 5;
  const dateColPct  = allDates.length > 0
    ? ((100 - catPct - summaryPct * 5) / (allDates.length * 2)).toFixed(2)
    : '4';

  const colgroupHtml = [
    `<col style="width:${catPct}%"/>`,
    ...allDates.flatMap(() => [
      `<col style="width:${dateColPct}%"/>`,
      `<col style="width:${dateColPct}%"/>`,
    ]),
    ...Array(5).fill(`<col style="width:${summaryPct}%"/>`),
  ].join('\n');

  // ── Header row 1 (columnGroupHeaderHtml) ──────────────────────────────────
  let columnGroupHeaderHtml = thCatLabel;
  allDates.forEach((d) => { columnGroupHeaderHtml += thDateGroup(fmtShortDate(d)); });
  columnGroupHeaderHtml += [
    thSummary('No of Days'),
    thSummary('Wages / Day'),
    thSummary('Total OT Hrs'),
    thSummary('Total OT Amt'),
    thSummary('Total Amt'),
  ].join('');

  // ── Header row 2 (columnHeadersHtml) ──────────────────────────────────────
  let columnHeadersHtml = '';
  allDates.forEach(() => { columnHeadersHtml += thSubDay + thSubOT; });

  // ── Table body ─────────────────────────────────────────────────────────────
  let tableBodyHtml = '';

  const dateTotals: Record<string, { day: number; ot: number }> = {};
  allDates.forEach((d) => { dateTotals[d] = { day: 0, ot: 0 }; });
  let grandTotalDay = 0;

  contractorMap.forEach(({ contractor, sites }) => {
    tableBodyHtml += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${totalCols}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Contractor : ${esc(contractor)}
    </div>
  </td>
</tr>`;

    sites.forEach((rows, siteName) => {
      tableBodyHtml += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${totalCols}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50/80 px-3 py-[6px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Site : ${esc(siteName)}
    </div>
  </td>
</tr>`;

      rows.forEach((row) => {
        tableBodyHtml += `<tr class="bg-white avoid-break">`;
        tableBodyHtml += `<td class="text-left ${firstCell}" style="${tdStyleNowrap}">${esc(row.categoryName)}</td>`;

        allDates.forEach((d) => {
          const cell = row.dateMap.get(d);
          if (cell) {
            dateTotals[d].day += cell.day;
            dateTotals[d].ot  += cell.otHrs;
            tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(cell.day)}</td>`;
            tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(cell.otHrs)}</td>`;
          } else {
            tableBodyHtml += `<td class="text-right ${otherCell}" style="${tdStyleNum}">-</td>`;
            tableBodyHtml += `<td class="text-right ${otherCell}" style="${tdStyleNum}">-</td>`;
          }
        });

        grandTotalDay += row.totalDay;

        tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.totalDay)}</td>`;
        tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.rate)}</td>`;
        tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.totalOtHrs)}</td>`;
        tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.totalOtAmt)}</td>`;
        tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.grandTotal)}</td>`;
        tableBodyHtml += `</tr>`;
      });
    });
  });

  // Grand total row
  tableBodyHtml += `<tr class="avoid-break">`;
  tableBodyHtml += `<td style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>`;
  allDates.forEach((d) => {
    tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(dateTotals[d].day)}</td>`;
    tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(dateTotals[d].ot)}</td>`;
  });
  tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(grandTotalDay)}</td>`;
  tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(grandTotals.grandWagesAmt)}</td>`;
  tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(grandTotals.grandOtHours)}</td>`;
  tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(grandTotals.grandTotalOTAmt)}</td>`;
  tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(grandTotals.grandTotalAmt)}</td>`;
  tableBodyHtml += `</tr>`;

  const report: ReportDefinition = {
    title:             isRate ? 'SubContractor Weekly Rate Report' : 'SubContractor Weekly NMR Report',
    subtitle:          'Sub Contractor Weekly Attendance Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          isRate ? 'Subcontractor_Rate_Weekly_Report.pdf' : 'Subcontractor_NMR_Weekly_Report.pdf',
    reportFooterLabel: isRate ? 'Subcontractor Rate Weekly Report' : 'Subcontractor NMR Weekly Report',
    config,
    filters: [
      { label: 'Project',   value: filters.projectName || 'All' },
      { label: 'Site',      value: filters.siteName    || 'All' },
      { label: 'Labour',    value: filters.labourName  || 'All' },
      { label: 'Work Type', value: filters.workType    || 'All' },
    ],
    colgroupHtml,
    columnGroupHeaderHtml,
    columnHeadersHtml,
    tableBodyHtml,
  };

  return generatePDF(report, preOpenedWin);
}
