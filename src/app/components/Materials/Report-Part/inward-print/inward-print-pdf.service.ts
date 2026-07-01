import { esc, fmt } from '../../../../services/form/report-pdf-generator';

export function generateInwardPDF(inwardData: any, logoBase64: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildInwardHtml(inwardData, logoBase64));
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

// ── Chrome pieces (built once, reused across pages) ────────────────────────────

function buildHeaderHtml(inwardData: any, logoBase64: string): string {
  return `
    <!-- Title -->
    <div style="text-align:center;font-size:16px;font-weight:700;color:#1e3a8a;margin:12px 0;text-transform:uppercase;letter-spacing:1px;">
      Material Inward
    </div>

    <!-- Header: Logo | Company | Supplier -->
    <div style="display:grid;grid-template-columns:190px 2fr 2fr;gap:20px;align-items:start;margin-bottom:10px;border:1px solid #e2e8f0;border-radius:6px;padding:10px;">

      <!-- Logo -->
      <div style="display:flex;justify-content:center;align-items:center;width:100%;overflow:hidden;">
        ${logoBase64 ? `<img src="${logoBase64}" alt="Logo" style="max-width:100%;max-height:160px;object-fit:contain;"/>` : ''}
      </div>

      <!-- Company Info -->
      <div style="display:flex;flex-direction:column;min-width:0;">
        <div style="font-size:10px;margin-bottom:0;text-transform:uppercase;">Received By</div>
        <div style="font-size:14px;font-weight:700;color:#1e3a8a;margin-bottom:2px;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;">${esc(inwardData.CompanyName ?? 'N/A')}</div>
        <div style="font-size:12px;line-height:1.5;white-space:pre-line;word-break:break-word;overflow-wrap:break-word;">${esc(inwardData.company_address ?? '')}</div>
        ${inwardData.GSTNO ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">GSTIN: ${esc(inwardData.GSTNO)}</div>` : ''}
        ${inwardData.companyphone ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(inwardData.companyphone)}</div>` : ''}
        ${inwardData.companyemail ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(inwardData.companyemail)}</div>` : ''}
      </div>

      <!-- Supplier Info -->
      <div style="display:flex;flex-direction:column;min-width:0;">
        <div  style="font-size:10px;margin-bottom:0;text-transform:uppercase;">Supplier Information</div>
        <div style="font-size:14px;font-weight:700;color:#1e3a8a;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(inwardData.SupplierName ?? '')}</div>
        <div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;white-space:pre-line;">${esc(inwardData.supaddress ?? '')}</div>
        ${inwardData.supplierContactNo ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(inwardData.supplierContactNo)}</div>` : ''}
        ${inwardData.supemail ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(inwardData.supemail)}</div>` : ''}
        ${inwardData.supcontactperson ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Contact: ${esc(inwardData.supcontactperson)}</div>` : ''}
      </div>
    </div>

    <!-- Project+Site / Inward Info grid -->
    <div style="display:grid;grid-template-columns:0.7fr 1.3fr;gap:12px;margin-bottom:10px;">

      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;min-width:0;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:2px;">Project</div>
        <p style="font-size:12px;line-height:1.6;margin-top:4px;margin-bottom:8px;word-break:break-word;overflow-wrap:break-word;">${esc(inwardData.ProjectName ?? '')}</p>
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:2px;">Site</div>
        <p style="font-size:12px;line-height:1.6;margin-top:4px;word-break:break-word;overflow-wrap:break-word;">${esc(inwardData.SiteName ?? '')}</p>
      </div>

      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;font-size:12px;line-height:1.4;min-width:0;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:4px;">Inward Info</div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:0 20px;">
          <div>
            <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
              <span style="flex-shrink:0;">GRN No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(inwardData.InwardNo ?? '')}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
              <span style="flex-shrink:0;">Date:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${fmt(inwardData.EntryDate ?? '')}</strong>
            </div>
            ${inwardData.PurchaseOrdNo ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">PO No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(inwardData.PurchaseOrdNo)}</strong></div>` : ''}
            ${inwardData.InvoiceNo ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">Invoice No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(inwardData.InvoiceNo)}</strong></div>` : ''}
          </div>
          <div>
            ${inwardData.InvoiceDate ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">Invoice Date:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${fmt(inwardData.InvoiceDate)}</strong></div>` : ''}
            ${inwardData.DcNo ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">DC No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(inwardData.DcNo)}</strong></div>` : ''}
            ${inwardData.DcDate ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">DC Date:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${fmt(inwardData.DcDate)}</strong></div>` : ''}
            ${inwardData.purtype ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;"><span style="flex-shrink:0;">Pur. Type:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(inwardData.purtype)}</strong></div>` : ''}
          </div>
        </div>
      </div>
    </div>`;
}

function buildTheadHtml(): string {
  return `
    <colgroup>
      <col style="width:6%"><col style="width:56%"><col style="width:18%"><col style="width:20%">
    </colgroup>
    <thead>
      <tr style="background:#1e3a8a;color:#fff;">
        <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;">SI No.</th>
        <th style="padding:5px 4px;text-align:left;border:1px solid #2563eb;">Material Name</th>
        <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;">Unit</th>
        <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;white-space:nowrap;">Qty</th>
      </tr>
    </thead>`;
}

function buildItemRowHtml(item: any, i: number): string {
  return `<tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'};font-size:11px;">
      <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${i + 1}</td>
      <td style="padding:5px 4px;border:1px solid #e2e8f0;word-break:break-word;overflow-wrap:break-word;">${esc(item.MaterialName)}</td>
      <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${esc(item.ScaleName ?? '')}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${item.Qty ?? ''}</td>
    </tr>`;
}

function buildTailHtml(inwardData: any): string {
  return `
    <!-- Signatures -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:40px;padding:15px 20px;margin:10px 0;border:1px solid #e2e8f0;border-radius:6px;align-items:end;background:#fff;">

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;min-width:0;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;">
          <span style="font-size:12px;word-break:break-word;overflow-wrap:break-word;max-width:100%;">${esc((inwardData.CreatedBy ?? '').trim() || '-')}</span>
        </div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Prepared By</div>
      </div>

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;min-width:0;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;"></div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Purchase Incharge</div>
      </div>

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:80px;text-align:center;">
        <div style="min-height:28px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;"></div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Approved By</div>
      </div>
    </div>

    <!-- Footer -->
    <div style="display:flex;justify-content:end;align-items:center;padding:8px 12px;font-size:10px;font-weight:600;color:#000;border:1px solid #e2e8f0;border-radius:6px;background:#fff;">
      <span>This is a Computer Generated Document</span>
    </div>`;
}

function buildInwardHtml(inwardData: any, logoBase64: string): string {
  const grnNo = inwardData.InwardNo ?? 'GRN';
  const filename = `Inward_${String(grnNo).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const items: any[] = inwardData.inwardDet ?? [];

  const headerHtml = buildHeaderHtml(inwardData, logoBase64);
  const theadHtml = buildTheadHtml();
  const tailHtml = buildTailHtml(inwardData);

  const rowsArr = items.length
    ? items.map((item, i) => buildItemRowHtml(item, i))
    : ['<tr><td colspan="4" style="text-align:center;padding:16px;color:#94a3b8;font-size:11px;">No items</td></tr>'];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(grnNo)}</title>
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
      <div class="sub">Crafting your report…</div>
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
        console.error('[InwardPDF]', msg, err || '');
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

        // Pin the signature/footer block to the bottom of this page: stretch the
        // page to its full height and push the tail down with margin-top:auto,
        // so it uses any empty space left on the page rather than sitting mid-page.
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
              pdf.text('Material Inward', 8, ph - 4);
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
