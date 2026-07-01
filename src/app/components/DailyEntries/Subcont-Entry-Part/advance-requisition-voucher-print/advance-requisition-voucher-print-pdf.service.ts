import { esc } from '../../../../services/form/report-pdf-generator';

export function generateAdvanceReqVoucherPDF(voucherData: any, logoBase64: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildVoucherHtml(voucherData, logoBase64));
    win.document.close();

    const onMessage = (event: MessageEvent) => {
      if (event.data === 'pdf-preview-ready' || event.data === 'pdf-error') {
        window.removeEventListener('message', onMessage);
        resolve();
      }
    };
    window.addEventListener('message', onMessage);
    setTimeout(() => { window.removeEventListener('message', onMessage); resolve(); }, 120000);
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function trim(v: any): string {
  return String(v ?? '').trim();
}

function fmtDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtNum(v: any): string {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function numberToWords(n: number): string {
  if (n === 0) return 'Zero';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const getBelowThousand = (num: number): string => {
    if (num === 0) return '';
    if (num < 20) return ones[num] + ' ';
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '') + ' ';
    return ones[Math.floor(num / 100)] + ' Hundred ' + getBelowThousand(num % 100);
  };

  let result = '';
  if (n >= 10000000) {
    result += getBelowThousand(Math.floor(n / 10000000)) + 'Crore ';
    n %= 10000000;
  }
  if (n >= 100000) {
    result += getBelowThousand(Math.floor(n / 100000)) + 'Lakh ';
    n %= 100000;
  }
  if (n >= 1000) {
    result += getBelowThousand(Math.floor(n / 1000)) + 'Thousand ';
    n %= 1000;
  }
  result += getBelowThousand(n);

  return result.trim();
}

/** Grand total — sum of NetAmount across all AdvReqDet lines (used for Amount + Rupees). */
function grandTotal(voucherData: any): number {
  const items: any[] = voucherData.AdvReqDet ?? [];
  return items.reduce((sum, item) => sum + (item.NetAmount ?? 0), 0);
}

function amountInWords(total: number): string {
  const rupees = Math.floor(total);
  const paise = Math.round((total - rupees) * 100);

  const rupeesWords = numberToWords(rupees);
  const paiseWords = paise > 0 ? ` and ${numberToWords(paise)} Paise` : '';

  return `Rupees : ${rupeesWords}${paiseWords} Only`;
}

// ── Chrome pieces (built once, reused across pages) ────────────────────────────

