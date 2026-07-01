// print-site-info.service.ts

export interface SiteRow {
  sno?: number; // optional, can auto-number
  projectName: string;
  typeOfWork: string;
  siteAddress: string;
  cityName: string;
  siteStatus: string;
  startDate: string;
  siteName?: string;
}

/**
 * Print site information table (flat array)
 */
export function printSiteInfoTable(
  reportData: SiteRow[],
  selectedColumns: string[],
  title: string = 'Site Information Report'
): void {

  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  // Preset column widths
  const presetWidths: Record<string, number> = {
    sno: 5,
    projectName: 20,
    typeOfWork: 18,
    siteAddress: 25,
    cityName: 15,
    siteStatus: 12,
    startDate: 15,
    siteName: 18
  };

  // Normalize widths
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

  // Friendly header labels
  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    projectName: 'Project Name',
    typeOfWork: 'Type of Work',
    siteAddress: 'Address',
    cityName: 'City',
    siteStatus: 'Status',
    startDate: 'Start Date',
    siteName: 'Site Name'
  };

  // Build table headers
  const headers = selectedColumns
    .map(col => `<th style="
      padding:12px; 
      background-color:#2563eb; 
      color:white; 
      border:1px solid #ddd; 
      text-align:left; 
      font-weight:bold;
      width:${normalizedWidths[col]}%;
    ">${headerLabels[col] ?? col}</th>`)
    .join('');

  // Build table rows
  let rows = '';
  reportData.forEach((site, index) => {
    rows += '<tr>';
    selectedColumns.forEach(col => {
      let value = '';
      if (col === 'sno') value = (index + 1).toString(); // auto-number
      else value = (site as any)[col] ?? '';
      rows += `<td style="padding:12px; border:1px solid #ddd; text-align:left; word-break:break-word;">
        ${value}
      </td>`;
    });
    rows += '</tr>';
  });

  // Full HTML content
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