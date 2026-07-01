import { esc, fmt, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

interface StaffRow {
    sno?: number;
    employeeName: string;
    designation?: string;
    basicSalary?: number | string;
    dob?: string;
    doj?: string;
    address?: string;
    city?: string;
    contactNo?: string;
    panNo?: string;
    aadharNo?: string;
    bankName?: string;
    accNAme?: string;
    accNo?: string;
    branch?: string;
    ifsc?: string;
}

const columnAlign: Record<string, string> = {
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
    accNo: 'left',     // you had left – most systems show accNo centered, but kept your choice
    branch: 'left',
    ifsc: 'center',
};

const headerLabels: Record<string, string> = {
    sno: 'S.No',
    employeeName: 'Employee Name',
    designation: 'Designation',
    basicSalary: 'Basic Salary',
    dob: 'DOB',
    doj: 'DOJ',
    address: 'Address',
    city: 'City',
    contactNo: 'Contact No',
    panNo: 'PAN No.',
    aadharNo: 'Aadhaar No.',
    bankName: 'Bank Name',
    accNAme: 'A/c Name',
    accNo: 'A/c No.',
    branch: 'Branch',
    ifsc: 'IFSC',
};

export async function generateCompanyStaffInfoPDFReport(
    reportData: StaffRow[],
    selectedColumns: string[],
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 }
): Promise<void> {

    const columnWidths = calculateColumnWidths(selectedColumns);

    const colgroupHtml = selectedColumns
        .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
        .join('');

    // ── Column headers ── consistent with supplier & subcontractor style ───────────────
    const columnHeadersHtml = selectedColumns
        .map(col => {
            const align = columnAlign[col] === 'center' ? 'center'
                        : columnAlign[col] === 'right'  ? 'right'
                        : 'left';
            return `<th style="padding:4px 6px; word-break:break-word; overflow-wrap:break-word; white-space:normal; text-align:${align};"
                class="text-[9px] font-bold uppercase tracking-wider border border-blue-800 bg-blue-700 text-white">
                ${esc(headerLabels[col] ?? col)}
            </th>`;
        })
        .join('');

    const report: ReportDefinition = {
        title: 'Company Staff Information Report',
        subtitle: 'Master Report',
        filename: 'Company_Staff_Information_Report.pdf',
        reportFooterLabel: 'Company Staff Information Report',
        config,
        fromDate: '',
        toDate: '',
        showDateBadge: false,
        showFilterRow: false,
        colgroupHtml,
        columnHeadersHtml,
        tableBodyHtml: buildStaffTableBody(reportData, selectedColumns),
    };

    return generatePDF(report);
}

function buildStaffTableBody(
    reportData: StaffRow[],
    selectedColumns: string[]
): string {
    let rows = '';

    reportData.forEach((staff, index) => {
        rows += `<tr class="bg-white avoid-break">`;

        selectedColumns.forEach((col, colIndex) => {
            const alignClass = columnAlign[col] === 'center'
                ? 'text-center'
                : columnAlign[col] === 'right'
                    ? 'text-right'
                    : 'text-left';

            let value: string;

            switch (col) {
                case 'sno':
                    value = String(index + 1);
                    break;

                case 'basicSalary':
                    // If you store it as number, you might want to format with commas / ₹
                    const salary = staff.basicSalary;
                    value = salary != null ? String(salary) : '-';
                    // Optional: value = salary ? new Intl.NumberFormat('en-IN').format(Number(salary)) : '-';
                    break;

                case 'dob':
                case 'doj':
                    value = fmt(staff[col] ?? '');
                    break;

                default:
                    value = esc(String(staff[col as keyof StaffRow] ?? '-'));
            }

            // Consistent border logic (no left border on first column)
            const borderLeft = colIndex === 0 ? 'border-l-0' : 'border-l';

            rows += `
            <td class="${alignClass} px-2 py-[5px] font-normal! text-black text-xs! 
                 border-t ${borderLeft} border-slate-200 border-r-0 border-b-0"
                style="word-break:break-word; white-space:normal; vertical-align:top; overflow-wrap:break-word">
                ${value}
            </td>`;
        });

        rows += `</tr>`;
    });

    return rows;
}

function calculateColumnWidths(selectedColumns: string[]): Record<string, number> {
    const presetWidths: Record<string, number> = {
        sno: 5,
        employeeName: 13,
        designation: 10,
        basicSalary: 8,
        dob: 8,
        doj: 8,
        address: 14,
        city: 7,
        contactNo: 9,
        panNo: 9,
        aadharNo: 10,
        bankName: 9,
        accNAme: 9,
        accNo: 9,
        branch: 8,
        ifsc: 7,
    };

    const widths: Record<string, number> = {};
    let total = 0;

    selectedColumns.forEach(col => {
        const w = presetWidths[col] ?? 8;
        widths[col] = w;
        total += w;
    });

    const normalized: Record<string, number> = {};
    selectedColumns.forEach(col => {
        normalized[col] = (widths[col] / total) * 100;
    });

    return normalized;
}