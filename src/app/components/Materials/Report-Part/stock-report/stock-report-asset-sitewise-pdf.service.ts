import { generatePDF, PdfConfig, esc, ReportDefinition } from '../../../../services/form/report-pdf-generator';
import { StockReportFilters } from './stock-report-pdf.service';

const fmtDec = (v: any): string => {
  const n = Number(v);
  return isNaN(n) ? '-' : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// ─── Shared cell styles — mirrors purchase-bill-report-pdf.service ────────────
const cellBase  = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyleNowrap = 'font-size:11px;color:#000;padding:5px 6px;white-space:nowrap;';
const tdStyleNum    = 'font-size:11px;color:#000;padding:5px 4px;text-align:right;white-space:nowrap;';
const totalStyle    = 'font-size:11px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 6px;';
const totalNumStyle = 'font-size:11px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

// ─── Header cell helpers ──────────────────────────────────────────────────────
// Category row: darker blue (bg-blue-800 = #1e40af) to distinguish from item row
const thCat = (label: string, colspan = 1) =>
  `<th colspan="${colspan}" style="background:#1e40af;color:#fff;font-weight:700;padding:4px 6px;text-align:center;font-size:11px;line-height:1.3;border-right:1px solid rgba(255,255,255,0.35);">${esc(label)}</th>`;

// Site Name spans both header rows via rowspan="2"
const thSiteName =
  `<th rowspan="2" style="background:#1e40af;color:#fff;font-weight:700;padding:4px 6px;text-align:center;font-size:11px;line-height:1.3;border-right:1px solid rgba(255,255,255,0.35);vertical-align:middle;">Site Name</th>`;

// Item/material row: standard blue (bg-blue-700 = #1d4ed8)
const thItem = (label: string) =>
  `<th style="background:#1d4ed8;color:#fff;font-weight:700;padding:3px 4px;text-align:center;font-size:10px;white-space:normal;word-break:break-word;line-height:1.2;border-right:1px solid rgba(255,255,255,0.3);">${esc(label)}</th>`;

// ─── Data normaliser ──────────────────────────────────────────────────────────
// API shape:  [{ siteName, materialSubs: [{ materialSubName, materials: [{ materialName, qty }] }] }]
// Internal:   [{ siteName, categories: { [materialSubName]: { [materialName]: qty } } }]

function needsNormalisation(data: any[]): boolean {
  return !!(data?.length && Array.isArray(data[0]?.materialSubs));
}

function normaliseApiData(apiData: any[]): any[] {
  return apiData.map(siteEntry => {
    const categories: Record<string, Record<string, number>> = {};
    (siteEntry.materialSubs || []).forEach((sub: any) => {
      const catName = (sub.materialSubName || 'General').trim();
      if (!categories[catName]) categories[catName] = {};
      (sub.materials || []).forEach((mat: any) => {
        const matName = (mat.materialName || 'Unknown').trim();
        categories[catName][matName] = (categories[catName][matName] || 0) + (Number(mat.qty) || 0);
      });
    });
    return { siteName: (siteEntry.siteName || '').trim(), categories };
  });
}

function extractUniqueSites(data: any[]): string[] {
  return [...new Set(data.map((d: any) => String(d.siteName || '').trim()))].sort();
}

function buildCategoriesHierarchy(data: any[]): Record<string, string[]> {
  const catMap: Record<string, Set<string>> = {};
  data.forEach(siteEntry => {
    if (!siteEntry.categories || typeof siteEntry.categories !== 'object') return;
    Object.keys(siteEntry.categories).forEach(cat => {
      if (!catMap[cat]) catMap[cat] = new Set();
      const items = siteEntry.categories[cat];
      if (items && typeof items === 'object') {
        Object.keys(items).forEach(item => catMap[cat].add(String(item).trim()));
      }
    });
  });
  const result: Record<string, string[]> = {};
  Object.keys(catMap).forEach(cat => { result[cat] = Array.from(catMap[cat]).sort(); });
  return result;
}

interface ColItem { category: string; item: string; }

function flattenColumns(categoriesMap: Record<string, string[]>): ColItem[] {
  const cols: ColItem[] = [];
  Object.keys(categoriesMap).forEach(cat => {
    categoriesMap[cat].forEach(item => cols.push({ category: cat, item }));
  });
  return cols;
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function generateAssetMaterialsSiteWisePDF(
  reportData: any[],
  filters: StockReportFilters | any,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 8 },
): Promise<void> {

  const data          = needsNormalisation(reportData) ? normaliseApiData(reportData) : reportData;
  const categoriesMap = buildCategoriesHierarchy(data);
  const sites         = extractUniqueSites(data);
  const allColumns    = flattenColumns(categoriesMap);

  // ── Column widths ────────────────────────────────────────────────────────
  const sitePct = 14;
  const itemPct = allColumns.length > 0
    ? ((100 - sitePct) / allColumns.length).toFixed(2)
    : '10';

  const colgroupHtml = [
    `<col style="width:${sitePct}%"/>`,
    ...allColumns.map(() => `<col style="width:${itemPct}%"/>`),
  ].join('\n');

  // ── Category group header row (columnGroupHeaderHtml) ────────────────────
  // Site Name (rowspan=2) | Cat1 (colspan N) | Cat2 (colspan M) | ...
  let columnGroupHeaderHtml = thSiteName;
  Object.keys(categoriesMap).forEach(cat => {
    columnGroupHeaderHtml += thCat(cat, categoriesMap[cat].length);
  });

  // ── Item header row (columnHeadersHtml) ──────────────────────────────────
  // No Site Name cell here — rowspan="2" on thSiteName covers it
  let columnHeadersHtml = '';
  allColumns.forEach(col => { columnHeadersHtml += thItem(col.item); });

  // ── Table body ────────────────────────────────────────────────────────────
  const grandTotals: Record<string, number> = {};
  allColumns.forEach(col => { grandTotals[`${col.category}::${col.item}`] = 0; });

  let tableBodyHtml = '';

  sites.forEach(siteName => {
    const siteEntry = data.find((s: any) => s.siteName === siteName) || { categories: {} };

    tableBodyHtml += `<tr class="bg-white avoid-break">`;
    tableBodyHtml += `<td class="text-left ${firstCell}" style="${tdStyleNowrap}">${esc(siteName)}</td>`;

    allColumns.forEach(col => {
      const qty = siteEntry.categories?.[col.category]?.[col.item] ?? null;
      const key = `${col.category}::${col.item}`;
      if (qty !== null) grandTotals[key] = (grandTotals[key] || 0) + (Number(qty) || 0);
      tableBodyHtml += `<td class="text-right ${otherCell} tabular-nums" style="${tdStyleNum}">${qty === null ? '-' : fmtDec(qty)}</td>`;
    });

    tableBodyHtml += `</tr>`;
  });

  // Grand Total row
  tableBodyHtml += `<tr class="avoid-break">`;
  tableBodyHtml += `<td style="${totalStyle}text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>`;
  allColumns.forEach(col => {
    const key = `${col.category}::${col.item}`;
    tableBodyHtml += `<td style="${totalNumStyle}">${fmtDec(grandTotals[key] || 0)}</td>`;
  });
  tableBodyHtml += `</tr>`;

  // ── ReportDefinition ──────────────────────────────────────────────────────
  const report: ReportDefinition = {
    title:             'Stock Report – Asset Materials Site Wise',
    subtitle:          'Asset Materials Quantity by Site',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Stock_Report_Asset_SiteWise.pdf',
    reportFooterLabel: 'Asset Materials Site Wise Stock Report',
    config:            { ...config, pageSize: 'a3' },
    filters: [
      { label: 'Project',           value: filters.projectName      || 'All' },
      { label: 'Site',              value: filters.siteName         || 'All' },
      { label: 'Material Head',     value: filters.materialHeadName || 'All' },
      { label: 'Material Sub Item', value: filters.materialSubItem  || 'All' },
      { label: 'Material Name',     value: filters.materialName     || 'All' },
      { label: 'Request Type',      value: filters.requestType      || 'All' },
      { label: 'Report Type',       value: filters.reportType       || 'All' },
      { label: 'Group By',          value: 'Site Wise' },
    ],
    colgroupHtml,
    columnGroupHeaderHtml,
    columnHeadersHtml,
    tableBodyHtml,
  };

  return generatePDF(report);
}
