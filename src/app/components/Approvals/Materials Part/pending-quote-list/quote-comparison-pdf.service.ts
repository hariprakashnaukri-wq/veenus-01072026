import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface QuoteComparisonItem {
  Sno: number;
  reqMasId: number;
  reqOrdNo: string;
  reqOrdDate: string;
  projectName: string;
  siteName: string;
  materialName: string;
  scaleName: string;
  scaleId: number;
  reqQty: number;
  rate: number;
  quoteDate: string;
  GSTPer: number;
  Amount: number;
  supplier: string;
  ContactPerson: string;
  cityName: string;
  frieghtCharges: number;
  labCharges: number;
  otherCharges: number;
  gstAmount: number;
  termsAndConditions: string;
  payterms: string;
  deliveryPeriod: string;
  netAmount: number;
  approveStatus: string;
  brandname: string;
}

export interface SupplierSummary {
  supplierId: number;
  supplierName: string;
  grandTotal: number;
  gstAmount: number;
  netTotal?: number;
  discntAmount?: number;
  roundOff?: number;
  createdBy?: string;
  reqRemarks?: string;
}

export interface QuoteComparisonResponse {
  success: boolean;
  result: QuoteComparisonItem[];
  summary?: {
    suppliers: SupplierSummary[];
    preparedBy?: string;
    remarks?: string; 
  };
}

const MAX_SUPPLIERS_PER_PAGE = 4;

