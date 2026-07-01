// pending-quote-print.service.ts
// Standalone print service for the Pending Quote View.
// Call printQuote(data) — it opens a styled iframe with html2pdf,
// renders a professional PDF preview and lets the user download / print it.

export interface QuoteDetView {
  materialReqOrdMasId: number;
  materialReqOrdNo: string;
  reqOrdDate: string;
  reqDueDate: string;
  qty: number;
  siteName: string;
  projectName: string;
  materialId: number;
  materialName: string;
  scaleId: number;
  scaleName: string;
  remarks: string;
  materialReqOrdDetId: number;
  reqDescription: string;
  supplierName: string;
  lastRate: number;
}

export interface QuotePrintApiResponse {
  success: boolean;
  result: QuoteDetView[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function fmt(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function fmtDec(v: any, decimals = 2): string {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function esc(v: any): string {
  return String(v ?? '')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Header extraction ───────────────────────────────────────────────────────

interface QuoteHeader {
  reqOrdNo: string;
  reqOrdDate: string;
  reqDueDate: string;
  projectName: string;
  siteName: string;
}

function extractHeader(items: QuoteDetView[]): QuoteHeader {
  if (!items.length) {
    return { reqOrdNo: '—', reqOrdDate: '—', reqDueDate: '—', projectName: '—', siteName: '—' };
  }
  const first = items[0];
  return {
    reqOrdNo:    first.materialReqOrdNo?.trim() || '—',
    reqOrdDate:  fmt(first.reqOrdDate || ''),
    reqDueDate:  fmt(first.reqDueDate || ''),
    projectName: first.projectName?.trim()       || '—',
    siteName:    first.siteName?.trim()           || '—',
  };
}

// ─── HTML builder ────────────────────────────────────────────────────────────

export function buildHtml(items: QuoteDetView[]): string {
  const header = extractHeader(items);
  const genDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  // Total amount
  const totalAmt = items.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.lastRate) || 0), 0);

  // Table rows
  const rows = items
    .map((item, i) => {
      const lineAmt = (Number(item.qty) || 0) * (Number(item.lastRate) || 0);
      return `
        <tr class="${i % 2 === 0 ? 'tr-even' : 'tr-odd'}">
          <td class="td-center">${i + 1}</td>
          <td>${esc(item.materialName)}</td>
          <td>${esc(item.reqDescription) || '—'}</td>
          <td class="td-center">${esc(item.scaleName)}</td>
          <td class="td-right">${fmtDec(item.qty)}</td>
          <td>${esc(item.supplierName)}</td>
          <td class="td-right">${fmtDec(item.lastRate)}</td>
          <td class="td-right td-amount">${fmtDec(lineAmt)}</td>
          <td>${esc(item.remarks) || '—'}</td>
        </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Material Quotation — ${esc(header.reqOrdNo)}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script>
  <style>
    /* ── Reset & Base ── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      font-size: 11px;
      background: #e8edf3;
      color: #1a202c;
    }

    /* ── Overlay ── */
    #preparing {
      position: fixed; inset: 0; background: #fff;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      z-index: 300;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .spinner {
      width: 40px; height: 40px; border-radius: 50%;
      border: 4px solid #dbeafe; border-top-color: #1d4ed8;
      animation: spin .7s linear infinite; margin-bottom: 14px;
    }

    /* ── Paper wrap ── */
    #paper-wrap { display: flex; justify-content: center; padding: 32px 20px 80px; }
    #report {
      background: #fff;
      width: 277mm;
      padding: 20px 24px 28px;
      box-shadow: 0 6px 48px rgba(0,0,0,.18);
      border-radius: 3px;
    }

    /* ── Top stripe ── */
    .top-stripe {
      height: 5px;
      background: linear-gradient(90deg, #1d4ed8 0%, #3b82f6 60%, #60a5fa 100%);
      margin: -20px -24px 0; border-radius: 3px 3px 0 0;
    }

    /* ── Header ── */
    .report-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      padding: 14px 0 12px;
      border-bottom: 2px solid #1d4ed8;
      margin-bottom: 14px;
    }
    .company-block { display: flex; flex-direction: column; gap: 2px; }
    .company-name { font-size: 18px; font-weight: 800; color: #1e3a8a; letter-spacing: -0.3px; }
    .doc-label {
      display: inline-block; margin-top: 4px;
      background: #1d4ed8; color: #fff;
      font-size: 9px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase;
      padding: 3px 10px; border-radius: 2px;
    }
    .header-right { text-align: right; }
    .req-no { font-size: 15px; font-weight: 700; color: #1e3a8a; }
    .gen-date { font-size: 9px; color: #94a3b8; margin-top: 4px; }

    /* ── Info grid ── */
    .info-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;
      background: #f0f6ff; border: 1px solid #bfdbfe;
      border-radius: 4px; padding: 10px 14px; margin-bottom: 14px;
    }
    .info-cell { display: flex; flex-direction: column; gap: 2px; }
    .info-label { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: #475569; }
    .info-value { font-size: 11px; font-weight: 600; color: #1e293b; }

    /* ── Table ── */
    table { width: 100%; border-collapse: collapse; font-size: 9.5px; }
    thead tr { background: #1d4ed8; }
    thead th {
      color: #fff; font-weight: 700; font-size: 9px; letter-spacing: .06em;
      padding: 6px 7px; text-align: left; border: 1px solid #1e40af;
      white-space: nowrap;
    }
    thead th.td-right { text-align: right; }
    thead th.td-center { text-align: center; }

    .tr-even { background: #fff; }
    .tr-odd  { background: #f8fafc; }
    td {
      padding: 5px 7px; border: 1px solid #e2e8f0; color: #374151; vertical-align: top;
    }
    .td-right  { text-align: right; }
    .td-center { text-align: center; }
    .td-amount { font-weight: 600; color: #1e3a8a; }

    /* ── Totals row ── */
    .tr-total td {
      background: #eff6ff; font-weight: 700;
      border-top: 2px solid #1d4ed8; color: #1e3a8a;
      font-size: 10px;
    }

    /* ── Signature footer ── */
    .sig-footer {
      margin-top: 18px;
      background: #f8fafc; border: 1px solid #e2e8f0;
      border-top: 3px solid #1d4ed8; border-radius: 0 0 4px 4px;
      padding: 10px 16px 8px;
    }
    .sig-header { font-size: 7px; font-weight: 700; color: #1d4ed8; text-transform: uppercase; letter-spacing: .12em; margin-bottom: 8px; }
    .sig-cols { display: flex; gap: 0; }
    .sig-col {
      flex: 1; padding: 0 14px;
      border-right: 1px dashed #cbd5e1;
    }
    .sig-col:first-child { padding-left: 0; }
    .sig-col:last-child  { border-right: none; padding-right: 0; }
    .sig-line { height: 28px; }
    .sig-rule { border-top: 1.5px solid #475569; padding-top: 5px; margin-top: 2px; }
    .sig-name { font-size: 8.5px; font-weight: 700; color: #1e293b; }
    .sig-role { font-size: 7px; color: #94a3b8; margin-top: 1px; }

    /* ── Footnote ── */
    .footnote {
      display: flex; justify-content: space-between;
      margin-top: 8px; font-size: 7.5px; color: #94a3b8;
    }

    /* ── Print mode ── */
    @media print {
      body { background: #fff; }
      #paper-wrap { padding: 0; }
      #report { box-shadow: none; border-radius: 0; width: 100%; }
    }
  </style>
</head>
<body>

  <!-- Loading overlay -->
  <div id="preparing">
    <div class="spinner"></div>
    <p style="color:#1e3a8a;font-weight:700;font-size:14px;">Preparing document…</p>
    <small style="color:#94a3b8;font-size:10px;margin-top:5px;">Please wait</small>
  </div>

  <!-- Report paper -->
  <div id="paper-wrap" style="display:none;">
    <div id="report">

      <div class="top-stripe"></div>

      <!-- ── Header ── -->
      <div class="report-header">
        <div class="company-block">
          <span class="company-name">Material Quotation</span>
          <span class="doc-label">Purchase Requisition</span>
        </div>
        <div class="header-right">
          <div class="req-no">${esc(header.reqOrdNo)}</div>
          <div class="gen-date">Generated: ${genDate}</div>
        </div>
      </div>

      <!-- ── Info Grid ── -->
      <div class="info-grid">
        <div class="info-cell">
          <span class="info-label">Order Date</span>
          <span class="info-value">${esc(header.reqOrdDate)}</span>
        </div>
        <div class="info-cell">
          <span class="info-label">Due Date</span>
          <span class="info-value">${esc(header.reqDueDate)}</span>
        </div>
        <div class="info-cell">
          <span class="info-label">Project</span>
          <span class="info-value">${esc(header.projectName)}</span>
        </div>
        <div class="info-cell">
          <span class="info-label">Site</span>
          <span class="info-value">${esc(header.siteName)}</span>
        </div>
      </div>

      <!-- ── Materials Table ── -->
      <table>
        <thead>
          <tr>
            <th style="width:3%">#</th>
            <th style="width:14%">Material</th>
            <th style="width:14%">Description</th>
            <th style="width:8%" class="td-center">Unit</th>
            <th style="width:8%" class="td-right">Qty</th>
            <th style="width:18%">Supplier</th>
            <th style="width:9%" class="td-right">Last Rate</th>
            <th style="width:10%" class="td-right">Amount</th>
            <th style="width:16%">Remarks</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
          <tr class="tr-total">
            <td colspan="7" style="text-align:right; padding-right:10px;">Total Amount</td>
            <td class="td-right">${fmtDec(totalAmt)}</td>
            <td></td>
          </tr>
        </tbody>
      </table>



      <!-- ── Footnote ── -->
      <div class="footnote">
        <span>* All amounts are in base currency &nbsp;|&nbsp; This is a system-generated document.</span>
        <span>Confidential — Internal Use Only</span>
      </div>

    </div>
  </div>

  <script>
    (function () {
      window.addEventListener('load', function () {
        setTimeout(function () {
          var el   = document.getElementById('report');
          var wrap = document.getElementById('paper-wrap');
          var prep = document.getElementById('preparing');

          wrap.style.display = 'flex';
          void el.offsetHeight;

          var opt = {
            margin:      [6, 6, 10, 6],
            filename:    'Material_Quotation_${esc(header.reqOrdNo).replace(/\//g, '-')}.pdf',
            image:       { type: 'png', quality: 0.98 },
            html2canvas: { scale: 3, useCORS: true, logging: false, backgroundColor: '#ffffff' },
            jsPDF:       { unit: 'mm', format: 'a4', orientation: 'landscape' },
            pagebreak:   { mode: ['css', 'legacy'] },
          };

          html2pdf()
            .set(opt)
            .from(el)
            .toPdf()
            .get('pdf')
            .then(function (pdf) {
              var total = pdf.internal.getNumberOfPages();
              for (var i = 1; i <= total; i++) {
                pdf.setPage(i);
                pdf.setFontSize(7);
                pdf.setTextColor(160, 160, 160);
                var pw = pdf.internal.pageSize.getWidth();
                var ph = pdf.internal.pageSize.getHeight();
                pdf.text('Material Quotation | ${esc(header.reqOrdNo)}', 6, ph - 4);
                pdf.text('Page ' + i + ' of ' + total, pw - 6, ph - 4, { align: 'right' });
              }
            })
            .outputPdf('blob')
            .then(function (blob) {
              var url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
              document.title = 'Material_Quotation_${esc(header.reqOrdNo).replace(/\//g, '-')}.pdf';
              document.body.innerHTML =
                '<embed src="' + url + '" type="application/pdf"' +
                ' style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;">';
              document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#525659;';
              if (window.opener) window.opener.postMessage('quote-print-ready', '*');
            })
            .catch(function (err) {
              prep.innerHTML =
                '<p style="color:#dc2626;font-weight:700;font-size:14px;">Error generating PDF</p>' +
                '<small style="color:#94a3b8;">' + err.message + '</small>';
              if (window.opener) window.opener.postMessage('quote-print-error', '*');
            });
        }, 600);
      });
    })();
  <\/script>
</body>
</html>`;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Opens a full-screen iframe PDF preview for the given quote items.
 * Call this from PendingQuoteViewModel.onPrint() instead of window.print().
 *
 * @param items  The `result` array from the API response (QuoteDetView[])
 * @returns      Promise that resolves when the PDF is ready (or on timeout)
 */
export function printQuote(items: QuoteDetView[]): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!items || items.length === 0) {
      reject(new Error('No quote items to print'));
      return;
    }

    const html = buildHtml(items);

    // Create a full-screen iframe overlay
    const iframe = document.createElement('iframe');
    iframe.style.cssText =
      'position:fixed;top:0;left:0;width:100%;height:100%;border:none;z-index:9999;background:#525659;';
    document.body.appendChild(iframe);

    const iframeWin = iframe.contentWindow;
    if (!iframeWin) {
      reject(new Error('Could not create iframe window'));
      return;
    }

    // Allow user to close overlay by pressing Escape
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('message', onMessage);
        document.body.removeChild(iframe);
        resolve();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    const onMessage = (event: MessageEvent) => {
      if (event.data === 'quote-print-ready' || event.data === 'quote-print-error') {
        window.removeEventListener('message', onMessage);
        resolve();
      }
    };
    window.addEventListener('message', onMessage);

    // Fallback: resolve after 30 s no matter what
    const timer = setTimeout(() => {
      window.removeEventListener('message', onMessage);
      document.removeEventListener('keydown', onKeyDown);
      resolve();
    }, 30_000);

    iframeWin.document.open();
    iframeWin.document.write(html);
    iframeWin.document.close();
  });
}
