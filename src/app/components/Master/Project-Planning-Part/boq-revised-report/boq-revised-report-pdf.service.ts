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

export interface BoqRevisedPdfFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialHeadName?: string;
}

const COL_COUNT = 8;

const TH_CLS = 'text-[8px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white';

export function generateBoqRevisedPDF(
  reportData: any[],
  filters: BoqRevisedPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'BOQ Revised Report',
    subtitle:          'BOQ Revision Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'BOQ_Revised_Report.pdf',
    reportFooterLabel: 'BOQ Revised Report',
    config,
    filters: [
      { label: 'Project',       value: filters.projectName       || 'All' },
      { label: 'Site',          value: filters.siteName          || 'All' },
      { label: 'Material Head', value: filters.materialHeadName  || 'All' },
    ],
    colgroupHtml: `
<col style="width:9%"/>
<col style="width:30%"/>
<col style="width:7%"/>
<col style="width:10%"/>
<col style="width:10%"/>
<col style="width:10%"/>
<col style="width:11%"/>
<col style="width:13%"/>`,
    columnHeadersHtml: `
<th class="${TH_CLS}" style="padding:4px 6px; text-align:center;">Seq No</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:left;">Item Description</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:center;">Unit</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:right;">Rate</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:right;">BOQ Qty</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:right;">Revised Qty</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:right;">Approved Qty</th>
<th class="${TH_CLS}" style="padding:4px 6px; text-align:right;">Revised Amt</th>`,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal! text-black text-xs!';
const firstCell = `${cellBase} border-t border-l-0 border-slate-200 border-r-0 border-b-0`;
const otherCell = `${cellBase} border-t border-l  border-slate-200 border-r-0 border-b-0`;

function buildTableBody(reportData: any[]): string {
  let rows     = '';
  let grandAmt = 0;

  (reportData || []).forEach((proj: any) => {
    const projectName = String(proj.projectName || '-').trim();

    rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${COL_COUNT}" class="bg-blue-50 text-black uppercase px-3 py-[7px]"
      style="font-size:11px; font-weight:600; letter-spacing:0.04em; border:none; border-top:1px solid #e2e8f0;">
    PROJECT : ${esc(projectName)}
  </td>
</tr>`;

    (proj.siteName || []).forEach((siteData: any) => {
      const siteName = String(siteData.siteName || '-').trim();

      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${COL_COUNT}" class="bg-blue-50 text-black px-4 py-[6px]"
      style="font-size:10.5px; font-weight:600; border:none; border-top:1px solid #e2e8f0;">
    Site : ${esc(siteName)}
  </td>
</tr>`;

      (siteData.reviseNo || []).forEach((revision: any) => {
        const revNo   = String(revision.reviseNo  || '-').trim();
        const revDate = String(revision.reviseDate || '').trim();
        let revTotal  = 0;

        rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid;">
  <td colspan="${COL_COUNT}" class="bg-blue-50/70 text-black px-6 py-[5px]"
      style="font-size:10px; font-weight:500; border:none; border-top:1px solid #e2e8f0;">
    Revise No : ${esc(revNo)} &nbsp;&bull;&nbsp; Date : ${esc(revDate)}
  </td>
</tr>`;

        (revision.level3Name || []).forEach((item: any) => {
          const seqNo = String(item.seqNo || '-').trim();

          (item.category || []).forEach((cat: any, catIdx: number) => {
            const boqQty    = Number(cat.boqQty)    || 0;
            const reviseQty = Number(cat.reviseQty)  || 0;
            const approveQty= Number(cat.approveQty) || 0;
            const revisedAmt= Number(cat.revisedAmt) || 0;

            revTotal  += revisedAmt;
            grandAmt  += revisedAmt;

            rows += `
<tr class="bg-white avoid-break">
  <td class="text-center px-2 py-[4px] ${catIdx === 0 ? firstCell : otherCell}">${catIdx === 0 ? esc(seqNo) : ''}</td>
  <td class="text-left   px-2 py-[4px] ${otherCell}" style="word-break:break-word;">${catIdx === 0 ? esc(String(cat.fulldescription || '-')) : ''}</td>
  <td class="text-center px-2 py-[4px] ${otherCell}">${esc(String(cat.scaleName || ''))}</td>
  <td class="text-right  px-2 py-[4px] ${otherCell} tabular-nums">${fmtDec(cat.rate)}</td>
  <td class="text-right  px-2 py-[4px] ${otherCell} tabular-nums">${fmtDec(boqQty)}</td>
  <td class="text-right  px-2 py-[4px] ${otherCell} tabular-nums">${fmtDec(reviseQty)}</td>
  <td class="text-right  px-2 py-[4px] ${otherCell} tabular-nums">${fmtDec(approveQty)}</td>
  <td class="text-right  px-2 py-[4px] ${otherCell} tabular-nums">${fmtDec(revisedAmt)}</td>
</tr>`;
          });
        });

        // Revision sub-total
        rows += `
<tr class="avoid-break">
  <td colspan="7" class="px-3 py-[5px] text-right font-bold text-[9px] text-slate-700 uppercase tracking-wide bg-slate-50 border-t border-slate-200">
    Revision Total
  </td>
  <td class="px-2 py-[5px] text-right font-bold text-[9px] text-slate-700 tabular-nums bg-slate-50 border-t border-slate-200">${fmtDec(revTotal)}</td>
</tr>`;
      });
    });
  });

  // Grand Total
  rows += `
<tr class="avoid-break">
  <td colspan="7" class="px-3 py-[8px] text-right font-bold text-[12px] text-slate-900 uppercase tracking-wide bg-slate-100 border-t border-slate-300">
    Grand Total
  </td>
  <td class="px-2 py-[8px] text-right font-bold text-[12px] text-slate-900 tabular-nums bg-slate-100 border-t border-slate-300">${fmtDec(grandAmt)}</td>
</tr>`;

  return rows;
}
