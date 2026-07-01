import { esc, fmt, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

interface ProjectRow {
  sno?: number;               // we'll generate it
  projectName: string;
  workTypeName: string;
  projectAddress: string;
  cityName: string;
  projectStatus: string;
  startDate: string;
}

interface CompanyProjects {
  companyName: string;
  projects: ProjectRow[];
}

const columnAlign: Record<string, string> = {
  sno:            'center',
  companyName:    'left',
  projectName:    'left',
  workTypeName:   'left',
  projectAddress: 'left',
  cityName:       'left',
  projectStatus:  'left',
  startDate:      'center',
};

const headerLabels: Record<string, string> = {
  sno:            'S.No',
  companyName:    'Company Name',
  projectName:    'Project Name',
  workTypeName:   'Work Type',
  projectAddress: 'Address',
  cityName:       'City',
  projectStatus:  'Status',
  startDate:      'Start Date',
};

const presetWidths: Record<string, number> = {
  sno:            5,
  companyName:    14,
  projectName:    18,
  workTypeName:   12,
  projectAddress: 20,
  cityName:       10,
  projectStatus:  9,
  startDate:      8,
};

export async function generateProjectInfoPDFReport(
  reportData: CompanyProjects[],
  selectedColumns: string[],
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 10 }
): Promise<void> {

  const columnWidths = calculateColumnWidths(selectedColumns);

  const colgroupHtml = selectedColumns
    .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
    .join('');

  // ── Column headers ── same style as supplier report ───────────────────────────────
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
    title: 'Project Information Report',
    subtitle: 'Master Report',
    filename: 'Project_Information_Report.pdf',
    reportFooterLabel: 'Project Information Report',
    config,
    fromDate: '',
    toDate: '',
    showDateBadge: false,
    showFilterRow: false,
    colgroupHtml,
    columnHeadersHtml,
    tableBodyHtml: buildProjectTableBody(reportData, selectedColumns),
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

function buildProjectTableBody(
  reportData: CompanyProjects[],
  selectedColumns: string[]
): string {
  let rows = '';
  let globalSno = 1;
  const span = selectedColumns.length;

  reportData.forEach(company => {

    // ── Company group header ── consistent with supplier style feel ────────────────
    rows += `
    <tr class="avoid-break group-header" style="page-break-inside:avoid; page-break-before:auto;">
      <td colspan="${span}" class="bg-blue-50 text-black uppercase px-3 py-[7px]"
          style="font-size:11px; font-weight:500; letter-spacing:0.03em; border:none;">
        ${esc(company.companyName)}
      </td>
    </tr>`;

    company.projects.forEach(project => {
      rows += `<tr class="bg-white avoid-break">`;

      selectedColumns.forEach((col, colIndex) => {
        const alignClass = columnAlign[col] === 'center' ? 'text-center'
                         : columnAlign[col] === 'right'  ? 'text-right'
                         : 'text-left';

        let value: string;

        switch (col) {
          case 'sno':
            value = String(globalSno++);
            break;

          case 'companyName':
            value = '';   // empty under group header
            break;

          case 'startDate':
            value = fmt(project.startDate ?? '');
            break;

          default:
            value = esc(String((project as any)[col] ?? '-'));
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

  return rows;
}