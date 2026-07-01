import { esc, fmt, PdfConfig } from '../../../../services/form/report-pdf-generator';

export interface AttendancePdfFilters {
  fromDate: string;
  toDate: string;
  companyName: string;
  type: 'A' | 'I';
  clientType?: string;
}

const STATUS_SYMBOL: Record<string, string> = { P: '✓', A: '☓', L: '☓', H: 'H', WO: '☰' };
const STATUS_COLOR:  Record<string, string> = { P: 'LimeGreen', A: '#e53e3e', L: '#e53e3e', H: '#e53e3e', WO: '#6b7280' };

const EMPCODE_MM     = 16;
const NAME_MM        = 35;
const DATE_MM        = 5.79;
const CHUNK          = 31;

const SUMMARY_MM_OLD = [10, 10];
const SUMMARY_MM_NEW = [10, 10, 13, 13];

const TH  = `background:#2563eb;color:#fff;font-size:9px;font-weight:600;padding:4px 3px;
  text-align:center;vertical-align:middle;border:none;
  border-right:1px solid rgba(255,255,255,0.3);white-space:nowrap;`;
const TH2 = `background:#2563eb;color:#fff;font-size:9px;font-weight:600;padding:4px 3px;
  text-align:center;vertical-align:middle;border:none;
  border-right:1px solid rgba(255,255,255,0.3);white-space:nowrap;`;

const th  = (l: string, a = 'center', e = '') => `<th style="${TH}text-align:${a};${e}">${l}</th>`;
const th2 = (l: string, a = 'center', e = '') => `<th style="${TH2}text-align:${a};${e}">${l}</th>`;

function tdS(bg: string) {
  return `padding:5px 3px;border-right:1px solid #d1d5db;border-bottom:1px solid #d1d5db;
    font-size:9px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;
    vertical-align:middle;color:#374151;background:${bg};`;
}

const NEW_LAYOUT_CLIENT_TYPES = new Set(['A']);

// ── Type A: Attendance table body (rows only, no wrapping table) ─────────────

function buildAttendanceRows(
  companyGroups: any[],
  dates: string[],
  isLast: boolean,
  clientType: string,
  showCompany: boolean,
  colCount: number,
): string {
  const isNewLayout = NEW_LAYOUT_CLIENT_TYPES.has(clientType);
  const SUMMARY_MM  = isNewLayout ? SUMMARY_MM_NEW : SUMMARY_MM_OLD;
  const hasData     = companyGroups.some(g => (g.employees || []).length > 0);

  if (!hasData) {
    return `<tr><td colspan="999" style="text-align:center;padding:16px;color:#9ca3af;font-size:10px;border:1px solid #e2e8f0;">No data available</td></tr>`;
  }

  let rows = '';
  companyGroups.forEach(companyGroup => {
    if (showCompany) {
      rows += `<tr class="group-header">
        <td colspan="${colCount}" style="padding:5px 8px;font-size:10px;font-weight:600;color:#1e3a5f;
            background:#dbeafe;border:none;border-bottom:1px solid #bfdbfe;">
          Company : ${esc((companyGroup.companyName || '').trim())}
        </td>
      </tr>`;
    }
    (companyGroup.employees || []).forEach((emp: any) => {
      const bg = '#ffffff';
      const dayCells = dates.map(d => {
        const raw = (emp.days?.[d] ?? '').trim();
        const sym = STATUS_SYMBOL[raw] || '';
        const col = STATUS_COLOR[raw]  || '';
        if (!sym) return `<td style="${tdS(bg)}"></td>`;
        return `<td style="${tdS(bg)}text-align:center;"><span style="color:${col};font-weight:600;">${sym}</span></td>`;
      }).join('');

      const sumCells = isLast
        ? (isNewLayout
            ? [
                { v: emp.salaryDays ?? 0, a: 'right'  },
                { v: emp.leaveDays  ?? 0, a: 'right'  },
                { v: emp.hrs        ?? 0, a: 'center' },
                { v: emp.mins       ?? 0, a: 'center' },
              ]
            : [
                { v: emp.salaryDays ?? 0, a: 'right' },
                { v: emp.leaveDays  ?? 0, a: 'right' },
              ]
          ).map(c => `<td style="${tdS(bg)}text-align:${c.a};">${c.v}</td>`).join('')
        : '';

      rows += `<tr>
        <td style="${tdS(bg)}text-align:left;padding-left:8px;border-left:1px solid #d1d5db;">${esc(emp.empCode || '')}</td>
        <td style="${tdS(bg)}text-align:left;padding-left:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(emp.employeeName || '')}</td>
        ${dayCells}${sumCells}
      </tr>`;
    });
  });

  return rows;
}

