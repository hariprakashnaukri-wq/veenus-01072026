import { esc, fmt, PdfConfig } from '../../../../services/form/report-pdf-generator';

export interface ReportFilters {
  fromDate: string;
  toDate: string;
  staffName?: string;
  requisitionType?: string;
}

// ─── Page 1 headers (cols 1–8) ────────────────────────────────────────────────
const PAGE1_HEADERS = [
  'Staff Name', 'Date', 'Project', 'Request Type',
  'Leave Reason', 'From', 'To', 'Total Days',
];

// ─── Page 2 headers (cols 9–16) ───────────────────────────────────────────────
const PAGE2_HEADERS = [
  'Other Reason', 'Date', 'PFr Time', 'PTo Time',
  'Tot Per Hrs', 'Status', 'Verified By Name', 'Approved By Name',
];

const TH = `background:#2563eb;color:#fff;font-size:9px;font-weight:600;
  padding:5px 8px;text-align:center;border:none;
  border-right:1px solid rgba(255,255,255,0.3);white-space:normal;`;

const td = (text: string, align = 'left') =>
  `<td style="padding:5px 8px;font-size:9px;color:#374151;border:1px solid #d1d5db;text-align:${align};">${esc(text)}</td>`;

function buildTable(colWidths: string[], headers: string[], rows: string): string {
  const colgroup = colWidths.map(w => `<col style="width:${w}"/>`).join('');
  const ths = headers.map(h => `<th style="${TH}">${esc(h)}</th>`).join('');
  return `
<table style="width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:4px;">
  <colgroup>${colgroup}</colgroup>
  <thead><tr>${ths}</tr></thead>
  <tbody>${rows || '<tr><td colspan="8" style="text-align:center;padding:16px;color:#9ca3af;font-size:10px;border:1px solid #e2e8f0;">No data available</td></tr>'}</tbody>
</table>`;
}

function buildRows(data: any[], page: 1 | 2): string {
  let rows = '';
  data.forEach(group => {
    const groupName = group.staffName || '';
    const details: any[] = Array.isArray(group.details) ? group.details : [];
    if (!details.length) return;

    rows += `<tr style="background:#eff6ff;">
  <td colspan="8" style="padding:5px 8px;font-size:9px;font-weight:700;color:#1e3a8a;
    border:1px solid #d1d5db;text-transform:uppercase;letter-spacing:.03em;">${esc(groupName)}</td>
</tr>`;

    details.forEach((d, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      if (page === 1) {
        rows += `<tr style="background:${bg};">
  ${td(d.staffName || '')}
  ${td(fmt(d.date || ''), 'center')}
  ${td(d.project || '')}
  ${td(d.requestType || '', 'center')}
  ${td(d.leaveReason || '')}
  ${td(fmt(d.from || ''), 'center')}
  ${td(fmt(d.to || ''), 'center')}
  ${td(String(d.totalDays ?? ''), 'center')}
</tr>`;
      } else {
        rows += `<tr style="background:${bg};">
  ${td(d.otherReason || '-')}
  ${td(fmt(d.date || ''), 'center')}
  ${td(d.pFromTime || '-', 'center')}
  ${td(d.pToTime || '-', 'center')}
  ${td(String(d.totalPermHrs ?? '-'), 'center')}
  ${td(d.status || '', 'center')}
  ${td(d.verifiedByName || '')}
  ${td(d.approvedByName || '')}
</tr>`;
      }
    });
  });
  return rows;
}

