import { esc, PdfConfig } from '../../../../services/form/report-pdf-generator';

// ── Interfaces (re-exported for component use) ────────────────────────────────

export interface DateCount {
  rdate: string;
  counts: number;
}

export interface TypeEntry {
  typeName: string;
  data: DateCount[];
}

export interface ProjectEntry {
  projectName: string;
  typeName: TypeEntry[];
}

export interface CompanyEntry {
  companyName: string;
  projectName: ProjectEntry[];
}

export interface TypeColumn {
  typeName: string;
  dates: { raw: string; label: string }[];
}

export interface CompanyRow {
  kind: 'company';
  companyName: string;
}

export interface ProjectRow {
  kind: 'project';
  projectName: string;
  dateCells: (number | null)[][];
}

export type TableRow = CompanyRow | ProjectRow;

export interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

// ── Layout constants ──────────────────────────────────────────────────────────

const COMPANY_COL_MM = 38;
const PROJECT_COL_MM = 52;
const DATE_COL_MM    = 12;

const PAGE_CONTENT_WIDTH: Record<string, number> = {
  a3:     420 - 12,
  a4:     297 - 12,
  letter: 279.4 - 12,
  legal:  355.6 - 12,
};

// ── Style helpers ─────────────────────────────────────────────────────────────

function thStyle(align: 'left' | 'center'): string {
  return `padding:10px 6px;text-align:${align};vertical-align:middle;
    font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;
    white-space:nowrap;color:#fff;border:1px solid rgba(255,255,255,0.2);`;
}

function thDateStyle(isFirstOfType: boolean): string {
  return `padding:8px 2px;text-align:center;white-space:nowrap;
    font-size:8px;font-weight:600;color:#fff;border:1px solid rgba(255,255,255,0.2);
    ${isFirstOfType ? 'border-left:2px solid rgba(255,255,255,0.4);' : ''}`;
}

function tdStyle(): string {
  return `padding:4px 5px;border:1px solid #E2E8F0;font-size:9px;vertical-align:middle;`;
}

