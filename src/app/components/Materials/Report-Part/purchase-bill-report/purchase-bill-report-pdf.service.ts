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

export interface PurchaseBillReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
  billTypeName?: string;
}

const COL_COUNT = 15;

const colgroupHtml = `
<col style="width:4%"/>   <!-- S.No -->
<col style="width:12%"/>  <!-- Material -->
<col style="width:6%"/>   <!-- Inv No -->
<col style="width:7%"/>   <!-- Inv Date -->
<col style="width:10%"/>  <!-- PO / Req Number -->
<col style="width:5%"/>   <!-- Scale -->
<col style="width:5%"/>   <!-- Qty -->
<col style="width:5%"/>   <!-- Rate -->
<col style="width:6%"/>   <!-- Amount -->
<col style="width:4%"/>   <!-- Tax % -->
<col style="width:6%"/>   <!-- Tax Amount -->
<col style="width:6%"/>   <!-- Net Amount -->
<col style="width:7%"/>   <!-- Net Bill Amt -->
<col style="width:7%"/>   <!-- Bill Type -->
<col style="width:10%"/>  <!-- Prepared By -->`;

const th = (label: string, align = 'left', wrap = false) =>
  `<th style="padding:3px 4px;text-align:${align};font-size:11px;font-weight:700;line-height:1.3;color:#fff;bg-blue-700 ;${wrap ? 'white-space:normal;word-break:break-word;' : 'white-space:nowrap;'}" >${label}</th>`;

const columnHeadersHtml = [
  th('S.No',            'center'),
  th('Material',        'left',   true),
  th('Inv No',          'center'),
  th('Inv Date',        'center', true),
  th('PO / Req Number', 'left',   true),
  th('Scale',           'center'),
  th('Qty',             'right'),
  th('Rate',            'right'),
  th('Amount',          'right'),
  th('Tax %',           'right'),
  th('Tax Amount',      'right',  true),
  th('Net Amount',      'right',  true),
  th('Net Bill Amt',    'right',  true),
  th('Bill Type',       'left',   true),
  th('Prepared By',     'left',   true),
].join('\n');