// ── Type I: In & Out table body (rows only) ──────────────────────────────────

const SNO_I_MM     = 7;
const EMPCODE_I_MM = 12;
const NAME_I_MM    = 45;
const IN_MM        = 5;
const OUT_MM       = 5;
const CHUNK_I      = 20;

const STATUS_SYMBOL_I: Record<string, string> = { P: '✓', A: '✗' };
const STATUS_COLOR_I:  Record<string, string> = { P: 'LimeGreen', A: 'Red' };

function buildInOutRows(
  companyGroups: any[],
  dates: string[],
  showCompany: boolean,
  colCount: number,
  snoStart: number,
): { html: string; snoEnd: number } {
  const hasData = companyGroups.some(g => (g.employees || []).length > 0);

  if (!hasData) {
    return {
      html: `<tr><td colspan="999" style="text-align:center;padding:16px;color:#9ca3af;font-size:10px;border:1px solid #e2e8f0;">No data available</td></tr>`,
      snoEnd: snoStart,
    };
  }

  let rows   = '';
  let sno    = snoStart;
  let rowIdx = 0;

  const cell = (raw: string, bg: string) => {
    const sym = STATUS_SYMBOL_I[raw] || '';
    const col = STATUS_COLOR_I[raw]  || '';
    return sym
      ? `<td style="${tdS(bg)}text-align:center;"><span style="color:${col};font-weight:700;">${sym}</span></td>`
      : `<td style="${tdS(bg)}"></td>`;
  };

  companyGroups.forEach(companyGroup => {
    if (showCompany) {
      rows += `<tr class="group-header">
        <td colspan="${colCount}" style="padding:5px 8px;font-size:10px;font-weight:600;color:#1e3a5f;
            background:#dbeafe;border:none;border-bottom:1px solid #bfdbfe;">
          Company : ${esc((companyGroup.companyName || '').trim())}
        </td>
      </tr>`;
    }
    (companyGroup.employees || []).forEach((emp: any) => {
      const bg       = rowIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const dayCells = dates.flatMap(d => {
        const day = emp.days?.[d] ?? {};
        return [cell((day.inStatus ?? '').trim(), bg), cell((day.outStatus ?? '').trim(), bg)];
      }).join('');

      rows += `<tr>
        <td style="${tdS(bg)}text-align:center;border-left:1px solid #d1d5db;">${sno++}</td>
        <td style="${tdS(bg)}text-align:center;">${esc(emp.empCode || '')}</td>
        <td style="${tdS(bg)}text-align:left;padding-left:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(emp.employeeName || '')}</td>
        ${dayCells}
      </tr>`;
      rowIdx++;
    });
  });

  return { html: rows, snoEnd: sno };
}

