const HEADER_LABELS: Record<string, string> = {
  projectName:     'Project Name',
  siteName:        'Site Name',
  mrnNo:           'MRN No',
  sno:             'S.No',
  material:        'Material',
  unit:            'Unit',
  reqQty:          'Req Qty',
  mrnDate:         'MRN Date',
  mrnTime:         'MRN Time',
  mrnPreparedBy:   'MRN Prepared By',
  verifyDate:      'Verified Date',
  verifyTime:      'Verified Time',
  verifyBy:        'Verified By',
  preAppovedDate:  'Pre-Approved Date',
  preApprovedTime: 'Pre-Approved Time',
  preApprovedBy:   'Pre-Approved By',
  approveDate:     'Approved Date',
  approvedTime:    'Approved Time',
  approvedBy:      'Approved By',
  appQty:          'App Qty',
  poDate:          'PO Date',
  poTime:          'PO Time',
  poNo:            'PO No',
  poQty:           'PO Qty',
  poBy:            'PO By',
  poVerifyDate:    'PO Verify Date',
  poVerifyTime:    'PO Verify Time',
  poVerifyBy:      'PO Verify By',
  poAppDate:       'PO App Date',
  poAppBy:         'PO App By',
  invoiceDate:     'Invoice Date',
  invoiceNo:       'Invoice No',
  inwardDate:      'Inward Date',
  inwardNo:        'Inward No',
  inwQty:          'Inw Qty',
  inwardBy:        'Inward By',
};

export function printMrnTrackerTable(
  reportData: any[],
  selectedColumns: string[],
  title = 'MRN Request Tracker Report',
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
