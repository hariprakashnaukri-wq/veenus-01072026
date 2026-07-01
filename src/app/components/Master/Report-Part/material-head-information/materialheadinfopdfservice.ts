import { esc, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

interface MaterialHead {
  sno?: number;               // we'll generate it
  materialHeadName: string;
}

const columnAlign: Record<string, string> = {
  sno:              'center',
  materialHeadName: 'left',
};

const headerLabels: Record<string, string> = {
  sno:              'S.No',
  materialHeadName: 'Material Head Name',
};

const presetWidths: Record<string, number> = {
  sno:              6,          // slightly reduced since only 2 columns
  materialHeadName: 94,         // takes almost full width
};

export async function generatematerialheadPDFReport(
  reportData: MaterialHead[],
  selectedColumns: string[],
  config: PdfConfig = { orientation: 'portrait', pageSize: 'a4', fontSize: 10 }
): Promise<void> {

  const columnWidths = calculateColumnWidths(selectedColumns);

  const colgroupHtml = selectedColumns
    .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
    .join('');

  // ── Column headers ── same style as supplier / project / site reports ────────
  const columnHeadersHtml = selectedColumns
    .map(col => {
      const align = columnAlign[col] === 'center' ? 'center'
                  : columnAlign[col] === 'right'  ? 'right'
                  : 'left';

      return `<th style="padding:4px 6px; word-break:break-word; overflow-wrap:break-word; white-space:normal; text-align:${align};"
                  class="text-[9px] font-bold uppercase tracking-wider border border-blue-800 bg-blue-700 text-white">
        ${esc(headerLabels[col] ?? col)}
      </th>`;
    })
    .join('');

  const report: ReportDefinition = {
    title:             'Material Head Information Report',
    subtitle:          'Master Inventory Report',
    filename:          'Material_Head_Information_Report.pdf',
    reportFooterLabel: 'Material Head Information Report',
    config,
    fromDate:          '',
    toDate:            '',
    showDateBadge:     false,
    showFilterRow:     false,
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml:     buildMaterialHeadTableBody(reportData, selectedColumns),
  };

  return generatePDF(report);
}

function calculateColumnWidths(selectedColumns: string[]): Record<string, number> {
  const widths: Record<string, number> = {};
  let total = 0;

  selectedColumns.forEach(col => {
    const w = presetWidths[col] ?? 10;
    widths[col] = w;
    total += w;
  });

  const normalized: Record<string, number> = {};
  selectedColumns.forEach(col => {
    normalized[col] = (widths[col] / total) * 100;
  });

  return normalized;
}

function buildMaterialHeadTableBody(
  reportData: MaterialHead[],
  selectedColumns: string[]
): string {
  let rows = '';

  reportData.forEach((item, index) => {
    rows += `<tr class="bg-white avoid-break">`;

    selectedColumns.forEach((col, colIndex) => {
      const alignClass = columnAlign[col] === 'center' ? 'text-center'
                       : columnAlign[col] === 'right'  ? 'text-right'
                       : 'text-left';

      let value: string;

      switch (col) {
        case 'sno':
          value = String(index + 1);
          break;

        default:
          value = esc(String((item as any)[col] ?? '-'));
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

  return rows;
}