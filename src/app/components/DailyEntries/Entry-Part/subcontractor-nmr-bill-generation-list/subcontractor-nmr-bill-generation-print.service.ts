// newer one with wrong preview but corretctly generating PDF
import { environment } from '../../../../../environment/environment';

// ── Helpers ────────────────────────────────────────────────────────────────

const esc = (s: any): string =>
  String(s || '')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function fmt(n: number): string {
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function numberToWords(num: number): string {
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  if (num === 0) return 'Zero Only';

  function below1000(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + below1000(n % 100) : '');
  }

  const rounded = Math.round(num);
  if (rounded >= 10_000_000) return 'Amount Too Large';

  let r = '';
  if (rounded >= 100_000) {
    r += below1000(Math.floor(rounded / 100_000)) + ' Lakh ';
    r += below1000(Math.floor((rounded % 100_000) / 1_000)) + ' Thousand ';
    r += below1000(rounded % 1_000);
  } else if (rounded >= 1_000) {
    r += below1000(Math.floor(rounded / 1_000)) + ' Thousand ';
    r += below1000(rounded % 1_000);
  } else {
    r += below1000(rounded);
  }

  return r.trim() + ' Only';
}

// ── Types ──────────────────────────────────────────────────────────────────

interface NMRDetail {
  categoryId: number;
  categoryName: string;
  totalNos: number;
  totalOTAmount: number;
  nmrAmount: number;
}

interface AddLessItem {
  addLessId: number;
  addLessName: string;
  addLessType: '+' | '-';
  percentValue: number;
  amount: number;
}

interface AddLessItems {
  totalAddLessAmount: number;
  items: AddLessItem[];
}

interface NMRSite {
  siteId: number;
  siteName: string;
  details: NMRDetail[];
  addLessItems: AddLessItems;
}

interface NMRProject {
  projectId: number;
  projectName: string;
  projectOtNos: number;
  projectOTAmount: number;
  projectNMRAmount: number;
  sites: NMRSite[];
}

interface NMRBillResult {
  billNo: string;
  subContractorName: string;
  fromDate: string;
  toDate: string;
  netPayAmount: number;
  roundOff: number;
  foodAmount: number;
  creditRemarks: string;
  creditAmount: number;
  debitRemarks: string;
  debitAmount: number;
  advanceDeductionAmount: number;
  retentionPercentage?: number;
  retentionAmount?: number;
  sgstPercentage?: number;
  sgstAmount?: number;
  tdsPercentage?: number;
  tdsAmount?: number;
  createdByName: string;
  verifiedByName: string;
  approvedByName: string;
  nettotalNos: number;
  nettotalOTAmount: number;
  nettotalNMRAmount: number;
  projects: NMRProject[];
}

interface NMRBillResponse {
  success: boolean;
  result: NMRBillResult;
}

