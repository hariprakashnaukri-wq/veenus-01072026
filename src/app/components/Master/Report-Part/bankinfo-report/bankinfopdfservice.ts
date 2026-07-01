import { esc, fmt, generatePDF, PdfConfig, ReportDefinition } from '../../../../services/form/report-pdf-generator';

interface BankRow {
    sno?: number;
    bankName: string;
    date: string;
    accNo?: string;
    address?: string;
    opBalAmt?: number;
    opBalType?: string;
}

const columnAlign: Record<string, string> = {
    sno: 'center',
    bankName: 'left',
    date: 'center',
    accNo: 'center',
    address: 'left',
    opBalAmt: 'right',
    opBalType: 'center',
};

const headerLabels: Record<string, string> = {
    sno: 'S.No',
    bankName: 'Bank Name',
    date: 'Date',
    accNo: 'Account No.',
    address: 'Address',
    opBalAmt: 'Op. Bal Amt',
    opBalType: 'Op. Bal Type',
};

export async function generateBankInfoPDFReport(
    reportData: BankRow[],
    selectedColumns: string[],
    config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 10 }
): Promise<void> {

    const columnWidths = calculateColumnWidths(selectedColumns);

    const colgroupHtml = selectedColumns
        .map(col => `<col style="width:${columnWidths[col].toFixed(1)}%"/>`)
        .join('');

    // ── Column headers ── consistent with supplier/subcontractor/staff style ───────────────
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
        title: 'Bank Information Report',
        subtitle: 'Master Report',
        filename: 'Bank_Information_Report.pdf',
        reportFooterLabel: 'Bank Information Report',
        config,
        fromDate: '',
        toDate: '',
        showDateBadge: false,
        showFilterRow: false,
        colgroupHtml,
        columnHeadersHtml,
        tableBodyHtml: buildBankTableBody(reportData, selectedColumns),
    };

    return generatePDF(report);
}

function buildBankTableBody(
    reportData: BankRow[],
    selectedColumns: string[]
): string {
    let rows = '';

    reportData.forEach((bank, index) => {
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

                case 'date':
                    value = fmt(bank.date ?? '');
                    break;

                case 'opBalAmt':
                    value = bank.opBalAmt != null ? String(bank.opBalAmt) : '0.00';
                    break;

                case 'opBalType':
                    value = esc(bank.opBalType ?? '-');
                    break;

                default:
                    value = esc(String(bank[col as keyof BankRow] ?? '-'));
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
        bankName: 18,
        date: 9,
        accNo: 13,
        address: 32,
        opBalAmt: 10,
        opBalType: 7,
    };

    const widths: Record<string, number> = {};
    let total = 0;

    selectedColumns.forEach(col => {
        const w = presetWidths[col] ?? 10;
        widths[col] = w;
        total += w;
    });

    const normalized: Record<string, number> = {};
    selectedColumns.forEach(col => {
        normalized[col] = (widths[col] / total) * 100;
    });

    return normalized;
}