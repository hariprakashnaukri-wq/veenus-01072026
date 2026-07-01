import { esc, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

// const fmtDec = (v: any): string => {
//   const n = Number(v);
//   return isNaN(n) ? '-' : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// };

const fmtDec = (v: any): string => {
  const n = Number(v);
  const num = isNaN(n) ? 0 : n;
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

// ─── Shared cell styles — mirrors purchase-bill-report-pdf.service ────────────
const cellBase = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyle = 'font-size:9px;color:#000;padding:5px 4px;';
const tdStyleNowrap = 'font-size:9px;color:#000;padding:5px 6px;white-space:nowrap;';
const tdStyleWrap = 'font-size:9px;color:#000;padding:5px 4px;word-break:break-word;';
const tdStyleNum = 'font-size:9px;color:#000;padding:5px 4px;text-align:right;white-space:nowrap;';

const totalStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;';
const totalNumStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

const thBase = `class="font-bold border border-blue-800 bg-blue-700 text-white"`;
const th = (label: string, align = 'center', wrap = true) =>
  `<th ${thBase} style="padding:3px 4px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}">${label}</th>`;

// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface StockReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
  materialSubItem?: string;
  materialName?: string;
  groupBy: 'S' | 'A' | 'M' | 'D';
  reportType?: string;
  requestType?: string;
}

// ─── Date-Wise Interfaces ─────────────────────────────────────────────────────
export interface DateWiseEntry {
  ProjectId: number;
  ProjectName: string;
  SiteId: number;
  SiteName: string;
  MaterialHeadId: number;
  MaterialHeadName: string;
  MaterialSubId: number;
  MaterialSubName: string;
  MaterialId: number;
  MaterialName: string;
  ScaleId: number;
  ScaleName: string;
  OPQty: number;
  InwardQty: number;
  TransInQty: number;
  TotalQty: number;
  TransOutQty: number;
  IssuedQty: number;
  ReturnQty: number;
  ClosingQty: number;
  ClosingAmount: number;
}

export type DateWiseReportData = DateWiseEntry[];


// ── Site-Wise ─────────────────────────────────────────────────────────────────
export interface SiteWiseSiteEntry {
  siteName: string;
  qty: number;
}

export interface SiteWiseMaterialEntry {
  materialName: string;
  scaleName: string;
  sites: SiteWiseSiteEntry[];
  totalQty: number;
}

export type SiteWiseReportData = SiteWiseMaterialEntry[];

// ── Auto-upgrade result ───────────────────────────────────────────────────────
export interface SiteWisePdfResult {
  autoUpgraded: boolean;
  usedPageSize: 'a4' | 'a3' | 'letter' | 'legal';
}

// ─── Page-size width table (mm, landscape) ───────────────────────────────────
const PAGE_WIDTH_MM: Record<string, number> = {
  a4: 297,
  a3: 420,
  letter: 279,
  legal: 356,
};

const MIN_SITE_COL_WIDTH_MM = 18;
const FIXED_COLS_WIDTH_MM = 95;
const MARGIN_MM = 40;

function maxSiteColumnsForPage(pageSize: string): number {
  const usable = (PAGE_WIDTH_MM[pageSize] ?? 297) - FIXED_COLS_WIDTH_MM - MARGIN_MM;
  return Math.floor(usable / MIN_SITE_COL_WIDTH_MM);
}

function pickFontSize(siteCount: number, pageSize: string): number {
  const maxCols = maxSiteColumnsForPage(pageSize);
  const ratio = siteCount / maxCols;
  if (ratio <= 0.50) return 9;
  if (ratio <= 0.70) return 8.5;
  if (ratio <= 0.85) return 8;
  return 7.5;
}


// ─── Date-Wise PDF Generator ──────────────────────────────────────────────────
export async function generateDateWiseStockPDF(
  reportData: DateWiseReportData,
  filters: StockReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<void> {

  const colgroupHtml = `
    <col style="width:3%"/>
    <col style="width:14%"/>
    <col style="width:16%"/>
    <col style="width:6%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>
    <col style="width:7%"/>`;

  const columnHeadersHtml = `
    ${th('S.No', 'center', false)}
    ${th('Material Sub Name', 'left', true)}
    ${th('Material Name', 'left', true)}
    ${th('Scale', 'center', false)}
    ${th('OP Qty', 'right', false)}
    ${th('Inv Qty', 'right', false)}
    ${th('Trans In Qty', 'right', true)}
    ${th('Total Qty', 'right', false)}
    ${th('Trans Out Qty', 'right', true)}
    ${th('Issued Qty', 'right', false)}
    ${th('Return Qty', 'right', false)}
    ${th('Closing Qty', 'right', false)}
    ${th('Closing Amt', 'right', false)}`;

  const report: ReportDefinition = {
    title: 'Stock Report – Date Wise',
    subtitle: 'Material Stock Summary',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Stock_Report_Date_Wise.pdf',
    reportFooterLabel: 'Date Wise Stock Report',
    config,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Site', value: filters.siteName || 'All' },
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Material Sub Item', value: filters.materialSubItem || 'All' },
      { label: 'Material Name', value: filters.materialName || 'All' },
      { label: 'Request Type', value: filters.requestType || 'All' },
      { label: 'Report Type', value: filters.reportType || 'All' },
      { label: 'Group By', value: 'Date Wise' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildDateWiseTableBody(reportData),
  };

  return generatePDF(report);
}

// ─── Date-Wise table body builder ─────────────────────────────────────────────

function buildDateWiseTableBody(reportData: DateWiseReportData): string {
  let rows = '';
  let sno = 1;

  const grandTotals = {
    OPQty: 0, InwardQty: 0, TransInQty: 0, TotalQty: 0,
    TransOutQty: 0, IssuedQty: 0, ReturnQty: 0, ClosingQty: 0, ClosingAmount: 0,
  };

  const COLSPAN = 13;

  const projectMap = new Map<string, Map<string, Map<string, DateWiseEntry[]>>>();

  reportData.forEach(row => {
    const proj = row.ProjectName || '-';
    const site = row.SiteName || '-';
    const head = row.MaterialHeadName || '-';

    if (!projectMap.has(proj)) projectMap.set(proj, new Map());
    const siteMap = projectMap.get(proj)!;
    if (!siteMap.has(site)) siteMap.set(site, new Map());
    const headMap = siteMap.get(site)!;
    if (!headMap.has(head)) headMap.set(head, []);
    headMap.get(head)!.push(row);
  });

  projectMap.forEach((siteMap, projName) => {
    const projTotals = { OPQty: 0, InwardQty: 0, TransInQty: 0, TotalQty: 0, TransOutQty: 0, IssuedQty: 0, ReturnQty: 0, ClosingQty: 0, ClosingAmount: 0 };

    rows += `
      <tr class="avoid-break group-header" style="page-break-inside:avoid;">
        <td colspan="${COLSPAN}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
          <div style="background:#dbeafe;padding:6px 12px;font-size:11px;color:#000;text-transform:uppercase;">
            PROJECT : ${esc(projName)}
          </div>
        </td>
      </tr>`;

    siteMap.forEach((headMap, siteName) => {
      const siteTotals = { OPQty: 0, InwardQty: 0, TransInQty: 0, TotalQty: 0, TransOutQty: 0, IssuedQty: 0, ReturnQty: 0, ClosingQty: 0, ClosingAmount: 0 };

      rows += `
        <tr class="avoid-break group-header" style="page-break-inside:avoid;">
          <td colspan="${COLSPAN}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
            <div style="background:#eff6ff;padding:5px 12px;font-size:11px;font-weight:500;color:#000;text-transform:uppercase;">
              SITE : ${esc(siteName)}
            </div>
          </td>
        </tr>`;

      headMap.forEach((entries, headName) => {
        const headTotals = { OPQty: 0, InwardQty: 0, TransInQty: 0, TotalQty: 0, TransOutQty: 0, IssuedQty: 0, ReturnQty: 0, ClosingQty: 0, ClosingAmount: 0 };

        rows += `
          <tr class="avoid-break group-header" style="page-break-inside:avoid;">
            <td colspan="${COLSPAN}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
              <div style="background:#f0f9ff;padding:5px 12px;font-size:11px;font-weight:500;color:#000;text-transform:uppercase;">
                MATERIAL HEAD : ${esc(headName)}
              </div>
            </td>
          </tr>`;

        entries.forEach(row => {
          headTotals.OPQty += Number(row.OPQty) || 0;
          headTotals.InwardQty += Number(row.InwardQty) || 0;
          headTotals.TransInQty += Number(row.TransInQty) || 0;
          headTotals.TotalQty += Number(row.TotalQty) || 0;
          headTotals.TransOutQty += Number(row.TransOutQty) || 0;
          headTotals.IssuedQty += Number(row.IssuedQty) || 0;
          headTotals.ReturnQty += Number(row.ReturnQty) || 0;
          headTotals.ClosingQty += Number(row.ClosingQty) || 0;
          headTotals.ClosingAmount += Number(row.ClosingAmount) || 0;

          rows += `
            <tr class="bg-white avoid-break">
              <td class="text-center ${firstCell}" style="${tdStyleNowrap}">${sno++}</td>
              <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(row.MaterialSubName || '-')}</td>
              <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(row.MaterialName || '-')}</td>
              <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(row.ScaleName || '-')}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.OPQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.InwardQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.TransInQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.TotalQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.TransOutQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.IssuedQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.ReturnQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.ClosingQty)}</td>
              <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(row.ClosingAmount)}</td>
            </tr>`;
        }); // ← closes entries.forEach

        (Object.keys(headTotals) as (keyof typeof headTotals)[]).forEach(k => {
          siteTotals[k] += headTotals[k];
        });
      }); // ← closes headMap.forEach

      (Object.keys(siteTotals) as (keyof typeof siteTotals)[]).forEach(k => {
        projTotals[k] += siteTotals[k];
      });
    }); // ← closes siteMap.forEach

    (Object.keys(projTotals) as (keyof typeof projTotals)[]).forEach(k => {
      grandTotals[k] += projTotals[k];
    });
  }); // ← closes projectMap.forEach

  // Grand Total row
  rows += `
<tr class="avoid-break">
  <td colspan="4" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.OPQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.InwardQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.TransInQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.TotalQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.TransOutQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.IssuedQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.ReturnQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.ClosingQty)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotals.ClosingAmount)}</td>
</tr>`;

  return rows;
}

// ─── Site-Wise PDF Generator ─────────────────────────────────────────────────

export async function generateSiteWiseStockPDF(
  reportData: SiteWiseReportData,
  filters: StockReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<SiteWisePdfResult> {

  // 1. Collect unique site names
  const siteNamesSet: string[] = [];
  const siteNamesSeen = new Set<string>();
  reportData.forEach(mat => {
    (mat.sites || []).forEach(s => {
      const name = s.siteName?.trim() || '';
      if (name && !siteNamesSeen.has(name)) { siteNamesSeen.add(name); siteNamesSet.push(name); }
    });
  });

  const totalSiteCols = siteNamesSet.length;

  // 2. Auto-upgrade A4 → A3
  const requestedSize = (config.pageSize ?? 'a4') as string;
  let effectiveSize = requestedSize;
  let autoUpgraded = false;

  if (requestedSize === 'a4' && totalSiteCols > maxSiteColumnsForPage('a4')) {
    effectiveSize = 'a3';
    autoUpgraded = true;
  }

  const fontSize = pickFontSize(totalSiteCols, effectiveSize);
  const effectiveConfig: PdfConfig = {
    orientation: config.orientation ?? 'landscape',
    pageSize: effectiveSize as PdfConfig['pageSize'],
    fontSize,
  };

  // 3. Column widths
  const fixedPct = { sno: 6, material: 22, unit: 6, total: 8 };
  const fixedTotal = fixedPct.sno + fixedPct.material + fixedPct.unit + fixedPct.total;
  const sitePct = totalSiteCols > 0 ? ((100 - fixedTotal) / totalSiteCols).toFixed(2) : '10';

  let colgroupHtml = `
    <col style="width:${fixedPct.sno}%"/>
    <col style="width:${fixedPct.material}%"/>
    <col style="width:${fixedPct.unit}%"/>`;
  siteNamesSet.forEach(() => { colgroupHtml += `<col style="width:${sitePct}%"/>`; });
  colgroupHtml += `<col style="width:${fixedPct.total}%"/>`;

  // 4. Column headers
  let columnHeadersHtml = `
    ${th('S.No', 'center', false)}
    ${th('Material Name', 'left', true)}
    ${th('Unit', 'center', false)}`;
  siteNamesSet.forEach(siteName => {
    columnHeadersHtml += `\n    ${th(esc(siteName), 'center', true)}`;
  });
  columnHeadersHtml += `\n    ${th('Total Qty', 'right', false)}`;

  const pageSizeLabel = effectiveSize.toUpperCase();
  const upgradeNote = autoUpgraded ? ` (auto-upgraded to ${pageSizeLabel})` : '';

  const report: ReportDefinition = {
    title: 'Stock Report – Site Wise',
    subtitle: `Material Quantity by Site${upgradeNote}`,
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: `Stock_Report_Site_Wise_${pageSizeLabel}.pdf`,
    reportFooterLabel: 'Site Wise Stock Report',
    config: effectiveConfig,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Site', value: filters.siteName || 'All' },
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Material Sub Item', value: filters.materialSubItem || 'All' },
      { label: 'Material Name', value: filters.materialName || 'All' },
      { label: 'Request Type', value: filters.requestType || 'All' },
      { label: 'Report Type', value: filters.reportType || 'All' },
      { label: 'Group By', value: 'Site Wise' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildSiteWiseTableBody(reportData, siteNamesSet),
  };

  await generatePDF(report);
  return { autoUpgraded, usedPageSize: effectiveSize as SiteWisePdfResult['usedPageSize'] };
}

// ─── Site-Wise table body ─────────────────────────────────────────────────────

function buildSiteWiseTableBody(reportData: SiteWiseReportData, siteNames: string[]): string {
  let rows = '';
  let sno = 1;
  const grandTotals: Record<string, number> = {};
  let grandTotal = 0;

  siteNames.forEach(s => { grandTotals[s] = 0; });

  reportData.forEach(mat => {
    const siteQtyMap: Record<string, number> = {};
    (mat.sites || []).forEach(s => {
      siteQtyMap[s.siteName?.trim() || ''] = Number(s.qty) || 0;
    });

    const totalQty = Number(mat.totalQty) || 0;
    grandTotal += totalQty;
    siteNames.forEach(name => { grandTotals[name] = (grandTotals[name] || 0) + (siteQtyMap[name] || 0); });

    rows += `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyleNowrap}">${sno++}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(mat.materialName || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(mat.scaleName || '-')}</td>`;

    siteNames.forEach(name => {
      const qty = siteQtyMap[name] ?? 0;
      rows += `
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(qty)}</td>`;

      //     const qty = siteQtyMap[name] ?? null;
      //     rows += `
      // <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${qty === null ? '-' : fmtDec(qty)}</td>`;

    });

    rows += `
  <td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(totalQty)}</td>
</tr>`;
  });

  // Grand Total row
  rows += `
<tr class="avoid-break">
  <td colspan="3" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>`;
  siteNames.forEach(name => {
    rows += `<td style="${totalNumStyle}">${fmtDec(grandTotals[name] || 0)}</td>`;
  });
  rows += `<td style="${totalNumStyle}">${fmtDec(grandTotal)}</td>
</tr>`;

  return rows;
}


// ─── Abstract-Wise Interfaces ─────────────────────────────────────────────────

export interface AbstractMaterialEntry {
  materialName: string;
  scaleName: string;
  openingStock: number | null;
  inward: number | null;
  transferIn: number | null;
  totalInward: number | null;
  transferOutward: number | null;
  outward: number | null;
  return: number | null;
  usage: number | null;
  theft: number | null;
  scrap: number | null;
  sale: number | null;
  ackPending: number | null;
  closingStock: number | null;
  closingValue: number | null;
}

export interface AbstractMaterialHeadEntry {
  materialHeadName: string;
  totalValue: number;
  materials: AbstractMaterialEntry[];
}

export interface AbstractSiteEntry {
  siteName: string;
  totalValue: number;
  materialHeads: AbstractMaterialHeadEntry[];
}

export interface AbstractProjectEntry {
  projectName: string;
  totalValue: number;
  sites: AbstractSiteEntry[];
}

export type AbstractWiseReportData = AbstractProjectEntry[];

// ─── Abstract-Wise helpers ────────────────────────────────────────────────────

const ABSTRACT_FIXED_COLS = ['sno', 'materialName', 'unit'] as const;
const ABSTRACT_SKIP_KEYS = new Set(['materialName', 'scaleName']);

function camelToTitle(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim();
}

function detectActiveAbstractCols(reportData: AbstractWiseReportData): string[] {
  let keyOrder: string[] = [];
  outer:
  for (const proj of reportData) {
    for (const site of proj.sites || []) {
      for (const head of site.materialHeads || []) {
        for (const mat of head.materials || []) {
          keyOrder = Object.keys(mat).filter(k => !ABSTRACT_SKIP_KEYS.has(k));
          break outer;
        }
      }
    }
  }

  const hasValue = new Set<string>();
  reportData.forEach(proj =>
    (proj.sites || []).forEach(site =>
      (site.materialHeads || []).forEach(head =>
        (head.materials || []).forEach(mat => {
          keyOrder.forEach(key => {
            if ((mat as any)[key] !== null && (mat as any)[key] !== undefined) hasValue.add(key);
          });
        })
      )
    )
  );
  return keyOrder.filter(k => hasValue.has(k));
}

function abstractColWidthUnits(index: number, totalCols: number): number {
  if (index === 0) return 5;
  if (index === 1) return 20;
  if (index === 2) return 6;
  const numericCount = totalCols - 3;
  const remaining = 100 - 31;
  return numericCount > 0 ? remaining / numericCount : 7;
}

const abstractColAlign = (col: string): string =>
  col === 'sno' ? 'center' : col === 'materialName' ? 'left' : col === 'unit' ? 'center' : 'right';

// ─── Abstract-Wise PDF Generator ─────────────────────────────────────────────

export async function generateAbstractWiseStockPDF(
  reportData: AbstractWiseReportData,
  filters: StockReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 8 },
  titleOverride?: string,
  subtitleOverride?: string,
  filenameOverride?: string,
): Promise<void> {

  const activeNumericCols = detectActiveAbstractCols(reportData);
  const activeCols = [...ABSTRACT_FIXED_COLS, ...activeNumericCols];
  const totalCols = activeCols.length;

  const rawUnits = activeCols.map((_, i) => abstractColWidthUnits(i, totalCols));
  const totalUnits = rawUnits.reduce((s, u) => s + u, 0);
  const colgroupHtml = rawUnits
    .map(u => `<col style="width:${(u / totalUnits * 100).toFixed(2)}%"/>`)
    .join('');

  const colLabel = (col: string): string => {
    if (col === 'sno') return 'S.No';
    if (col === 'materialName') return 'Material Name';
    if (col === 'unit') return 'Scale';
    return camelToTitle(col);
  };

  const columnHeadersHtml = activeCols
    .map(c => th(colLabel(c), abstractColAlign(c), true))
    .join('\n');

  const report: ReportDefinition = {
    title: titleOverride || 'Stock Report – Abstract',
    subtitle: subtitleOverride || 'Project / Site / Material Head Summary',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: filenameOverride || 'Stock_Report_Abstract.pdf',
    reportFooterLabel: 'Abstract Stock Report',
    config,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Site', value: filters.siteName || 'All' },
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Material Sub Item', value: filters.materialSubItem || 'All' },
      { label: 'Material Name', value: filters.materialName || 'All' },
      { label: 'Request Type', value: filters.requestType || 'All' },
      { label: 'Report Type', value: filters.reportType || 'All' },
      { label: 'Group By', value: 'Abstract Report' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildAbstractTableBody(reportData, activeCols, activeNumericCols),
  };

  return generatePDF(report);
}

// ─── Abstract table body builder ─────────────────────────────────────────────

function makeAbstractTotalsRow(
  label: string,
  totals: Record<string, number>,
  activeNumericCols: string[],
): string {
  let r = `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="3" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">${esc(label)}</td>`;
  activeNumericCols.forEach(col => {
    r += `<td style="${totalNumStyle}">${fmtDec(totals[col] || 0)}</td>`;
  });
  r += `</tr>`;
  return r;
}

function buildAbstractTableBody(
  reportData: AbstractWiseReportData,
  activeCols: string[],
  activeNumericCols: string[],
): string {
  let rows = '';
  let sno = 1;
  const colCount = activeCols.length;

  const grandTotals: Record<string, number> = {};
  activeNumericCols.forEach(c => { grandTotals[c] = 0; });

  const n = (v: number | null | undefined): number => Number(v) || 0;

  reportData.forEach(proj => {
    const projTotals: Record<string, number> = {};
    activeNumericCols.forEach(c => { projTotals[c] = 0; });

    // Project group header
    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${colCount}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50 px-3 py-[7px]" style="font-size:11px;font-weight:500;color:#000;text-transform:uppercase;">
      PROJECT : ${esc(proj.projectName || '-')}
    </div>
  </td>
</tr>`;

    (proj.sites || []).forEach(site => {
      const siteTotals: Record<string, number> = {};
      activeNumericCols.forEach(c => { siteTotals[c] = 0; });

      // Site group header
      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${colCount}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50/80 px-3 py-[6px]" style="font-size:11px;font-weight:500;color:#000;text-transform:uppercase;">
      SITE : ${esc(site.siteName || '-')}
    </div>
  </td>
</tr>`;

      (site.materialHeads || []).forEach(head => {
        const headTotals: Record<string, number> = {};
        activeNumericCols.forEach(c => { headTotals[c] = 0; });

        // Material head sub-header
        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${colCount}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
    <div class="bg-blue-50/40 px-3 py-[6px]" style="font-size:11px;font-weight:500;color:#000;text-transform:uppercase;">
      MATERIAL HEAD : ${esc(head.materialHeadName || '-')}
    </div>
  </td>
</tr>`;

        // Material rows
        (head.materials || []).forEach(mat => {
          activeNumericCols.forEach(c => {
            const v = n((mat as any)[c]);
            headTotals[c] += v;
            siteTotals[c] += v;
            projTotals[c] += v;
            grandTotals[c] += v;
          });

          rows += `<tr class="bg-white avoid-break">`;
          activeCols.forEach((col, ci) => {
            const cellCls = ci === 0 ? firstCell : otherCell;
            const align = abstractColAlign(col);
            const isNum = !['sno', 'materialName', 'unit'].includes(col);
            const style = isNum
              ? tdStyleNum
              : col === 'materialName' ? tdStyleWrap : tdStyleNowrap;
            const alignCls = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

            let cell = '';
            switch (col) {
              case 'sno': cell = `${sno++}`; break;
              case 'materialName': cell = esc(mat.materialName || '-'); break;
              case 'unit': cell = esc(mat.scaleName || '-'); break;
              default: {
                const val = (mat as any)[col];
                cell = fmtDec(val ?? 0);
              }
              // default: {
              //   const val = (mat as any)[col];
              //   cell = val === null || val === undefined ? '-' : fmtDec(val);
              // }
            }

            rows += `<td class="${alignCls} ${cellCls}${isNum ? ' tabular-nums' : ''}" style="${style}">${cell}</td>`;
          });
          rows += `</tr>`;
        });

        rows += makeAbstractTotalsRow(`${head.materialHeadName || 'Head'} Total`, headTotals, activeNumericCols);
      });

      rows += makeAbstractTotalsRow(`${site.siteName || 'Site'} Total`, siteTotals, activeNumericCols);
    });

    rows += makeAbstractTotalsRow(`${proj.projectName || 'Project'} Total`, projTotals, activeNumericCols);
  });

  rows += makeAbstractTotalsRow('GRAND TOTAL', grandTotals, activeNumericCols);
  return rows;
}


// ─── Material-Wise Interfaces ─────────────────────────────────────────────────

export interface MaterialWiseEntry {
  date: string;
  description: string;
  [key: string]: any;
}

export type MaterialWiseReportData = MaterialWiseEntry[];

// ─── Material-Wise helpers ────────────────────────────────────────────────────

const MATERIAL_FIXED_KEYS = new Set(['date', 'description']);

function detectMaterialNumericCols(reportData: MaterialWiseReportData): string[] {
  if (!reportData.length) return [];
  return Object.keys(reportData[0]).filter(k => !MATERIAL_FIXED_KEYS.has(k));
}

function matColAlign(index: number): string {
  if (index === 0) return 'center'; // S.No
  if (index === 1) return 'center'; // Date
  if (index === 2) return 'left';   // Description
  return 'right';
}

function matColWidthUnits(index: number, totalCols: number): number {
  if (index === 0) return 4;
  if (index === 1) return 9;
  if (index === 2) return 30;
  const numericCount = totalCols - 3;
  return numericCount > 0 ? (100 - 43) / numericCount : 7;
}

// ─── Material-Wise PDF Generator ─────────────────────────────────────────────

export async function generateMaterialWiseStockPDF(
  reportData: MaterialWiseReportData,
  filters: StockReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
  titleOverride?: string,
  subtitleOverride?: string,
  filenameOverride?: string,
): Promise<void> {

  const ASSET_ONLY_COLS = new Set(['conversionInQty', 'conversionOutQty']);
  const isAssetMaterial = filters.requestType === 'ASSET MATERIALS';
  const numericCols = detectMaterialNumericCols(reportData)
    .filter(c => isAssetMaterial || !ASSET_ONLY_COLS.has(c));
  const activeCols = ['sno', 'date', 'description', ...numericCols];
  const totalCols = activeCols.length;

  const rawUnits = activeCols.map((_, i) => matColWidthUnits(i, totalCols));
  const totalUnits = rawUnits.reduce((s, u) => s + u, 0);
  const colgroupHtml = rawUnits
    .map(u => `<col style="width:${(u / totalUnits * 100).toFixed(2)}%"/>`)
    .join('');

  const colLabel = (col: string): string => {
    if (col === 'sno') return 'S.No';
    if (col === 'date') return 'Date';
    if (col === 'description') return 'Description';
    if (col === 'conversionInQty') return 'Cons In';
    if (col === 'conversionOutQty') return 'Cons Out';
    return camelToTitle(col);
  };

  const columnHeadersHtml = activeCols
    .map((c, i) => th(colLabel(c), matColAlign(i), true))
    .join('\n');

  const report: ReportDefinition = {
    title: titleOverride || 'Stock Report – Material Wise',
    subtitle: subtitleOverride || 'Transaction Ledger by Material',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: filenameOverride || 'Stock_Report_Material_Wise.pdf',
    reportFooterLabel: 'Material Wise Stock Report',
    config,
    filters: [
      { label: 'Project', value: filters.projectName || 'All' },
      { label: 'Site', value: filters.siteName || 'All' },
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Material Sub Item', value: filters.materialSubItem || 'All' },
      { label: 'Material Name', value: filters.materialName || 'All' },
      { label: 'Request Type', value: filters.requestType || 'All' },
      { label: 'Report Type', value: filters.reportType || 'All' },
      { label: 'Group By', value: 'Material Wise' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildMaterialWiseTableBody(reportData, activeCols, numericCols),
  };

  return generatePDF(report);
}

// ─── Material-Wise table body builder ────────────────────────────────────────

function buildMaterialWiseTableBody(
  reportData: MaterialWiseReportData,
  activeCols: string[],
  numericCols: string[],
): string {
  let rows = '';
  let sno = 1;

  const grandTotals: Record<string, number> = {};
  numericCols.forEach(c => { grandTotals[c] = 0; });

  reportData.forEach(row => {
    numericCols.forEach(c => { grandTotals[c] += Number((row as any)[c] ?? 0); });

    rows += `<tr class="bg-white avoid-break">`;

    activeCols.forEach((col, ci) => {
      const cellCls = ci === 0 ? firstCell : otherCell;
      const align = matColAlign(ci);
      const isNum = ci >= 3;
      const style = isNum ? tdStyleNum : ci === 1 ? tdStyleNowrap : col === 'description' ? tdStyleWrap : tdStyle;
      const alignCls = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

      let cell = '';
      switch (col) {
        case 'sno': cell = `${sno++}`; break;
        case 'date': cell = esc(row.date || '-'); break;
        case 'description': cell = esc(row.description || '-'); break;

        // default: {
        //   const val = (row as any)[col];
        //   cell = val === null || val === undefined ? '-' : fmtDec(val);
        // }
      }

      rows += `<td class="${alignCls} ${cellCls}${isNum ? ' tabular-nums' : ''}" style="${style}">${cell}</td>`;
    });

    rows += `</tr>`;
  });

  // Grand Total row
  rows += `
<tr class="avoid-break">
  <td colspan="3" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>`;
  numericCols.forEach(col => {
    rows += `<td style="${totalNumStyle}">${fmtDec(grandTotals[col] || 0)}</td>`;
  });
  rows += `</tr>`;

  return rows;
}


// ─── Asset Materials thin wrappers (same generatePDF pattern) ────────────────

export function generateAssetAbstractPDF(
  reportData: AbstractWiseReportData,
  filters: StockReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 8 },
): Promise<void> {
  return generateAbstractWiseStockPDF(
    reportData,
    filters,
    config,
    'Stock Report – Asset Materials Abstract',
    'Asset Materials / Project / Site Summary',
    'Stock_Report_Asset_Abstract.pdf',
  );
}

export function generateAssetMaterialWisePDF(
  reportData: MaterialWiseReportData,
  filters: StockReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<void> {
  return generateMaterialWiseStockPDF(
    reportData,
    filters,
    config,
    'Stock Report – Asset Materials Material Wise',
    'Asset Materials Transaction Ledger by Material',
    'Stock_Report_Asset_Material_Wise.pdf',
  );
}
