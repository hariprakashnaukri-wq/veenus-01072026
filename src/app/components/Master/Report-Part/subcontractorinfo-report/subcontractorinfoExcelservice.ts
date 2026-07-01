import ExcelJS from 'exceljs';

interface SubcontractorRow {
    sno?: number;
    subContractorName: string;
    contactNo?: string;
    address?: string;
    city?: string;
    panNo?: string;
    typeOfWork?: string;
    bankName?: string;
    accName?: string;
    accNo?: string;
    branchName?: string;
    ifsc?: string;
}

// Per-column alignment
const columnAlign: Record<string, 'left' | 'center' | 'right'> = {
    sno: 'center',
    subContractorName: 'left',
    contactNo: 'center',
    address: 'left',
    city: 'left',
    panNo: 'center',
    typeOfWork: 'left',
    bankName: 'left',
    accName: 'left',
    accNo: 'center',
    branchName: 'left',
    ifsc: 'center',
};

// Per-column widths (characters)
const columnWidths: Record<string, number> = {
    sno: 6,
    subContractorName: 28,
    contactNo: 16,
    address: 36,
    city: 14,
    panNo: 16,
    typeOfWork: 22,
    bankName: 20,
    accName: 20,
    accNo: 20,
    branchName: 16,
    ifsc: 16,
};

export async function generateSubcontractorInfoExcelReport(
    reportData: any[],
    selectedColumns: string[],
    options?: { filename?: string }
): Promise<void> {

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Subcontractor Info', {
        properties: { defaultRowHeight: 18 },
    });

    // ── Title Row ──
    ws.addRow(['Subcontractor Info Report']);
    ws.mergeCells(1, 1, 1, selectedColumns.length);
    const titleRow = ws.getRow(1);
    titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
    titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
    titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFeff6ff' } };
    titleRow.height = 28;

    // ── Header Labels ──
    const headerLabels: Record<string, string> = {
        sno: 'S.No.',
        subContractorName: 'Subcontractor Name',
        contactNo: 'Contact No',
        address: 'Address',
        city: 'City',
        panNo: 'PAN No',
        typeOfWork: 'Type of Work',
        bankName: 'Bank Name',
        accName: 'Account Name',
        accNo: 'Account No.',
        branchName: 'Branch Name',
        ifsc: 'IFSC',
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
    reportData.forEach((subcontractor, index) => {
        const rowData = selectedColumns.map(col => {
            switch (col) {
                case 'sno':
                    return index + 1;
                case 'typeOfWork':
                    return subcontractor.workTypeName ?? subcontractor.typeOfWork ?? '-';
                default:
                    return subcontractor[col] ?? '-';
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
    a.download = options?.filename ?? 'Subcontractor_Info_Report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
}
