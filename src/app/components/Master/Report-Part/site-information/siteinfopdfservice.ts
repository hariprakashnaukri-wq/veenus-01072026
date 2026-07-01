import { esc, fmt, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

interface SiteRow {
  sno?: number;
  siteName: string;
  projectName: string;
  typeOfWork: string;
  siteAddress: string;
  cityName: string;
  siteStatus: string;
  startDate: string;
}

const columnAlign: Record<string, string> = {
  sno:         'center',
  siteName:    'left',
  projectName: 'left',
  typeOfWork:  'left',
  siteAddress: 'left',
  cityName:    'left',
  siteStatus:  'left',
  startDate:   'center',
};

const headerLabels: Record<string, string> = {
  sno:         'S.No',
  siteName:    'Site Name',
  projectName: 'Project Name',
  typeOfWork:  'Type of Work',
  siteAddress: 'Address',
  cityName:    'City',
  siteStatus:  'Status',
  startDate:   'Start Date',
};

const presetWidths: Record<string, number> = {
  sno:         5,
  siteName:    14,
  projectName: 18,
  typeOfWork:  12,
  siteAddress: 20,
  cityName:    10,
  siteStatus:  9,
  startDate:   8,
};

export async function generateSiteInfoPDFReport(
  reportData: SiteRow[],
  selectedColumns: string[],
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 10 }
): Promise<void> {

  const columnWidths = calculateColumnWidths(selectedColumns);

  const colgroupHtml = selectedColumns
    .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
    .join('');

  // ── Column headers ── matching supplier & project report style ───────────────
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
    title:       'Site Information Report',
    subtitle:    'Master Report',
    filename:    'Site_Information_Report.pdf',
    reportFooterLabel: 'Site Information Report',
    config,
    fromDate:    '',
    toDate:      '',
    showDateBadge: false,
    showGeneratedDate: true,
    showFilterRow: false,
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildSiteTableBody(reportData, selectedColumns),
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

function buildSiteTableBody(
  reportData: SiteRow[],
  selectedColumns: string[]
): string {
  let rows = '';

  reportData.forEach((site, index) => {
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

        case 'startDate':
          value = fmt(site.startDate ?? '');
          break;

        default:
          value = esc(String(site[col as keyof SiteRow] ?? '-'));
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