// ── API Fetch ──────────────────────────────────────────────────────────────
async function fetchNMRBill(nmrBillId: number): Promise<NMRBillResult> {
  const url = `${environment.apiBaseUrl}/api/SubContractorNMRBill/NMRPrint?nmrBillId=${nmrBillId}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`API error: ${response.status} ${response.statusText}`);
  const data: NMRBillResponse = await response.json();
  console.log('API Response:', data);
  if (!data.success || !data.result) throw new Error('Invalid API response');
  return data.result;
}

// ── Main Print Function ────────────────────────────────────────────────────
export async function printSubContractorNMR(nmrBillId: number): Promise<void> {
  try {
    const result = await fetchNMRBill(nmrBillId);

    const B = '1px solid #cbd5e1';
    const base = `font-size:10px; padding:5px 8px; vertical-align:middle; background:#fff;`;
    const S = {
      cell: `${base} text-align:left;`,
      num: `${base} text-align:right;  font-variant-numeric:tabular-nums;`,
      ctr: `${base} text-align:center; font-variant-numeric:tabular-nums;`,
    };

    let tableBodyHtml = '';

    for (const project of result.projects || []) {
      const projectRowspan = project.sites.reduce(
        (acc, s) => acc + Math.max(s.details.length, 1),
        0,
      );
      let projectCellEmitted = false;

      for (const site of project.sites || []) {
        const siteRowspan = Math.max(site.details.length, 1);
        const details = site.details.length > 0 ? site.details : [null];
        let siteCellEmitted = false;

        for (const detail of details) {
          const projectTd = !projectCellEmitted
            ? `<td rowspan="${projectRowspan}" style="${S.cell}; font-weight:700; border:1px solid #cbd5e1;">${esc(project.projectName || '')}</td>`
            : '';
          const siteTd = !siteCellEmitted
            ? `<td rowspan="${siteRowspan}" style="${S.cell}; font-weight:600; border:1px solid #cbd5e1;">${esc(site.siteName || '')}</td>`
            : '';

          tableBodyHtml += `
            <tr>
              ${projectTd}${siteTd}
              <td style="border:1px solid #cbd5e1; ${S.cell}">${detail ? esc(detail.categoryName || '') : '-'}</td>
              <td style="border:1px solid #cbd5e1; ${S.ctr}">${detail ? detail.totalNos.toFixed(2) : '0.00'}</td>
              <td style="border:1px solid #cbd5e1; ${S.num}">${detail ? fmt(detail.totalOTAmount) : '0.00'}</td>
              <td style="border:1px solid #cbd5e1; ${S.num}">${detail ? fmt(detail.nmrAmount) : '0.00'}</td>
            </tr>`;

          projectCellEmitted = true;
          siteCellEmitted = true;
        }
      }

      tableBodyHtml += `
          <tr>
            <td colspan="3" style="border:1px solid #cbd5e1; ${S.cell}; font-weight:700; border-top:1px solid #cbd5e1;">Project wise Total :</td>
            <td style="border:1px solid #cbd5e1; ${S.ctr}; font-weight:700; border-top:1px solid #cbd5e1;">${(project.projectOtNos ?? 0).toFixed(2)}</td>
            <td style="border:1px solid #cbd5e1; ${S.num}; font-weight:700; border-top:1px solid #cbd5e1;">${fmt(project.projectOTAmount)}</td>
            <td style="border:1px solid #cbd5e1; ${S.num}; font-weight:700; border-top:1px solid #cbd5e1;">${fmt(project.projectNMRAmount)}</td>
          </tr>`;
    }

    // Net Total
    tableBodyHtml += `
      <tr>
        <td colspan="3" style="border:1px solid #cbd5e1; ${S.cell}; font-weight:800; border-top:1px solid #cbd5e1;">Net Total :</td>
        <td style="border:1px solid #cbd5e1; ${S.ctr}; font-weight:700; border-top:1px solid #cbd5e1;">${(result.nettotalNos ?? 0).toFixed(2)}</td>
        <td style="border:1px solid #cbd5e1; ${S.num}; font-weight:700; border-top:1px solid #cbd5e1;">${fmt(result.nettotalOTAmount)}</td>
        <td style="border:1px solid #cbd5e1; ${S.num}; font-weight:700; border-top:1px solid #cbd5e1;">${fmt(result.nettotalNMRAmount)}</td>
      </tr>`;

    const cols = [
      { label: 'Project Name', align: 'left', w: 18 },
      { label: 'Site Name', align: 'left', w: 14 },
      { label: 'Category Name', align: 'left', w: 16 },
      { label: 'Total Nos', align: 'right', w: 12 },
      { label: 'Total OT Amt', align: 'right', w: 20 },
      { label: 'NMR Amt', align: 'right', w: 20 },
    ];

    const totalW = cols.reduce((s, c) => s + c.w, 0);
    const colgroupHtml = cols
      .map((c) => `<col style="width:${((c.w / totalW) * 100).toFixed(1)}%;"/>`)
      .join('');

    const columnHeadersHtml = cols
      .map(
        (c) => `
        <th style="padding:5px 8px; white-space:nowrap; border:1px solid #cbd5e1; text-align:${c.align};
                   font-size:9px; font-weight:700; letter-spacing:0.05em;
                   background:#1d4ed8; color:#fff;">
          ${c.label}
        </th>`,
      )
      .join('');

    const amtRow = (label: string, amount: number, sign = '', color = '#1e293b', pct = '') =>
      `<tr>
      <td style="padding:2px 6px; font-size:10px; color:#374151; text-align:left; white-space:nowrap; border:none;">
        ${label}${pct ? `&nbsp;<span style="color:#6b7280;">${pct}</span>` : ''}
      </td>
      <td style="padding:2px 2px; font-size:10px; text-align:center; color:${color}; width:16px; border:none;">${sign}</td>
      <td style="padding:2px 6px; font-size:10px; text-align:right; font-variant-numeric:tabular-nums;
                 color:${color}; font-weight:500; white-space:nowrap; border:none;">${fmt(amount)}</td>
    </tr>`;

    let amtRowsHtml = amtRow('Total Amt :', result.nettotalNMRAmount);

    if (result.foodAmount) {
      amtRowsHtml += amtRow('Food Deduction :', result.foodAmount, '−', '#dc2626');
    }

    if (result.debitAmount) {
      const lbl =
        result.debitRemarks && result.debitRemarks !== '-'
          ? `Debit Amount (${result.debitRemarks}) :`
          : 'Debit Amount :';
      amtRowsHtml += amtRow(lbl, result.debitAmount, '−', '#dc2626');
    }

    if (result.creditAmount) {
      const lbl =
        result.creditRemarks && result.creditRemarks !== '-'
          ? `Credit Amount (${result.creditRemarks}) :`
          : 'Credit Amount :';
      amtRowsHtml += amtRow(lbl, result.creditAmount, '+', '#16a34a');
    }

    if (result.advanceDeductionAmount) {
      amtRowsHtml += amtRow('Advance Deduction :', result.advanceDeductionAmount, '−', '#dc2626');
    }

    for (const project of result.projects || []) {
      for (const site of project.sites || []) {
        for (const item of site.addLessItems?.items || []) {
          const isAdd = item.addLessType === '+';
          const sign = isAdd ? '+' : '−';
          const color = isAdd ? '#16a34a' : '#dc2626';
          const pct = item.percentValue != null ? `${item.percentValue} %` : '';
          amtRowsHtml += amtRow(`${esc(item.addLessName)} :`, item.amount, sign, color, pct);
        }
      }
    }

    const roundOffHtml = result.roundOff
      ? amtRow(
          'Round Off :',
          Math.abs(result.roundOff),
          result.roundOff >= 0 ? '+' : '−',
          '#6b7280',
        )
      : '';

    const summaryHtml = `
    <div style="margin-top:10px;">
      <table style="width:100%; border-collapse:collapse; border:none;">
        <colgroup>
          <col style="width:50%;"/>
          <col style="width:40%;"/>
        </colgroup>

        <tr>
          <td style="padding:6px 8px; font-size:10px; font-weight:600; color:#374151;
                     vertical-align:top; border:none;">
            Remarks :
          </td>
          <td style="padding:4px 0; vertical-align:top; border:none;">
            <table style="width:100%; border-collapse:collapse; border:none;">
              ${amtRowsHtml}
            </table>
          </td>
        </tr>

        <tr>
          <td style="padding:6px 8px; font-size:10px; vertical-align:middle; border:none;
                     border-top:1px solid #f1f5f9;">
            <span style="font-weight:600; color:#374151;">Amount in Words :<br/></span>
            &nbsp;
            <span style="font-style:italic; color:#1e293b;">${esc(numberToWords(result.netPayAmount))}</span>
          </td>
          <td style="padding:4px 0; vertical-align:middle; border:none; border-top:1px solid #f1f5f9;">
            <table style="width:100%; border-collapse:collapse; border:none;">
              ${roundOffHtml}
              <tr style="background:#dcfce7;">
                <td style="font-size:11px; font-weight:700; color:#166534;
                           text-align:left; padding:5px 6px; white-space:nowrap; border:none;">
                  Net Pay Amount
                </td>
                <td style="font-size:11px; color:#166534; text-align:center; width:16px; padding:5px 2px; border:none;">:</td>
                <td style="font-size:12px; font-weight:600; color:#166534; text-align:right;
                           font-variant-numeric:tabular-nums; padding:5px 6px; white-space:nowrap; border:none;">
                  ${fmt(result.netPayAmount)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>`;

    const signatureFooterHtml = `
    <div style="margin-top:28px;">
      <div style="display:flex; justify-content:space-between; padding-top:14px;">

        <div style="flex:1; text-align:center; padding:0 10px;">
          <div style="font-size:10px; color:#6b7280;">
            ${esc(result.createdByName || '')}
          </div>
          <hr style="height:1px; background:#cbd5e1; border:none; width:80%; margin:8px auto;" />
          <div style="font-size:11px; font-weight:600; color:#374151;">
            Prepared By
          </div>
        </div>

        <div style="flex:1; text-align:center; padding:0 10px;">
          <div style="font-size:10px; color:#6b7280;">
            ${esc(result.verifiedByName || '')}
          </div>
          <hr style="height:1px; background:#cbd5e1; border:none; width:80%; margin:8px auto;" />
          <div style="font-size:11px; font-weight:600; color:#374151;">
            Verified By
          </div>
        </div>

        <div style="flex:1; text-align:center; padding:0 10px;">
          <div style="font-size:10px; color:#6b7280;">
            ${esc(result.approvedByName || '')}
          </div>
          <hr style="height:1px; background:#cbd5e1; border:none; width:80%; margin:8px auto;" />
          <div style="font-size:11px; font-weight:600; color:#374151;">
            Approved By
          </div>
        </div>
      </div>
    </div>`;

    const filtersHtml = [
      { label: 'SubContractor Name', value: result.subContractorName || '' },
      { label: 'Entry No', value: result.billNo || '' },
      { label: 'From Date', value: result.fromDate || '' },
      { label: 'To Date', value: result.toDate || '' },
    ]
      .map(
        (f) => `
      <td style="padding:4px 8px; font-size:10px; white-space:nowrap;">
        <span style="color:#64748b; font-weight:600;">${f.label}:</span><br/>
        <span style="color:#1e293b; font-weight:600;">${esc(f.value)}</span>
      </td>`,
      )
      .join('');

    const genDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>SubContractor NMR - ${esc(result.billNo || '')}</title>
  <style>
    @page { size: portrait; margin: 8mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; }
    body { background: #fff; padding: 4px; color: #1e293b; font-size: 10px; }
    table { border-collapse: collapse; width: 100%; }
    @media print {
      body { padding: 0; }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    }
  </style>
</head>

<body style="
  min-height:100vh;
  display:flex;
  flex-direction:column;
">
  <!-- Report Header -->
  <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e40af; padding-bottom:5px; margin-bottom:6px;">
    <div>
      <div style="font-size:16px; font-weight:700; color:#1e3a8a;">
        SubContractor NMR Weekly Payment
      </div>
      <div style="font-size:11px; color:#64748b; margin-top:2px;">
        ${esc(result.billNo || '')}
      </div>
    </div>

    <div style="text-align:right;">
      <strong style="font-size:11px;">
        ${esc(result.fromDate || '')} — ${esc(result.toDate || '')}
      </strong>
      <br/>
      <span style="color:#64748b; font-size:9px;">
        Generated: ${genDate}
      </span>
    </div>
  </div>

  <!-- Filter Row -->
  <div style="border:1px solid #e2e8f0;">
    <table style="width:100%; border-collapse:collapse;">
      <tr style="background:#f8fafc;">
        ${filtersHtml}
      </tr>
    </table>
  </div>

<!-- Main Table -->
  <table style="border:1px solid #cbd5e1;">
    <colgroup>
      ${colgroupHtml}
    </colgroup>

    <thead>
      <tr>
        ${columnHeadersHtml}
      </tr>
    </thead>

    <tbody>
      ${tableBodyHtml}
    </tbody>
  </table>

  ${summaryHtml}

  <!-- Summary + Signatures Always at Bottom -->
  <div style="margin-top:auto;">
    ${signatureFooterHtml}
  </div>

</body>
</html>`;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Popup blocked! Please allow popups to generate the report.');
      return;
    }

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        printWindow.onafterprint = () => printWindow.close();
        setTimeout(() => printWindow.close(), 2000);
      }, 800);
    };
  } catch (error) {
    console.error('Print error:', error);
    alert('Failed to generate print preview. Please try again.');
  }
}
