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

export interface WorkOrderPdfFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  subContractorName?: string;
  preparedByName?: string;
}

const COL_COUNT = 7;

export function generateWorkOrderPDF(
  reportData: any[],
  filters: WorkOrderPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
  grandTotal?: number,
): Promise<void> {
  const report: ReportDefinition = {
    title: 'Work Order Report',
    subtitle: 'Sub-Contractor Work Order Details',
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    filename: 'Work_Order_Report.pdf',
    reportFooterLabel: 'Work Order Report',
    config,
    filters: [
      { label: 'Project',        value: filters.projectName        || 'All' },
      { label: 'Site',           value: filters.siteName           || 'All' },
      { label: 'Sub-Contractor', value: filters.subContractorName  || 'All' },
      { label: 'Prepared By',    value: filters.preparedByName     || 'All' },
    ],
    colgroupHtml: `
<col style="width:10%"/>
<col style="width:12%"/>
<col style="width:30%"/>
<col style="width:10%"/>
<col style="width:8%"/>
<col style="width:14%"/>
<col style="width:16%"/>`,
    columnHeadersHtml: `
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">BOQ Code</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Sub Item</th>
<th style="padding:4px 6px; text-align:left;"   class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Description of Work</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Qty</th>
<th style="padding:4px 6px; text-align:center;" class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Unit</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Rate</th>
<th style="padding:4px 6px; text-align:right;"  class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">Amount</th>`,
    tableBodyHtml: buildTableBody(reportData, grandTotal),
  };

  return generatePDF(report);
}

// ── Shared styles ─────────────────────────────────────────────────────────────
const BORDER    = 'border:1px solid #374151;';
const CELL_BASE = `background:#ffffff; font-size:9px; color:#000000; padding:3px 6px; ${BORDER}`;
const EMPTY_TD  = `<td style="${CELL_BASE}"></td>`;

// Small muted label style — lighter color, smaller font, normal weight
const LABEL = (text: string) =>
  `<span style="font-size:7.5px; font-weight:400; color:#000000; margin-right:6px; letter-spacing:0.05em;">${text} :</span>`;

