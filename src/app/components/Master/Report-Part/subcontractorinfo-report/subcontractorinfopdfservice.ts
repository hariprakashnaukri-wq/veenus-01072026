import { esc, fmt, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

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

const columnAlign: Record<string, string> = {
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

const headerLabels: Record<string, string> = {
    sno: 'S.No',
    subContractorName: 'Subcontractor Name',
    contactNo: 'Contact No',
    address: 'Address',
    city: 'City',
    panNo: 'PAN No.',
    typeOfWork: 'Type of Work',
    bankName: 'Bank Name',
    accName: 'A/c Name',
    accNo: 'A/c No.',
    branchName: 'Branch',
    ifsc: 'IFSC',
};

export async function generateSubcontractorInfoPDFReport(
    reportData: SubcontractorRow[],
    selectedColumns: string[],
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 10 }
): Promise<void> {

    const columnWidths = calculateColumnWidths(selectedColumns);

    const colgroupHtml = selectedColumns
        .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
        .join('');

    // ── Column headers ── same style as supplier report ───────────────────────────────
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
        title: 'Subcontractor Information Report',
        subtitle: 'Master Report',
        filename: 'Subcontractor_Information_Report.pdf',
        reportFooterLabel: 'Subcontractor Information Report',
        config,
        fromDate: '',
        toDate: '',
        showDateBadge: false,
        showFilterRow: false,
        colgroupHtml,
        columnHeadersHtml,
        tableBodyHtml: buildSubcontractorTableBody(reportData, selectedColumns),
    };

    return generatePDF(report);
}

function buildSubcontractorTableBody(
    reportData: SubcontractorRow[],
    selectedColumns: string[]
): string {
    let rows = '';

    reportData.forEach((sub, index) => {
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
                case 'typeOfWork':
                    value = esc(String((sub as any).workTypeName ?? sub.typeOfWork ?? '-'));
                    break;
                default:
                    value = esc(String(sub[col as keyof SubcontractorRow] ?? '-'));
            }

            // Same border logic as supplier report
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
        subContractorName: 14,
        contactNo: 9,
        address: 16,
        city: 7,
        panNo: 9,
        typeOfWork: 11,
        bankName: 9,
        accName: 9,
        accNo: 9,
        branchName: 8,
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