function buildHtml(data: any[], filters: ReportFilters, config: PdfConfig): string {
  const filename = 'Staff_Requisition_Report.pdf';
  const genDate  = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fromLabel = fmt(filters.fromDate ?? '');
  const toLabel   = fmt(filters.toDate ?? '');

  const filterPills = [
    { label: 'Staff',     value: filters.staffName      || 'All' },
    { label: 'Type',      value: filters.requisitionType || 'All' },
    { label: 'From Date', value: fromLabel },
    { label: 'To Date',   value: toLabel },
  ];

  const filterBarHtml = `
<div style="display:grid;grid-template-columns:repeat(${filterPills.length},1fr);gap:12px;
  background:linear-gradient(to right,#eff6ff,#f8fafc);
  border-bottom:1px solid #bfdbfe;padding:8px 16px;margin-bottom:12px;">
  ${filterPills.map(f => `
    <div style="display:flex;flex-direction:column;gap:2px;">
      <span style="font-size:8px;font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:#475569;">${esc(f.label)}</span>
      <span style="font-size:10px;font-weight:700;color:#1e293b;">${esc(f.value || 'All')}</span>
    </div>`).join('')}
</div>`;

  const headerHtml = (pageLabel: string) => `
<div style="display:flex;align-items:center;justify-content:space-between;
  border-bottom:3px solid #1d4ed8;padding-bottom:8px;margin-bottom:0;">
  <div>
    <div style="font-size:16px;font-weight:700;color:#1e3a8a;">Staff Requisition Report</div>
    <div style="font-size:8px;color:#94a3b8;margin-top:3px;">${esc(pageLabel)}</div>
  </div>
  <div style="display:flex;gap:18px;font-size:9px;color:#475569;align-items:center;">
    <div style="font-size:8px;color:#64748b;">Generated: ${genDate}</div>
  </div>
</div>
${filterBarHtml}`;

  const page1Table = buildTable(
    ['14%', '9%', '14%', '10%', '16%', '9%', '9%', '9%'],
    PAGE1_HEADERS,
    buildRows(data, 1)
  );

  const page2Table = buildTable(
    ['16%', '9%', '9%', '9%', '9%', '10%', '19%', '19%'],
    PAGE2_HEADERS,
    buildRows(data, 2)
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(filename)}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"><\/script>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;}
    body{background:#ffffff;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;}
    table{border-collapse:collapse;width:100%;}
    @keyframes spin{to{transform:rotate(360deg);}}
    .spin{animation:spin 0.8s linear infinite;}
    #preparing{
      position:fixed;inset:0;background:#fff;
      display:flex;flex-direction:column;align-items:center;justify-content:center;
      z-index:9999;
    }
  </style>
</head>
<body>

  <div id="preparing">
    <div style="width:44px;height:44px;border-radius:50%;border:4px solid #dbeafe;
      border-top-color:#2563eb;margin-bottom:16px;" class="spin"></div>
    <p style="color:#1e3a8a;font-weight:700;font-size:15px;">Preparing PDF…</p>
    <small style="color:#94a3b8;font-size:11px;margin-top:6px;">Please wait</small>
  </div>

  <!-- Rendered immediately in normal flow — html2canvas needs visible layout -->
  <div id="report" style="background:#ffffff;padding:10px 16px;width:100%;">

    <!-- Page 1 section -->
    <div class="pdf-section">
      ${headerHtml('Leave &amp; Permission Details — Page 1 of 2 (Cols 1–8)')}
      ${page1Table}
    </div>

    <!-- Page 2 section -->
    <div class="pdf-section">
      ${headerHtml('Leave &amp; Permission Details — Page 2 of 2 (Cols 9–16)')}
      ${page2Table}
    </div>

  </div>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        try {
          var rep  = document.getElementById('report');
          var secs = rep.querySelectorAll('.pdf-section');
          var repTop = rep.getBoundingClientRect().top;

          var breaksPx = [0];
          Array.from(secs).slice(1).forEach(function (s) {
            breaksPx.push(Math.round(s.getBoundingClientRect().top - repTop));
          });

          html2canvas(rep, { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' })
            .then(function (canvas) {
              breaksPx.push(Math.ceil(canvas.height / 2));

              var doc = new window.jspdf.jsPDF({
                unit: 'mm',
                format: ${JSON.stringify(config.pageSize)},
                orientation: ${JSON.stringify(config.orientation)}
              });
              var pw = doc.internal.pageSize.getWidth();
              var ph = doc.internal.pageSize.getHeight();
              var ml = 6, mt = 6, mr = 6, mb = 10;
              var cw = pw - ml - mr;
              var ch = ph - mt - mb;

              breaksPx.slice(0, -1).forEach(function (startCss, i) {
                var sy = startCss         * 2;
                var ey = breaksPx[i + 1] * 2;
                var sh = ey - sy;

                var tmp = document.createElement('canvas');
                tmp.width  = canvas.width;
                tmp.height = sh;
                tmp.getContext('2d').drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);

                var imgW = (canvas.width / 2) * (25.4 / 96);
                var imgH = (sh           / 2) * (25.4 / 96);
                var sc   = Math.min(cw / imgW, ch / imgH);

                if (i > 0) doc.addPage();
                doc.addImage(tmp.toDataURL('image/jpeg', 0.98), 'JPEG', ml, mt, imgW * sc, imgH * sc);
              });

              var total = doc.internal.getNumberOfPages();
              for (var p = 1; p <= total; p++) {
                doc.setPage(p);
                doc.setFontSize(7);
                doc.setTextColor(160, 160, 160);
                doc.text('Staff Requisition Report', ml, ph - 4);
                doc.text('Page ' + p + ' of ' + total, pw - mr, ph - 4, { align: 'right' });
              }

              var blob = doc.output('blob');
              var url  = URL.createObjectURL(blob);
              document.title = ${JSON.stringify(filename)};
              document.body.innerHTML = '<embed src="' + url + '" type="application/pdf" style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;">';
              document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#525659;';
              (window.opener || window.parent).postMessage('pdf-preview-ready', '*');
            })
            .catch(function () { (window.opener || window.parent).postMessage('pdf-error', '*'); });
        } catch (e) {
          (window.opener || window.parent).postMessage('pdf-error', '*');
        }
      }, 1000);
    });
  <\/script>
</body>
</html>`;
}

function attachMessageHandler(resolve: () => void, onError?: () => void): void {
  const handler = (e: MessageEvent) => {
    if (e.data === 'pdf-preview-ready' || e.data === 'pdf-error') {
      window.removeEventListener('message', handler);
      if (e.data === 'pdf-error' && onError) onError(); else resolve();
    }
  };
  window.addEventListener('message', handler);
  setTimeout(() => { window.removeEventListener('message', handler); resolve(); }, 30000);
}

export function generateStaffRequisitionPDF(
  reportData: any[],
  filters: ReportFilters,
  config: PdfConfig = { orientation: 'landscape', pageSize: 'a4', fontSize: 9 },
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
      attachMessageHandler(resolve);
    } else {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:9999;border:none;';
      document.body.appendChild(iframe);
      attachMessageHandler(resolve, () => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
        reject(new Error('PDF error'));
      });
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url  = URL.createObjectURL(blob);
      iframe.onload = () => URL.revokeObjectURL(url);
      iframe.src   = url;
    }
  });
}
