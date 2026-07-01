import ExcelJS from 'exceljs';

interface SupplierRow {
    sno?: number;
    supplierName: string;
    date: string;
    contactPerson?: string;
    address?: string;
    city?: string;
    phoneNo?: string;
    email?: string;
    gstNo?: string;
    bankName?: string;
    accName?: string;
    accNo?: string;
    branchName?: string;
    ifsc?: string;
    openingBalAmt?: number;
    openingBalType?: string;
}

// Per-column alignment
const columnAlign: Record<string, 'left' | 'center' | 'right'> = {
    sno: 'center',
    supplierName: 'left',
    date: 'center',
    contactPerson: 'left',
    address: 'left',
    city: 'left',
    phoneNo: 'center',
    email: 'left',
    gstNo: 'center',
    bankName: 'left',
    accName: 'left',
    accNo: 'center',
    branchName: 'left',
    ifsc: 'center',
    openingBalance: 'right',
};

// Per-column widths (characters)
const columnWidths: Record<string, number> = {
    sno: 6,
    supplierName: 24,
    date: 14,
    contactPerson: 18,
    address: 36,
    city: 14,
    phoneNo: 16,
    email: 28,
    gstNo: 20,
    bankName: 20,
    accName: 20,
    accNo: 20,
    branchName: 16,
    ifsc: 16,
    openingBalance: 18,
};

export async function generateSupplierInfoExcelReport(
    reportData: any[],
    selectedColumns: string[],
    options?: { filename?: string }
): Promise<void> {

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Supplier Info', {
        properties: { defaultRowHeight: 18 },
    });

    // ── Title Row ──
    ws.addRow(['Supplier Info Report']);
    ws.mergeCells(1, 1, 1, selectedColumns.length);
    const titleRow = ws.getRow(1);
    titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
    titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
    titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFeff6ff' } };
    titleRow.height = 28;

    // ── Header Labels ──
    const headerLabels: Record<string, string> = {
        sno: 'S.No.',
        supplierName: 'Supplier Name',
        date: 'Date',
        contactPerson: 'Contact Person',
        address: 'Address',
        city: 'City',
        phoneNo: 'Phone',
        email: 'Email',
        gstNo: 'GST No.',
        bankName: 'Bank Name',
        accName: 'Account Name',
        accNo: 'Account No.',
        branchName: 'Branch Name',
        ifsc: 'IFSC',
        openingBalance: 'Opening Balance',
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
    reportData.forEach((supplier, index) => {
        const rowData = selectedColumns.map(col => {
            switch (col) {
                case 'sno':
                    return index + 1;
                case 'openingBalance':
                    return `${supplier.openingBalAmt ?? 0} ${supplier.openingBalType ?? ''}`.trim();
                // Flat fields — API returns these directly on the supplier object
                case 'bankName':
                case 'accName':
                case 'accNo':
                case 'branchName':
                case 'ifsc':
                    return supplier[col] ?? '-';
                default:
                    return supplier[col] ?? '-';
            }
        });

        const row = ws.addRow(rowData);
        const isEven = index % 2 === 0;

        // colIndex in eachCell is 1-based, so subtract 1 to index into selectedColumns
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

        // row.height = 18;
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
    a.download = options?.filename ?? 'Supplier_Info_Report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
}