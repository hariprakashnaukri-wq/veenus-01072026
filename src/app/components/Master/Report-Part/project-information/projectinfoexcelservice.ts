import ExcelJS from 'exceljs';

interface ProjectRow {
  sno: number;
  projectName: string;
  workTypeName: string;
  projectAddress: string;
  cityName: string;
  projectStatus: string;
  startDate: string;
}

interface CompanyProjects {
  companyName: string;
  projects: ProjectRow[];
}

const columnAlign: Record<string, 'left' | 'center' | 'right'> = {
  sno: 'center',
  companyName: 'left',
  projectName: 'left',
  workTypeName: 'left',
  projectAddress: 'left',
  cityName: 'left',
  projectStatus: 'center',
  startDate: 'center',
};

const columnWidths: Record<string, number> = {
  sno: 6,
  companyName: 24,
  projectName: 28,
  workTypeName: 20,
  projectAddress: 36,
  cityName: 16,
  projectStatus: 14,
  startDate: 14,
};

export async function generateProjectInfoExcelData(
  reportData: CompanyProjects[],
  selectedColumns: string[]
): Promise<void> {

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Project Info', {
    properties: { defaultRowHeight: 18 },
  });

  // ── Title Row ──
  ws.addRow(['Project Information Report']);
  ws.mergeCells(1, 1, 1, selectedColumns.length);
  const titleRow = ws.getRow(1);
  titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
  titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
  titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFeff6ff' } };
  titleRow.height = 28;

  // ── Header Labels ──
  const headerLabels: Record<string, string> = {
    sno: 'S.No.',
    companyName: 'Company Name',
    projectName: 'Project Name',
    workTypeName: 'Work Type Name',
    projectAddress: 'Address',
    cityName: 'City',
    projectStatus: 'Status',
    startDate: 'Start Date',
  };

  // ── Header Row ──
  const headerRow = ws.addRow(selectedColumns.map(col => headerLabels[col] ?? col));
  headerRow.eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FF1D4ED8' } },
      bottom: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      left:   { style: 'thin', color: { argb: 'FF1D4ED8' } },
      right:  { style: 'thin', color: { argb: 'FF1D4ED8' } },
    };
  });
  headerRow.height = 22;

  // ── Data Rows ──
  let globalIndex = 0;

  reportData.forEach(company => {
    company.projects.forEach(project => {
      const rowData = selectedColumns.map(col => {
        if (col === 'companyName') return company.companyName;
        if (col === 'sno') return globalIndex + 1;
        return (project as any)[col] ?? '-';
      });

      const row = ws.addRow(rowData);
      const isEven = globalIndex % 2 === 0;

      row.eachCell((cell, colIndex) => {
        const col = selectedColumns[colIndex - 1];
        const align = columnAlign[col] ?? 'left';

        cell.font = { size: 10 };
        cell.alignment = { horizontal: align, vertical: 'top', wrapText: true };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF8FAFC' },
        };
        cell.border = {
          top:    { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left:   { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right:  { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
      });

      // No row.height — let Excel auto-fit based on wrapText
      globalIndex++;
    });
  });

  // ── Column Widths ──
  ws.columns.forEach((col, i) => {
    const key = selectedColumns[i];
    col.width = columnWidths[key] ?? 18;
  });

  // ── Freeze title + header rows ──
  ws.views = [{ state: 'frozen', ySplit: 2 }];

  // ── Export ──
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Project_Info_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}