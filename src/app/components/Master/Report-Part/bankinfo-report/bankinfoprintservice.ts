export interface BankRow {
  sno: number;
  bankName: string;
  date: string;
  accNo: string;
  address: string;
  opBalAmt: number;
  opBalType: string;
}

export function printBankInfoTable(
  reportData: BankRow[],
  selectedColumns: string[],
  title: string = 'Bank Information Report'
): void {

  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  const presetWidths: Record<string, number> = {
    sno: 4,
    bankName: 18,
    date: 10,
    accNo: 14,
    address: 30,
    openingBalance: 12,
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

  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    bankName: 'Bank Name',
    date: 'Date',
    accNo: 'Account No',
    address: 'Address',
    openingBalance: 'Opening Balance',
  };

  const headers = selectedColumns
    .map(col => {
      const label = headerLabels[col] ?? col;
      return `<th style="
        padding:10px 12px;
        background-color:#2563eb;
        color:white;
        border:1px solid #ddd;
        text-align:left;
        font-weight:bold;
        width:${normalizedWidths[col]}%;
        font-size:13px;
      ">${label}</th>`;
    })
    .join('');

  let rows = '';
  reportData.forEach((bank, index) => {
    const bg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
    rows += `<tr style="background-color:${bg};">`;
    selectedColumns.forEach(col => {
      let value: string;

      if (col === 'sno') {
        value = String(index + 1);
      } else if (col === 'openingBalance') {
        value = `${bank.opBalAmt ?? 0} <span style="color:#6b7280;font-size:11px;">${bank.opBalType ?? ''}</span>`;
      } else {
        value = String((bank as any)[col] ?? '-') || '-';
      }

      const isRight = col === 'openingBalance';
      const isCenter = ['sno', 'date', 'accNo'].includes(col);

      rows += `<td style="
        padding:10px 12px;
        border:1px solid #ddd;
        text-align:${isRight ? 'right' : isCenter ? 'center' : 'left'};
        word-break:break-word;
        font-size:13px;
      ">${value}</td>`;
    });
    rows += '</tr>';
  });

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; }
    h1 { color: #333; margin-bottom: 20px; font-size: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { font-size: 13px; }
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

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
