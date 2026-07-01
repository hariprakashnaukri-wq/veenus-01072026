import { esc, fmt, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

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

const columnAlign: Record<string, string> = {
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

const headerLabels: Record<string, string> = {
    sno: 'S.No',
    supplierName: 'Supplier Name',
    date: 'Date',
    contactPerson: 'Contact Person',
    address: 'Address',
    city: 'City',
    phoneNo: 'Phone',
    email: 'Email',
    gstNo: 'GST No.',
    bankName: 'Bank Name',
    accName: 'A/c Name',
    accNo: 'A/c No.',
    branchName: 'Branch',
    ifsc: 'IFSC',
    openingBalance: 'Opening Balance'
};

export async function generateSupplierInfoPDFReport(
    reportData: SupplierRow[],
    selectedColumns: string[],
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 10 }
): Promise<void> {

    const columnWidths = calculateColumnWidths(selectedColumns);

    const colgroupHtml = selectedColumns
        .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
        .join('');

    // ── Column headers ── same style as project report ───────────────────────────────
    const columnHeadersHtml = selectedColumns
        .map(col => {
            const align = columnAlign[col] === 'center' ? 'center'
                : columnAlign[col] === 'right' ? 'right'
                    : 'left';
            return `<th style="padding:4px 6px; word-break:break-word; overflow-wrap:break-word; white-space:normal; text-align:${align};"
            class="text-[9px] font-bold uppercase tracking-wider border border-blue-800 bg-blue-700 text-white">
            ${esc(headerLabels[col] ?? col)}
        </th>`;
        })
        .join('');

    const report: ReportDefinition = {
        title: 'Supplier Information Report',
        subtitle: 'Master Report',
        filename: 'Supplier_Information_Report.pdf',
        reportFooterLabel: 'Supplier Information Report',
        config,
        fromDate: '',
        toDate: '',
        showDateBadge: false,
        showFilterRow: false,
        colgroupHtml,
        columnHeadersHtml,
        tableBodyHtml: buildSupplierTableBody(reportData, selectedColumns),
    };

    return generatePDF(report);
}

function buildSupplierTableBody(
    reportData: SupplierRow[],
    selectedColumns: string[]
): string {
    let rows = '';

    reportData.forEach((supplier, index) => {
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

                case 'openingBalance':
                    const amt = supplier.openingBalAmt ?? 0;
                    const type = (supplier.openingBalType ?? '').trim();
                    value = amt === 0 ? '-' : `${amt} ${type}`.trim();
                    break;

                case 'date':
                    value = fmt(supplier.date ?? '');
                    break;

                default:
                    value = esc(String(supplier[col as keyof SupplierRow] ?? '-'));
            }

            // Same border logic as project report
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
        supplierName: 12,
        date: 7,
        contactPerson: 9,
        address: 14,
        city: 6,
        phoneNo: 8,
        email: 10,
        gstNo: 9,
        bankName: 8,
        accName: 8,
        accNo: 8,
        branchName: 9,
        ifsc: 7,
        openingBalance: 10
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