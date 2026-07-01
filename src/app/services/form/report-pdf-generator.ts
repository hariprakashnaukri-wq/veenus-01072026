export interface PdfConfig {
  orientation: 'portrait' | 'landscape';
  pageSize: 'a4' | 'a3' | 'letter' | 'legal';
  fontSize: number;
}

export interface FilterPill {
  label: string;
  value: string;
}

export interface ReportDefinition {
  title: string;
  subtitle: string;
  fromDate?: string;
  toDate?: string;
  filters?: FilterPill[];
  showDateBadge?: boolean;
  showGeneratedDate?: boolean;
  showFilterRow?: boolean;
  columnGroupHeaderHtml?: string;
  columnHeadersHtml: string;
  colgroupHtml: string;
  tableBodyHtml: string;
  config: PdfConfig;
  filename: string;
  reportFooterLabel: string;
  signatureFooterHtml?: string;
}

// ── Utilities ────────────────────────────────────────────────────────────────

export const fmt = (d: string): string => {
  if (!d) return '—';
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
};

export const esc = (s: any): string =>
  String(s || '')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const fmtNum = (v: any): string => {
  const n = Number(v) || 0;
  return n % 1 === 0
    ? n.toLocaleString('en-IN')
    : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// ── Main entry point ─────────────────────────────────────────────────────────

export function generatePDF(report: ReportDefinition, preOpenedWin?: Window | null): Promise<void> {
  return new Promise((resolve, reject) => {
    const isMobile = !!sessionStorage.getItem('mobile_report_session');
    const html = buildHtmlPage(report);

    const onMessage = (event: MessageEvent) => {
      if (event.data === 'pdf-preview-ready' || event.data === 'pdf-error') {
        window.removeEventListener('message', onMessage);
        if (event.data === 'pdf-error') reject(new Error('PDF generation failed'));
        else resolve();
      }
    };
    window.addEventListener('message', onMessage);

    if (!isMobile) {
      // ── Web: open in new tab ────────────────────────────────────────────
      const win = preOpenedWin || window.open('', '_blank');
      if (!win) {
        window.removeEventListener('message', onMessage);
        reject(new Error('Popup blocked. Please allow popups.'));
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      // ── Mobile: fullscreen iframe ───────────────────────────────────────
      const iframe = document.createElement('iframe');
      iframe.style.cssText =
        'position:fixed;left:0;top:0;width:100%;height:100%;z-index:9999;border:none;';
      document.body.appendChild(iframe);

      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      iframe.onload = () => setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      iframe.src = blobUrl;
    }

    // Safety fallback
    setTimeout(() => {
      window.removeEventListener('message', onMessage);
      resolve();
    }, 120000);
  });
}

// ── HTML page builder ────────────────────────────────────────────────────────

function buildHtmlPage(report: ReportDefinition): string {
  const { config } = report;

  const genDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const showDateBadge = report.showDateBadge !== false;
  const showGeneratedDate = report.showGeneratedDate !== false;
  const filters = report.filters || [];
  const showFilterRow = report.showFilterRow !== false && filters.length > 0;

  // ── Header block (date pill uses inline-flex for perfect text centering) ──
  const headerBlockHtml = `
<div class="report-header">
  <div class="report-header-left">
    <h1>${esc(report.title)}</h1>
    <p>${esc(report.subtitle)}</p>
  </div>
  ${
    showDateBadge
      ? `<div class="report-header-right">
    <span class="date-pill">${fmt(report.fromDate ?? '')} &mdash; ${fmt(report.toDate ?? '')}</span>
    <span class="gen-date">Generated: ${genDate}</span>
  </div>`
      : showGeneratedDate
      ? `<div class="report-header-right">
    <span class="gen-date">Generated: ${genDate}</span>
  </div>`
      : ''
  }
</div>`;

  const filterPillsHtml = filters
    .map(
      (f) => `
      <div class="filter-pill">
        <span class="filter-label">${esc(f.label)}</span>
        <span class="filter-value">${esc(f.value || 'All')}</span>
      </div>`
    )
    .join('');

  const filterRowHtml = showFilterRow
    ? `<tr class="filter-row"><td colspan="100"><div class="filter-grid" style="grid-template-columns:repeat(${filters.length},1fr);">${filterPillsHtml}</div></td></tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(report.title)}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"><\/script>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #1e293b;
    }

    /* ── Loader ─────────────────────────────────────────────────────── */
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
    /* Floating background orbs */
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
    /* Frosted-glass card */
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
    /* Dual-ring spinner */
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
    /* Shimmering gradient title */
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
    /* Progress bar */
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

    /* ── Report header ──────────────────────────────────────────────── */
    .report-header {
      display: flex; align-items: center; justify-content: space-between;
      border-bottom: 3px solid #1d4ed8;
      padding: 14px 0 10px;
      margin-bottom: 12px;
    }
    .report-header-left h1 {
      font-size: 18px; font-weight: 700; color: #1e3a8a;
      margin: 0; line-height: 1.2;
    }
    .report-header-left p {
      font-size: 9px; font-weight: 600; color: #94a3b8;
      margin: 4px 0 0; line-height: 1;
    }
    .report-header-right {
      display: flex; flex-direction: column;
      align-items: flex-end; gap: 4px;
    }
    .date-pill {
      display: inline-flex; align-items: center;
      height: 22px; padding: 0 12px;
      background: #1d4ed8; color: #fff;
      font-weight: 700; font-size: 11px;
      border-radius: 11px;
      line-height: 1;
      white-space: nowrap;
    }
    .gen-date { font-size: 10px; color: #64748b; line-height: 1.2; }

    /* ── Table ──────────────────────────────────────────────────────── */
    table.report-table {
      border-collapse: collapse;
      width: 100%;
      table-layout: fixed;
      border: 1px solid #d1d5db;
    }
table.report-table thead th {
  background: #2563eb; color: #fff;
  font-size: 10px; font-weight: 600;
  padding: 6px 4px;
  line-height: 1.3;
  vertical-align: middle;
  text-align: center;
  border: none;
  border-right: 1px solid #fff;
  white-space: normal;
  word-break: break-word;
}
    table.report-table thead th:last-child { border-right: none; }
    table.report-table tbody td {
       padding: 7px 16px;
  font-size: 12px;
      line-height: 1.4;
      vertical-align: top;
      color: #374151;
      border-right: 1px solid #d1d5db;
      border-bottom: 1px solid #d1d5db;
    }
    table.report-table tbody td:first-child {
      border-left: 1px solid #d1d5db;
    }
    table.report-table tbody tr:first-child td {
      border-top: 1px solid #d1d5db;
    }
    table.report-table tbody tr.group-header td {
      background: #eff6ff;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      border-right: 1px solid #d1d5db !important;
      border-bottom: 1px solid #d1d5db !important;
    }
    table.report-table tbody tr.group-header td:first-child {
      border-left: 1px solid #d1d5db !important;
    }
    table.report-table tbody tr.group-header td > div {
      padding: 7px 8px;
    }
    table.report-table tbody tr.grand-total td {
      background: #f1f5f9;
      font-weight: 600;
      border-top: 2px solid #93c5fd;
    }
    table.report-table tbody tr.grand-total td span {
      color: #1d4ed8;
      font-weight: 700;
    }

    /* ── Filter row ─────────────────────────────────────────────────── */
    tr.filter-row td {
      border: none !important;
      padding: 0 !important;
      background: linear-gradient(to right, #eff6ff, #f8fafc);
    }
    .filter-grid {
      display: grid; gap: 12px;
      padding: 8px 16px;
      border-bottom: 1px solid #bfdbfe;
    }
    .filter-pill { display: flex; flex-direction: column; gap: 2px; }
    .filter-label {
      font-size: 8px; font-weight: 600;
      text-transform: uppercase; letter-spacing: 0.1em;
      color: #475569;
    }
    .filter-value {
      font-size: 10px; font-weight: 700; color: #1e293b;
    }

    /* ── Tailwind alignment utilities (Tailwind not loaded in PDF) ──── */
    .text-right   { text-align: right; }
    .text-center  { text-align: center; }
    .text-left    { text-align: left; }
    .uppercase    { text-transform: uppercase; }
    .bg-slate-100 { background-color: #f1f5f9; }

    /* ── Footer note ────────────────────────────────────────────────── */
    .report-footer-note {
      display: flex; justify-content: space-between;
      margin-top: 8px;
      font-size: 8px; color: #94a3b8;
    }

    /* ── PDF stage (off-screen render target) ──────────────────────── */
    #pdf-stage {
      position: fixed;
      left: -99999px;
      top: 0;
      background: #fff;
      padding: 0;
      box-sizing: border-box;
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #1e293b;
    }
    #pdf-stage .page-inner {
      padding: 12px 14px;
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
      // ── Configuration injected from TS ──────────────────────────────
      var config      = ${JSON.stringify(config)};
      var filename    = ${JSON.stringify(report.filename)};
      var footerLabel = ${JSON.stringify(report.reportFooterLabel)};
      var headerHTML  = ${JSON.stringify(headerBlockHtml)};
      var filterRow   = ${JSON.stringify(filterRowHtml)};
      var colgroupHTML  = ${JSON.stringify(report.colgroupHtml ? '<colgroup>' + report.colgroupHtml + '</colgroup>' : '')};
      var colHeaderRow  = ${JSON.stringify('<tr>' + report.columnHeadersHtml + '</tr>')};
      var colGroupRow   = ${JSON.stringify(report.columnGroupHeaderHtml ? '<tr class="group-header-row">' + report.columnGroupHeaderHtml + '</tr>' : '')};
      var allRowsHTML   = ${JSON.stringify(report.tableBodyHtml)};
      var sigFooter     = ${JSON.stringify(report.signatureFooterHtml || '')};

      // ── Page geometry ────────────────────────────────────────────────
      var PAGE_SIZES = {
        a4:     { w: 297,   h: 210 },
        a3:     { w: 420,   h: 297 },
        letter: { w: 279.4, h: 215.9 },
        legal:  { w: 355.6, h: 215.9 }
      };
      var ps = PAGE_SIZES[config.pageSize] || PAGE_SIZES.a4;
      var PAGE_W_MM = config.orientation === 'landscape' ? ps.w : ps.h;
      var PAGE_H_MM = config.orientation === 'landscape' ? ps.h : ps.w;

      var MARGIN = { top: 6, right: 6, bottom: 10, left: 6 };
      var CONTENT_W_MM = PAGE_W_MM - MARGIN.left - MARGIN.right;
      var CONTENT_H_MM = PAGE_H_MM - MARGIN.top  - MARGIN.bottom;

      var MM_TO_PX = 3.7795275591; // CSS px @ 96dpi per mm
      var PAGE_W_PX = Math.floor(CONTENT_W_MM * MM_TO_PX);
      var PAGE_H_PX = Math.floor(CONTENT_H_MM * MM_TO_PX);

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
        console.error('[PDF]', msg, err || '');
        (window.opener || window.parent).postMessage('pdf-error', '*');
      }

      // ── Wait for libraries ──────────────────────────────────────────
      function waitForLibs(cb) {
        var n = 0;
        var t = setInterval(function() {
          var hasH2C = typeof html2canvas !== 'undefined';
          var hasJsPDF = !!(window.jspdf && window.jspdf.jsPDF);
          if (hasH2C && hasJsPDF) { clearInterval(t); cb(null); return; }
          if (++n > 60) { clearInterval(t); cb(new Error('Libraries failed to load')); }
        }, 200);
      }

      // ── Build a single page's HTML ──────────────────────────────────
      function buildPageHTML(isFirstPage, rowsHTML) {
        return '<div class="page-inner">' +
          (isFirstPage ? headerHTML : '') +
          '<table class="report-table">' +
            colgroupHTML +
            '<thead>' +
              (filterRow || '') +
              (colGroupRow || '') +
              colHeaderRow +
            '</thead>' +
            '<tbody>' + rowsHTML + '</tbody>' +
          '</table>' +
        '</div>';
      }

      // ── Parse all rows into an array of HTML strings ─────────────────
      function parseRows(html) {
        var tmp = document.createElement('tbody');
        tmp.innerHTML = html;
        var arr = [];
        for (var i = 0; i < tmp.children.length; i++) {
          arr.push(tmp.children[i].outerHTML);
        }
        return arr;
      }

      // ── Greedily pack rows into pages ───────────────────────────────
      function paginate(stage, allRows) {
        var pages = [];
        var idx = 0;
        var pageNum = 0;
        var safety = 1000;

        while (idx < allRows.length && safety-- > 0) {
          var isFirst = (pageNum === 0);
          var rowsForThisPage = [];

          // Start with just chrome (header + thead)
          stage.innerHTML = buildPageHTML(isFirst, '');
          var chromeH = stage.scrollHeight;
          if (chromeH > PAGE_H_PX) {
            // Even the chrome doesn't fit — emergency, just break
            console.warn('[PDF] chrome height exceeds page height');
          }

          // Add rows one by one
          while (idx < allRows.length) {
            rowsForThisPage.push(allRows[idx]);
            stage.innerHTML = buildPageHTML(isFirst, rowsForThisPage.join(''));

            if (stage.scrollHeight > PAGE_H_PX) {
              // Overflowed — back off ONE row (unless this is the only row)
              if (rowsForThisPage.length > 1) {
                rowsForThisPage.pop();
                stage.innerHTML = buildPageHTML(isFirst, rowsForThisPage.join(''));
              } else {
                // Single row overflows page — keep it anyway, move on
                idx++;
              }
              break;
            }
            idx++;
          }

          pages.push({ isFirst: isFirst, html: stage.innerHTML });
          pageNum++;
        }

        return pages;
      }

      // ── Render one page to canvas ───────────────────────────────────
      function renderPage(stage, pageHtml) {
        stage.innerHTML = pageHtml;
        // Force reflow
        void stage.offsetHeight;

        return html2canvas(stage, {
          scale:           2,
          useCORS:         true,
          allowTaint:      true,
          logging:         false,
          backgroundColor: '#ffffff',
          windowWidth:     PAGE_W_PX,
          width:           PAGE_W_PX,
          height:          Math.min(stage.scrollHeight, PAGE_H_PX),
          scrollX:         0,
          scrollY:         0
        });
      }

      // ── Main entry ──────────────────────────────────────────────────
      function start() {
  setProgress('Loading libraries…', 5);
  waitForLibs(function(err) {
    if (err) { fail(err.message); return; }

    var jsPDF = window.jspdf.jsPDF;

    // Build stage
    var stage = document.createElement('div');
    stage.id = 'pdf-stage';
    stage.style.width = PAGE_W_PX + 'px';
    document.body.appendChild(stage);

    setProgress('Calculating pages…', 10);

    // Parse and paginate
    var allRows = parseRows(allRowsHTML);
    var pages   = paginate(stage, allRows);

    // Append signature footer to last page
    if (sigFooter && pages.length > 0) {
      var lastPage = pages[pages.length - 1];
      var lastIdx = lastPage.html.lastIndexOf('</div>');
      if (lastIdx !== -1) {
        lastPage.html = lastPage.html.slice(0, lastIdx) + sigFooter + '</div>';
      }
    }

    setProgress('Rendering page 1 of ' + pages.length, 15);

    // Initialize PDF
    var pdf = new jsPDF({
      unit:        'mm',
      format:      config.pageSize,
      orientation: config.orientation
    });

    // Render pages sequentially
    var current = 0;
    function next() {
      if (current >= pages.length) {
        finish(pdf, pages.length);
        return;
      }
      setProgress('Rendering page ' + (current + 1) + ' of ' + pages.length, ((current + 1) / pages.length) * 100);

      renderPage(stage, pages[current].html)
        .then(function(canvas) {
          var imgData = canvas.toDataURL('image/jpeg', 0.95);
          var imgH_mm = (canvas.height / canvas.width) * CONTENT_W_MM;
          if (current > 0) pdf.addPage(config.pageSize, config.orientation);
          pdf.addImage(imgData, 'JPEG', MARGIN.left, MARGIN.top, CONTENT_W_MM, imgH_mm);
          current++;
          setTimeout(next, 0);
        })
        .catch(function(e) { fail('Render error on page ' + (current + 1), e); });
    }

    function finish(pdf, totalPages) {
      setProgress('Finalizing…', 100);

      // Footers
      for (var i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(7);
        pdf.setTextColor(160, 160, 160);
        pdf.text(footerLabel, MARGIN.left, PAGE_H_MM - 4);
        pdf.text(
          'Page ' + i + ' of ' + totalPages,
          PAGE_W_MM - MARGIN.right,
          PAGE_H_MM - 4,
          { align: 'right' }
        );
      }

      // Output as PDF embed
      var blob = pdf.output('blob');
      var pdfBlob = new Blob([blob], { type: 'application/pdf' });
      var pdfUrl  = URL.createObjectURL(pdfBlob);
      document.title = filename;
      document.body.innerHTML =
        '<embed src="' + pdfUrl + '" type="application/pdf" ' +
        'style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;">';
      document.body.style.cssText =
        'margin:0;padding:0;overflow:hidden;background:#525659;';
      (window.opener || window.parent).postMessage('pdf-preview-ready', '*');
    }

    next();
  });
}

      // Kick off after page load + slight delay so layout settles
      if (document.readyState === 'complete') {
        setTimeout(start, 100);
      } else {
        window.addEventListener('load', function() { setTimeout(start, 100); });
      }
    })();
  <\/script>
</body>
</html>`;
}
