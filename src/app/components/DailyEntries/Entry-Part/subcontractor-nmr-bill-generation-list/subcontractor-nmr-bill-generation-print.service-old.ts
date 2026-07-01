// updated grouping: Project and Site as full-width spanning header rows
import { environment } from '../../../../../environment/environment';
import {
  generatePDF,
  ReportDefinition,
  PdfConfig,
  esc,
} from '../../../../services/form/report-pdf-generator';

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

// ── Helpers ────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function numberToWords(num: number): string {
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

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
  const result = await fetchNMRBill(nmrBillId);

  const base = `font-size:10px; padding:5px 8px; vertical-align:middle; background:#fff;`;
  const S = {
    cell: `${base} text-align:left;`,
    num:  `${base} text-align:right;  font-variant-numeric:tabular-nums;`,
    ctr:  `${base} text-align:center; font-variant-numeric:tabular-nums;`,
  };

  // Total number of data columns in the table
  const TOTAL_COLS = 4; // S.No | Category Name | Total Nos | Total OT Amt | NMR Amt

  let tableBodyHtml = '';

  for (const project of result.projects || []) {
    // ── Full-width PROJECT header row ──────────────────────────────────
    tableBodyHtml += `
      <tr>
        <td colspan="6"
            style="${S.cell}; font-weight:700; background:#eff6ff;  color:#334155;
                   border-bottom:1px solid #bfdbfe; padding:6px 10px; font-size:10px;">
          PROJECT : ${esc(project.projectName || '')}
        </td>
      </tr>`;

    for (const site of project.sites || []) {
      // ── Full-width SITE header row ───────────────────────────────────
      tableBodyHtml += `
        <tr>
          <td colspan="6"
              style="${S.cell}; font-weight:600; background:#f8fafc; color:#334155;
                     border-bottom:1px solid #e2e8f0; padding:5px 10px; font-size:10px;
                     ">
            SITE : ${esc(site.siteName || '')}
          </td>
        </tr>`;

      const details = site.details.length > 0 ? site.details : [null];
      for (const detail of details) {
        tableBodyHtml += `
          <tr>
            <td style="${S.cell}">${detail ? esc(detail.categoryName || '') : '—'}</td>
            <td style="${S.ctr} text-align:right;">${detail ? detail.totalNos.toFixed(2) : '0.00'}</td>
            <td style="${S.num}">${detail ? fmt(detail.totalOTAmount) : '0.00'}</td>
            <td style="${S.num}">${detail ? fmt(detail.nmrAmount) : '0.00'}</td>
          </tr>`;
      }
    }

    // ── Project-wise Total ─────────────────────────────────────────────
    tableBodyHtml += `
      <tr>
        <td colspan="3" style="${S.cell}; font-weight:700; border-top:1px solid #94a3b8;">Project wise Total :</td>
        <td style="${S.ctr}; font-weight:700; border-top:1px solid #94a3b8;">${project.projectOtNos.toFixed(2)}</td>
        <td style="${S.num}; font-weight:700; border-top:1px solid #94a3b8;">${fmt(project.projectOTAmount)}</td>
        <td style="${S.num}; font-weight:700; border-top:1px solid #94a3b8;">${fmt(project.projectNMRAmount)}</td>
      </tr>`;
  }

  // ── Net Total ──────────────────────────────────────────────────────────
  tableBodyHtml += `
    <tr>
      <td colspan="3" style="${S.cell}; font-weight:800; border-top:1px solid #374151;">Net Total :</td>
      <td style="${S.ctr}; font-weight:800; border-top:1px solid #374151;">${result.nettotalNos.toFixed(2)}</td>
      <td style="${S.num}; font-weight:800; border-top:1px solid #374151;">${fmt(result.nettotalOTAmount)}</td>
      <td style="${S.num}; font-weight:800; border-top:1px solid #374151;">${fmt(result.nettotalNMRAmount)}</td>
    </tr>`;

  // ── Column definitions ─────────────────────────────────────────────────
  const cols = [
    { label: 'Category Name', align: 'center', w: 16 },
    { label: 'Total Nos',     align: 'right',  w: 12 },
    { label: 'Total OT Amt',  align: 'right',  w: 20 },
    { label: 'NMR Amt',       align: 'right',  w: 20 },
  ];

  const totalW = cols.reduce((s, c) => s + c.w, 0);
  const colgroupHtml = cols
    .map(c => `<col style="width:${((c.w / totalW) * 100).toFixed(1)}%;"/>`)
    .join('');

  const columnHeadersHtml = cols
    .map(c => `
      <th style="padding:5px 8px; white-space:nowrap; text-align:${c.align};
                 font-size:9px; font-weight:700; letter-spacing:0.05em;
                 background:#1d4ed8; color:#fff;">
        ${c.label}
      </th>`)
    .join('');

  // ── Summary row helper ─────────────────────────────────────────────────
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
    const lbl = result.debitRemarks && result.debitRemarks !== '-'
      ? `Debit Amount (${result.debitRemarks}) :` : 'Debit Amount :';
    amtRowsHtml += amtRow(lbl, result.debitAmount, '−', '#dc2626');
  }
  if (result.creditAmount) {
    const lbl = result.creditRemarks && result.creditRemarks !== '-'
      ? `Credit Amount (${result.creditRemarks}) :` : 'Credit Amount :';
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
  ? amtRow('Round Off :', Math.abs(result.roundOff), result.roundOff >= 0 ? '+' : '−', '#6b7280')
  : '';

  // const roundOffHtml = result.roundOff
  // ? amtRow('Round Off :', Math.abs(result.roundOff), result.roundOff >= 0 ? '+' : '−', '#6b7280')
  // : '';



  const summaryHtml = `
  <div style="margin-top:10px;">
    <table style="width:100%; border-collapse:collapse; border:none;">
      <colgroup>
        <col style="width:42%;"/>
        <col style="width:58%;"/>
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
    ${summaryHtml}
    <div style="margin-top:28px;">
      <div style="display:flex; justify-content:space-between; border-top:1px solid #e2e8f0; padding-top:14px;">
        <div style="flex:1; text-align:center;">
          <div style="font-size:11px; font-weight:600; color:#374151;">Prepared By</div>
          <div style="font-size:10px; color:#6b7280; margin-top:6px;">${esc(result.createdByName || '')}</div>
        </div>
        <div style="flex:1; text-align:center;">
          <div style="font-size:11px; font-weight:600; color:#374151;">Verified By</div>
          <div style="font-size:10px; color:#6b7280; margin-top:6px;">${esc(result.verifiedByName || '')}</div>
        </div>
        <div style="flex:1; text-align:center;">
          <div style="font-size:11px; font-weight:600; color:#374151;">Approved By</div>
          <div style="font-size:10px; color:#6b7280; margin-top:6px;">${esc(result.approvedByName || '')}</div>
        </div>
      </div>
    </div>`;

  const config: PdfConfig = { orientation: 'portrait', pageSize: 'a4', fontSize: 10 };

  const report: ReportDefinition = {
    title: 'SubContractor NMR Weekly Payment',
    subtitle: result.billNo || '',
    showDateBadge: true,
    fromDate: result.fromDate,
    toDate: result.toDate,
    showGeneratedDate: true,
    colgroupHtml,
    showFilterRow: true,
    filters: [
      { label: 'SubContractor Name', value: result.subContractorName || '' },
      { label: 'Entry No',           value: result.billNo || '' },
      { label: 'From Date',          value: result.fromDate || '' },
      { label: 'To Date',            value: result.toDate || '' },
    ],
    columnHeadersHtml,
    tableBodyHtml,
    signatureFooterHtml,
    config,
    filename: `SubContractor_NMR_${(result.billNo || 'report').replace(/\//g, '-')}.pdf`,
    reportFooterLabel: 'SubContractor NMR Weekly Payment',
  };

  return generatePDF(report);
}