function buildHeaderHtml(voucherData: any, logoBase64: string): string {
  return `
    <!-- Title -->
    <div style="text-align:center;font-size:16px;font-weight:700;color:#1e3a8a;margin:12px 0;text-transform:uppercase;letter-spacing:1px;">
      Advance Requisition Voucher
    </div>

    <!-- Header: Paid By (+Project) | Account Information | Voucher Info -->
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:10px;">

      <!-- Paid By -->
      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;min-width:0;">
        ${logoBase64 ? `<div style="display:flex;justify-content:center;align-items:center;width:100%;overflow:hidden;margin-bottom:6px;"><img src="${logoBase64}" alt="Logo" style="max-width:100%;max-height:100px;object-fit:contain;"/></div>` : ''}
        <div style="font-size:14px;font-weight:700;color:#1e3a8a;margin-bottom:2px;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;">${esc(trim(voucherData.CompanyName) || 'N/A')}</div>
        <div style="font-size:12px;line-height:1.5;white-space:pre-line;word-break:break-word;overflow-wrap:break-word;">${esc(trim(voucherData.CompanyAddress))}</div>
        ${voucherData.ContactNo ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(trim(voucherData.ContactNo))}</div>` : ''}
        ${voucherData.email ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(trim(voucherData.email))}</div>` : ''}
        <div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;margin-top:2px;">Project: ${esc(trim(voucherData.ProjectName) || '-')}</div>
      </div>

      <!-- Account Information -->
      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;font-size:12px;line-height:1.4;min-width:0;overflow:hidden;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:4px;">Account Information</div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
          <span style="flex-shrink:0;">Head Of A/C:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(trim(voucherData.accountName))}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;${voucherData.AccountTypeName ? 'border-bottom:1px dotted #ddd;' : ''}">
          <span style="flex-shrink:0;">Through (Name):</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(trim(voucherData.namethrough))}</strong>
        </div>
        ${voucherData.AccountTypeName ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;">
          <span style="flex-shrink:0;">Account Type:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(trim(voucherData.AccountTypeName))}</strong>
        </div>` : ''}
      </div>

      <!-- Voucher Info -->
      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;font-size:12px;line-height:1.4;min-width:0;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:4px;">Voucher Info</div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
          <span style="flex-shrink:0;">V.No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(trim(voucherData.AdvanceReqVoucherNo))}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
          <span style="flex-shrink:0;">Date:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${fmtDate(voucherData.AdvanceReqVoucherDate)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;">
          <span style="flex-shrink:0;">Amount:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">Rs. ${fmtNum(grandTotal(voucherData))}</strong>
        </div>
      </div>
    </div>

    <!-- Particulars (remarks) — full width, above the table -->
    <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;margin-bottom:10px;background:#fff;">
      <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:2px;">Particulars</div>
      <p style="font-size:12px;line-height:1.6;margin-top:4px;word-break:break-word;overflow-wrap:break-word;">${esc(trim(voucherData.remarks) || '-')}</p>
    </div>`;
}

function buildTheadHtml(): string {
  return `
    <colgroup>
      <col style="width:18%"><col style="width:32%"><col style="width:14%"><col style="width:10%"><col style="width:13%"><col style="width:13%">
    </colgroup>
    <thead>
      <tr style="background:#1e3a8a;color:#fff;">
        <th style="padding:5px 4px;text-align:left;border:1px solid #2563eb;">Payment Type</th>
        <th style="padding:5px 4px;text-align:left;border:1px solid #2563eb;">Description</th>
        <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;white-space:nowrap;">Amount</th>
        <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;white-space:nowrap;">TDS %</th>
        <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;white-space:nowrap;">TDS Amt</th>
        <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;white-space:nowrap;">Net Amt</th>
      </tr>
    </thead>`;
}

function buildItemRowHtml(item: any, i: number): string {
  return `<tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'};font-size:11px;">
      <td style="padding:5px 4px;border:1px solid #e2e8f0;word-break:break-word;overflow-wrap:break-word;">${esc(trim(item.BillDesc))}</td>
      <td style="padding:5px 4px;border:1px solid #e2e8f0;word-break:break-word;overflow-wrap:break-word;">${esc(trim(item.WorkNo))}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${fmtNum(item.Amount)}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${fmtNum(item.TDSPercentage)}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${fmtNum(item.TDSAmount)}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;font-weight:600;">${fmtNum(item.NetAmount)}</td>
    </tr>`;
}

function buildSummaryRowsHtml(voucherData: any): string[] {
  const rows: string[] = [];
  if (voucherData.Paymodename) {
    rows.push(`<tr><td colspan="6" style="padding:5px 4px;border:1px solid #e2e8f0;font-size:12px;font-weight:600;color:#222;">Mode of Payment: ${esc(trim(voucherData.Paymodename))}</td></tr>`);
  }
  rows.push(`<tr><td colspan="6" style="padding:5px 4px;border:1px solid #e2e8f0;font-size:12px;font-weight:600;color:#222;">${esc(amountInWords(grandTotal(voucherData)))}</td></tr>`);
  return rows;
}

function buildTailHtml(voucherData: any): string {
  return `
    <!-- Signatures -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:24px;padding:15px 20px;margin-bottom:15px;border:1px solid #e2e8f0;border-radius:6px;align-items:end;background:#fff;">

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;min-width:0;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;">
          <span style="font-size:12px;word-break:break-word;overflow-wrap:break-word;max-width:100%;">${esc(trim(voucherData.createdname) || '-')}</span>
        </div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Prepared By</div>
      </div>

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;"></div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Checked By</div>
      </div>


      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;"></div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Passed By</div>
      </div>

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;"></div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Receiver's Signature</div>
      </div>
    </div>

    <!-- Footer -->
    <div style="display:flex;justify-content:end;align-items:center;padding:8px 12px;font-size:10px;font-weight:600;color:#000;border:1px solid #e2e8f0;border-radius:6px;background:#fff;">
      <span>This is a Computer Generated Document</span>
    </div>`;
}

function buildVoucherHtml(voucherData: any, logoBase64: string): string {
  const vocNo = trim(voucherData.AdvanceReqVoucherNo) || 'Voucher';
  const filename = `AdvanceReqVoucher_${vocNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const items: any[] = voucherData.AdvReqDet ?? [];

  const headerHtml = buildHeaderHtml(voucherData, logoBase64);
  const theadHtml   = buildTheadHtml();
  const tailHtml     = buildTailHtml(voucherData);

  const rowsArr = items.length
    ? items.map((item, i) => buildItemRowHtml(item, i))
    : ['<tr><td colspan="6" style="text-align:center;padding:16px;color:#94a3b8;font-size:11px;">No payment lines</td></tr>'];
  rowsArr.push(...buildSummaryRowsHtml(voucherData));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(vocNo)}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; }
    body { background: #f1f5f9; }
    #pdf-stage { position:fixed; left:-99999px; top:0; background:#fff; }

    /* ── Loader (matches report-pdf-generator) ───────────────────────── */
    #loader {
      position: fixed; inset: 0;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #ede9fe 100%);
      background-size: 200% 200%;
      animation: gradient-shift 8s ease infinite;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      z-index: 9999;
      overflow: hidden;
    }
    @keyframes gradient-shift {
      0%   { background-position: 0% 50%; }
      50%  { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    #loader::before, #loader::after {
      content: '';
      position: absolute;
      border-radius: 50%;
      filter: blur(60px);
      opacity: 0.4;
      animation: float 6s ease-in-out infinite;
      pointer-events: none;
    }
    #loader::before {
      width: 280px; height: 280px;
      background: #60a5fa;
      top: 15%; left: 15%;
    }
    #loader::after {
      width: 320px; height: 320px;
      background: #a78bfa;
      bottom: 10%; right: 12%;
      animation-delay: -3s;
    }
    @keyframes float {
      0%, 100% { transform: translate(0, 0) scale(1); }
      33%      { transform: translate(40px, -40px) scale(1.1); }
      66%      { transform: translate(-30px, 30px) scale(0.95); }
    }
    .loader-card {
      position: relative; z-index: 2;
      background: rgba(255,255,255,0.85);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255,255,255,0.6);
      border-radius: 20px;
      padding: 36px 48px;
      box-shadow: 0 20px 60px rgba(30,58,138,0.15), 0 0 0 1px rgba(255,255,255,0.5);
      display: flex; flex-direction: column;
      align-items: center;
      min-width: 280px;
      animation: card-enter 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes card-enter {
      0%   { opacity: 0; transform: translateY(20px) scale(0.95); }
      100% { opacity: 1; transform: translateY(0)    scale(1);    }
    }
    .spinner {
      width: 56px; height: 56px;
      position: relative;
      margin-bottom: 20px;
    }
    .spinner::before, .spinner::after {
      content: '';
      position: absolute; inset: 0;
      border-radius: 50%;
      border: 3px solid transparent;
    }
    .spinner::before {
      border-top-color: #2563eb;
      border-right-color: #2563eb;
      animation: spin 1s cubic-bezier(0.5, 0.1, 0.5, 1) infinite;
    }
    .spinner::after {
      border-bottom-color: #a78bfa;
      border-left-color: #a78bfa;
      animation: spin 1.4s cubic-bezier(0.5, 0.1, 0.5, 1) infinite reverse;
      inset: 6px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    #loader .label {
      background: linear-gradient(90deg, #1e3a8a, #6d28d9, #1e3a8a);
      background-size: 200% auto;
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
      font-weight: 700; font-size: 16px;
      animation: shimmer 3s linear infinite;
    }
    @keyframes shimmer {
      to { background-position: 200% center; }
    }
    #loader .sub {
      color: #64748b; font-size: 12px;
      margin-top: 6px;
      animation: pulse-fade 2s ease-in-out infinite;
    }
    @keyframes pulse-fade {
      0%, 100% { opacity: 0.6; }
      50%      { opacity: 1; }
    }
    #loader .progress {
      color: #2563eb; font-size: 12px;
      margin-top: 16px; font-weight: 600;
      padding: 6px 14px;
      background: rgba(37,99,235,0.1);
      border-radius: 999px;
      transition: transform 0.2s ease;
    }
    #loader .progress.bump {
      animation: bump 0.3s ease;
    }
    @keyframes bump {
      0%   { transform: scale(1); }
      50%  { transform: scale(1.08); }
      100% { transform: scale(1); }
    }
    .progress-bar {
      width: 220px; height: 4px;
      background: rgba(37,99,235,0.1);
      border-radius: 999px;
      margin-top: 14px;
      overflow: hidden;
    }
    .progress-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #2563eb, #a78bfa, #2563eb);
      background-size: 200% 100%;
      border-radius: 999px;
      width: 0%;
      transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      animation: bar-shine 2s linear infinite;
    }
    @keyframes bar-shine {
      to { background-position: -200% 0; }
    }
  </style>
