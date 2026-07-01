// print-material-head-info.service.ts

export interface MaterialHeadRow {
  sno: number;
  materialHeadName: string;
}

export interface MaterialHeadReport {
  result: MaterialHeadRow[];
}

export function printMaterialHeadInfoTable(
  reportData: MaterialHeadRow[],
  selectedColumns: string[],
  options: {
    titleForPdf?: string;
    fontSize?: number;
    pageSize?: 'a4' | 'letter' | 'legal';
    orientation?: 'portrait' | 'landscape';
  } = {}
): void {
  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  const fontSize = options.fontSize ?? 12;
  const title = options.titleForPdf ?? 'Material Head Information Report';

  // Preset widths (you can adjust)
  const presetWidths: Record<string, number> = {
    sno: 5,
    materialHeadName: 30,
  };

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

  // Friendly column labels
  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    materialHeadName: 'Material Head Name',
  };

  const headers = selectedColumns
    .map(col => `<th style="
      padding:8px;
      background-color:#2563eb;
      color:white;
      border:1px solid #ddd;
      text-align:left;
      font-weight:bold;
      width:${normalizedWidths[col]}%;
      font-size:${fontSize}px;
    ">${headerLabels[col] ?? col}</th>`)
    .join('');

  const rows = reportData
    .map(row => {
      return '<tr>' + selectedColumns.map(col => {
        const value = (row as any)[col] ?? '';
        return `<td style="padding:8px; border:1px solid #ddd; text-align:left; word-break:break-word; font-size:${fontSize}px;">
          ${value}
        </td>`;
      }).join('') + '</tr>';
    }).join('');

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; }
    h1 { color: #333; margin-bottom: 20px; font-size:${fontSize + 2}px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { font-size:${fontSize}px; }
    td { font-size:${fontSize}px; word-break: break-word; }
    @media print {
      body { padding: 0; }
      button { display: none; }
    }
    button {
      padding: 8px 16px;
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

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}