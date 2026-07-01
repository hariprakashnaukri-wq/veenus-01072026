// print-project-info.service.ts

export interface ProjectRow {
  sno: number;
  projectName: string;
  workTypeName: string;
  projectAddress: string;
  cityName: string;
  projectStatus: string;
  startDate: string;
}

export interface CompanyProjects {
  companyName: string;
  projects: ProjectRow[];
}

/**
 * Print project information table (old-style print window)
 */
export function printProjectInfoTable(
  reportData: CompanyProjects[],
  selectedColumns: string[],
  title: string = 'Project Information Report'
): void {

  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  // Preset column widths (like your PDF service)
  const presetWidths: Record<string, number> = {
    sno: 5,
    companyName: 13,
    projectName: 19,
    workTypeName: 15,
    projectAddress: 25,
    cityName: 13,
    projectStatus: 10,
    startDate: 15
  };

  // Calculate normalized widths
  let totalWidth = 0;
  const widths: Record<string, number> = {};
  selectedColumns.forEach(col => {
    const w = presetWidths[col] ?? 10;
    widths[col] = w;
    totalWidth += w;
  });
  const normalizedWidths: Record<string, number> = {};
  selectedColumns.forEach(col => {
    normalizedWidths[col] = (widths[col] / totalWidth) * 100;
  });

  // === Friendly header labels mapping ===
  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    companyName: 'Company Name',
    projectName: 'Project Name',
    workTypeName: 'Work Type',
    projectAddress: 'Address',
    cityName: 'City',
    projectStatus: 'Status',
    startDate: 'Start Date'
  };

  // Generate table headers using friendly names
  const headers = selectedColumns
    .map(col => {
      const label = headerLabels[col] ?? col;
      return `<th style="
        padding:12px;
        background-color:#2563eb;
        color:white;
        border:1px solid #ddd;
        text-align:left;
        font-weight:bold;
        width:${normalizedWidths[col]}%;
      ">${label}</th>`;
    })
    .join('');


  // Generate table rows
  let rows = '';
  reportData.forEach(company => {
    // Company header row
    if (selectedColumns.includes('companyName')) {
      rows += `
<tr style="background-color:#f0f8ff; font-weight:bold;">
  <td colspan="${selectedColumns.length}" style="padding:8px; border:1px solid #ddd; text-align:left;">
    ${company.companyName}
  </td>
</tr>`;
    }

    company.projects.forEach(project => {
      rows += '<tr>';
      selectedColumns.forEach(col => {
        const value = col === 'companyName' ? '' : (project as any)[col] ?? '';
        rows += `<td style="padding:12px; border:1px solid #ddd; text-align:left; word-break:break-word;">
          ${value}
        </td>`;
      });
      rows += '</tr>';
    });
  });

  // Build full HTML
  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; }
    h1 { color: #333; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { font-size: 14px; }
    td { word-break: break-word; }
    @media print {
      body { padding: 0; }
      button { display: none; }
    }
    button {
      padding: 10px 20px;
      background-color: #2563eb;
      color: white;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <button onclick="window.print()">Print</button>
  <table>
    <thead>
      <tr>${headers}</tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>
`;

  // Open print window
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
