import { esc, fmt, PdfConfig } from '../../../../services/form/report-pdf-generator';

export interface MrnTrackerPdfFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  materialName?: string;
}

// ── Column labels & alignment ─────────────────────────────────────────────────

const LABEL: Record<string, string> = {
  projectName:     'Project Name',
  siteName:        'Site Name',
  mrnNo:           'MRN No',
  sno:             'S.No',
  material:        'Material',
  unit:            'Unit',
  reqQty:          'Req Qty',
  mrnDate:         'MRN Date',
  mrnTime:         'MRN Time',
  mrnPreparedBy:   'MRN Prepared By',
  verifyDate:      'Verified Date',
  verifyTime:      'Verified Time',
  verifyBy:        'Verified By',
  preAppovedDate:  'Pre-App Date',
  preApprovedTime: 'Pre-App Time',
  preApprovedBy:   'Pre-App By',
  approveDate:     'Approved Date',
  approvedTime:    'Approved Time',
  approvedBy:      'Approved By',
  appQty:          'App Qty',
  poDate:          'PO Date',
  poTime:          'PO Time',
  poNo:            'PO No',
  poQty:           'PO Qty',
  poBy:            'PO By',
  poVerifyDate:    'PO Vfy Date',
  poVerifyTime:    'PO Vfy Time',
  poVerifyBy:      'PO Vfy By',
  poAppDate:       'PO App Date',
  poAppBy:         'PO App By',
  invoiceDate:     'Invoice Date',
  invoiceNo:       'Invoice No',
  inwardDate:      'Inward Date',
  inwardNo:        'Inward No',
  inwQty:          'Inw Qty',
  inwardBy:        'Inward By',
};

const ALIGN: Record<string, string> = {
  sno:             'center',
  reqQty:          'right',
  appQty:          'right',
  poQty:           'right',
  inwQty:          'right',
  unit:            'center',
  mrnTime:         'center',
  verifyTime:      'center',
  preApprovedTime: 'center',
  approvedTime:    'center',
  poTime:          'center',
  poVerifyTime:    'center',
  mrnDate:         'center',
  verifyDate:      'center',
  preAppovedDate:  'center',
  approveDate:     'center',
  poDate:          'center',
  poVerifyDate:    'center',
  poAppDate:       'center',
  invoiceDate:     'center',
  inwardDate:      'center',
};

// ── Page section definitions ──────────────────────────────────────────────────

interface ColGroup {
  title: string;
  bg: string;
  cols: string[];
}

interface PageSection {
  pageLabel: string;
  groups: ColGroup[];
}

const PAGE_SECTIONS: PageSection[] = [
  {
    pageLabel: 'Section 1 — MRN Details & MRN Indent',
    groups: [
      { title: 'MRN Details', bg: '#1e3a8a', cols: ['projectName', 'siteName', 'mrnNo', 'sno', 'material', 'unit', 'reqQty'] },
      { title: 'MRN Indent',  bg: '#1e3a8a', cols: ['mrnDate', 'mrnTime', 'mrnPreparedBy'] },
    ],
  },
  {
    pageLabel: 'Section 2 — Verification, Pre-Approval & Approval',
    groups: [
      { title: 'REFERENCE',    bg: '#374151', cols: ['projectName', 'mrnNo', 'sno'] },
      { title: 'VERIFICATION', bg: '#1e3a8a', cols: ['verifyDate', 'verifyTime', 'verifyBy'] },
      { title: 'PRE-APPROVAL', bg: '#1e3a8a', cols: ['preAppovedDate', 'preApprovedTime', 'preApprovedBy'] },
      { title: 'APPROVAL',     bg: '#1e3a8a', cols: ['approveDate', 'approvedTime', 'approvedBy', 'appQty'] },
    ],
  },
  {
    pageLabel: 'Section 3 — PO Details, PO Verification & PO Approval',
    groups: [
      { title: 'REFERENCE',       bg: '#374151', cols: ['projectName', 'mrnNo', 'sno'] },
      { title: 'PO DETAILS',      bg: '#1e3a8a', cols: ['poDate', 'poTime', 'poNo', 'poQty', 'poBy'] },
      { title: 'PO VERIFICATION', bg: '#1e3a8a', cols: ['poVerifyDate', 'poVerifyTime', 'poVerifyBy'] },
      { title: 'PO APPROVAL',     bg: '#1e3a8a', cols: ['poAppDate', 'poAppBy'] },
    ],
  },
  {
    pageLabel: 'Section 4 — Invoice & Inward',
    groups: [
      { title: 'REFERENCE', bg: '#374151', cols: ['projectName', 'mrnNo', 'sno'] },
      { title: 'INVOICE',   bg: '#1e3a8a', cols: ['invoiceDate', 'invoiceNo'] },
      { title: 'INWARD',    bg: '#1e3a8a', cols: ['inwardDate', 'inwardNo', 'inwQty', 'inwardBy'] },
    ],
  },
];

