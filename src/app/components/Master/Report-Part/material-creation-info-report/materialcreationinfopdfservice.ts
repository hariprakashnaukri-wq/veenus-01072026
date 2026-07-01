import { esc, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

interface Material {
  materialId: string;
  materialName: string;
  scaleName: string;
  // ... other possible fields
}

interface SubHead {
  materialSubName: string;
  materials: Material[];
}

interface MainHead {
  materialHeadName: string;
  materialSubHead: SubHead[];
}

const columnAlign: Record<string, string> = {
  mainHead:     'left',
  subHead:      'left',
  materialId:   'center',
  materialName: 'left',
  scaleName:    'left',
};

const headerLabels: Record<string, string> = {
  mainHead:     'Main Head',
  subHead:      'Sub Head',
  materialId:   'M.Id',
  materialName: 'Material Name',
  scaleName:    'Scale',
};

const presetWidths: Record<string, number> = {
  mainHead:     14,
  subHead:      16,
  materialId:    8,
  materialName: 42,   // reduced a bit to give breathing room
  scaleName:    10,
};

export async function generateMaterialCreationInfoPDFReport(
  reportData: MainHead[],
  selectedColumns: string[],
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 10 }
): Promise<void> {

  // Determine visible columns (excluding group columns if not selected)
  const showMainHead  = selectedColumns.includes('mainHead');
  const showSubHead   = selectedColumns.includes('subHead');
  const dataColumns   = selectedColumns.filter(c => !['mainHead', 'subHead'].includes(c));

  const displayColumns = [
    ...(showMainHead  ? ['mainHead']  : ['_emptyMain']),
    ...(showSubHead   ? ['subHead']   : ['_emptySub']),
    ...dataColumns
  ];

  const columnWidths = calculateColumnWidths(displayColumns);

  const colgroupHtml = displayColumns
    .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
    .join('');

  // ── Column headers ───────────────────────────────────────────────────────────
  const columnHeadersHtml = displayColumns
    .map(col => {
      const align = columnAlign[col] === 'center' ? 'center'
                  : columnAlign[col] === 'right'  ? 'right'
                  : 'left';

      const label = headerLabels[col] ?? '';

      return `<th style="padding:4px 6px; word-break:break-word; overflow-wrap:break-word; white-space:normal; text-align:${align};"
                  class="text-[9px] font-bold uppercase tracking-wider border border-blue-800 bg-blue-700 text-white">
        ${esc(label)}
      </th>`;
    })
    .join('');

  const report: ReportDefinition = {
    title:             'Material Creation Info Report',
    subtitle:          'Master Material Report',
    filename:          'Material_Creation_Info_Report.pdf',
    reportFooterLabel: 'Material Creation Info Report',
    config,
    fromDate:          '',
    toDate:            '',
    showDateBadge:     false,
    showFilterRow:     false,
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml:     buildMaterialTableBody(reportData, selectedColumns, dataColumns),
  };

  return generatePDF(report);
}

function calculateColumnWidths(cols: string[]): Record<string, number> {
  const widths: Record<string, number> = {};
  let total = 0;

  cols.forEach(col => {
    const w = presetWidths[col] ?? 10;
    widths[col] = w;
    total += w;
  });

  const normalized: Record<string, number> = {};
  cols.forEach(col => {
    normalized[col] = (widths[col] / total) * 100;
  });

  return normalized;
}

function buildMaterialTableBody(
  reportData: MainHead[],
  selectedColumns: string[],
  dataColumns: string[]
): string {
  let rows = '';
  const showMainHead = selectedColumns.includes('mainHead');
  const showSubHead  = selectedColumns.includes('subHead');
  const totalCols    = (showMainHead ? 1 : 0) + (showSubHead ? 1 : 0) + dataColumns.length;

  reportData.forEach(head => {

    // ── Main Head group header ────────────────────────────────────────────────
    if (showMainHead) {
rows += `
<tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
  <td colspan="${totalCols}" 
      style="font-size:11px; font-weight:600; letter-spacing:0.03em; border:none; background:#dbeafe; color:#000; padding:6px 12px;">
    ${esc(head.materialHeadName || '-')}
  </td>
</tr>`;
    }

    (head.materialSubHead || []).forEach(sub => {

if (showSubHead) {
  const subColspan = showMainHead ? totalCols - 1 : totalCols;
  rows += `
  <tr class="avoid-break group-header" style="page-break-inside:avoid;">
${showMainHead ? `<td style="border:none; background:#eff6ff;"></td>` : ''}
<td colspan="${subColspan}" class="px-4 py-[6px]"
    style="font-size:10.5px; font-weight:500; letter-spacing:0.02em; border:none; border-left:1px solid #e2e8f0; background:#eff6ff; color:#000;">
  ${esc(sub.materialSubName || '-')}
</td>
  </tr>`;
}

      // ── Material rows ────────────────────────────────────────────────────────
      (sub.materials || []).forEach(mat => {
        rows += `<tr class="bg-white avoid-break">`;

        selectedColumns.forEach((col, colIndex) => {
          if (col === 'mainHead' || col === 'subHead') {
            // Empty cells under group columns
            const borderLeft = colIndex === 0 ? 'border-l-0' : 'border-l';
            rows += `
            <td class="px-2 py-[5px] border-t ${borderLeft} border-slate-200 border-r-0 border-b-0"
                style="word-break:break-word; white-space:normal; vertical-align:top;">
            </td>`;
            return;
          }

          // Data columns
          const alignClass = columnAlign[col] === 'center' ? 'text-center'
                           : columnAlign[col] === 'right'  ? 'text-right'
                           : 'text-left';

          let value = '-';
          switch (col) {
            case 'materialId':   value = esc(String(mat.materialId   ?? '')); break;
            case 'materialName': value = esc(String(mat.materialName ?? '')); break;
            case 'scaleName':    value = esc(String(mat.scaleName    ?? '')); break;
          }

          const borderLeft = colIndex === 0 ? 'border-l-0' : 'border-l';

          rows += `
          <td class="${alignClass} px-2 py-[5px] font-normal! text-black text-xs! 
               border-t ${borderLeft} border-slate-200 border-r-0 border-b-0"
              style="word-break:break-word; white-space:normal; vertical-align:top; overflow-wrap:break-word">
            ${value}
          </td>`;
        });

        rows += `</tr>`;
      });
    });
  });

  return rows;
}