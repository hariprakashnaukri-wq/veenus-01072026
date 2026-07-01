import { esc } from '../../../../services/form/report-pdf-generator';

const fmt2 = (v: any): string =>
  Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (dateStr: string): string => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
};

export function generateWorkorderPDF(data: {
  header: any;
  master: any;
  itemDetails: any[];
  itemTotalAmount: number;
  addLessDetails: any[];
  netAmount: number;
  netAmountInRupees: string;
  logoBase64: string;
  isBoq: boolean;
  groupedHeads: any[];
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildWorkorderHtml(data));
    win.document.close();

    const onMessage = (event: MessageEvent) => {
      if (event.data === 'pdf-ready' || event.data === 'pdf-error') {
        window.removeEventListener('message', onMessage);
        resolve();
      }
    };
    window.addEventListener('message', onMessage);

    setTimeout(() => {
      window.removeEventListener('message', onMessage);
      resolve();
    }, 30000);
  });
}

function buildInnerHtml(data: {
  header: any;
  master: any;
  itemDetails: any[];
  itemTotalAmount: number;
  addLessDetails: any[];
  netAmount: number;
  netAmountInRupees: string;
  logoBase64: string;
  isBoq: boolean;
  groupedHeads: any[];
}): string {
  const { header, master, itemDetails, itemTotalAmount, addLessDetails, netAmount, netAmountInRupees, logoBase64, isBoq, groupedHeads } = data;

  let tbodyContent = '';

  if (isBoq) {
    (groupedHeads || []).forEach((head: any) => {
      tbodyContent += `
        <tr style="background-color: #f3f4f6; font-weight: bold; font-size: 11px;">
          <td colspan="7" style="padding: 6px 8px; text-align: left; border: 1px solid #555;">
            <strong>Head Item:</strong> ${esc(head.name)}
          </td>
        </tr>`;

      (head.sites || []).forEach((site: any) => {
        tbodyContent += `
          <tr style="background-color: #f9fafb; font-weight: 600; font-size: 11px;">
            <td colspan="7" style="padding: 6px 8px; text-align: left; border: 1px solid #555;">
              <strong>Site:</strong> ${esc(site.name)}
            </td>
          </tr>`;

        (site.subItems || []).forEach((sub: any) => {
          if (sub.name && sub.name !== 'undefined' && sub.name !== 'null' && sub.name !== '-') {
            tbodyContent += `
              <tr style="font-weight: 500; font-size: 11px;">
                <td colspan="7" style="padding: 4px 8px; text-align: left; border: 1px solid #555;">
                  <strong>Sub Item:</strong> ${esc(sub.name)}
                </td>
              </tr>`;
          }

          (sub.items || []).forEach((item: any) => {
            const globalIndex = itemDetails.indexOf(item) + 1;
            tbodyContent += `
              <tr style="font-size:11px; page-break-inside:avoid; break-inside:avoid;">
                <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${globalIndex}</td>
                <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${esc(item.ItemCode || item.SubItemCode || '-')}</td>
                <td style="padding:5px 6px; border:1px solid #555; word-break:break-word;">${esc(item.FullDescription ?? '')}</td>
                <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap;">${fmt2(item.Qty)}</td>
                <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${esc(item.Unit ?? '')}</td>
                <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap;">${fmt2(item.Rate)}</td>
                <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap; font-weight:500;">${fmt2(item.Amount)}</td>
              </tr>`;
          });
        });
      });
    });
  } else {
    (itemDetails || []).forEach((item: any, i: number) => {
      tbodyContent += `
        <tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'}; font-size:11px; page-break-inside:avoid; break-inside:avoid;">
          <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${i + 1}</td>
          <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${esc(item.ItemCode || item.SubItemCode || '-')}</td>
          <td style="padding:5px 6px; border:1px solid #555; word-break:break-word;">${esc(item.FullDescription || item.itemDescription || '')}</td>
          <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap;">${fmt2(item.Qty)}</td>
          <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${esc(item.Unit ?? '')}</td>
          <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap;">${fmt2(item.Rate)}</td>
          <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap; font-weight:500;">${fmt2(item.Amount)}</td>
        </tr>`;
    });
  }

  const addLessRows = (addLessDetails ?? [])
    .map(
      (al: any, i: number) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'};font-size:11px;">
      <td style="padding:5px 6px;border:1px solid #555;">${esc(al.AddLessName ?? '')}</td>
      <td style="padding:5px 6px;text-align:center;border:1px solid #555;">${esc(al.AddLessType ?? '')}</td>
      <td style="padding:5px 6px;text-align:right;border:1px solid #555;">${al.PercentValue ?? 0}.00</td>
      <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">${fmt2(al.PercentAmount)}</td>
    </tr>`
    )
    .join('');

  return `
  <div id="wo-flex-wrap" style="display:flex;flex-direction:column;">
    <div id="wo-main-content">

      <!-- ── Header ──────────────────────────────────────────────────────── -->
      <div style="display:grid;grid-template-columns:150px 1fr 1fr;gap:16px;align-items:start;border:1px solid #555;padding:8px;margin-bottom:8px;">

        <!-- Logo -->
        <div style="display:flex;justify-content:center;align-items:center;">
          ${logoBase64 ? `<img src="${logoBase64}" alt="Logo" style="max-width:100%;max-height:110px;object-fit:contain;"/>` : ''}
        </div>

        <!-- Company Info -->
        <div style="display:flex;flex-direction:column;min-width:0;">
          <div style="font-size:14px;font-weight:700;text-transform:uppercase;">${esc(header.CompanyName ?? 'N/A')}</div>
          <div style="font-size:11px;line-height:1.5;white-space:pre-line;word-break:break-word;margin-top:2px;">${esc(header.CompanyAddress ?? '')}</div>
          ${header.ContactPerson ? `<div style="font-size:11px;line-height:1.4;">TEL : ${esc(header.ContactPerson)}</div>` : ''}
          ${header.Website ? `<div style="font-size:11px;line-height:1.4;">Website : ${esc(header.Website)}</div>` : ''}
          ${header.Email ? `<div style="font-size:11px;line-height:1.4;">Email &nbsp;: ${esc(header.Email)}</div>` : ''}
          ${header.CompanyGSTNo ? `<div style="font-size:11px;line-height:1.4;">GSTIN &nbsp;: ${esc(header.CompanyGSTNo)}</div>` : ''}
        </div>

        <!-- Contractor Info -->
        <div style="display:flex;flex-direction:column;min-width:0;">
          <div style="font-size:11px;font-weight:700;color:#1e3a8a;text-transform:uppercase;margin-bottom:2px;">Contractor Name &amp; Address</div>
          <div style="font-size:13px;font-weight:700;text-transform:uppercase;word-break:break-word;">${esc(header.SubcontractName ?? '-')}</div>
          ${header.SubContAddress ? `<div style="font-size:11px;line-height:1.5;white-space:pre-line;word-break:break-word;">${esc(header.SubContAddress)}</div>` : ''}
          ${header.SubContractorContactNo ? `<div style="font-size:11px;line-height:1.4;">${esc(header.SubContractorContactNo)}</div>` : ''}
          <div style="font-size:11px;line-height:1.4;">Email Id : ${esc(header.SubContractorEmail ?? '-')}</div>
          <div style="font-size:11px;line-height:1.4;">GSTIN : ${esc(header.SubcontractorGSTNo ?? '-')}</div>
        </div>
      </div>

      <!-- ── Work Order No + Date ──────────────────────────────────────── -->
      <div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #555;padding:6px 12px;margin-bottom:8px;font-size:12px;">
        <span><strong>Work Order No :</strong> &nbsp;${esc(master.WorkOrderNo ?? '-')}</span>
        <span><strong>Date :</strong> &nbsp;${fmtDate(master.EntryDate)}</span>
      </div>

      <!-- ── Title ─────────────────────────────────────────────────────── -->
      <div style="text-align:center;font-size:14px;font-weight:700;text-decoration:underline;margin-bottom:6px;">Sub Contractor Work Order</div>

      <!-- ── Salutation ────────────────────────────────────────────────── -->
      <div style="font-size:12px;margin-bottom:4px;">Dear Sir,</div>
      <div style="display:flex;gap:24px;font-size:12px;margin-bottom:8px;">
        <span style="white-space:nowrap;flex-shrink:0;">Sub : Award of Work Order For</span>
        <div style="display:flex;flex-direction:column;gap:2px;">
          <div><strong>Project :</strong> ${esc(master.ProjectName ?? '-')}</div>
          <div><strong>Site :</strong> ${esc(master.SiteName ?? '-')}</div>
          <div><strong>Address :</strong> ${esc(master.SiteAddress ?? '-')}</div>
        </div>
      </div>
      <div style="font-size:12px;margin-bottom:8px;line-height:1.6;">
        &nbsp;&nbsp;&nbsp;&nbsp;With reference to the above, We are pleased to place the work order for the following works as per the terms and conditions agreed.
      </div>

      <!-- ── Items Table ────────────────────────────────────────────────── -->
      <table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #555;margin-bottom:10px;table-layout:fixed;">
        <thead>
          <tr style="background:#1e3a8a;color:#fff;">
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:6%;">S.No</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:12%;">Seq.No</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:36%;">Work Description</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:10%;white-space:nowrap;">Qty</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:10%;">Unit</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:10%;white-space:nowrap;">Rate</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:16%;white-space:nowrap;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${tbodyContent}
          <tr>
            <td colspan="6" style="border:1px solid #555;border-right:none;background:#fff;"></td>
            <td style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;">${fmt2(itemTotalAmount)}</td>
          </tr>
        </tbody>
      </table>

      <!-- ── Add/Less Table (right-aligned) ──────────────────────────── -->
      <div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
        <table style="width:360px;border-collapse:collapse;font-size:11px;border:1px solid #555;">
          <thead>
            <tr style="background:#1e3a8a;color:#fff;">
              <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:42%;">Particulars</th>
              <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:10%;"></th>
              <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:18%;">%</th>
              <th style="padding:6px 6px;text-align:center;border:1px solid #2563eb;width:30%;">Amt</th>
            </tr>
          </thead>
          <tbody>
            ${addLessRows}
            <tr>
              <td colspan="3" style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;border-right:none;">Net Amount</td>
              <td style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;white-space:nowrap;">${fmt2(netAmount)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ── Amount in Words ───────────────────────────────────────────── -->
      <div style="border:1px solid #555;padding:6px 12px;margin-bottom:8px;font-size:12px;font-weight:600;">
        Rupees : ${esc(netAmountInRupees)}
      </div>

      <!-- ── Terms and Conditions ──────────────────────────────────────── -->
      ${master.TermsAndCondition && master.TermsAndCondition !== '-' ? (() => {
        const lines = master.TermsAndCondition.split('\n').map((l: string) => l.trim()).filter((l: string) => l);
        const lineHtml = lines.map((line: string, i: number) => `
          <div style="display:flex;align-items:flex-start;font-size:11px;line-height:1.6;padding:3px 0;${i < lines.length - 1 ? 'border-bottom:1px dashed #ccc;' : ''}page-break-inside:avoid;break-inside:avoid;">
            <span style="flex-grow:1;word-break:break-word;overflow-wrap:break-word;">${esc(line)}</span>
          </div>`).join('');
        return `<div class="wo-terms" style="border:1px solid #555;padding:8px 12px;margin-bottom:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:4px;page-break-after:avoid;break-after:avoid;">Terms and Conditions :</div>
          ${lineHtml}
        </div>`;
      })() : ''}

      <!-- ── Remarks ───────────────────────────────────────────────────── -->
      ${master.Remarks && master.Remarks !== '-' ? (() => {
        const lines = master.Remarks.split('\n').map((l: string) => l.trim()).filter((l: string) => l);
        const lineHtml = lines.map((line: string, i: number) => `
          <div style="display:flex;align-items:flex-start;font-size:11px;line-height:1.6;padding:3px 0;${i < lines.length - 1 ? 'border-bottom:1px dashed #ccc;' : ''}page-break-inside:avoid;break-inside:avoid;">
            <span style="flex-grow:1;word-break:break-word;overflow-wrap:break-word;">${esc(line)}</span>
          </div>`).join('');
        return `<div class="wo-remarks" style="border:1px solid #555;padding:8px 12px;margin-bottom:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:4px;page-break-after:avoid;break-after:avoid;">Remarks :</div>
          ${lineHtml}
        </div>`;
      })() : ''}

    </div>

    <!-- ── Signature + Footer ────────────────────────────────────────── -->
    <div class="wo-sig-footer" style="margin-top:auto;page-break-inside:avoid;break-inside:avoid;">

    

      <!-- Signatures -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;border-top:1px solid #555;padding-top:10px;margin-bottom:8px;">

        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
          <div style="min-height:28px;display:flex;align-items:flex-end;justify-content:center;width:100%;">
            <span style="font-size:11px;word-break:break-word;">${esc(master.PreparedByName ?? '')}</span>
          </div>
          <div style="width:80%;height:1px;background:#333;margin:4px 0;"></div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;">Prepared By</div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
          <div style="min-height:28px;display:flex;align-items:flex-end;justify-content:center;width:100%;">
            <span style="font-size:11px;word-break:break-word;">${esc(master.VerifiedByName ?? '')}</span>
          </div>
          <div style="width:80%;height:1px;background:#333;margin:4px 0;"></div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;">Verified By</div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
          <div style="min-height:28px;display:flex;align-items:flex-end;justify-content:center;width:100%">&nbsp;</div>
          <div style="width:80%;height:1px;background:#333;margin:4px 0;"></div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;">Contractor Signature</div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
          <div style="min-height:28px;display:flex;align-items:flex-end;justify-content:center;width:100%;">

          </div>
          <div style="width:80%;height:1px;background:#333;margin:4px 0;"></div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;">Authorised Signature</div>
        </div>
      </div>

      <!-- Footer -->
      <div style="display:flex;justify-content:flex-end;border-top:1px solid #555;padding-top:6px;font-size:11px;font-weight:600;">
        This is a Computer Generated Document
      </div>
    </div>

  </div>`;
}

function buildWorkorderHtml(data: {
  header: any; master: any; itemDetails: any[]; itemTotalAmount: number;
  addLessDetails: any[]; netAmount: number; netAmountInRupees: string; logoBase64: string;
  isBoq: boolean; groupedHeads: any[];
}): string {
  const woNo = (data.master?.WorkOrderNo ?? 'WO').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `WorkOrder_${woNo}.pdf`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(data.master?.WorkOrderNo ?? 'Work Order')}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; }
    body { background: #f1f5f9; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .spin { animation: spin 0.8s linear infinite; }
    #preparing { position:fixed;inset:0;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:200; }
  </style>
</head>
<body>

  <div id="preparing">
    <div style="width:44px;height:44px;border-radius:50%;border:4px solid #dbeafe;border-top-color:#2563eb;margin-bottom:16px;" class="spin"></div>
    <p style="color:#1e3a8a;font-weight:700;font-size:15px;margin:0;">Preparing PDF…</p>
    <small style="color:#94a3b8;font-size:11px;margin-top:6px;">Please wait</small>
  </div>

  <div id="report" style="display:none;background:#fff;padding:12px;width:720px;margin:0 auto;overflow:visible;">
    ${buildInnerHtml(data)}
  </div>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        var el  = document.getElementById('report');
        var pre = document.getElementById('preparing');
        el.style.display = 'block';
        void el.offsetHeight;

        var mainContent = document.getElementById('wo-main-content');
        var flexWrap = document.getElementById('wo-flex-wrap');
        if (mainContent && flexWrap) {
          var pageHeightPx = el.offsetWidth * (281 / 198);
          var pages = Math.max(1, Math.ceil(mainContent.scrollHeight / pageHeightPx));
          flexWrap.style.minHeight = (pages * pageHeightPx) + 'px';
        }

        var opt = {
          margin:      [6, 6, 10, 6],
          filename:    ${JSON.stringify(filename)},
          image:       { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
          jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak:   { mode: ['css', 'legacy'], avoid: ['tr', '.wo-sig-footer', '.wo-terms', '.wo-remarks'] }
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
              pdf.text('Sub Contractor Work Order', 8, ph - 4);
              pdf.text('Page ' + i + ' of ' + total, pw - 8, ph - 4, { align: 'right' });
            }
          })
          .outputPdf('blob')
          .then(function (blob) {
            var pdfBlob = new Blob([blob], { type: 'application/pdf' });
            var pdfUrl  = URL.createObjectURL(pdfBlob);
            document.title = ${JSON.stringify(filename)};
            document.body.innerHTML = '<embed src="' + pdfUrl + '" type="application/pdf" style="position:fixed;top:0;left:0;width:100%;height:100%;border:none;margin:0;padding:0;">';
            document.body.style.margin   = '0';
            document.body.style.padding  = '0';
            document.body.style.overflow = 'hidden';
            document.body.style.background = '#525659';
            if (window.opener) window.opener.postMessage('pdf-ready', '*');
          })
          .catch(function (err) {
            console.error('PDF error:', err);
            pre.innerHTML = '<p style="color:#dc2626;font-weight:600;font-size:15px;">Error generating PDF</p><small style="color:#94a3b8;">' + err.message + '</small>';
            if (window.opener) window.opener.postMessage('pdf-error', '*');
          });
      }, 600);
    });
  <\/script>
</body>
</html>`;
}
