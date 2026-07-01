import ExcelJS from 'exceljs';

const columnAlign: Record<string, 'left' | 'center' | 'right'> = {
    sno: 'center',
    employeeName: 'left',
    designation: 'left',
    basicSalary: 'right',
    dob: 'center',
    doj: 'center',
    address: 'left',
    city: 'left',
    contactNo: 'center',
    panNo: 'center',
    aadharNo: 'center',
    bankName: 'left',
    accNAme: 'left',
    accNo: 'left',
    branch: 'left',
    ifsc: 'center',
};

const columnWidths: Record<string, number> = {
    sno: 6,
    employeeName: 24,
    designation: 18,
    basicSalary: 14,
    dob: 14,
    doj: 14,
    address: 30,
    city: 14,
    contactNo: 18,
    panNo: 16,
    aadharNo: 16,
    bankName: 20,
    accNAme: 20,
    accNo: 20,
    branch: 16,
    ifsc: 16,
};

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

export async function generateCompanyStaffInfoExcelReport(
    reportData: any[],
    selectedColumns: string[],
    options?: { filename?: string }
): Promise<void> {

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Company Staff Info', {
        properties: { defaultRowHeight: 18 },
    });

    // ── Title Row ──
    ws.addRow(['Company Staff Info Report']);
    ws.mergeCells(1, 1, 1, selectedColumns.length);
    const titleRow = ws.getRow(1);
    titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
    titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
    titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFeff6ff' } };
    titleRow.height = 28;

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
    reportData.forEach((staff, index) => {
        const rowData = selectedColumns.map(col => {
            if (col === 'sno') return index + 1;
            return staff[col] ?? '-';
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
    a.download = options?.filename ?? 'Company_Staff_Info_Report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
}
