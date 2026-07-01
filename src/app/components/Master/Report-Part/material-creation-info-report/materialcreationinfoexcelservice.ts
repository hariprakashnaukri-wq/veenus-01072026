import ExcelJS from 'exceljs';

const TOTAL_COLS = 5; // Main Head | Sub Head | M.Id | Material Name | Scale

export async function generateMaterialCreationInfoExcelReport(
    reportData: any[],
    selectedColumns: string[],
    options?: { filename?: string }
): Promise<void> {

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Material Info', {
        properties: { defaultRowHeight: 18 },
    });

    // ── Column widths ──
    ws.getColumn(1).width = 22;  // Main Head
    ws.getColumn(2).width = 24;  // Sub Head
    ws.getColumn(3).width = 10;  // M.Id
    ws.getColumn(4).width = 45;  // Material Name
    ws.getColumn(5).width = 14;  // Scale

    // ── Title Row ──
    ws.addRow(['Material Creation Info Report']);
    ws.mergeCells(1, 1, 1, TOTAL_COLS);
    const titleRow = ws.getRow(1);
    titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
    titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
    titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFeff6ff' } };
    titleRow.height = 28;

    // ── Header Row ──
    const headerRow = ws.addRow(['Main Head', 'Sub Head', 'M.Id', 'Material Name', 'Scale']);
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

    const borderThin = {
        top:    { style: 'thin' as const, color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin' as const, color: { argb: 'FFE2E8F0' } },
        left:   { style: 'thin' as const, color: { argb: 'FFE2E8F0' } },
        right:  { style: 'thin' as const, color: { argb: 'FFE2E8F0' } },
    };

    // ── Data Rows ──
    reportData.forEach(head => {

        // Main Head row — merge all 5 cols
        if (selectedColumns.includes('mainHead')) {
            const r = ws.addRow([head.materialHeadName, '', '', '', '']);
            ws.mergeCells(r.number, 1, r.number, TOTAL_COLS);
            r.getCell(1).font = { bold: true, size: 10, color: { argb: 'FF111827' } };
            r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
            r.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
            r.getCell(1).border = borderThin;
            r.height = 20;
        }

        (head.materialSubHead || []).forEach((sub: any) => {

            // Sub Head row — col1 empty, merge cols 2-5
            if (selectedColumns.includes('subHead')) {
                const r = ws.addRow(['', sub.materialSubName, '', '', '']);
                ws.mergeCells(r.number, 2, r.number, TOTAL_COLS);
                r.getCell(1).border = borderThin;
                r.getCell(2).font = { bold: true, size: 10, color: { argb: 'FF111827' } };
                r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                r.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };
                r.getCell(2).border = borderThin;
                r.height = 18;
            }

            (sub.materials || []).forEach((mat: any, index: number) => {
                const isEven = index % 2 === 0;
                const bg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

                const r = ws.addRow(['', '', mat.materialId ?? '', mat.materialName ?? '', mat.scaleName ?? '']);

                r.eachCell((cell, colIdx) => {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
                    cell.border = borderThin;
                    cell.font = { size: 10 };
                    cell.alignment = {
                        horizontal: colIdx === 3 ? 'center' : 'left',
                        vertical: 'top',
                        wrapText: true,
                    };
                });
            });

        });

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
    a.download = options?.filename ?? 'Material_Creation_Info_Report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
}