function buildTableBody(reportData: any[], grandTotal?: number): string {
  let rows        = '';
  let grandAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = (proj.projectName || '').trim() || '-';

    // ── LEVEL 1 : PROJECT ROW ────────────────────────────────────────────────
    // "PROJECT : Dgfdff"  — label muted, name bold black
    rows += `
<tr>
  <td colspan="${COL_COUNT}"
      style="background:#ffffff; font-size:9.5px; font-weight:700; color:#000000;
             padding:5px 8px; border:1px solid #374151; border-top:2px solid #374151;">
    ${LABEL('PROJECT')}${esc(projectName)}
  </td>
</tr>`;

    (proj.subcontractName || []).forEach((sub: any) => {
      const subName = (sub.subcontractName || '').trim() || '-';

      // ── LEVEL 2 : SUB-CONTRACTOR ROW ────────────────────────────────────
      // 1 empty td (BOQ Code col) + "SUB-CONTRACTOR : Mani" from Sub Item col
      rows += `
<tr>
  ${EMPTY_TD}
  <td colspan="6"
      style="background:#ffffff; font-size:9px; font-weight:700; color:#000000;
             padding:4px 6px; ${BORDER}">
    ${LABEL('SUB-CONTRACTOR')}${esc(subName)}
  </td>
</tr>`;

      (sub.workOrderNo || []).forEach((wo: any) => {
        const woNo      = (wo.workOrderNo   || '').trim() || '-';
        const entryDate = (wo.entryDate     || '').trim();
        const entryType = (wo.entryTypeName || '').trim();
        let   woSubTotal = 0;

        // ── LEVEL 3 : WORK ORDER ROW ─────────────────────────────────────
        // 1 empty td (BOQ Code) +
        // "SWO/xx --- dd-Mon-yy" from Sub Item col (colspan 2) +
        // entry type from Qty col (colspan 4)
        rows += `
<tr>
  ${EMPTY_TD}
  <td colspan="2"
      style="background:#ffffff; font-size:9px; font-weight:700; color:#000000;
             padding:4px 6px; ${BORDER}">
    ${esc(woNo)}&nbsp;&nbsp;---&nbsp;&nbsp;${esc(entryDate)}
  </td>
  <td colspan="4"
      style="background:#ffffff; font-size:9px; font-weight:700; color:#000000;
             padding:4px 6px; ${BORDER}">
    ${entryType && entryType !== '-' ? esc(entryType) : ''}
  </td>
</tr>`;

        (wo.headItemName || []).forEach((head: any) => {
          const headName = (head.headItemName || '').trim();

          // ── LEVEL 4 : HEAD ITEM ROW ──────────────────────────────────
          // ALWAYS rendered — shows "-" when headItemName is dash or empty
          // 2 empty tds (BOQ Code + Sub Item) + head name from Description col (colspan 5)
          rows += `
<tr>
  ${EMPTY_TD}
  ${EMPTY_TD}
  <td colspan="5"
      style="background:#ffffff; font-size:9px; font-weight:700; color:#000000;
             padding:4px 6px; ${BORDER}">
    ${headName && headName !== '-' ? esc(headName) : '-'}
  </td>
</tr>`;

          (head.category || []).forEach((cat: any) => {
            const qty    = Number(cat.qty)    || 0;
            const rate   = Number(cat.rate)   || 0;
            const amount = Number(cat.amount) || 0;

            grandAmount += amount;
            woSubTotal  += amount;

            const boqCode = (!cat.boqCode   || cat.boqCode   === '-') ? '-' : cat.boqCode;
            const subItem  = (!cat.subItem   || cat.subItem   === '-') ? '-' : cat.subItem;
            const desc     = (cat.level3Item && cat.level3Item !== '-') ? cat.level3Item : '-';
            const unit     = (cat.unitName   && cat.unitName  !== '-') ? cat.unitName   : '-';

            // ── DATA ROW ────────────────────────────────────────────────
            rows += `
<tr>
  <td style="${CELL_BASE} text-align:left;  word-break:break-all;">${esc(boqCode)}</td>
  <td style="${CELL_BASE} text-align:left;  word-break:break-word;">${esc(subItem)}</td>
  <td style="${CELL_BASE} text-align:left;  word-break:break-word;">${esc(desc)}</td>
  <td style="${CELL_BASE} text-align:right; font-variant-numeric:tabular-nums;">${fmtDec(qty)}</td>
  <td style="${CELL_BASE} text-align:center;">${esc(unit)}</td>
  <td style="${CELL_BASE} text-align:right; font-variant-numeric:tabular-nums;">${fmtDec(rate)}</td>
  <td style="${CELL_BASE} text-align:right; font-variant-numeric:tabular-nums;">${fmtDec(amount)}</td>
</tr>`;
          });
        });

        // ── WORK ORDER SUB-TOTAL ROW ─────────────────────────────────────
        // 6 empty cols | col 7 = subtotal, right-aligned bold
        rows += `
<tr>
  ${EMPTY_TD}
  ${EMPTY_TD}
  ${EMPTY_TD}
  ${EMPTY_TD}
  ${EMPTY_TD}
  ${EMPTY_TD}
  <td style="${CELL_BASE} text-align:right; font-weight:700; font-variant-numeric:tabular-nums;">
    ${fmtDec(woSubTotal)}
  </td>
</tr>`;
      });
    });
  });

  // ── GRAND TOTAL ROW ──────────────────────────────────────────────────────────
  const totalValue = grandTotal !== undefined ? grandTotal : grandAmount;
  rows += `
<tr>
  <td colspan="6"
      style="background:#ffffff; font-size:9.5px; font-weight:700; color:#000000;
             padding:5px 8px; text-align:right;
             border:1px solid #374151; border-top:2px solid #374151;">
    Grand Total
  </td>
  <td style="background:#ffffff; font-size:9.5px; font-weight:700; color:#000000;
             padding:5px 8px; text-align:right; font-variant-numeric:tabular-nums;
             border:1px solid #374151; border-top:2px solid #374151;">
    ${fmtDec(totalValue)}
  </td>
</tr>`;

  return rows;
}