function fmt(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function fmtDec(v: any, decimals = 2): string {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function esc(v: any): string {
  return String(v ?? '')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Build one table for a supplier chunk ────────────────────────────────────
function buildChunkTable(
  supplierChunk: string[],
  supplierMap: Map<string, QuoteComparisonItem[]>,
  materials: string[],
  pivot: Map<string, Map<string, QuoteComparisonItem>>,
  items: QuoteComparisonItem[],
  summaryMap: Map<string, SupplierSummary>,
): string {
  const supplierPct = parseFloat(((100 - 42) / supplierChunk.length).toFixed(4));
  const subColPct = parseFloat((supplierPct / 2).toFixed(4));

  let colgroup = `<col style="width:22%"/><col style="width:7%"/><col style="width:7%"/><col style="width:6%"/>`;
  supplierChunk.forEach(() => {
    colgroup += `<col style="width:${subColPct}%"/><col style="width:${subColPct}%"/>`;
  });

  // Supplier header row
  let supplierHeaders = `
    <th class="th-fixed" rowspan="2">Material</th>
    <th class="th-fixed" rowspan="2">Unit</th>
    <th class="th-fixed" rowspan="2">Qty</th>
    <th class="th-fixed" rowspan="2">Gst</th>`;
  supplierChunk.forEach((sup) => {
    const supItem = supplierMap.get(sup)![0];
    supplierHeaders += `
      <th colspan="2" class="th-supplier">
        <div class="sup-name">${esc(sup)}</div>
        <div class="sup-meta">Contact Name: ${esc(supItem.ContactPerson?.trim() || '')} &nbsp;|&nbsp; Place: ${esc(supItem.cityName?.trim() || '')}</div>
      </th>`;
  });

  // Sub-header row
  let subHeaders = '';
  supplierChunk.forEach(() => {
    subHeaders += `<th class="th-sub">Rate</th><th class="th-sub">Net Amt</th>`;
  });

  // Body rows
  let bodyRows = '';
  materials.forEach((mat, idx) => {
    const rowBg = idx % 2 === 0 ? '#ffffff' : '#f0f5ff';
    bodyRows += `<tr style="background:${rowBg};">`;

    const anyItem = items.find((i) => (i.materialName?.trim() || '') === mat);
    bodyRows += `<td class="td-mat">${esc(mat)}</td>
      <td class="td-center">${esc(anyItem?.scaleName?.trim() || '')}</td>
      <td class="td-num">${fmtDec(anyItem?.reqQty || 0, 0)}</td>
      <td class="td-num">${fmtDec(anyItem?.GSTPer || 0, 2)}</td>`;

    supplierChunk.forEach((sup) => {
      const cell = pivot.get(mat)?.get(sup);
      if (cell) {
        bodyRows += `<td class="td-num">${fmtDec(cell.rate)}</td>
  <td class="td-num td-net">${fmtDec((cell as any).Amount)}</td>`;
      } else {
        bodyRows += `<td class="td-na">—</td><td class="td-na">—</td>`;
      }
    });
    bodyRows += `</tr>`;
  });

  // ── Net Total row ─────────────────────────────────────────────────────────
  // let totalsRow = `<tr class="tr-totals"><td colspan="4" class="td-grand-label">Net Total</td>`;
  // supplierChunk.forEach((sup) => {
  //   const summary = summaryMap.get(sup.trim());
  //   const totalNet = summary?.grandTotal ?? 0;
  //   totalsRow += `<td class="td-total"></td>
  //     <td class="td-num td-total td-net">${fmtDec(totalNet)}</td>`;
  // });
  // totalsRow += `</tr>`;

  let totalsRow = `<tr class="tr-totals"><td colspan="4" class="td-grand-label">Net Total</td>`;
  supplierChunk.forEach((sup) => {
    const summary = summaryMap.get(sup.trim());
    totalsRow += `<td class="td-total"></td>
    <td class="td-num td-total td-net">${fmtDec(summary?.netTotal ?? 0)}</td>`;
  });
  totalsRow += `</tr>`;


  // ── Charges rows ──────────────────────────────────────────────────────────
  let chargesRows = '';

  // GST Amount
  chargesRows += `<tr class="tr-charges"><td colspan="4" class="td-charge-label">Gst Amount</td>`;
  supplierChunk.forEach((sup) => {
    const summary = summaryMap.get(sup.trim());
    chargesRows += `<td colspan="2" class="td-num td-charge">${fmtDec(summary?.gstAmount ?? 0)}</td>`;
  });
  chargesRows += `</tr>`;

  // Remaining charges
  const chargeFields: { label: string; key: keyof QuoteComparisonItem }[] = [
    { label: 'Freight Charges', key: 'frieghtCharges' },
    { label: 'Labour Charges', key: 'labCharges' },
    { label: 'Other Charges', key: 'otherCharges' },
  ];

  // chargeFields.forEach(({ label, key }) => {
  //   chargesRows += `<tr class="tr-charges"><td colspan="4" class="td-charge-label">${label}</td>`;
  //   supplierChunk.forEach((sup) => {
  //     const supItem = supplierMap.get(sup)?.[0];
  //     chargesRows += `<td colspan="2" class="td-num td-charge">${fmtDec(supItem?.[key] ?? 0)}</td>`;
  //   });
  //   chargesRows += `</tr>`;
  // });

  chargeFields.forEach(({ label, key }) => {
    chargesRows += `<tr class="tr-charges"><td colspan="4" class="td-charge-label">${label}</td>`;
    supplierChunk.forEach((sup) => {
      const supItem = supplierMap.get(sup)?.[0];
      chargesRows += `<td colspan="2" class="td-num td-charge">${fmtDec(supItem?.[key] ?? 0)}</td>`;
    });
    chargesRows += `</tr>`;
  });

  // Discount Amount  ← NEW
  chargesRows += `<tr class="tr-charges"><td colspan="4" class="td-charge-label">Discount Amount</td>`;
  supplierChunk.forEach((sup) => {
    const summary = summaryMap.get(sup.trim());
    const discount = Number(summary?.discntAmount ?? 0);
    chargesRows += `<td colspan="2" class="td-num td-charge" style="color:${discount > 0 ? '#16a34a' : 'inherit'};">${fmtDec(discount)}</td>`;
  });
  chargesRows += `</tr>`;

  // Round Off  ← NEW
  chargesRows += `<tr class="tr-charges"><td colspan="4" class="td-charge-label">Round Off</td>`;
  supplierChunk.forEach((sup) => {
    const summary = summaryMap.get(sup.trim());
    const roundOff = Number(summary?.roundOff ?? 0);
    chargesRows += `<td colspan="2" class="td-num td-charge">${roundOff}</td>`;
  });
  chargesRows += `</tr>`;

  // // ── Grand Total row — immediately after Other Charges ────────────────────
  // chargesRows += `<tr class="tr-totals"><td colspan="4" class="td-grand-label">Grand Total</td>`;
  // supplierChunk.forEach((sup) => {
  //   const summary = summaryMap.get(sup.trim());
  //   const supItem = supplierMap.get(sup)?.[0];

  //   const netTotal = summary?.grandTotal ?? 0;
  //   const gst      = summary?.gstAmount ?? 0;
  //   const freight  = Number(supItem?.frieghtCharges ?? 0);
  //   const labour   = Number(supItem?.labCharges ?? 0);
  //   const other    = Number(supItem?.otherCharges ?? 0);

  //   const grandTotal = netTotal + gst + freight + labour + other;

  //   chargesRows += `<td class="td-total"></td>
  //     <td class="td-num td-total td-net ">${fmtDec(grandTotal)}</td>`;
  // });
  // chargesRows += `</tr>`;

  // Grand Total  (uses all fields: netTotal + gst + freight + labour + other - discount + roundOff)
  // chargesRows += `<tr class="tr-totals"><td colspan="4" class="td-charge-label" style="font-weight:600;font-size:12px;color:black;">Grand Total</td>`;
  // supplierChunk.forEach((sup) => {
  //   const summary = summaryMap.get(sup.trim());
  //   const supItem  = supplierMap.get(sup)?.[0];

  //   const netTotal  = summary?.grandTotal   ?? 0;
  //   const gst       = summary?.gstAmount    ?? 0;
  //   const discount  = Number(summary?.discntAmount ?? 0);
  //   const roundOff  = Number(summary?.roundOff     ?? 0);
  //   const freight   = Number(supItem?.frieghtCharges ?? 0);
  //   const labour    = Number(supItem?.labCharges     ?? 0);
  //   const other     = Number(supItem?.otherCharges   ?? 0);

  //   const grandTotal = netTotal + gst + freight + labour + other - discount + roundOff;

  //   chargesRows += `<td></td>
  //     <td class="td-num" style="font-weight:600;font-size:12px;border:1px solid #e2e8f0;">${fmtDec(grandTotal)}</td>`;
  // });
  // chargesRows += `</tr>`;

  chargesRows += `<tr class="tr-totals"><td colspan="4" class="td-charge-label" style="font-weight:600;font-size:12px;color:black;">Grand Total</td>`;
  supplierChunk.forEach((sup) => {
    const summary = summaryMap.get(sup.trim());
    chargesRows += `<td></td>
      <td class="td-num" style="font-weight:600;font-size:12px;border:1px solid #e2e8f0;">${fmtDec(summary?.grandTotal ?? 0)}</td>`;
  });
  chargesRows += `</tr>`;

  // Text fields (Payment Terms, Delivery Period, Terms & Conditions)
  const textFields: { label: string; key: keyof QuoteComparisonItem }[] = [
    { label: 'Payment Terms', key: 'payterms' },
    { label: 'Delivery Period', key: 'deliveryPeriod' },
    { label: 'Terms & Conditions', key: 'termsAndConditions' },
  ];

  textFields.forEach(({ label, key }) => {
    chargesRows += `<tr class="tr-charges"><td colspan="4" class="td-charge-label">${label}</td>`;

    supplierChunk.forEach((sup) => {
      const supItem = supplierMap.get(sup)?.[0];
      const rawValue = String(supItem?.[key] || '').trim();

      const formatted = rawValue
        .replace(/(\d+[,.]?\s*)/g, (match, _p1, offset) => (offset === 0 ? match : `\n${match}`))
        .split('\n')
        .map((line) => `<div>${esc(line.trim())}</div>`)
        .join('');

      chargesRows += `<td colspan="2" class="td-charge td-terms" style="white-space:normal;">${formatted}</td>`;
    });
    chargesRows += `</tr>`;
  });

  chargesRows += `</tr>`;

  return `
    <table>
      <colgroup>${colgroup}</colgroup>
      <thead>
        <tr>${supplierHeaders}</tr>
        <tr>${subHeaders}</tr>
      </thead>
      <tbody>
        ${bodyRows}
        ${totalsRow}
        ${chargesRows}
      </tbody>
    </table>`;
}

function buildQuoteComparisonHtml(
  items: QuoteComparisonItem[],
  summary?: { suppliers: SupplierSummary[]; preparedBy?: string; remarks?: string },
): string {
  if (!items || items.length === 0) return '<p>No data available.</p>';

  // ── Meta from first item ──────────────────────────────────────────────────
  const first = items[0];
  const reqOrdNo = first.reqOrdNo?.trim() || '';
  const reqOrdDate = fmt(first.reqOrdDate);
  const projectName = first.projectName?.trim() || '';
  const siteName = first.siteName?.trim() || '';
  const genDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // ── Group items by supplier ───────────────────────────────────────────────
  const supplierMap = new Map<string, QuoteComparisonItem[]>();
  items.forEach((item) => {
    const key = item.supplier?.trim() || '';
    if (!supplierMap.has(key)) supplierMap.set(key, []);
    supplierMap.get(key)!.push(item);
  });

  // ── Unique materials (rows) ───────────────────────────────────────────────
  const materialSet = new Set<string>();
  items.forEach((i) => materialSet.add(i.materialName?.trim() || ''));
  const materials = Array.from(materialSet);

  // ── Unique suppliers — chunked into pages of MAX_SUPPLIERS_PER_PAGE ───────
  const allSuppliers = Array.from(supplierMap.keys());
  const supplierChunks: string[][] = [];
  for (let i = 0; i < allSuppliers.length; i += MAX_SUPPLIERS_PER_PAGE) {
    supplierChunks.push(allSuppliers.slice(i, i + MAX_SUPPLIERS_PER_PAGE));
  }

  // ── Build pivot: material → supplier → item ───────────────────────────────
  const pivot = new Map<string, Map<string, QuoteComparisonItem>>();
  materials.forEach((mat) => {
    pivot.set(mat, new Map());
    allSuppliers.forEach((sup) => {
      const found = items.find(
        (i) => (i.materialName?.trim() || '') === mat && (i.supplier?.trim() || '') === sup,
      );
      if (found) pivot.get(mat)!.set(sup, found);
    });
  });

  // ── Build summaryMap keyed by trimmed supplier name ───────────────────────
  const summaryMap = new Map<string, SupplierSummary>();
  (summary?.suppliers || []).forEach((s) => {
    summaryMap.set(s.supplierName.trim(), s);
  });

  // ── Prepared By / Remarks — pulled from the first supplier summary entry ──
  const firstSupplierSummary = summary?.suppliers?.[0];
  const preparedBy = summary?.preparedBy?.trim() || firstSupplierSummary?.createdBy?.trim() || '-';
  const remarks = summary?.remarks?.trim() || firstSupplierSummary?.reqRemarks?.trim() || '-';

  // ── Build page chunks HTML ────────────────────────────────────────────────
  const filterPills = `
    <div class="filter-pills">
      <div><div class="pill-label">Request No</div><div class="pill-value">${esc(reqOrdNo)}</div></div>
      <div><div class="pill-label">Project</div><div class="pill-value">${esc(projectName)}</div></div>
      <div><div class="pill-label">Site</div><div class="pill-value">${esc(siteName)}</div></div>
      <div><div class="pill-label">Total Suppliers</div><div class="pill-value">${allSuppliers.length}</div></div>
    </div>`;

  let pagesHtml = '';

  supplierChunks.forEach((chunk, chunkIdx) => {
    const isFirst = chunkIdx === 0;
    const pageBreak = isFirst ? '' : 'style="page-break-before:always; break-before:page;"';
    const pageLabel =
      supplierChunks.length > 1
        ? `<span class="page-label">Suppliers ${chunkIdx * MAX_SUPPLIERS_PER_PAGE + 1}–${chunkIdx * MAX_SUPPLIERS_PER_PAGE + chunk.length} of ${allSuppliers.length}</span>`
        : '';

    const tableHtml = buildChunkTable(chunk, supplierMap, materials, pivot, items, summaryMap);

    pagesHtml += `
      <div class="page-chunk" ${pageBreak}>
        ${isFirst
        ? `
        <div class="report-header">
          <div>
            <div class="report-title">COMPARATIVE STATEMENT</div>
            <div class="report-subtitle">Supplier Quotation Comparison &mdash; Material Procurement</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
            <span class="date-badge">${esc(reqOrdDate)}</span>
            <span class="gen-date">Generated: ${genDate}</span>
          </div>
        </div>
        ${filterPills}`
        : `
        <div class="cont-header">
          <span class="cont-title">Quote Comparison Report <span class="cont-sub">(continued)</span></span>
          ${pageLabel}
        </div>`
      }
        <div class="avoid-break">
          ${tableHtml}
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:9px;color:#94a3b8;">
          <span>* All amounts are in base currency (INR)</span>
          ${supplierChunks.length > 1 ? `<span>Page ${chunkIdx + 1} of ${supplierChunks.length}</span>` : '<span>Confidential &mdash; Internal Use Only</span>'}
        </div>
      </div>`;
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Quote Comparison Report</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background: #f1f5f9; }

    #paper-wrap { display: flex; justify-content: center; padding: 28px 16px 80px; }
    #report {
      background: #fff; box-shadow: 0 4px 40px rgba(0,0,0,.18);
      border-radius: 4px; width: 277mm; padding: 14px 16px;
    }

    .page-chunk { width: 100%; }

    .report-header {
      display: flex; align-items: center; justify-content: space-between;
      border-bottom: 3px solid #2d64e5; padding-bottom: 10px; margin-bottom: 10px;
    }
    .report-title    { font-size: 18px; font-weight: 700; color: #2d64e5; }
    .report-subtitle { font-size: 10px; font-weight: 600; color: #94a3b8; margin-top: 3px; }
    .date-badge {
      font-size: 12px; background: #2d64e5; color: #fff;
      font-weight: 700; padding: 5px 14px; border-radius: 999px;
    }
    .gen-date { font-size: 10px; color: #64748b; margin-top: 4px; text-align: right; }

    .cont-header {
      display: flex; align-items: center; justify-content: space-between;
      border-bottom: 2px solid #2d64e5; padding-bottom: 6px; margin-bottom: 10px;
    }
    .cont-title { font-size: 13px; font-weight: 700; color: #2d64e5; }
    .cont-sub   { font-size: 11px; font-weight: 400; color: #94a3b8; }
    .page-label { font-size: 10px; font-weight: 600; color: #475569;
                  background: #eff6ff; padding: 3px 10px; border-radius: 999px;
                  border: 1px solid #bfdbfe; }

    .filter-pills {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px;
      background: linear-gradient(to right, #eff6ff, #f8fafc);
      border-bottom: 1px solid #bfdbfe; padding: 8px 16px; margin-bottom: 12px;
    }
    .pill-label { font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .1em; color: #475569; }
    .pill-value { font-size: 11px; font-weight: 700; color: #1e293b; margin-top: 2px; }

    table { border-collapse: collapse; width: 100%; font-size: 10px; table-layout: fixed; }

    .th-fixed {
      background: #2d64e5 !important; color: #fff !important;
      font-size: 10px; font-weight: 700; padding: 6px 7px;
      text-align: center; border: 1px solid #1e4fc7;
      white-space: normal; word-break: break-word; overflow-wrap: break-word;
    }
    .th-supplier {
      background: #2d64e5 !important; color: #fff !important;
      font-size: 10px; font-weight: 700; padding: 6px 8px;
      text-align: center; border: 1px solid #1e4fc7;
      white-space: normal; word-break: break-word; overflow-wrap: break-word;
    }
    .th-sub {
      background: #2d64e5 !important; color: #fff !important;
      font-size: 9px; font-weight: 600; padding: 5px 6px;
      text-align: center; border: 1px solid #1e4fc7;
      white-space: normal; word-break: break-word; overflow-wrap: break-word;
    }

    .sup-name {
      font-size: 10px; font-weight: 700;
      white-space: normal; word-break: break-word; overflow-wrap: break-word;
    }
    .sup-meta {
      font-size: 8px; color: #bfdbfe; margin-top: 3px;
      white-space: normal; word-break: break-word; overflow-wrap: break-word;
    }

    .td-mat {
      font-size: 10px; color: #1e293b; font-weight: 600; padding: 5px 7px;
      border: 1px solid #e2e8f0; background: inherit; white-space: normal; word-break: break-word;
    }
    .td-center {
      font-size: 10px; text-align: center; padding: 5px;
      border: 1px solid #e2e8f0; background: inherit;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .td-num {
      font-size: 10px; text-align: right; padding: 5px 6px;
      border: 1px solid #e2e8f0; background: inherit;
    }
    .td-net { font-weight: 700; color: #2d64e5; }
    .td-na  { text-align: center; color: #94a3b8; padding: 5px; border: 1px solid #e2e8f0; font-size: 10px; }

    .td-grand-label {
      font-size: 10px; font-weight: 700; text-align: right; padding: 6px 9px;
      background: #2d64e5 !important; color: #fff !important; border: 1px solid #1e4fc7;
    }
    .td-total { background: #dbeafe !important; font-weight: 700; border: 1px solid #93c5fd !important; }

    .tr-totals  td { padding: 5px 6px; }
    .tr-charges td { padding: 4px 6px; }

    .td-charge-label {
      font-size: 10px; font-weight: 600; color: #475569; padding: 5px 9px;
      background: #f0f5ff; border: 1px solid #e2e8f0; text-align: right;
    }
    .td-charge { font-size: 10px; text-align: right; padding: 5px 6px; border: 1px solid #e2e8f0; background: #fafbff; }
    .td-terms  { text-align: left; padding: 5px 7px; white-space: normal; word-break: break-word; }

    .avoid-break { page-break-inside: avoid; break-inside: avoid; }

    #preparing {
      position: fixed; inset: 0; background: #fff; display: flex;
      flex-direction: column; align-items: center; justify-content: center; z-index: 200;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .spin { animation: spin .8s linear infinite; }

    @media print {
      body { background: #fff; }
      #paper-wrap { padding: 0; }
      #report { box-shadow: none; border-radius: 0; width: 100%; }
    }
  </style>
</head>
<body>

  <div id="preparing">
    <div style="width:44px;height:44px;border-radius:50%;border:4px solid #dbeafe;
                border-top-color:#2d64e5;margin-bottom:16px;" class="spin"></div>
    <p style="color:#2d64e5;font-weight:700;font-size:15px;margin:0;">Preparing preview…</p>
    <small style="color:#94a3b8;font-size:11px;margin-top:6px;">Please wait</small>
  </div>

  <div id="paper-wrap" style="display:none;">
<div id="report">
        ${pagesHtml}
        <div style="margin-top:24px; border-top:2px solid #e2e8f0; padding-top:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="flex:1; max-width:60%;">
              <div style="font-size:9px; font-weight:600; text-transform:uppercase; letter-spacing:0.08em; color:#475569; margin-bottom:4px;">Remarks</div>
              <div style="font-size:11px; color:#1e293b; font-weight:500;">${esc(remarks)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:9px; font-weight:600; text-transform:uppercase; letter-spacing:0.08em; color:#475569; margin-bottom:4px;">Prepared By</div>
              <div style="font-size:11px; color:#1e293b; font-weight:700;">${esc(preparedBy)}</div>
            </div>
          </div>
        </div>
      </div>
  </div>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        var el   = document.getElementById('report');
        var wrap = document.getElementById('paper-wrap');

        wrap.style.display = 'flex';
        void el.offsetHeight;

        var opt = {
          margin:      [6, 6, 10, 6],
          filename:    'Quote_Comparison_Report.pdf',
          image:       { type: 'png', quality: 0.98 },
          html2canvas: { scale: 3, useCORS: true, logging: false, backgroundColor: '#ffffff' },
          jsPDF:       { unit: 'mm', format: 'a4', orientation: 'landscape' },
          pagebreak:   { mode: ['css', 'legacy'], avoid: ['.avoid-break'] },
        };

        html2pdf()
          .set(opt)
          .from(el)
          .toPdf()
          .get('pdf')
          .then(function (pdf) {
            var total = pdf.internal.getNumberOfPages();
            for (var i = 1; i <= total; i++) {
              pdf.setPage(i);
              pdf.setFontSize(8);
              pdf.setTextColor(160, 160, 160);
              var pw = pdf.internal.pageSize.getWidth();
              var ph = pdf.internal.pageSize.getHeight();
              pdf.text('Quote Comparison Report', 6, ph - 4);
              pdf.text('Page ' + i + ' of ' + total, pw - 6, ph - 4, { align: 'right' });
            }
          })
          .outputPdf('blob')
          .then(function (blob) {
            var pdfBlob = new Blob([blob], { type: 'application/pdf' });
            var pdfUrl  = URL.createObjectURL(pdfBlob);
            document.title = 'Quote_Comparison_Report.pdf';
            document.body.innerHTML =
              '<embed src="' + pdfUrl + '" type="application/pdf" ' +
              'style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;margin:0;padding:0;">';
            document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#525659;';
            if (window.opener) window.opener.postMessage('pdf-preview-ready', '*');
          })
          .catch(function (err) {
            console.error('PDF generation error:', err);
            if (window.opener) window.opener.postMessage('pdf-error', '*');
          });
      }, 800);
    });
  <\/script>
</body>
</html>`;
}

async function resolveTermsAndConditions(
  items: QuoteComparisonItem[],
  http: HttpClient,
): Promise<QuoteComparisonItem[]> {
  const allIds = new Set<number>();
  items.forEach((item) => {
    const val = item.termsAndConditions?.trim();
    if (val && val !== '-' && val !== 'string') {
      val.split(',').forEach((id) => {
        const n = parseInt(id.trim());
        if (!isNaN(n) && n > 0) allIds.add(n);
      });
    }
  });

  if (allIds.size === 0) return items;

  try {
    const res = await firstValueFrom(
      http.get<any>(`${environment.apiBaseUrl}/api/TermsAndCondition/GetAllTermsAndConditions`),
    );

    const allTerms: any[] = res?.result || res?.data || [];

    const termMap = new Map<number, string>();
    allTerms.forEach((t: any) => termMap.set(t.id, t.termsCond?.trim() || ''));

    return items.map((item) => {
      const val = item.termsAndConditions?.trim();
      if (!val || val === '-' || val === 'string') return item;

      const ids = val
        .split(',')
        .map((x: string) => parseInt(x.trim()))
        .filter((n: number) => !isNaN(n) && n > 0);
      if (ids.length === 0) return item;

      const resolved = ids
        .map((id: number, idx: number) => {
          const text = termMap.get(id);
          return text ? `${idx + 1}. ${text}` : null;
        })
        .filter(Boolean)
        .join('\n');

      return { ...item, termsAndConditions: resolved || val };
    });
  } catch (err) {
    console.error('Failed to resolve terms and conditions:', err);
    return items;
  }
}

export function generateQuoteComparisonPDF(
  items: QuoteComparisonItem[],
  http: HttpClient,
  summary?: { suppliers: SupplierSummary[] },
): Promise<void> {
  return new Promise(async (resolve, reject) => {
    try {
      const resolvedItems = await resolveTermsAndConditions(items, http);
      const html = buildQuoteComparisonHtml(resolvedItems, summary);

      const newTab = window.open('', '_blank');
      if (!newTab) {
        reject(new Error('Popup was blocked. Please allow popups for this site.'));
        return;
      }

      newTab.document.open();
      newTab.document.write(html);
      newTab.document.close();

      const onMessage = (event: MessageEvent) => {
        if (event.data === 'pdf-preview-ready' || event.data === 'pdf-error') {
          window.removeEventListener('message', onMessage);
          resolve();
        }
      };
      window.addEventListener('message', onMessage);

      setTimeout(() => {
        window.removeEventListener('message', onMessage);
        resolve();
      }, 30000);
    } catch (err) {
      reject(err);
    }
  });
}