</head>
<body>

  <div id="loader">
    <div class="loader-card">
      <div class="spinner"></div>
      <div class="label">Generating PDF</div>
      <div class="sub">Crafting your voucher…</div>
      <div class="progress" id="progress">Preparing…</div>
      <div class="progress-bar"><div class="progress-bar-fill" id="progress-bar-fill"></div></div>
    </div>
  </div>

  <script>
    (function () {
      var headerHtml = ${JSON.stringify(headerHtml)};
      var theadHtml   = ${JSON.stringify(theadHtml)};
      var tailHtml    = ${JSON.stringify(tailHtml)};
      var allRows     = ${JSON.stringify(rowsArr)};
      var filename    = ${JSON.stringify(filename)};

      // ── Page geometry (A4 portrait) ─────────────────────────────────
      var MARGIN_TOP_MM    = 6;
      var MARGIN_BOTTOM_MM = 10;
      var MARGIN_LEFT_MM   = 6;
      var MARGIN_RIGHT_MM  = 6;
      var PAGE_W_MM = 210;
      var PAGE_H_MM = 297;
      var CONTENT_W_MM = PAGE_W_MM - MARGIN_LEFT_MM - MARGIN_RIGHT_MM;
      var CONTENT_H_MM = PAGE_H_MM - MARGIN_TOP_MM - MARGIN_BOTTOM_MM;

      var STAGE_WIDTH_PX = 720;
      var PAGE_H_PX = Math.floor((CONTENT_H_MM / CONTENT_W_MM) * STAGE_WIDTH_PX);

      var progressEl  = document.getElementById('progress');
      var progressBar = document.getElementById('progress-bar-fill');
      function setProgress(msg, pct) {
        if (progressEl) {
          progressEl.textContent = msg;
          progressEl.classList.remove('bump');
          void progressEl.offsetWidth;
          progressEl.classList.add('bump');
        }
        if (progressBar && typeof pct === 'number') {
          progressBar.style.width = Math.min(100, Math.max(0, pct)) + '%';
        }
      }

      function fail(msg, err) {
        console.error('[AdvanceReqVoucherPDF]', msg, err || '');
        var loader = document.getElementById('loader');
        if (loader) {
          loader.innerHTML = '<div class="loader-card"><p style="color:#dc2626;font-weight:600;font-size:15px;margin:0;">Error generating PDF</p><small style="color:#94a3b8;margin-top:6px;">' + msg + '</small></div>';
        }
        if (window.opener) window.opener.postMessage('pdf-error', '*');
      }

      function waitForLibs(cb) {
        var n = 0;
        var t = setInterval(function () {
          var ok = typeof html2canvas !== 'undefined' && window.jspdf && window.jspdf.jsPDF;
          if (ok) { clearInterval(t); cb(null); return; }
          if (++n > 60) { clearInterval(t); cb(new Error('Libraries failed to load')); }
        }, 200);
      }

      function buildTableHtml(rowsHtml) {
        return '<table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:11px;border:1px solid #e2e8f0;">' +
          theadHtml + '<tbody>' + rowsHtml + '</tbody></table>';
      }

      function buildPageHtml(isFirst, rowsHtml, includeTail) {
        var headerBlock = isFirst ? headerHtml : '';
        var tableBlock = '<div style="padding:' + (isFirst ? '0' : '10px') + ' 0 0;">' + buildTableHtml(rowsHtml) + '</div>';

        if (!includeTail) return headerBlock + tableBlock;

        // Mode of Payment / Rupees are now rows inside the table itself;
        // only the signature/footer block gets pushed to the bottom of the
        // page (stretched to full page height, margin-top:auto) so it uses
        // leftover space instead of sitting mid-page.
        return '<div style="display:flex;flex-direction:column;min-height:' + PAGE_H_PX + 'px;">' +
          headerBlock + tableBlock +
          '<div style="margin-top:auto;">' + tailHtml + '</div>' +
          '</div>';
      }

      // ── Greedily pack rows into page-sized chunks ────────────────────
      function paginate(stage) {
        var pages = [];
        var idx = 0;
        var pageNum = 0;
        var safety = allRows.length + 50;

        while (idx < allRows.length && safety-- > 0) {
          var isFirst = pageNum === 0;
          var rowsForThisPage = [];

          while (idx < allRows.length) {
            rowsForThisPage.push(allRows[idx]);
            stage.innerHTML = buildPageHtml(isFirst, rowsForThisPage.join(''), false);

            if (stage.scrollHeight > PAGE_H_PX) {
              if (rowsForThisPage.length > 1) {
                rowsForThisPage.pop();
                stage.innerHTML = buildPageHtml(isFirst, rowsForThisPage.join(''), false);
              } else {
                idx++;
              }
              break;
            }
            idx++;
          }

          pages.push({ isFirst: isFirst, rowsHtml: rowsForThisPage.join(''), includeTail: false });
          pageNum++;
        }

        if (pages.length === 0) pages.push({ isFirst: true, rowsHtml: '', includeTail: false });

        var last = pages[pages.length - 1];
        stage.innerHTML = buildPageHtml(last.isFirst, last.rowsHtml, true);
        if (stage.scrollHeight <= PAGE_H_PX) {
          last.includeTail = true;
        } else {
          pages.push({ isFirst: false, rowsHtml: '', includeTail: true });
        }

        return pages;
      }

      function renderPage(stage, page) {
        stage.innerHTML = buildPageHtml(page.isFirst, page.rowsHtml, page.includeTail);
        void stage.offsetHeight;

        return html2canvas(stage, {
          scale:           2,
          useCORS:         true,
          allowTaint:      true,
          logging:         false,
          backgroundColor: '#ffffff',
          letterRendering: true,
          windowWidth:     STAGE_WIDTH_PX,
          width:           STAGE_WIDTH_PX,
          height:          Math.min(stage.scrollHeight, PAGE_H_PX),
          scrollX:         0,
          scrollY:         0
        });
      }

      function start() {
        setProgress('Loading libraries…', 5);
        waitForLibs(function (err) {
          if (err) { fail(err.message); return; }

          var jsPDF = window.jspdf.jsPDF;

          var stage = document.createElement('div');
          stage.id = 'pdf-stage';
          stage.style.width = STAGE_WIDTH_PX + 'px';
          document.body.appendChild(stage);

          setProgress('Calculating pages…', 10);
          var pages = paginate(stage);

          var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });

          var current = 0;
          function next() {
            if (current >= pages.length) { finish(pages.length); return; }
            setProgress('Rendering page ' + (current + 1) + ' of ' + pages.length, ((current + 1) / pages.length) * 100);

            renderPage(stage, pages[current])
              .then(function (canvas) {
                var imgData = canvas.toDataURL('image/jpeg', 0.95);
                var imgH_mm = (canvas.height / canvas.width) * CONTENT_W_MM;
                if (current > 0) pdf.addPage('a4', 'portrait');
                pdf.addImage(imgData, 'JPEG', MARGIN_LEFT_MM, MARGIN_TOP_MM, CONTENT_W_MM, imgH_mm);
                current++;
                setTimeout(next, 0);
              })
              .catch(function (e) { fail('Render error on page ' + (current + 1), e); });
          }

          function finish(totalPages) {
            setProgress('Finalizing…', 100);

            for (var i = 1; i <= totalPages; i++) {
              pdf.setPage(i);
              var pw = pdf.internal.pageSize.getWidth();
              var ph = pdf.internal.pageSize.getHeight();

              pdf.setDrawColor(226, 232, 240);
              pdf.setLineWidth(0.3);
              pdf.rect(3, 3, pw - 6, ph - 6);

              pdf.setFontSize(7);
              pdf.setTextColor(160, 160, 160);
              pdf.text('Advance Requisition Voucher', 8, ph - 4);
              pdf.text('Page ' + i + ' of ' + totalPages, pw - 8, ph - 4, { align: 'right' });
            }

            var blob = pdf.output('blob');
            var pdfBlob = new Blob([blob], { type: 'application/pdf' });
            var pdfUrl  = URL.createObjectURL(pdfBlob);
            document.title = filename;
            document.body.innerHTML = '<embed src="' + pdfUrl + '" type="application/pdf" style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;margin:0;padding:0;">';
            document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#525659;';
            if (window.opener) window.opener.postMessage('pdf-preview-ready', '*');
          }

          next();
        });
      }

      if (document.readyState === 'complete') {
        setTimeout(start, 100);
      } else {
        window.addEventListener('load', function () { setTimeout(start, 100); });
      }
    })();
  <\/script>
</body>
</html>`;
}