// ── Shared CSS ────────────────────────────────────────────────────────────────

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
    background: linear-gradient(90deg,#1e3a8a,#6d28d9,#1e3a8a); background-size:200% auto;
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
  .gen-date { font-size:10px;color:#64748b;line-height:1.2; }

  /* ── PDF stage ───────────────────────────────────────────────────────── */
  #pdf-stage {
    position:fixed;left:-99999px;top:0;
    background:#fff;padding:0;box-sizing:border-box;
    font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#1e293b;
  }
  #pdf-stage .page-inner { padding:12px 14px; }
`;

// ── Slot & project row types ──────────────────────────────────────────────────

interface DateSlot {
  typeIndex: number;
  typeName:  string;
  dateIndex: number;
  dateRaw:   string;
  dateLabel: string;
}

interface ProjectLookup {
  companyName:  string;
  projectName:  string;
  counts:       Record<string, number | null>;
}

// ── Build per-chunk thead + colgroup HTML ─────────────────────────────────────

function buildChunkTheadHtml(chunk: DateSlot[]): string {
  const fixedMm  = COMPANY_COL_MM + PROJECT_COL_MM;
  const totalMm  = fixedMm + chunk.length * DATE_COL_MM;
  const compPct  = (COMPANY_COL_MM / totalMm * 100).toFixed(1);
  const projPct  = (PROJECT_COL_MM / totalMm * 100).toFixed(1);
  const datePct  = (DATE_COL_MM    / totalMm * 100).toFixed(1);

  const colgroup = [
    `<col style="width:${compPct}%"/>`,
    `<col style="width:${projPct}%"/>`,
    ...chunk.map(() => `<col style="width:${datePct}%"/>`),
  ].join('');

  // Group consecutive slots by typeName
  const typeGroups: { typeName: string; slots: DateSlot[] }[] = [];
  for (const slot of chunk) {
    const last = typeGroups[typeGroups.length - 1];
    if (last && last.typeName === slot.typeName) last.slots.push(slot);
    else typeGroups.push({ typeName: slot.typeName, slots: [slot] });
  }

  const hdr1 = `<tr style="background:#2563EB;color:#fff;">
    <th style="${thStyle('left')}">Company</th>
    <th style="${thStyle('left')}">Project</th>
    ${typeGroups.map(g =>
      `<th colspan="${g.slots.length}"
          style="${thStyle('center')}border-left:2px solid rgba(255,255,255,0.4);">
        ${esc(g.typeName)}
      </th>`
    ).join('')}
  </tr>`;

  const hdr2 = `<tr style="background:#1D4ED8;color:#fff;">
    <th style="background:#2563EB;border:1px solid rgba(255,255,255,0.2);"></th>
    <th style="background:#2563EB;border:1px solid rgba(255,255,255,0.2);"></th>
    ${chunk.map((slot, i) => {
      const isFirst = i === 0 || chunk[i - 1].typeName !== slot.typeName;
      return `<th style="${thDateStyle(isFirst)}">${esc(slot.dateLabel)}</th>`;
    }).join('')}
  </tr>`;

  return `<colgroup>${colgroup}</colgroup><thead>${hdr1}${hdr2}</thead>`;
}

// ── Build all body rows HTML for one chunk ────────────────────────────────────

function buildChunkBodyRows(chunk: DateSlot[], projectRows: ProjectLookup[]): string {
  const totalCols = 2 + chunk.length;
  let html = '';

  projectRows.forEach((row, rIdx) => {
    if (!row.projectName) {
      // Company header row
      html += `<tr>
        <td colspan="${totalCols}"
            style="padding:5px 8px;background:#EFF6FF;border:none;
                   font-size:9px;font-weight:700;color:#1E3A8A;
                   text-transform:uppercase;letter-spacing:0.04em;">
          ${esc(row.companyName)}
        </td>
      </tr>`;
    } else {
      const bg = rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      html += `<tr style="background:${bg};">
        <td style="${tdStyle()}border-right:none;"></td>
        <td style="${tdStyle()}font-size:9px;color:#374151;word-break:break-word;">
          ${esc(row.projectName)}
        </td>
        ${chunk.map((slot, i) => {
          const key     = `${slot.typeIndex}_${slot.dateIndex}`;
          const count   = row.counts[key];
          const hasTick = count !== null && count !== undefined && count >= 1;
          const isFirst = i === 0 || chunk[i - 1].typeName !== slot.typeName;
          return `<td style="${tdStyle()}text-align:center;font-size:12px;font-weight:700;
                      color:${hasTick ? '#EF4444' : '#93C5FD'};
                      ${isFirst ? 'border-left:2px solid #CBD5E1;' : ''}">
            ${hasTick ? '&#10003;' : '&#10007;'}
          </td>`;
        }).join('')}
      </tr>`;
    }
  });

  return html;
}

// ── Main export ───────────────────────────────────────────────────────────────

export function generateDailyActivitiesPDF(
  rawData: CompanyEntry[],
  typeColumns: TypeColumn[],
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a3', fontSize: 9 },
): Promise<void> {
  const pageWidthMm  = PAGE_CONTENT_WIDTH[config.pageSize] ?? (420 - 12);
  const fixedMm      = COMPANY_COL_MM + PROJECT_COL_MM;
  const availableMm  = pageWidthMm - fixedMm;
  const datesPerChunk = Math.max(1, Math.floor(availableMm / DATE_COL_MM));

  // ── Build all date slots ──────────────────────────────────────────────────
  const allSlots: DateSlot[] = [];
  typeColumns.forEach((tc, ti) => {
    tc.dates.forEach((d, di) => {
      allSlots.push({ typeIndex: ti, typeName: tc.typeName, dateIndex: di, dateRaw: d.raw, dateLabel: d.label });
    });
  });

  const chunks: DateSlot[][] = [];
  for (let i = 0; i < allSlots.length; i += datesPerChunk) chunks.push(allSlots.slice(i, i + datesPerChunk));
  if (chunks.length === 0) chunks.push([]);

  // ── Build project lookup rows ─────────────────────────────────────────────
  const projectRows: ProjectLookup[] = [];
  for (const company of rawData) {
    projectRows.push({ companyName: company.companyName, projectName: '', counts: {} });
    for (const project of company.projectName) {
      const raw: Record<string, Record<string, number>> = {};
      for (const type of project.typeName) {
        raw[type.typeName] = {};
        for (const d of type.data) {
          raw[type.typeName][d.rdate] = (raw[type.typeName][d.rdate] ?? 0) + d.counts;
        }
      }
      const counts: Record<string, number | null> = {};
      allSlots.forEach(slot => {
        const key      = `${slot.typeIndex}_${slot.dateIndex}`;
        const typeData = raw[slot.typeName];
        counts[key]    = typeData && slot.dateRaw in typeData ? typeData[slot.dateRaw] : null;
      });
      projectRows.push({ companyName: company.companyName, projectName: project.projectName, counts });
    }
  }

  // ── Pre-build per-chunk data to inject into JS ────────────────────────────
  const genDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const chunksJson = chunks.map((chunk, ci) => ({
    theadHtml:   buildChunkTheadHtml(chunk),
    allRowsHtml: buildChunkBodyRows(chunk, projectRows),
    label:       `Dates: ${chunk.length ? `${chunk[0].dateLabel} – ${chunk[chunk.length - 1].dateLabel}` : '—'}` +
                 (chunks.length > 1 ? ` (Part ${ci + 1} of ${chunks.length})` : ''),
  }));

  const headerHtml = `
  <div class="report-header">
    <div class="report-header-left">
      <h1>Daily Activities Summary Report</h1>
      <p>Admin Report</p>
    </div>
    <div class="report-header-right">
      <span class="gen-date">Generated: ${genDate}</span>
    </div>
  </div>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Daily Activities Summary Report</title>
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
    var filename    = 'Daily_Activities_Summary.pdf';
    var footerLabel = 'Daily Activities Summary';
    var headerHTML  = ${JSON.stringify(headerHtml)};
    var chunks      = ${JSON.stringify(chunksJson)};

    // ── Page geometry ────────────────────────────────────────────────────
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

    // ── Build one page's HTML for a given chunk ──────────────────────────
    function buildPageHTML(chunkIdx, isFirstPage, rowsHtml) {
      var chunk = chunks[chunkIdx];
      var chunkSubHeader = chunks.length > 1
        ? '<div style="font-size:9px;font-weight:600;color:#1e3a8a;padding:0 0 5px;margin-bottom:6px;border-bottom:1px solid #bfdbfe;">'
          + chunk.label + '</div>'
        : '';
      return '<div class="page-inner">' +
        (isFirstPage ? headerHTML : '') +
        chunkSubHeader +
        '<table style="width:100%;border-collapse:collapse;table-layout:fixed;border:1px solid #D1D5DB;">' +
          chunk.theadHtml +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';
    }

    // ── Parse rows into individual <tr> strings ───────────────────────────
    function parseRows(html) {
      var tmp = document.createElement('tbody');
      tmp.innerHTML = html;
      var arr = [];
      for (var i = 0; i < tmp.children.length; i++) arr.push(tmp.children[i].outerHTML);
      return arr;
    }

    // ── Greedy row packer — identical to report-pdf-generator ────────────
    function paginateChunk(stage, chunkIdx, isFirstGlobal) {
      var allRows = parseRows(chunks[chunkIdx].allRowsHtml);
      var pages   = [];
      var idx     = 0;
      var pageNum = 0;
      var safety  = 2000;

      while (idx < allRows.length && safety-- > 0) {
        var isFirst         = isFirstGlobal && (pageNum === 0);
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

        // Paginate all chunks; chunk 0 gets the report header on page 1
        var allPages = [];
        for (var ci = 0; ci < chunks.length; ci++) {
          var cp = paginateChunk(stage, ci, ci === 0);
          for (var pi = 0; pi < cp.length; pi++) allPages.push(cp[pi]);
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

  return new Promise((resolve, reject) => {
    const isMobile = !!sessionStorage.getItem('mobile_report_session');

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
      const blob    = new Blob([html], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      iframe.onload = () => setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      iframe.src    = blobUrl;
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