export function generatePurchaseBillPDF(
  reportData: any[],
  filters: PurchaseBillReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 },
): Promise<void> {
  const report: ReportDefinition = {
    title:             'Purchase Bill Report',
    subtitle:          'PO Bill Report Details',
    fromDate:          filters.fromDate,
    toDate:            filters.toDate,
    filename:          'Purchase_Bill_Report.pdf',
    reportFooterLabel: 'Purchase Bill Report',
    config,
    filters: [
      { label: 'Project',       value: filters.projectName      || 'All' },
      { label: 'Site',          value: filters.siteName         || 'All' },
      { label: 'Supplier',      value: filters.supplierName     || 'All' },
      { label: 'Material Head', value: filters.materialHeadName || 'All' },
      { label: 'Sub Item',      value: filters.materialSubName  || 'All' },
      { label: 'Material',      value: filters.materialName     || 'All' },
      { label: 'Bill Type',     value: filters.billTypeName     || 'All' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildTableBody(reportData),
  };

  return generatePDF(report);
}

const cellBase  = 'font-normal!';
const firstCell = `${cellBase} border-t border-slate-200 border-r-0`;
const otherCell = `${cellBase} border-t border-l border-slate-200 border-r-0`;

const tdStyle       = 'font-size:9px;color:#000;padding:5px 4px;';
const tdStyleNowrap = 'font-size:9px;color:#000;padding:5px 6px;white-space:nowrap;';
const tdStyleWrap   = 'font-size:9px;color:#000;padding:5px 4px;word-break:break-word;';
const tdStyleDate   = 'font-size:9px;color:#000;padding:5px 2px;white-space:nowrap;text-align:center;';
const tdStyleNum    = 'font-size:9px;color:#000;padding:5px 4px;text-align:right;';

const totalStyle    = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;';
const totalNumStyle = 'font-size:9px;font-weight:700;color:#0f172a;background:#f1f5f9;padding:4px 4px;text-align:right;';

function buildTableBody(reportData: any[]): string {
  let rows             = '';
  let sno              = 1;
  let grandQty         = 0; 
  let grandAmount      = 0;
  let grandTaxAmount   = 0;
  let grandNetAmount   = 0;
  let grandTotalAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';
    let isFirstInProjectGroup = true;

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierNameVal = supplierData.supplierName?.trim() || '-';
      const preparedBy      = supplierData.createdBy?.trim()    || '';

      let suppQty         = 0;
      let suppAmount      = 0;
      let suppTaxAmount   = 0;
      let suppNetAmount   = 0;
      let suppTotalAmount = 0;

      const showProjectHeader = isFirstInProjectGroup;

      const projectRowHtml = showProjectHeader ? `
    <div class="bg-blue-50 px-3 py-[7px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase;">
      Project : ${esc(projectName)}
    </div>` : '';

      rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${COL_COUNT - 1}"
      style="padding:0; border:none; border-top:1px solid #e2e8f0;">
    ${projectRowHtml}
    <div class="bg-blue-50/80 px-3 py-[6px]"
         style="font-size:11px; font-weight:500; color:#000; text-transform:uppercase; ${showProjectHeader ? 'border-top:1px solid #e2e8f0;' : ''}">
      Supplier : ${esc(supplierNameVal)}
    </div>
  </td>
  <td class="text-left ${otherCell}" style="${tdStyleWrap} vertical-align:top;">
    ${esc(preparedBy)}
  </td>
</tr>`;

      isFirstInProjectGroup = false;

      (supplierData.transfers || []).forEach((transfer: any) => {
        const qty         = Number(transfer.qty)         || 0;
        const rate        = Number(transfer.rate)        || 0;
        const amount      = Number(transfer.amount)      || 0;
        const taxPer      = Number(transfer.taxPer)      || 0;
        const taxAmount   = Number(transfer.taxAmount)   || 0;
        const netAmount   = Number(transfer.netAmount)   || 0;
        const totalAmount = Number(transfer.totalAmount) || 0;

        suppQty          += qty;
        suppAmount       += amount;
        suppTaxAmount    += taxAmount;
        suppNetAmount    += netAmount;
        suppTotalAmount  += totalAmount;
        grandQty         += qty;
        grandAmount      += amount;
        grandTaxAmount   += taxAmount;
        grandNetAmount   += netAmount;
        grandTotalAmount += totalAmount;

        rows += `
<tr class="bg-white avoid-break">
  <td class="text-center ${firstCell}" style="${tdStyleNowrap}">${sno++}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(transfer.materialName || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleWrap}">${esc(transfer.invoiceNo || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleDate}">${esc(transfer.billDate || '-')}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(transfer.purOrdNo || '-')}</td>
  <td class="text-center ${otherCell}" style="${tdStyleNowrap}">${esc(transfer.scaleName || '-')}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(qty)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(rate)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(amount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(taxPer)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(taxAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(netAmount)}</td>
  <td class="text-right  ${otherCell} tabular-nums" style="${tdStyleNum}">${fmtDec(totalAmount)}</td>
  <td class="text-left   ${otherCell}" style="${tdStyleWrap}">${esc(transfer.pobillTypeName?.trim() || '-')}</td>
  <td class="text-left   ${otherCell}" style="${tdStyle}"></td>
</tr>`;
      });

      rows += `
<tr class="avoid-break" style="page-break-inside:avoid;">
  <td colspan="6" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">${esc(supplierNameVal)} Total</td>
  <td style="${totalNumStyle}">${fmtDec(suppQty)}</td>
  <td style="${totalStyle}"></td>
  <td style="${totalNumStyle}">${fmtDec(suppAmount)}</td>
  <td style="${totalStyle}"></td>
  <td style="${totalNumStyle}">${fmtDec(suppTaxAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(suppNetAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(suppTotalAmount)}</td>
  <td style="${totalStyle}"></td>
  <td style="${totalStyle}"></td>
</tr>`;
    });
  });

  rows += `
<tr class="avoid-break">
  <td colspan="6" style="${totalStyle}text-align:right;text-transform:uppercase;letter-spacing:0.05em;">GRAND TOTAL</td>
  <td style="${totalNumStyle}">${fmtDec(grandQty)}</td>
  <td style="${totalStyle}"></td>
  <td style="${totalNumStyle}">${fmtDec(grandAmount)}</td>
  <td style="${totalStyle}"></td>
  <td style="${totalNumStyle}">${fmtDec(grandTaxAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandNetAmount)}</td>
  <td style="${totalNumStyle}">${fmtDec(grandTotalAmount)}</td>
  <td style="${totalStyle}"></td>
  <td style="${totalStyle}"></td>
</tr>`;

  return rows;
}
