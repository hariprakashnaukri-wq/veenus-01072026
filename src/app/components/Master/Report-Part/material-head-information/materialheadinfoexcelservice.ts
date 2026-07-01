// materialheadinfoexcelservice.ts
import ExcelJS from 'exceljs';

export interface MaterialHead {
  sno: number;
  materialHeadName: string;
}

export async function generateMaterialHeadExcelData(
  reportData: MaterialHead[],
  selectedColumns: string[]
): Promise<void> {

  const workbook = new ExcelJS.Workbook();

  const ws = workbook.addWorksheet('Material Heads', {
    properties: { defaultColWidth: 20, defaultRowHeight: 18 },
  });

  // ── Friendly Header Labels Mapping ──
  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    materialHeadName: 'Material Head Name'
  };

  // ── Header Row ───────────────────────
  const headerRow = ws.addRow(selectedColumns.map(col => headerLabels[col] ?? col));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      bottom: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      left: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      right: { style: 'thin', color: { argb: 'FF1D4ED8' } }
    };
  });
  headerRow.height = 22;

  // ── Data Rows ────────────────────────
  reportData.forEach(rowDataObj => {
    const rowData = selectedColumns.map(col => (rowDataObj as any)[col] ?? '');
    const row = ws.addRow(rowData);

    row.eachCell((cell, colIndex) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFe2e8f0' } },
        bottom: { style: 'thin', color: { argb: 'FFe2e8f0' } },
        left: { style: 'thin', color: { argb: 'FFe2e8f0' } },
        right: { style: 'thin', color: { argb: 'FFe2e8f0' } }
      };
      cell.font = { size: 10 };

      // Alignment: right for S.No, left for others
      if (selectedColumns[colIndex - 1] === 'sno') cell.alignment = { horizontal: 'right' };
      else cell.alignment = { horizontal: 'left' };
    });
  });

  // ── Auto Width ───────────────────────
  ws.columns.forEach((col, i) => {
    col.width = selectedColumns[i]?.length * 2 + 10; // basic width estimate
  });

  ws.views = [{ state: 'frozen', ySplit: 2 }];

  // ── Export ───────────────────────────
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Material_Head_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}