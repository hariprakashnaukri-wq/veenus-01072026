export function printCompanyStaffInfoTable(
  reportData: any[],
  selectedColumns: string[],
  title: string = 'Company Staff Info Report'
): void {

  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  const presetWidths: Record<string, number> = {
    sno: 4,
    employeeName: 12,
    designation: 9,
    basicSalary: 7,
    dob: 7,
    doj: 7,
    address: 13,
    city: 7,
    contactNo: 9,
    panNo: 8,
    aadharNo: 8,
    bankName: 8,
    accNAme: 8,
    accNo: 8,
    branch: 7,
    ifsc: 7,
  };

  let totalWidth = 0;
  const widths: Record<string, number> = {};
  selectedColumns.forEach(col => {
    const w = presetWidths[col] ?? 8;
    widths[col] = w;
    totalWidth += w;
  });
  const normalizedWidths: Record<string, number> = {};
  selectedColumns.forEach(col => {
    normalizedWidths[col] = (widths[col] / totalWidth) * 100;
  });

  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    employeeName: 'Employee Name',
    designation: 'Designation',
    basicSalary: 'Basic Salary',
    dob: 'DOB',
    doj: 'DOJ',
    address: 'Address',
    city: 'City',
    contactNo: 'Contact No',
    panNo: 'Pan No',
    aadharNo: 'Aadhar No',
    bankName: 'Bank Name',
    accNAme: 'Acc Name',
    accNo: 'Acc No',
    branch: 'Branch',
    ifsc: 'IFSC',
  };

  const centerCols = ['sno', 'dob', 'doj', 'contactNo', 'panNo', 'aadharNo', 'ifsc'];
  const rightCols = ['basicSalary'];

  const headers = selectedColumns
    .map(col => {
      const label = headerLabels[col] ?? col;
      const align = rightCols.includes(col) ? 'right' : centerCols.includes(col) ? 'center' : 'left';
      return `<th style="
        padding:10px 12px;
        background-color:#2563eb;
        color:white;
        border:1px solid #ddd;
        text-align:${align};
        font-weight:bold;
        width:${normalizedWidths[col]}%;
        font-size:13px;
      ">${label}</th>`;
    })
    .join('');

  let rows = '';
  reportData.forEach((staff, index) => {
    const bg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
    rows += `<tr style="background-color:${bg};">`;
    selectedColumns.forEach(col => {
      let value: string;
      if (col === 'sno') {
        value = String(index + 1);
      } else {
        value = String(staff[col] ?? '-') || '-';
      }
      const align = rightCols.includes(col) ? 'right' : centerCols.includes(col) ? 'center' : 'left';
      rows += `<td style="
        padding:10px 12px;
        border:1px solid #ddd;
        text-align:${align};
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
