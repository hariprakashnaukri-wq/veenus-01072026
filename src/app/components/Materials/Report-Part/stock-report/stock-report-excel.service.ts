import ExcelJS from 'exceljs';
import {
  applyTitleCellStyle,
  applyFilterCellStyle,
  applyHeaderCellStyle,
  applyDataCellStyle,
  applyTotalCellStyle,
  fmtDate,
} from '../../../../services/form/excel-report-utils';
import { DateWiseReportData, StockReportFilters } from './stock-report-pdf.service';
import {
  SiteWiseReportData,
  AbstractWiseReportData,
  MaterialWiseReportData,
} from './stock-report-pdf.service';

function addTitleRow(ws: ExcelJS.Worksheet, title: string, totalCols: number): void {
  ws.addRow([title, ...Array(totalCols - 1).fill('')]);
  ws.mergeCells(1, 1, 1, totalCols);
  applyTitleCellStyle(ws.getRow(1).getCell(1));
  ws.getRow(1).height = 28;
}

function groupByLabel(gb: string): string {
  if (gb === 'S') return 'Site Wise';
  if (gb === 'A') return 'Abstract';
  if (gb === 'M') return 'Material Wise';
  return gb || 'All';
}

function addStockFilterRow(ws: ExcelJS.Worksheet, filters: StockReportFilters, totalCols: number): void {
  const seg = Math.floor(totalCols / 3);

  // Row 2: Period | Project + Site | Material Head + Material
  const fr1 = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} — ${fmtDate(filters.toDate)}`,
    ...Array(seg - 1).fill(''),
    `Project: ${filters.projectName || 'All'}  |  Site: ${filters.siteName || 'All'}`,
    ...Array(seg - 1).fill(''),
    `Material Head: ${filters.materialHeadName || 'All'}  |  Material: ${filters.materialName || 'All'}`,
    ...Array(totalCols - 2 * seg - 1).fill(''),
  ]);
  ws.mergeCells(fr1.number, 1, fr1.number, seg);
  ws.mergeCells(fr1.number, seg + 1, fr1.number, 2 * seg);
  ws.mergeCells(fr1.number, 2 * seg + 1, fr1.number, totalCols);
  fr1.eachCell(c => applyFilterCellStyle(c));
  fr1.height = 18;

  // Row 3: Group By | Request Type | Report Type
  const fr2 = ws.addRow([
    `Group By: ${groupByLabel(filters.groupBy)}`,
    ...Array(seg - 1).fill(''),
    `Request Type: ${filters.requestType || 'All'}`,
    ...Array(seg - 1).fill(''),
    `Report Type: ${filters.reportType || 'All'}`,
    ...Array(totalCols - 2 * seg - 1).fill(''),
  ]);
  ws.mergeCells(fr2.number, 1, fr2.number, seg);
  ws.mergeCells(fr2.number, seg + 1, fr2.number, 2 * seg);
  ws.mergeCells(fr2.number, 2 * seg + 1, fr2.number, totalCols);
  fr2.eachCell(c => applyFilterCellStyle(c));
  fr2.height = 18;
}

async function downloadWorkbook(wb: ExcelJS.Workbook, filename: string): Promise<void> {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


// ─── Date-Wise Excel ──────────────────────────────────────────────────────────

export async function generateDateWiseStockExcel(
  reportData: DateWiseReportData,
  filters: StockReportFilters,
): Promise<void> {
  const totalCols = 13; // S.No + Project + Site + MatHead + MatSub + Material + Scale + 7 numeric cols

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Date Wise', { properties: { defaultColWidth: 15, defaultRowHeight: 18 } });

  addTitleRow(ws, 'Stock Report — Date Wise', totalCols);
  addStockFilterRow(ws, filters, totalCols);

  // ── Header row ──────────────────────────────────────────────────────────────
  const hRow = ws.addRow([
    'S.No', 'Project', 'Site', 'Material Head', 'Material Sub', 'Material Name', 'Scale',
    'OP Qty', 'Inward Qty', 'Trans In Qty', 'Total Qty', 'Trans Out Qty',
    'Issued Qty', 'Return Qty', 'Closing Qty', 'Closing Amt',
  ]);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    if (col <= 2) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    else if (col <= 6) cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    else if (col === 7) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    else cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
  });
  hRow.height = 22;

  // ── Data rows ────────────────────────────────────────────────────────────────
  let sno = 1;
  const grandTotals = {
    OPQty: 0, InwardQty: 0, TransInQty: 0, TotalQty: 0,
    TransOutQty: 0, IssuedQty: 0, ReturnQty: 0, ClosingQty: 0, ClosingAmount: 0,
  };

  reportData.forEach(entry => {
    grandTotals.OPQty += Number(entry.OPQty) || 0;
    grandTotals.InwardQty += Number(entry.InwardQty) || 0;
    grandTotals.TransInQty += Number(entry.TransInQty) || 0;
    grandTotals.TotalQty += Number(entry.TotalQty) || 0;
    grandTotals.TransOutQty += Number(entry.TransOutQty) || 0;
    grandTotals.IssuedQty += Number(entry.IssuedQty) || 0;
    grandTotals.ReturnQty += Number(entry.ReturnQty) || 0;
    grandTotals.ClosingQty += Number(entry.ClosingQty) || 0;
    grandTotals.ClosingAmount += Number(entry.ClosingAmount) || 0;

    const row = ws.addRow([
      sno++,
      entry.ProjectName || '-',
      entry.SiteName || '-',
      entry.MaterialHeadName || '-',
      entry.MaterialSubName || '-',
      entry.MaterialName || '-',
      entry.ScaleName || '-',
      Number(entry.OPQty) || 0,
      Number(entry.InwardQty) || 0,
      Number(entry.TransInQty) || 0,
      Number(entry.TotalQty) || 0,
      Number(entry.TransOutQty) || 0,
      Number(entry.IssuedQty) || 0,
      Number(entry.ReturnQty) || 0,
      Number(entry.ClosingQty) || 0,
      Number(entry.ClosingAmount) || 0,
    ]);
    row.height = 18;
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 7) cell.alignment = { horizontal: 'center', vertical: 'top' };
      else if (col <= 6) cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      else { cell.alignment = { horizontal: 'right', vertical: 'top' }; cell.numFmt = '#,##0.00'; }
    });
  });

  // ── Grand Total row ──────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '', '',
    grandTotals.OPQty,
    grandTotals.InwardQty,
    grandTotals.TransInQty,
    grandTotals.TotalQty,
    grandTotals.TransOutQty,
    grandTotals.IssuedQty,
    grandTotals.ReturnQty,
    grandTotals.ClosingQty,
    grandTotals.ClosingAmount,
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 7);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col > 7) { cell.alignment = { horizontal: 'right', vertical: 'middle' }; cell.numFmt = '#,##0.00'; }
  });

  // ── Column widths ────────────────────────────────────────────────────────────
  ws.getColumn(1).width = 6;   // S.No
  ws.getColumn(2).width = 22;  // Project
  ws.getColumn(3).width = 22;  // Site
  ws.getColumn(4).width = 22;  // Material Head
  ws.getColumn(5).width = 22;  // Material Sub
  ws.getColumn(6).width = 28;  // Material Name
  ws.getColumn(7).width = 10;  // Scale
  for (let i = 8; i <= 16; i++) ws.getColumn(i).width = 14;

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];
  await downloadWorkbook(wb, 'Stock_Report_Date_Wise.xlsx');
}

// ─── Site-Wise Excel ──────────────────────────────────────────────────────────

export async function generateSiteWiseStockExcel(
  reportData: SiteWiseReportData,
  filters: StockReportFilters,
): Promise<void> {
  const siteNames: string[] = [];
  const seen = new Set<string>();
  reportData.forEach(mat =>
    (mat.sites || []).forEach(s => {
      const name = s.siteName?.trim() || '';
      if (name && !seen.has(name)) { seen.add(name); siteNames.push(name); }
    })
  );

  const totalCols = 3 + siteNames.length + 1; // S.No + Material + Unit + sites + Total

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Site Wise', { properties: { defaultColWidth: 15, defaultRowHeight: 18 } });

  addTitleRow(ws, 'Stock Report — Site Wise', totalCols);
  addStockFilterRow(ws, filters, totalCols);

  // ── Header row ──────────────────────────────────────────────────────────────
  const hRow = ws.addRow(['S.No', 'Material Name', 'Unit', ...siteNames, 'Total Qty']);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    if (col === 1 || col === 3) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    else if (col === 2) cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    else cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
  });
  hRow.height = 22;

  // ── Data rows ────────────────────────────────────────────────────────────────
  let sno = 1;
  const grandTotals: number[] = new Array(siteNames.length + 1).fill(0);

  reportData.forEach(mat => {
    const siteQtyMap: Record<string, any> = {};
    (mat.sites || []).forEach(s => { siteQtyMap[s.siteName?.trim() || ''] = s.qty; });

    const row = ws.addRow([
      sno++,
      mat.materialName || '',
      mat.scaleName || '',
      ...siteNames.map(sn => Number(siteQtyMap[sn] ?? 0)),
      Number(mat.totalQty ?? 0),
    ]);
    row.height = 18;

    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 3) cell.alignment = { horizontal: 'center', vertical: 'top' };
      else if (col === 2) cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      else {
        cell.alignment = { horizontal: 'right', vertical: 'top' };
        cell.numFmt = '#,##0.00';
      }
    });

    siteNames.forEach((sn, i) => { grandTotals[i] += Number(siteQtyMap[sn] ?? 0); });
    grandTotals[siteNames.length] += Number(mat.totalQty ?? 0);
  });

  // ── Grand Total row ──────────────────────────────────────────────────────────
  const totalRow = ws.addRow(['GRAND TOTAL', '', '', ...grandTotals]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 3);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col > 3) { cell.alignment = { horizontal: 'right', vertical: 'middle' }; cell.numFmt = '#,##0.00'; }
  });

  // ── Column widths ────────────────────────────────────────────────────────────
  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 30;
  ws.getColumn(3).width = 10;
  siteNames.forEach((sn, i) => { ws.getColumn(4 + i).width = Math.max(14, Math.min(sn.length * 0.9, 28)); });
  ws.getColumn(4 + siteNames.length).width = 12;

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];
  await downloadWorkbook(wb, 'Stock_Report_Site_Wise.xlsx');
}

// ─── Abstract-Wise Excel ──────────────────────────────────────────────────────

const ABSTRACT_SKIP_KEYS = new Set(['materialName', 'scaleName']);

function detectActiveColsExcel(reportData: AbstractWiseReportData): string[] {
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

function camelToTitleExcel(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim();
}

export async function generateAbstractWiseStockExcel(
  reportData: AbstractWiseReportData,
  filters: StockReportFilters,
): Promise<void> {
  const activeNumericCols = detectActiveColsExcel(reportData);
  const totalCols = 6 + activeNumericCols.length; // S.No + Project + Site + Material Head + Material + Scale + numerics

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Abstract', { properties: { defaultColWidth: 15, defaultRowHeight: 18 } });

  addTitleRow(ws, 'Stock Report — Abstract', totalCols);
  addStockFilterRow(ws, filters, totalCols);

  // ── Header row ──────────────────────────────────────────────────────────────
  const headers = [
    'S.No', 'Project', 'Site', 'Material Head', 'Material Name', 'Scale',
    ...activeNumericCols.map(c => camelToTitleExcel(c)),
  ];
  const hRow = ws.addRow(headers);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    if (col === 1 || col === 6) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    else if (col === 5) cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    else if (col <= 4) cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    else cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
  });
  hRow.height = 22;

  // ── Data rows ────────────────────────────────────────────────────────────────
  let sno = 1;
  const grandTotals: Record<string, number> = {};
  activeNumericCols.forEach(c => { grandTotals[c] = 0; });

  reportData.forEach(proj => {
    (proj.sites || []).forEach(site => {
      (site.materialHeads || []).forEach(head => {
        (head.materials || []).forEach(mat => {
          activeNumericCols.forEach(c => {
            const v = Number((mat as any)[c] ?? 0);
            grandTotals[c] += v;
          });

          const row = ws.addRow([
            sno++,
            proj.projectName || '-',
            site.siteName || '-',
            head.materialHeadName || '-',
            mat.materialName || '',
            mat.scaleName || '',
            ...activeNumericCols.map(c => Number((mat as any)[c] ?? 0)),
          ]);
          row.height = 18;
          row.eachCell({ includeEmpty: true }, (cell, col) => {
            applyDataCellStyle(cell);
            if (col === 1 || col === 6) cell.alignment = { horizontal: 'center', vertical: 'top' };
            else if (col === 5) cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            else if (col <= 4) cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            else {
              cell.alignment = { horizontal: 'right', vertical: 'top' };
              cell.numFmt = '#,##0.00';
            }
          });
        });
      });
    });
  });

  // ── Grand Total row ──────────────────────────────────────────────────────────
  const grandTotalRow = ws.addRow([
    'GRAND TOTAL', '', '', '', '', '',
    ...activeNumericCols.map(c => grandTotals[c]),
  ]);
  ws.mergeCells(grandTotalRow.number, 1, grandTotalRow.number, 6);
  grandTotalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col > 6) { cell.alignment = { horizontal: 'right', vertical: 'middle' }; cell.numFmt = '#,##0.00'; }
  });

  // ── Column widths ────────────────────────────────────────────────────────────
  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 22;
  ws.getColumn(3).width = 22;
  ws.getColumn(4).width = 22;
  ws.getColumn(5).width = 28;
  ws.getColumn(6).width = 10;
  activeNumericCols.forEach((_, i) => { ws.getColumn(7 + i).width = 14; });

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];
  await downloadWorkbook(wb, 'Stock_Report_Abstract.xlsx');
}

// ─── Material-Wise Excel ──────────────────────────────────────────────────────

// ─── Asset Materials Site-Wise Excel ─────────────────────────────────────────

interface AssetColItem { category: string; item: string; }

function assetNeedsNormalisation(data: any[]): boolean {
  return !!(data?.length && Array.isArray(data[0]?.materialSubs));
}

function assetNormaliseData(apiData: any[]): any[] {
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

function assetBuildCategories(data: any[]): Record<string, string[]> {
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

function assetFlattenCols(categoriesMap: Record<string, string[]>): AssetColItem[] {
  const cols: AssetColItem[] = [];
  Object.keys(categoriesMap).forEach(cat => {
    categoriesMap[cat].forEach(item => cols.push({ category: cat, item }));
  });
  return cols;
}

export async function generateAssetSiteWiseStockExcel(
  reportData: any[],
  filters: StockReportFilters,
): Promise<void> {
  const data = assetNeedsNormalisation(reportData) ? assetNormaliseData(reportData) : reportData;
  const categoriesMap = assetBuildCategories(data);
  const sites = [...new Set(data.map((d: any) => String(d.siteName || '').trim()))].sort() as string[];
  const allColumns = assetFlattenCols(categoriesMap);

  const totalCols = 1 + allColumns.length; // Site Name + item cols

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Asset Site Wise', { properties: { defaultColWidth: 15, defaultRowHeight: 18 } });

  addTitleRow(ws, 'Stock Report — Asset Materials Site Wise', totalCols);
  addStockFilterRow(ws, filters, totalCols);

  // ── Row 3: Category group header row ────────────────────────────────────────
  const catRowData: any[] = ['Site Name'];
  Object.keys(categoriesMap).forEach(cat => {
    catRowData.push(cat);
    for (let i = 1; i < categoriesMap[cat].length; i++) catRowData.push('');
  });
  const catRow = ws.addRow(catRowData);
  catRow.height = 22;

  let catCol = 2;
  Object.keys(categoriesMap).forEach(cat => {
    const count = categoriesMap[cat].length;
    if (count > 1) ws.mergeCells(catRow.number, catCol, catRow.number, catCol + count - 1);
    catCol += count;
  });
  catRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyHeaderCellStyle(cell);
    cell.alignment = { horizontal: col === 1 ? 'center' : 'center', vertical: 'middle', wrapText: true };
  });

  // ── Row 4: Item header row ───────────────────────────────────────────────────
  const itemRowData: any[] = ['', ...allColumns.map(c => c.item)];
  const itemRow = ws.addRow(itemRowData);
  itemRow.height = 22;
  itemRow.eachCell({ includeEmpty: true }, (cell) => {
    applyHeaderCellStyle(cell);
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  // Merge "Site Name" vertically across rows 3 and 4
  ws.mergeCells(catRow.number, 1, itemRow.number, 1);

  // ── Data rows ────────────────────────────────────────────────────────────────
  const grandTotals: Record<string, number> = {};
  allColumns.forEach(col => { grandTotals[`${col.category}::${col.item}`] = 0; });

  sites.forEach(siteName => {
    const siteEntry = data.find((s: any) => s.siteName === siteName) || { categories: {} };

    const rowData: any[] = [
      siteName,
      ...allColumns.map(col => {
        // const qty = siteEntry.categories?.[col.category]?.[col.item] ?? null;
        // const key = `${col.category}::${col.item}`;
        // if (qty !== null) grandTotals[key] = (grandTotals[key] || 0) + (Number(qty) || 0);
        // return qty === null ? null : Number(qty);
        const qty = Number(siteEntry.categories?.[col.category]?.[col.item] ?? 0);
        const key = `${col.category}::${col.item}`;
        grandTotals[key] = (grandTotals[key] || 0) + qty;
        return qty;
      }),
    ];

    const row = ws.addRow(rowData);
    row.height = 18;
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1) cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      else { cell.alignment = { horizontal: 'right', vertical: 'top' }; cell.numFmt = '#,##0.00'; }
    });
  });

  // ── Grand Total row ──────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL',
    ...allColumns.map(col => grandTotals[`${col.category}::${col.item}`] || 0),
  ]);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    else { cell.alignment = { horizontal: 'right', vertical: 'middle' }; cell.numFmt = '#,##0.00'; }
  });

  // ── Column widths ────────────────────────────────────────────────────────────
  ws.getColumn(1).width = 20; // Site Name
  allColumns.forEach((_, i) => { ws.getColumn(2 + i).width = 14; });

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 5 }]; // title + 2 filter rows + 2 header rows

  await downloadWorkbook(wb, 'Stock_Report_Asset_SiteWise.xlsx');
}

// ─── Material-Wise Excel ──────────────────────────────────────────────────────

const MATERIAL_EXCEL_FIXED = new Set(['date', 'description']);

export async function generateMaterialWiseStockExcel(
  reportData: MaterialWiseReportData,
  filters: StockReportFilters,
): Promise<void> {
  const numericCols = reportData.length
    ? Object.keys(reportData[0]).filter(k => !MATERIAL_EXCEL_FIXED.has(k))
    : [];
  const totalCols = 3 + numericCols.length; // S.No + Date + Description + numerics

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Material Wise', { properties: { defaultColWidth: 15, defaultRowHeight: 18 } });

  addTitleRow(ws, 'Stock Report — Material Wise', totalCols);
  addStockFilterRow(ws, filters, totalCols);

  // ── Header row ──────────────────────────────────────────────────────────────
  const headers = [
    'S.No', 'Date', 'Description',
    ...numericCols.map(c => c.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim()),
  ];
  const hRow = ws.addRow(headers);
  hRow.eachCell((cell, col) => {
    applyHeaderCellStyle(cell);
    if (col === 1 || col === 2) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    else if (col === 3) cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    else cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
  });
  hRow.height = 22;

  // ── Data rows ────────────────────────────────────────────────────────────────
  let sno = 1;
  const grandTotals: Record<string, number> = {};
  numericCols.forEach(c => { grandTotals[c] = 0; });

  reportData.forEach(item => {
    numericCols.forEach(c => { grandTotals[c] += Number((item as any)[c] ?? 0); });

    const row = ws.addRow([
      sno++,
      item.date || '',
      item.description || '',
      // ...numericCols.map(c => {
      //   const val = (item as any)[c];
      //   return val === null || val === undefined ? null : Number(val);
      // }),
      ...numericCols.map(c => Number((item as any)[c] ?? 0)),
    ]);
    row.height = 18;
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      applyDataCellStyle(cell);
      if (col === 1 || col === 2) cell.alignment = { horizontal: 'center', vertical: 'top' };
      else if (col === 3) cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      else {
        cell.alignment = { horizontal: 'right', vertical: 'top' };
        // if (cell.value !== null) cell.numFmt = '#,##0.00';
        cell.numFmt = '#,##0.00';
      }
    });
  });

  // ── Grand Total row ──────────────────────────────────────────────────────────
  const totalRow = ws.addRow([
    'GRAND TOTAL', '', '',
    ...numericCols.map(c => grandTotals[c]),
  ]);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 3);
  totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    applyTotalCellStyle(cell);
    if (col === 1) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (col > 3) { cell.alignment = { horizontal: 'right', vertical: 'middle' }; cell.numFmt = '#,##0.00'; }
  });

  // ── Column widths ────────────────────────────────────────────────────────────
  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 14;
  ws.getColumn(3).width = 30;
  numericCols.forEach((_, i) => { ws.getColumn(4 + i).width = 14; });

  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];
  await downloadWorkbook(wb, 'Stock_Report_Material_Wise.xlsx');
}
