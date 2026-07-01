import {
  generatePDF,
  ReportDefinition,
  PdfConfig,
  esc,
} from '../../../../services/form/report-pdf-generator';
import { ApprovalConfig } from '../../../../services/pages/mrn/approvalFlow.service';

export function printMaterialIndent(
  printData: any,
  approvalConfig: ApprovalConfig,
): Promise<void> {
  const result = Array.isArray(printData.result) ? printData.result[0] : printData.result;
  if (!result) return Promise.resolve();

  const middleLabel = approvalConfig.isVerification ? 'Verified By' : 'Approved By';

  // ── Table body ────────────────────────────────────────────────────────────
  let tableBodyHtml = '';
  let sno = 1;

  for (const head of result.materialHeadName || []) {
    tableBodyHtml += `
      <tr class="avoid-break group-header" style="page-break-inside:avoid;">
        <td colspan="5" class="bg-blue-50 text-black uppercase px-3 py-[7px]"
            style="font-size:11px; font-weight:500; letter-spacing:0.03em; border:none; border-top:1px solid #e2e8f0;">
          ${esc(head.materialHeadName || '')}
        </td>
      </tr>`;

    for (const mat of head.materials || []) {
      tableBodyHtml += `
        <tr class="bg-white avoid-break">
          <td class="text-center px-2 py-[5px] font-normal! text-black text-xs! border-t border-l-0 border-slate-200 border-r-0 border-b-0">
            ${sno++}
          </td>
          <td class="text-left px-2 py-[5px] font-normal! text-black text-xs! border-t border-l border-slate-200 border-r-0 border-b-0" style="word-break:break-word; overflow-wrap:break-word;">
            ${esc(mat.materialName || '')}
          </td>
          <td class="text-center px-2 py-[5px] font-normal! text-black text-xs! border-t border-l border-slate-200 border-r-0 border-b-0">
            ${esc(mat.scaleName || '')}
          </td>
          <td class="text-right px-2 py-[5px] font-normal! text-black text-xs! tabular-nums border-t border-l border-slate-200 border-r-0 border-b-0">
            ${(+(mat.qty || 0)).toFixed(3)}
          </td>
          <td class="text-center px-2 py-[5px] font-normal! text-black text-xs! border-t border-l border-slate-200 border-r-0 border-b-0" style="word-break:break-word; overflow-wrap:break-word;">
            ${esc(mat.remarks || '-')}
          </td>
        </tr>`;
    }
  }

  // ── Column widths ─────────────────────────────────────────────────────────
  const cols: { key: string; label: string; align: string; w: number }[] = [
    { key: 'sno', label: 'S.No', align: 'center', w: 8 },
    { key: 'materialName', label: 'Material Name', align: 'left', w: 38 },
    { key: 'unit', label: 'Unit', align: 'center', w: 12 },
    { key: 'qty', label: 'Qty', align: 'right', w: 12 },
    { key: 'remarks', label: 'Remarks', align: 'left', w: 30 },
  ];

  const totalW = cols.reduce((s, c) => s + c.w, 0);
  const colgroupHtml = cols
    .map(c => `<col style="width:${((c.w / totalW) * 100).toFixed(1)}%;"/>`)
    .join('');

  const columnHeadersHtml = cols
    .map(c => `
      <th style="padding:4px 6px; white-space:nowrap; text-align:${c.align};"
          class="text-[9px] font-bold tracking-wider border border-blue-800 bg-blue-700 text-white">
        ${c.label}
      </th>`)
    .join('');

  // ── Signature footer ──────────────────────────────────────────────────────
  // const signatureFooterHtml = `
  //   <div style="margin-top:28px;">
  //     <div style="text-align:right; font-size:11px; margin-bottom:36px;">
  //       <span style="color:#c0392b; font-weight:600;">FOR : </span>
  //       <span style="font-weight:700; color:#1e293b;">${esc(result.companyName || '')}</span>
  //     </div>
  //     <div style="display:flex; justify-content:space-between; border-top:1px solid #e2e8f0; padding-top:10px;">
  //       <div style="flex:1; text-align:center;">
  //         <div style="font-size:11px; font-weight:600; color:#374151;">Prepared By</div>
  //         <div style="font-size:10px; color:#6b7280; margin-top:6px;">${esc(result.preparedBy || '')}</div>
  //       </div>
  //       <div style="flex:1; text-align:center;">
  //         <div style="font-size:11px; font-weight:600; color:#374151;">${esc(middleLabel)}</div>
  //         <div style="font-size:10px; color:#6b7280; margin-top:6px;">${esc(result.approvedBy || '')}</div>
  //       </div>
  //       <div style="flex:1; text-align:center;">
  //         <div style="font-size:11px; font-weight:600; color:#374151;">Authorized Signature</div>
  //       </div>
  //     </div>
  //   </div>`;

  // ── Signature footer ──────────────────────────────────────────────────────
const signatureFooterHtml = `
  <div style="margin-top:40px; border-top:1px solid #e2e8f0; padding-top:14px;">
    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
      <div style="width:50%; max-width:50%; overflow-wrap:break-word; word-break:break-word;">
        <div style="font-size:10px; color:#6b7280; font-style:italic; margin-bottom:4px;">Remarks</div>
        <div style="font-size:11px; color:#1e293b; font-weight:500; white-space:normal;">${esc(result.ReqRemarks || result.remarks || '-')}</div>
      </div>
      <div style="width:50%; text-align:right;">
        <div style="font-size:10px; color:#6b7280; font-style:italic; margin-bottom:4px;">Prepared By</div>
         <div style="font-size:11px; color:#1e293b; font-weight:500; white-space:normal;">${esc(result.preparedBy || '')}</div>
      </div>
    </div>
  </div>`;

  const config: PdfConfig = { orientation: 'portrait', pageSize: 'a4', fontSize: 10 };

  const report: ReportDefinition = {
    title: 'Material Indent',
    subtitle: result.reqOrdNo || '',
    showDateBadge: false,
    showGeneratedDate: true,
    showFilterRow: true,
    filters: [
      { label: 'Project', value: result.projectName || '' },
      { label: 'Indent No', value: result.reqOrdNo || '' },
      { label: 'MRN Date', value: result.MRNDate || '' },
      { label: 'Due Date', value: result.DueDate || '' },
    ],
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml,
    signatureFooterHtml,
    config,
    filename: `Material_Indent_${(result.reqOrdNo || 'report').replace(/\//g, '-')}.pdf`,
    reportFooterLabel: 'Material Indent',
  };

  return generatePDF(report);
}
