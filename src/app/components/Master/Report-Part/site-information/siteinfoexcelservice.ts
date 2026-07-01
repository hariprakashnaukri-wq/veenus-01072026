import ExcelJS from 'exceljs';

interface SiteRow {
    sno?: number;
    projectName: string;
    typeOfWork: string;
    siteAddress: string;
    cityName: string;
    siteStatus: string;
    startDate: string;
}

// Per-column alignment
const columnAlign: Record<string, 'left' | 'center' | 'right'> = {
    sno: 'center',
    projectName: 'left',
    typeOfWork: 'left',
    siteAddress: 'left',
    cityName: 'left',
    siteStatus: 'center',
    startDate: 'center',
};

// Per-column widths (characters)
const columnWidths: Record<string, number> = {
    sno: 6,
    projectName: 28,
    typeOfWork: 20,
    siteAddress: 36,
    cityName: 16,
    siteStatus: 14,
    startDate: 14,
};

export async function generateSiteInfoExcelReport(
    reportData: any[],
    selectedColumns: string[],
    options?: { filename?: string }
): Promise<void> {

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Site Info', {
        properties: { defaultRowHeight: 18 },
    });

    // ── Title Row ──
    ws.addRow(['Site Info Report']);
    ws.mergeCells(1, 1, 1, selectedColumns.length);
    const titleRow = ws.getRow(1);
    titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
    titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
    titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFeff6ff' } };
    titleRow.height = 28;

    // ── Header Labels ──
    const headerLabels: Record<string, string> = {
        sno: 'S.No.',
        projectName: 'Project Name',
        typeOfWork: 'Type of Work',
        siteAddress: 'Address',
        cityName: 'City',
        siteStatus: 'Status',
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
    reportData.forEach((site, index) => {
        const rowData = selectedColumns.map(col => {
            switch (col) {
                case 'sno':
                    return index + 1;
                default:
                    return site[col] ?? '-';
            }
        });

        const row = ws.addRow(rowData);
        const isEven = index % 2 === 0;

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
    });

    // ── Column Widths ──
    ws.columns.forEach((col, i) => {
        const key = selectedColumns[i];
        col.width = columnWidths[key] ?? 18;
    });

    // ── Freeze header rows ──
    ws.views = [{ state: 'frozen', ySplit: 2 }];

    // ── Export ──
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = options?.filename ?? 'Site_Info_Report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
}