// ── Shared CSS (injected into the generated page) ────────────────────────────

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
    100% { opacity:1; transform:translateY(0)    scale(1);    }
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

  /* ── Table ───────────────────────────────────────────────────────────── */
  table.report-table {
    border-collapse:collapse;width:100%;table-layout:fixed;border:1px solid #d1d5db;
  }
  table.report-table thead th {
    background:#2563eb;color:#fff;font-size:9px;font-weight:600;
    padding:4px 3px;line-height:1.3;vertical-align:middle;text-align:center;
    border:none;border-right:1px solid rgba(255,255,255,0.3);white-space:nowrap;
  }
  table.report-table thead th:last-child { border-right:none; }
  table.report-table tbody td {
    padding:5px 3px;font-size:9px;line-height:1.4;vertical-align:middle;
    color:#374151;border-right:1px solid #d1d5db;border-bottom:1px solid #d1d5db;
  }
  table.report-table tbody tr.group-header td {
    background:#dbeafe;font-weight:600;color:#1e3a5f;
    border:none;border-bottom:1px solid #bfdbfe;
    padding:5px 8px;font-size:10px;
  }

  /* ── Chunk sub-header ────────────────────────────────────────────────── */
  .chunk-header {
    display:flex;align-items:center;justify-content:space-between;
    border-bottom:2px solid #1e3a8a;padding-bottom:5px;margin-bottom:6px;
  }
  .chunk-header-label { font-size:10px;font-weight:700;color:#1e3a8a; }
  .chunk-header-date  { font-size:8px;color:#64748b; }

  /* ── Filter pills ────────────────────────────────────────────────────── */
  .filter-grid { display:flex;gap:24px;padding:8px 0 10px; }
  .filter-pill { display:flex;flex-direction:column;gap:2px; }
  .filter-label { font-size:8px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#475569; }
  .filter-value { font-size:10px;font-weight:700;color:#1e293b; }

  /* ── Legend ──────────────────────────────────────────────────────────── */
  .legend { margin-top:6px;font-size:8px;color:#374151; }

  /* ── PDF stage ───────────────────────────────────────────────────────── */
  #pdf-stage {
    position:fixed;left:-99999px;top:0;
    background:#fff;padding:0;box-sizing:border-box;
    font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#1e293b;
  }
  #pdf-stage .page-inner { padding:12px 14px; }
`;

// ── Page HTML builders ────────────────────────────────────────────────────────

function buildAttendancePageHTML(
  isFirstPage: boolean,
  rowsHtml: string,
  headerHtml: string,
  theadHtml: string,
  colgroupHtml: string,
  legendHtml: string,
): string {
  return `<div class="page-inner">
    ${isFirstPage ? headerHtml : ''}
    <table class="report-table">
      ${colgroupHtml}
      <thead>${theadHtml}</thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    ${isFirstPage ? legendHtml : ''}
  </div>`;
}

// ── Main HTML builder for Type A ──────────────────────────────────────────────

function buildHtml(reportData: any[], filters: AttendancePdfFilters, config: PdfConfig): string {
  const genDate   = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fromLabel = fmt(filters.fromDate ?? '');
  const toLabel   = fmt(filters.toDate   ?? '');
  const filename  = 'Staff_Attendance_Report.pdf';
  const showCompany = !filters.companyName;
  const isNewLayout = NEW_LAYOUT_CLIENT_TYPES.has(filters.clientType || '');
  const SUMMARY_MM  = isNewLayout ? SUMMARY_MM_NEW : SUMMARY_MM_OLD;

  const firstEmp = reportData.length && (reportData[0].employees || []).length
    ? reportData[0].employees[0] : null;
  const allDates: string[] = firstEmp
    ? Object.keys(firstEmp.days || {}).sort() : [];

  const chunks: string[][] = [];
  for (let i = 0; i < allDates.length; i += CHUNK) chunks.push(allDates.slice(i, i + CHUNK));
  if (!chunks.length) chunks.push([]);

  const chunkLabel = (dates: string[]) => {
    if (!dates.length) return '';
    const f = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short' });
    return `${f(dates[0])} – ${f(dates[dates.length - 1])}`;
  };

  // Build per-chunk colgroup + thead + all rows HTML
  const chunksJson: any[] = chunks.map((chunk, ci) => {
    const isLast = ci === chunks.length - 1;
    const sumTotal = isLast ? SUMMARY_MM.reduce((s, w) => s + w, 0) : 0;
    const total    = EMPCODE_MM + NAME_MM + chunk.length * DATE_MM + sumTotal;
    const pct      = (mm: number) => (mm / total * 100).toFixed(2) + '%';

    const colgroup = `<colgroup>
      <col style="width:${pct(EMPCODE_MM)}"/>
      <col style="width:${pct(NAME_MM)}"/>
      ${chunk.map(() => `<col style="width:${pct(DATE_MM)}"/>`).join('')}
      ${isLast ? SUMMARY_MM.map(w => `<col style="width:${pct(w)}"/>`).join('') : ''}
    </colgroup>`;

    const hdrRow = `<tr>
      ${th('EMP Code', 'left', 'padding-left:8px;')}
      ${th('Employee Name', 'left')}
      ${chunk.map(d => `<th style="${TH}padding:4px 1px;font-size:8px;">${String(new Date(d).getDate()).padStart(2, '0')}</th>`).join('')}
      ${isLast
        ? isNewLayout
          ? [th('Salary<br>Days', 'left'), th('Leave<br>Days', 'left'), th('Hrs'), th('Mins')].join('')
          : [th('Salary<br>Days', 'left'), th('Leave<br>Days', 'left')].join('')
        : ''}
    </tr>`;

    const colCount = 2 + chunk.length + (isLast ? SUMMARY_MM.length : 0);
    const allRowsHtml = buildAttendanceRows(reportData, chunk, isLast, filters.clientType || '', showCompany, colCount);

    const chunkHdr = `<div class="chunk-header">
      <span class="chunk-header-label">Days: ${chunkLabel(chunk)}${chunks.length > 1 ? ` (Part ${ci + 1} of ${chunks.length})` : ''}</span>
      <span class="chunk-header-date">${fromLabel} — ${toLabel}</span>
    </div>`;

    return {
      colgroup,
      thead: hdrRow,
      allRowsHtml,
      chunkHeader: chunkHdr,
    };
  });

  const headerHtml = `
  <div class="report-header">
    <div class="report-header-left">
      <h1>Staff Attendance Report</h1>
      <p>Payroll Report</p>
    </div>
    <div class="report-header-right">
      <span class="date-pill">${fromLabel} &mdash; ${toLabel}</span>
      <span class="gen-date">Generated: ${genDate}</span>
    </div>
  </div>
  <div class="filter-grid">
    <div class="filter-pill"><span class="filter-label">Company</span><span class="filter-value">${esc(filters.companyName || 'All')}</span></div>
  </div>`;

  const legendHtml = `
  <div class="legend">
    <span style="color:LimeGreen;font-weight:700;">✓</span>&nbsp;Present &nbsp;&nbsp;
    <span style="color:#e53e3e;font-weight:700;">☓</span>&nbsp;Leave &nbsp;&nbsp;
    <span style="color:#e53e3e;font-weight:700;">H</span>&nbsp;Half Day &nbsp;&nbsp;
    <span style="color:#6b7280;font-weight:700;">☰</span>&nbsp;Resigned
  </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Staff Attendance Report</title>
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
    var footerLabel = 'Staff Attendance Report';
    var headerHTML  = ${JSON.stringify(headerHtml)};
    var legendHTML  = ${JSON.stringify(legendHtml)};
    var chunks      = ${JSON.stringify(chunksJson)};

    // Page geometry — same as report-pdf-generator
    var PAGE_SIZES = {
      a4:     { w: 297,   h: 210 },
      a3:     { w: 420,   h: 297 },
      letter: { w: 279.4, h: 215.9 },
      legal:  { w: 355.6, h: 215.9 }
    };
    var ps       = PAGE_SIZES[config.pageSize] || PAGE_SIZES.a4;
    var PAGE_W_MM = config.orientation === 'landscape' ? ps.w : ps.h;
    var PAGE_H_MM = config.orientation === 'landscape' ? ps.h : ps.w;
    var MARGIN    = { top: 6, right: 6, bottom: 10, left: 6 };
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
      if (progressBar && typeof pct === 'number') {
        progressBar.style.width = Math.min(100, Math.max(0, pct)) + '%';
      }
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

    // Build page HTML for one chunk
    function buildPageHTML(chunkIdx, isFirstPage, rowsHtml) {
      var chunk = chunks[chunkIdx];
      return '<div class="page-inner">' +
        (isFirstPage ? headerHTML : '') +
        chunk.chunkHeader +
        '<table class="report-table">' +
          chunk.colgroup +
          '<thead><tr>' + chunk.thead + '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
        (isFirstPage ? legendHTML : '') +
      '</div>';
    }

    function parseRows(html) {
      var tmp = document.createElement('tbody');
      tmp.innerHTML = html;
      var arr = [];
      for (var i = 0; i < tmp.children.length; i++) arr.push(tmp.children[i].outerHTML);
      return arr;
    }

    // Paginate a single chunk's rows — same algorithm as report-pdf-generator
    function paginateChunk(stage, chunkIdx, isFirstGlobal) {
      var allRows = parseRows(chunks[chunkIdx].allRowsHtml);
      var pages   = [];
      var idx     = 0;
      var pageNum = 0;
      var safety  = 1000;

      while (idx < allRows.length && safety-- > 0) {
        var isFirst = isFirstGlobal && (pageNum === 0);
        var rowsForThisPage = [];

        stage.innerHTML = buildPageHTML(chunkIdx, isFirst, '');

        while (idx < allRows.length) {
          rowsForThisPage.push(allRows[idx]);
          stage.innerHTML = buildPageHTML(chunkIdx, isFirst, rowsForThisPage.join(''));

          if (stage.scrollHeight > PAGE_H_PX) {
            if (rowsForThisPage.length > 1) {
              rowsForThisPage.pop();
              stage.innerHTML = buildPageHTML(chunkIdx, isFirst, rowsForThisPage.join(''));
            } else {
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
        scale: 2, useCORS: true, allowTaint: true,
        logging: false, backgroundColor: '#ffffff',
        windowWidth: PAGE_W_PX, width: PAGE_W_PX,
        height: Math.min(stage.scrollHeight, PAGE_H_PX),
        scrollX: 0, scrollY: 0
      });
    }

    function start() {
      setProgress('Loading libraries…', 5);
      waitForLibs(function (err) {
        if (err) { fail(err.message); return; }

        var jsPDF = window.jspdf.jsPDF;
        var stage = document.createElement('div');
        stage.id = 'pdf-stage';
        stage.style.width = PAGE_W_PX + 'px';
        document.body.appendChild(stage);

        setProgress('Calculating pages…', 10);

        // Paginate all chunks sequentially
        var allPages = [];
        for (var ci = 0; ci < chunks.length; ci++) {
          var chunkPages = paginateChunk(stage, ci, ci === 0);
          for (var pi = 0; pi < chunkPages.length; pi++) allPages.push(chunkPages[pi]);
        }

        var pdf = new jsPDF({
          unit: 'mm', format: config.pageSize, orientation: config.orientation
        });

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

// ── Main HTML builder for Type I (In & Out) ───────────────────────────────────

function buildHtmlI(reportData: any[], filters: AttendancePdfFilters, config: PdfConfig): string {
  const genDate   = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fromLabel = fmt(filters.fromDate ?? '');
  const toLabel   = fmt(filters.toDate   ?? '');
  const filename  = 'Staff_InOut_Report.pdf';
  const showCompany = !filters.companyName;

  const firstEmp = reportData.length && (reportData[0].employees || []).length
    ? reportData[0].employees[0] : null;
  const allDates: string[] = firstEmp
    ? Object.keys(firstEmp.days || {}).sort() : [];

  const chunks: string[][] = [];
  for (let i = 0; i < allDates.length; i += CHUNK_I) chunks.push(allDates.slice(i, i + CHUNK_I));
  if (!chunks.length) chunks.push([]);

  const chunkLabel = (dates: string[]) => {
    if (!dates.length) return '';
    const f = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short' });
    return `${f(dates[0])} – ${f(dates[dates.length - 1])}`;
  };

  const chunksJson: any[] = chunks.map((chunk, ci) => {
    const perDay   = IN_MM + OUT_MM;
    const total    = SNO_I_MM + EMPCODE_I_MM + NAME_I_MM + chunk.length * perDay;
    const pct      = (mm: number) => (mm / total * 100).toFixed(2) + '%';

    const colgroup = `<colgroup>
      <col style="width:${pct(SNO_I_MM)}"/>
      <col style="width:${pct(EMPCODE_I_MM)}"/>
      <col style="width:${pct(NAME_I_MM)}"/>
      ${chunk.flatMap(() => [`<col style="width:${pct(IN_MM)}"/>`, `<col style="width:${pct(OUT_MM)}"/>`]).join('')}
    </colgroup>`;

    const hdr1 = `<tr>
      <th colspan="2" style="${TH}">EMP</th>
      ${th('Employee Name', 'left')}
      ${chunk.map(d => `<th colspan="2" style="${TH}padding:4px 1px;font-size:8px;">${String(new Date(d).getDate()).padStart(2, '0')}</th>`).join('')}
    </tr>`;

    const hdr2 = `<tr>
      ${th2('SNo')}${th2('Code')}${th2('', 'left')}
      ${chunk.flatMap(() => [th2('In'), th2('Out')]).join('')}
    </tr>`;

    const colCount = 3 + chunk.length * 2;
    const { html: allRowsHtml } = buildInOutRows(reportData, chunk, showCompany, colCount, 1);

    const chunkHdr = `<div class="chunk-header">
      <span class="chunk-header-label">Days: ${chunkLabel(chunk)}${chunks.length > 1 ? ` (Part ${ci + 1} of ${chunks.length})` : ''}</span>
      <span class="chunk-header-date">${fromLabel} — ${toLabel}</span>
    </div>`;

    return { colgroup, thead: hdr1 + hdr2, allRowsHtml, chunkHeader: chunkHdr };
  });

  const headerHtml = `
  <div class="report-header">
    <div class="report-header-left">
      <h1>Staff In &amp; Out Report</h1>
      <p>Payroll Report</p>
    </div>
    <div class="report-header-right">
      <span class="date-pill">${fromLabel} &mdash; ${toLabel}</span>
      <span class="gen-date">Generated: ${genDate}</span>
    </div>
  </div>
  <div class="filter-grid">
    <div class="filter-pill"><span class="filter-label">Company</span><span class="filter-value">${esc(filters.companyName || 'All')}</span></div>
  </div>`;

  const legendHtml = `
  <div class="legend">
    <span style="color:LimeGreen;font-weight:700;">✓</span>&nbsp;Present &nbsp;&nbsp;
    <span style="color:#e53e3e;font-weight:700;">✗</span>&nbsp;Absent
  </div>`;

  // The JS is identical to Type A — reuse same engine, just different chunks data
  return buildEngineHtml(config, filename, 'Staff In & Out Report', headerHtml, legendHtml, chunksJson);
}

// ── Shared JS engine template (used by both Type A and Type I) ────────────────

function buildEngineHtml(
  config: PdfConfig,
  filename: string,
  footerLabel: string,
  headerHtml: string,
  legendHtml: string,
  chunksJson: any[],
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(filename)}</title>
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
    var footerLabel = ${JSON.stringify(footerLabel)};
    var headerHTML  = ${JSON.stringify(headerHtml)};
    var legendHTML  = ${JSON.stringify(legendHtml)};
    var chunks      = ${JSON.stringify(chunksJson)};

    var PAGE_SIZES = {
      a4:     { w: 297,   h: 210 },
      a3:     { w: 420,   h: 297 },
      letter: { w: 279.4, h: 215.9 },
      legal:  { w: 355.6, h: 215.9 }
    };
    var ps           = PAGE_SIZES[config.pageSize] || PAGE_SIZES.a4;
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

    function buildPageHTML(chunkIdx, isFirstPage, rowsHtml) {
      var chunk = chunks[chunkIdx];
      return '<div class="page-inner">' +
        (isFirstPage ? headerHTML : '') +
        chunk.chunkHeader +
        '<table class="report-table">' +
          chunk.colgroup +
          '<thead>' + chunk.thead + '</thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
        (isFirstPage ? legendHTML : '') +
      '</div>';
    }

    function parseRows(html) {
      var tmp = document.createElement('tbody');
      tmp.innerHTML = html;
      var arr = [];
      for (var i = 0; i < tmp.children.length; i++) arr.push(tmp.children[i].outerHTML);
      return arr;
    }

    function paginateChunk(stage, chunkIdx, isFirstGlobal) {
      var allRows = parseRows(chunks[chunkIdx].allRowsHtml);
      var pages   = [];
      var idx     = 0;
      var pageNum = 0;
      var safety  = 1000;

      while (idx < allRows.length && safety-- > 0) {
        var isFirst = isFirstGlobal && (pageNum === 0);
        var rowsForThisPage = [];

        stage.innerHTML = buildPageHTML(chunkIdx, isFirst, '');

        while (idx < allRows.length) {
          rowsForThisPage.push(allRows[idx]);
          stage.innerHTML = buildPageHTML(chunkIdx, isFirst, rowsForThisPage.join(''));

          if (stage.scrollHeight > PAGE_H_PX) {
            if (rowsForThisPage.length > 1) {
              rowsForThisPage.pop();
              stage.innerHTML = buildPageHTML(chunkIdx, isFirst, rowsForThisPage.join(''));
            } else {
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
        scale: 2, useCORS: true, allowTaint: true,
        logging: false, backgroundColor: '#ffffff',
        windowWidth: PAGE_W_PX, width: PAGE_W_PX,
        height: Math.min(stage.scrollHeight, PAGE_H_PX),
        scrollX: 0, scrollY: 0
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

        var allPages = [];
        for (var ci = 0; ci < chunks.length; ci++) {
          var cp = paginateChunk(stage, ci, ci === 0);
          for (var pi = 0; pi < cp.length; pi++) allPages.push(cp[pi]);
        }

        var pdf = new jsPDF({ unit:'mm', format:config.pageSize, orientation:config.orientation });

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

export function generateStaffAttendancePDF(
  reportData: any[],
  filters: AttendancePdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 8 },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const isMobile = !!sessionStorage.getItem('mobile_report_session');
    const html = buildHtml(reportData, filters, config);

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

export function generateStaffAttendanceInOutPDF(
  reportData: any[],
  filters: AttendancePdfFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 8 },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const isMobile = !!sessionStorage.getItem('mobile_report_session');
    const html = buildHtmlI(reportData, filters, config);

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