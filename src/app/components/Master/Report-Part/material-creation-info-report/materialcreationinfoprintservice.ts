export function printMaterialCreationInfoTable(
  reportData: any[],
  selectedColumns: string[],
  title: string = 'Material Creation Info Report'
): void {

  if (!reportData.length || !selectedColumns.length) {
    console.warn('No data or columns selected for printing');
    return;
  }

  const dataColumns = selectedColumns.filter(c => c !== 'mainHead' && c !== 'subHead');
  const totalCols = 2 + dataColumns.length; // mainHead col + subHead col + data cols

  const thStyle = `
    padding: 8px 10px;
    background-color: #2563eb;
    color: white;
    border: 1px solid #ddd;
    font-weight: bold;
    font-size: 13px;
  `;

  const headerLabels: Record<string, string> = {
    mainHead: 'Main Head',
    subHead: 'Sub Head',
    materialId: 'M.Id',
    materialName: 'Material Name',
    scaleName: 'Scale',
  };

  const colWidths: Record<string, string> = {
    mainHead: '16%',
    subHead: '18%',
    materialId: '8%',
    materialName: '',
    scaleName: '10%',
  };

  // Build header columns: always show 5 columns
  const headerCols = ['mainHead', 'subHead', ...dataColumns];
  const headers = headerCols
    .map(col => {
      const w = colWidths[col] ? `width:${colWidths[col]};` : '';
      return `<th style="${thStyle}${w}text-align:${col === 'materialId' ? 'center' : 'left'};">${headerLabels[col] ?? ''}</th>`;
    })
    .join('');

  const tdBase = `padding: 8px 10px; border: 1px solid #ddd; font-size: 13px; word-break: break-word;`;

  let rows = '';

  reportData.forEach(head => {

    // Main Head row - full row
    if (selectedColumns.includes('mainHead')) {
      rows += `<tr>
  <td colspan="${totalCols}" style="${tdBase}font-weight:bold;background-color:#ffffff;color:#111827;text-align:left;">
    ${head.materialHeadName}
  </td>
</tr>`;
    }

    (head.materialSubHead || []).forEach((sub: any) => {

      // Sub Head row: 1 empty + colspan rest
      if (selectedColumns.includes('subHead')) {
        rows += `<tr>
  <td style="${tdBase}background-color:#ffffff;"></td>
  <td colspan="${totalCols - 1}" style="${tdBase}font-weight:600;background-color:#ffffff;color:#111827;text-align:left;">
    ${sub.materialSubName}
  </td>
</tr>`;
      }

      (sub.materials || []).forEach((mat: any, index: number) => {
        const bg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
        rows += `<tr style="background-color:${bg};">`;
        rows += `<td style="${tdBase}"></td>`; // empty Main Head cell
        rows += `<td style="${tdBase}"></td>`; // empty Sub Head cell

        dataColumns.forEach(col => {
          let value: string;
          const align = col === 'materialId' ? 'center' : 'left';
          switch (col) {
            case 'materialId':   value = String(mat.materialId ?? '-'); break;
            case 'materialName': value = String(mat.materialName ?? '-'); break;
            case 'scaleName':    value = String(mat.scaleName ?? '-'); break;
            default:             value = '-';
          }
          rows += `<td style="${tdBase}text-align:${align};">${value}</td>`;
        });

        rows += '</tr>';
      });

    });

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
