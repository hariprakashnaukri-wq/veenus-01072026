export interface SubcontractorRow {
  sno: number;
  subContractorName: string;
  contactNo: string;
  address: string;
  city: string;
  panNo: string;
  typeOfWork: string;
  bankName: string;
  accName: string;
  accNo: string;
  branchName: string;
  ifsc: string;
}

export function printSubcontractorInfoTable(
  reportData: SubcontractorRow[],
  selectedColumns: string[],
  title: string = 'Subcontractor Information Report'
): void {

  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  // Preset column widths
  const presetWidths: Record<string, number> = {
    sno: 4,
    subContractorName: 16,
    contactNo: 10,
    address: 18,
    city: 8,
    panNo: 10,
    typeOfWork: 14,
    bankName: 10,
    accName: 10,
    accNo: 10,
    branchName: 10,
    ifsc: 10,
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

  // Friendly header labels
  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    subContractorName: 'Subcontractor Name',
    contactNo: 'Contact No',
    address: 'Address',
    city: 'City',
    panNo: 'PAN No',
    typeOfWork: 'Type of Work',
    bankName: 'Bank Name',
    accName: 'Acc Name',
    accNo: 'Acc No',
    branchName: 'Branch',
    ifsc: 'IFSC',
  };

  // Generate table headers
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

  // Generate table rows
  let rows = '';
  reportData.forEach((subcontractor, index) => {
    const bg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
    rows += `<tr style="background-color:${bg};">`;
    selectedColumns.forEach(col => {
      let value: string;

      if (col === 'sno') {
        value = String(index + 1);
      } else if (col === 'typeOfWork') {
        value = String((subcontractor as any).workTypeName ?? (subcontractor as any).typeOfWork ?? '-') || '-';
      } else {
        value = String((subcontractor as any)[col] ?? '-') || '-';
      }

      const isCenter = ['sno', 'contactNo', 'panNo', 'ifsc', 'accNo'].includes(col);

      rows += `<td style="
        padding:10px 12px;
        border:1px solid #ddd;
        text-align:${isCenter ? 'center' : 'left'};
        word-break:break-word;
        font-size:13px;
      ">${value}</td>`;
    });
    rows += '</tr>';
  });

  // Build full HTML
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

  // Open print window
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