// ── Shared CSS (matching report-pdf-generator style) ──────────────────────────

const SHARED_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 0;
    background: #f1f5f9;
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    color: #1e293b;
  }

  /* ── Loader ──────────────────────────────────────────────────────────── */
  #loader {
    position: fixed; inset: 0;
    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #ede9fe 100%);
    background-size: 200% 200%;
    animation: gradient-shift 8s ease infinite;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    z-index: 9999; overflow: hidden;
  }
  @keyframes gradient-shift {
    0%   { background-position: 0% 50%; }
    50%  { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
  #loader::before, #loader::after {
    content: ''; position: absolute; border-radius: 50%;
    filter: blur(60px); opacity: 0.4;
    animation: float 6s ease-in-out infinite; pointer-events: none;
  }
  #loader::before { width:280px;height:280px;background:#60a5fa;top:15%;left:15%; }
  #loader::after  { width:320px;height:320px;background:#a78bfa;bottom:10%;right:12%;animation-delay:-3s; }
  @keyframes float {
    0%,100% { transform: translate(0,0) scale(1); }
    33%     { transform: translate(40px,-40px) scale(1.1); }
    66%     { transform: translate(-30px,30px) scale(0.95); }
  }
  .loader-card {
    position: relative; z-index: 2;
    background: rgba(255,255,255,0.85);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255,255,255,0.6); border-radius: 20px;
    padding: 36px 48px;
    box-shadow: 0 20px 60px rgba(30,58,138,0.15), 0 0 0 1px rgba(255,255,255,0.5);
    display: flex; flex-direction: column; align-items: center; min-width: 280px;
    animation: card-enter 0.6s cubic-bezier(0.34,1.56,0.64,1);
  }
  @keyframes card-enter {
    0%   { opacity:0; transform:translateY(20px) scale(0.95); }
    100% { opacity:1; transform:translateY(0) scale(1); }
  }
  .spinner { width:56px;height:56px;position:relative;margin-bottom:20px; }
  .spinner::before, .spinner::after {
    content:'';position:absolute;inset:0;border-radius:50%;border:3px solid transparent;
  }
  .spinner::before { border-top-color:#2563eb;border-right-color:#2563eb;animation:spin 1s cubic-bezier(0.5,0.1,0.5,1) infinite; }
  .spinner::after  { border-bottom-color:#a78bfa;border-left-color:#a78bfa;animation:spin 1.4s cubic-bezier(0.5,0.1,0.5,1) infinite reverse;inset:6px; }
  @keyframes spin  { to { transform:rotate(360deg); } }
  #loader .label {
    background: linear-gradient(90deg,#1e3a8a,#6d28d9,#1e3a8a);
    background-size:200% auto;
    -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
    font-weight:700;font-size:16px;animation:shimmer 3s linear infinite;
  }
  @keyframes shimmer { to { background-position:200% center; } }
  #loader .sub { color:#64748b;font-size:12px;margin-top:6px;animation:pulse-fade 2s ease-in-out infinite; }
  @keyframes pulse-fade { 0%,100%{opacity:0.6;} 50%{opacity:1;} }
  #loader .progress {
    color:#2563eb;font-size:12px;margin-top:16px;font-weight:600;
    padding:6px 14px;background:rgba(37,99,235,0.1);border-radius:999px;transition:transform 0.2s ease;
  }
  #loader .progress.bump { animation:bump 0.3s ease; }
  @keyframes bump { 0%{transform:scale(1);} 50%{transform:scale(1.08);} 100%{transform:scale(1);} }
  .progress-bar { width:220px;height:4px;background:rgba(37,99,235,0.1);border-radius:999px;margin-top:14px;overflow:hidden; }
  .progress-bar-fill {
    height:100%;
    background:linear-gradient(90deg,#2563eb,#a78bfa,#2563eb);background-size:200% 100%;
    border-radius:999px;width:0%;transition:width 0.4s cubic-bezier(0.4,0,0.2,1);
    animation:bar-shine 2s linear infinite;
  }
  @keyframes bar-shine { to { background-position:-200% 0; } }

  /* ── Report header ───────────────────────────────────────────────────── */
  .report-header {
    display:flex;align-items:center;justify-content:space-between;
    border-bottom:3px solid #1d4ed8;padding:14px 0 10px;margin-bottom:12px;
  }
  .report-header-left h1 { font-size:18px;font-weight:700;color:#1e3a8a;margin:0;line-height:1.2; }
  .report-header-left p  { font-size:9px;font-weight:600;color:#94a3b8;margin:4px 0 0;line-height:1; }
  .report-header-right   { display:flex;flex-direction:column;align-items:flex-end;gap:4px; }
  .date-pill {
    display:inline-flex;align-items:center;height:22px;padding:0 12px;
    background:#1d4ed8;color:#fff;font-weight:700;font-size:11px;
    border-radius:11px;line-height:1;white-space:nowrap;
  }
  .gen-date { font-size:10px;color:#64748b;line-height:1.2; }

  /* ── Filter pills ────────────────────────────────────────────────────── */
  .filter-grid { display:flex;gap:24px;padding:0 0 10px; }
  .filter-pill { display:flex;flex-direction:column;gap:2px; }
  .filter-label { font-size:8px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#475569; }
  .filter-value { font-size:10px;font-weight:700;color:#1e293b; }

  /* ── Section sub-header ──────────────────────────────────────────────── */
  .section-header {
    display:flex;align-items:center;justify-content:space-between;
    border-bottom:2px solid #1e3a8a;padding-bottom:5px;margin-bottom:6px;
  }
  .section-header-label { font-size:10px;font-weight:700;color:#1e3a8a;letter-spacing:0.03em; }
  .section-header-date  { font-size:8px;color:#64748b; }

  /* ── Table ───────────────────────────────────────────────────────────── */
  table.report-table {
    border-collapse:collapse;width:100%;table-layout:fixed;
  }
  table.report-table thead th.group-th {
    color:#fff;padding:5px 8px;text-align:center;
    font-size:9.5px;font-weight:700;letter-spacing:0.06em;
    border:1px solid rgba(255,255,255,0.2);
  }
  table.report-table thead th.col-th {
    background:#2563eb;color:#fff;padding:4px 5px;
    font-size:8.5px;font-weight:600;
    border:1px solid #1d4ed8;word-break:break-word;white-space:normal;
    vertical-align:middle;
  }
  table.report-table tbody td {
    padding:3px 5px;font-size:8px;line-height:1.4;
    color:#374151;border:1px solid #e2e8f0;
    word-break:break-word;white-space:normal;vertical-align:top;
  }
  table.report-table tbody tr:nth-child(even) td { background:#f8fafc; }
  table.report-table tbody tr:nth-child(odd)  td { background:#ffffff; }

  /* ── PDF stage ───────────────────────────────────────────────────────── */
  #pdf-stage {
    position:fixed;left:-99999px;top:0;
    background:#fff;padding:0;box-sizing:border-box;
    font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#1e293b;
  }
  #pdf-stage .page-inner { padding:12px 14px; }
`;

// ── Section table HTML builder (TypeScript side) ──────────────────────────────

function buildSectionTableHtml(section: PageSection, reportData: any[]): string {
  const allCols  = section.groups.flatMap(g => g.cols);
  const colCount = allCols.length;
  const colPct   = (100 / colCount).toFixed(2);

  const colgroup = allCols.map(() => `<col style="width:${colPct}%;"/>`).join('');

  const groupThs = section.groups.map(g =>
    `<th class="group-th" colspan="${g.cols.length}" style="background:${g.bg};">${esc(g.title)}</th>`
  ).join('');

  const colThs = allCols.map(col =>
    `<th class="col-th" style="text-align:${ALIGN[col] || 'left'};">${esc(LABEL[col] ?? col)}</th>`
  ).join('');

  return `<table class="report-table">
    <colgroup>${colgroup}</colgroup>
    <thead>
      <tr>${groupThs}</tr>
      <tr>${colThs}</tr>
    </thead>
    <tbody>__ROWS_PLACEHOLDER__</tbody>
  </table>`;
}

function buildSectionRows(section: PageSection, reportData: any[]): string {
  const allCols = section.groups.flatMap(g => g.cols);
  if (reportData.length === 0) {
    return `<tr><td colspan="${allCols.length}" style="text-align:center;padding:16px;color:#9ca3af;font-size:10px;">No data available</td></tr>`;
  }
  return reportData.map((row, i) => {
    const bg    = i % 2 === 0 ? '#ffffff' : '#f8fafc';
    const cells = allCols.map(col => {
      const val   = row[col] ?? '-';
      const align = ALIGN[col] || 'left';
      return `<td style="background:${bg};text-align:${align};">${esc(String(val))}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
  }).join('');
}

// ── Main HTML builder ─────────────────────────────────────────────────────────

function buildHtml(reportData: any[], filters: MrnTrackerPdfFilters, config: PdfConfig): string {
  const filename  = 'MRN_Request_Tracker_Report.pdf';
  const genDate   = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fromLabel = fmt(filters.fromDate ?? '');
  const toLabel   = fmt(filters.toDate ?? '');

  // Build per-section data to inject into JS
  const sectionsJson = PAGE_SECTIONS.map(section => ({
    pageLabel:    section.pageLabel,
    tableHtml:    buildSectionTableHtml(section, reportData),   // table shell (no rows)
    allRowsHtml:  buildSectionRows(section, reportData),        // all rows HTML
    sectionHeader: `<div class="section-header">
      <span class="section-header-label">${esc(section.pageLabel)}</span>
      <span class="section-header-date">${fromLabel} — ${toLabel}</span>
    </div>`,
  }));

  const headerHtml = `
  <div class="report-header">
    <div class="report-header-left">
      <h1>MRN Request Tracker Report</h1>
      <p>Material Request Tracker Details</p>
    </div>
    <div class="report-header-right">
      <span class="date-pill">${fromLabel} &mdash; ${toLabel}</span>
      <span class="gen-date">Generated: ${genDate}</span>
    </div>
  </div>
  <div class="filter-grid">
    <div class="filter-pill">
      <span class="filter-label">Project</span>
      <span class="filter-value">${esc(filters.projectName || 'All')}</span>
    </div>
    <div class="filter-pill">
      <span class="filter-label">Site</span>
      <span class="filter-value">${esc(filters.siteName || 'All')}</span>
    </div>
    <div class="filter-pill">
      <span class="filter-label">Material</span>
      <span class="filter-value">${esc(filters.materialName || 'All')}</span>
    </div>
  </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>MRN Request Tracker Report</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"><\/script>
  <style>${SHARED_CSS}</style>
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
    var config      = ${JSON.stringify(config)};
    var filename    = ${JSON.stringify(filename)};
    var footerLabel = 'MRN Request Tracker Report';
    var headerHTML  = ${JSON.stringify(headerHtml)};
    var sections    = ${JSON.stringify(sectionsJson)};

    // ── Page geometry (identical to report-pdf-generator) ────────────────
    var PAGE_SIZES = {
      a4:     { w: 297,   h: 210 },
      a3:     { w: 420,   h: 297 },
      letter: { w: 279.4, h: 215.9 },
      legal:  { w: 355.6, h: 215.9 }
    };
    var ps           = PAGE_SIZES[config.pageSize] || PAGE_SIZES.a3;
    var PAGE_W_MM    = config.orientation === 'landscape' ? ps.w : ps.h;
    var PAGE_H_MM    = config.orientation === 'landscape' ? ps.h : ps.w;
    var MARGIN       = { top: 6, right: 6, bottom: 10, left: 6 };
    var CONTENT_W_MM = PAGE_W_MM - MARGIN.left - MARGIN.right;
    var CONTENT_H_MM = PAGE_H_MM - MARGIN.top  - MARGIN.bottom;
    var MM_TO_PX     = 3.7795275591;
    var PAGE_W_PX    = Math.floor(CONTENT_W_MM * MM_TO_PX);
    var PAGE_H_PX    = Math.floor(CONTENT_H_MM * MM_TO_PX);

    var progressEl  = document.getElementById('progress');
    var progressBar = document.getElementById('progress-bar-fill');

    function setProgress(msg, pct) {
      if (progressEl) {
        progressEl.textContent = msg;
        progressEl.classList.remove('bump');
        void progressEl.offsetWidth;
        progressEl.classList.add('bump');
      }
      if (progressBar && typeof pct === 'number')
        progressBar.style.width = Math.min(100, Math.max(0, pct)) + '%';
    }

    function fail(msg, err) {
      console.error('[PDF]', msg, err || '');
      (window.opener || window.parent).postMessage('pdf-error', '*');
    }

    function waitForLibs(cb) {
      var n = 0;
      var t = setInterval(function () {
        if (typeof html2canvas !== 'undefined' && window.jspdf && window.jspdf.jsPDF) {
          clearInterval(t); cb(null); return;
        }
        if (++n > 60) { clearInterval(t); cb(new Error('Libraries failed to load')); }
      }, 200);
    }

    // ── Build page HTML for one section ──────────────────────────────────
    function buildPageHTML(sectionIdx, isFirstPage, rowsHtml) {
      var sec      = sections[sectionIdx];
      var tableHtml = sec.tableHtml.replace('__ROWS_PLACEHOLDER__', rowsHtml);
      return '<div class="page-inner">' +
        (isFirstPage ? headerHTML : '') +
        sec.sectionHeader +
        tableHtml +
      '</div>';
    }

    // ── Parse rows HTML into individual <tr> strings ──────────────────────
    function parseRows(html) {
      var tmp = document.createElement('tbody');
      tmp.innerHTML = html;
      var arr = [];
      for (var i = 0; i < tmp.children.length; i++) arr.push(tmp.children[i].outerHTML);
      return arr;
    }

    // ── Greedy row packer — same algorithm as report-pdf-generator ────────
    function paginateSection(stage, sectionIdx, isFirstGlobal) {
      var allRows = parseRows(sections[sectionIdx].allRowsHtml);
      var pages   = [];
      var idx     = 0;
      var pageNum = 0;
      var safety  = 2000;

      while (idx < allRows.length && safety-- > 0) {
        var isFirst         = isFirstGlobal && (pageNum === 0);
        var rowsForThisPage = [];

        // Measure chrome height (header + section header + empty table)
        stage.innerHTML = buildPageHTML(sectionIdx, isFirst, '');

        while (idx < allRows.length) {
          rowsForThisPage.push(allRows[idx]);
          stage.innerHTML = buildPageHTML(sectionIdx, isFirst, rowsForThisPage.join(''));

          if (stage.scrollHeight > PAGE_H_PX) {
            if (rowsForThisPage.length > 1) {
              rowsForThisPage.pop();
              stage.innerHTML = buildPageHTML(sectionIdx, isFirst, rowsForThisPage.join(''));
            } else {
              // Single oversized row — keep it, move on
              idx++;
            }
            break;
          }
          idx++;
        }

        pages.push({ html: stage.innerHTML });
        pageNum++;
      }

      return pages;
    }

    function renderPage(stage, pageHtml) {
      stage.innerHTML = pageHtml;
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
        scrollY:         0,
      });
    }

    function start() {
      setProgress('Loading libraries…', 5);
      waitForLibs(function (err) {
        if (err) { fail(err.message); return; }

        var jsPDF = window.jspdf.jsPDF;
        var stage = document.createElement('div');
        stage.id  = 'pdf-stage';
        stage.style.width = PAGE_W_PX + 'px';
        document.body.appendChild(stage);

        setProgress('Calculating pages…', 10);

        // Paginate all sections; first section gets the report header on page 1
        var allPages = [];
        for (var si = 0; si < sections.length; si++) {
          var sectionPages = paginateSection(stage, si, si === 0);
          for (var pi = 0; pi < sectionPages.length; pi++) allPages.push(sectionPages[pi]);
        }

        var pdf = new jsPDF({ unit: 'mm', format: config.pageSize, orientation: config.orientation });

        var current = 0;
        function next() {
          if (current >= allPages.length) { finish(pdf, allPages.length); return; }
          setProgress(
            'Rendering page ' + (current + 1) + ' of ' + allPages.length,
            15 + ((current + 1) / allPages.length) * 80
          );
          renderPage(stage, allPages[current].html)
            .then(function (canvas) {
              var imgData = canvas.toDataURL('image/jpeg', 0.95);
              var imgH_mm = (canvas.height / canvas.width) * CONTENT_W_MM;
              if (current > 0) pdf.addPage(config.pageSize, config.orientation);
              pdf.addImage(imgData, 'JPEG', MARGIN.left, MARGIN.top, CONTENT_W_MM, imgH_mm);
              current++;
              setTimeout(next, 0);
            })
            .catch(function (e) { fail('Render error on page ' + (current + 1), e); });
        }

        function finish(pdf, totalPages) {
          setProgress('Finalizing…', 100);
          for (var i = 1; i <= totalPages; i++) {
            pdf.setPage(i);
            pdf.setFontSize(7);
            pdf.setTextColor(160, 160, 160);
            pdf.text(footerLabel, MARGIN.left, PAGE_H_MM - 4);
            pdf.text('Page ' + i + ' of ' + totalPages, PAGE_W_MM - MARGIN.right, PAGE_H_MM - 4, { align: 'right' });
          }
          var blob   = pdf.output('blob');
          var pdfUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          document.title = filename;
          document.body.innerHTML = '<embed src="' + pdfUrl + '" type="application/pdf" style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;">';
          document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#525659;';
          (window.opener || window.parent).postMessage('pdf-preview-ready', '*');
        }

        next();
      });
    }

    if (document.readyState === 'complete') setTimeout(start, 100);
    else window.addEventListener('load', function () { setTimeout(start, 100); });
  })();
  <\/script>
</body>
</html>`;
}

// ── Public API ────────────────────────────────────────────────────────────────

export function generateMrnTrackerPDF(
  reportData: any[],
  _selectedColumns: string[],
  filters: MrnTrackerPdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 9 },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const isMobile = !!sessionStorage.getItem('mobile_report_session');
    const html     = buildHtml(reportData, filters, config);

    if (!isMobile) {
      const win = window.open('', '_blank');
      if (!win) { reject(new Error('Popup blocked')); return; }
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:9999;border:none;';
      document.body.appendChild(iframe);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url  = URL.createObjectURL(blob);
      iframe.onload = () => setTimeout(() => URL.revokeObjectURL(url), 5000);
      iframe.src = url;
    }

    attachMessageHandler(resolve, reject);
  });
}

function attachMessageHandler(resolve: () => void, reject?: (e: Error) => void): void {
  const handler = (e: MessageEvent) => {
    if (e.data === 'pdf-preview-ready' || e.data === 'pdf-error') {
      window.removeEventListener('message', handler);
      if (e.data === 'pdf-error' && reject) reject(new Error('PDF generation failed'));
      else resolve();
    }
  };
  window.addEventListener('message', handler);
  setTimeout(() => { window.removeEventListener('message', handler); resolve(); }, 120000);
}