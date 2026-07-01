const HEADER_LABELS: Record<string, string> = {
  sno:          'S.No',
  companyName:  'Company Name',
  projectName:  'Project Name',
  siteName:     'Site Name',
  supplierName: 'Supplier',
  poNo:         'PO No',
  poDate:       'PO Date',
  poAmount:     'PO Amount',
  inwardNo:     'Inward No',
  inwardDate:   'Inward Date',
  invoiceNo:    'Invoice No',
  invoiceDate:  'Invoice Date',
  swPaymentNo:  'Sw Entry No',
  billAmount:   'Bill Amount',
  diffAmount:   'Diff. Amount',
};

export function printPoVsBillTable(
  reportData: any[],
  selectedColumns: string[],
  title = 'Material PO vs Bill Report',
): void {
  if (!reportData.length || !selectedColumns.length) return;

  const colWidth = (100 / selectedColumns.length).toFixed(2);

  const headers = selectedColumns.map(col => `
    <th style="padding:6px 8px; background:#2563eb; color:#fff; border:1px solid #93c5fd;
               text-align:left; font-weight:bold; font-size:10px; width:${colWidth}%; white-space:nowrap;">
      ${HEADER_LABELS[col] ?? col}
    </th>`).join('');

  let rows = '';
  reportData.forEach((row, i) => {
    const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
    rows += `<tr style="background:${bg};">`;
    selectedColumns.forEach(col => {
      const val = row[col] ?? '-';
      rows += `<td style="padding:5px 8px; border:1px solid #e2e8f0; font-size:9px; word-break:break-word;">${val}</td>`;
    });
    rows += `</tr>`;
  });

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 16px; }
    h2 { color: #1e3a8a; margin-bottom: 12px; font-size: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; table-layout: fixed; }
    @media print { body { padding: 0; } button { display: none; } @page { size: A2 landscape; margin: 10mm; } }
    button { padding: 8px 18px; background: #2563eb; color: #fff; border: none; border-radius: 4px; cursor: pointer; margin-bottom: 12px; font-size: 13px; }
  </style>
</head>
<body>
  <h2>${title}</h2>
  <button onclick="window.print()">Print</button>
  <table>
    <thead><tr>${headers}</tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
}
