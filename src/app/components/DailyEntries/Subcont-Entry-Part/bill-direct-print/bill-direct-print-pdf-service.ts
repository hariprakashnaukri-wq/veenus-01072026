import { esc } from '../../../../services/form/report-pdf-generator';

const fmt2 = (v: any): string =>
  Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (dateStr: string): string => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
};

export function generateBillDirectPDF(data: {
  header: any;
  master: any;
  itemDetails: any[];
  itemTotalAmount: number;
  addLessDetails: any[];
  netAmount: number;
  netAmountInRupees: string;
  logoBase64: string;
}): Promise<void> {
  console.log("generateBillDirectPDF called with data:", data);
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    console.log("window.open result:", win);
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildBillDirectHtml(data));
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
}): string {
  const { header, master, itemDetails, itemTotalAmount, addLessDetails, netAmount, netAmountInRupees, logoBase64 } = data;

  let tbodyContent = '';

  (itemDetails || []).forEach((item: any, i: number) => {
    tbodyContent += `
      <tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'}; font-size:11px; page-break-inside:avoid; break-inside:avoid;">
        <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${i + 1}</td>
        <td style="padding:5px 6px; border:1px solid #555; word-break:break-word;">${esc(item.itemDescription || '')}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap;">${fmt2(item.qty)}</td>
        <td style="padding:5px 6px; text-align:center; border:1px solid #555;">${esc(item.unit ?? '')}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap;">${fmt2(item.rate)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #555; white-space:nowrap; font-weight:500;">${fmt2(item.amount)}</td>
      </tr>`;
  });

  const addLessRows = (addLessDetails ?? [])
    .map(
      (al: any, i: number) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'};font-size:11px;">
      <td style="padding:5px 6px;border:1px solid #555;">${esc(al.AddLessName ?? '')}</td>
      <td style="padding:5px 6px;text-align:center;border:1px solid #555;">${esc(al.AddLessType ?? '')}</td>
      <td style="padding:5px 6px;text-align:right;border:1px solid #555;">${al.PercentValue ?? 0}%</td>
      <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">${fmt2(al.PercentAmount)}</td>
    </tr>`
    )
    .join('');

  // adjustments
  let adjustmentRows = '';
  if (master.MaterialDebitAmount) {
    adjustmentRows += `
      <tr style="font-size:11px;">
        <td style="padding:5px 6px;border:1px solid #555;">Material Debit ${master.MaterialDebitRemarks ? `<span style="color:#666;font-size:9px;">(${esc(master.MaterialDebitRemarks)})</span>` : ''}</td>
        <td style="padding:5px 6px;text-align:center;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">-${fmt2(master.MaterialDebitAmount)}</td>
      </tr>`;
  }
  if (master.CreditAmount) {
    console.log("Adding CreditAmount row to adjustments:", master.CreditAmount);
    adjustmentRows += `
      <tr style="font-size:11px;">
        <td style="padding:5px 6px;border:1px solid #555;">Credit Adjustment ${master.CreditRemarks ? `<span style="color:#666;font-size:9px;">(${esc(master.CreditRemarks)})</span>` : ''}</td>
        <td style="padding:5px 6px;text-align:center;border:1px solid #555;">+</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">+${fmt2(master.CreditAmount)}</td>
      </tr>`;
  }
  if (master.DebitAmount) {
    adjustmentRows += `
      <tr style="font-size:11px;">
        <td style="padding:5px 6px;border:1px solid #555;">Debit Adjustment ${master.DebitRemarks ? `<span style="color:#666;font-size:9px;">(${esc(master.DebitRemarks)})</span>` : ''}</td>
        <td style="padding:5px 6px;text-align:center;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">-${fmt2(master.DebitAmount)}</td>
      </tr>`;
  }
  if (master.RoundOff) {
    adjustmentRows += `
      <tr style="font-size:11px;">
        <td style="padding:5px 6px;border:1px solid #555;">Round Off</td>
        <td style="padding:5px 6px;text-align:center;border:1px solid #555;">${master.RoundOff > 0 ? '+' : '-'}</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">${fmt2(master.RoundOff)}</td>
      </tr>`;
  }
  if (master.AdvanceAmount) {
    adjustmentRows += `
      <tr style="font-size:11px;">
        <td style="padding:5px 6px;border:1px solid #555;">Advance Deduction</td>
        <td style="padding:5px 6px;text-align:center;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;">-</td>
        <td style="padding:5px 6px;text-align:right;border:1px solid #555;white-space:nowrap;">-${fmt2(master.AdvanceAmount)}</td>
      </tr>`;
  }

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
          ${header.ContactNo || header.ContactPerson ? `<div style="font-size:11px;line-height:1.4;">TEL : ${esc(header.ContactNo || header.ContactPerson)}</div>` : ''}
          ${header.Website ? `<div style="font-size:11px;line-height:1.4;">Website : ${esc(header.Website)}</div>` : ''}
          ${header.CompanyEmail ? `<div style="font-size:11px;line-height:1.4;">Email &nbsp;: ${esc(header.CompanyEmail)}</div>` : ''}
          ${header.CompanyGSTNo ? `<div style="font-size:11px;line-height:1.4;">GSTIN &nbsp;: ${esc(header.CompanyGSTNo)}</div>` : ''}
        </div>

        <!-- Contractor Info -->
        <div style="display:flex;flex-direction:column;min-width:0;">
          <div style="font-size:11px;font-weight:700;color:#1e3a8a;text-transform:uppercase;margin-bottom:2px;">Subcontractor Details</div>
          <div style="font-size:13px;font-weight:700;text-transform:uppercase;word-break:break-word;">${esc(header.SubcontractName ?? '-')}</div>
          ${header.SubContAddress && header.SubContAddress !== '-' ? `<div style="font-size:11px;line-height:1.5;white-space:pre-line;word-break:break-word;">${esc(header.SubContAddress)}</div>` : ''}
          ${header.SubContractorContactNo && header.SubContractorContactNo !== '-' ? `<div style="font-size:11px;line-height:1.4;">TEL : ${esc(header.SubContractorContactNo)}</div>` : ''}
          ${header.SubContractorEmail && header.SubContractorEmail !== '-' ? `<div style="font-size:11px;line-height:1.4;">Email Id : ${esc(header.SubContractorEmail)}</div>` : ''}
          ${header.SubcontractorGSTNo ? `<div style="font-size:11px;line-height:1.4;">GST Number: ${esc(header.SubcontractorGSTNo)}</div>` : ''}
          ${header.SubcontractorPAN ? `<div style="font-size:11px;line-height:1.4;">PAN : ${esc(header.SubcontractorPAN)}</div>` : ''}
          ${header.SubContractorCategoryName && header.SubContractorCategoryName !== '-' ? `<div style="font-size:11px;line-height:1.4;">Category : ${esc(header.SubContractorCategoryName)}</div>` : ''}
        </div>
      </div>

      <!-- ── Bill No + Date ──────────────────────────────────────── -->
      <div style="display:grid;grid-template-columns:1fr 1fr;border:1px solid #555;padding:6px 12px;margin-bottom:8px;font-size:12px;">
        <div>
          <div><strong>Entry No :</strong> &nbsp;${esc(master.WorkNo ?? '-')}</div>
          <div><strong>Bill / Invoice No :</strong> &nbsp;${esc(header.BillNo || master.BillNo || '-')}</div>
          <div><strong>RA Bill No :</strong> &nbsp;${esc(header.RABillNo || master.RABillNo || '-')}</div>
         
        </div>
        <div style="text-align:left;">
          <div><strong>Entry Date :</strong> &nbsp;${fmtDate(master.WorkDate)}</div>
          <div><strong>Bill Period :</strong> &nbsp;${fmtDate(master.FromWorkDate)} to ${fmtDate(master.ToWorkDate)}</div>
          <div><strong>Work Order No :</strong> &nbsp;${esc(header.WorkOrderNo || master.WorkOrderNo || '-')}</div>
        </div>
      </div>

      <!-- ── Title ─────────────────────────────────────────────────────── -->
      <div style="text-align:center;font-size:14px;font-weight:700;text-decoration:underline;margin-bottom:6px;">Subcontractor Direct Bill</div>

      <!-- ── Project / Site details ─────────────────────────────────────── -->
      <div style="display:flex;flex-direction:column;border:1px solid #555555ff;padding:6px 12px;margin-bottom:8px;font-size:12px;gap:2px;">
        <div><strong>Project Name :</strong> ${esc(master.ProjectName ?? '-')}</div>
        <div><strong>Site Name :</strong> ${esc(master.SiteName ?? '-')}</div>
        ${master.SubContWorkType ? `<div><strong>Work Type :</strong> ${esc(master.SubContWorkType)}</div>` : ''}
      </div>

      <!-- ── Items Table ────────────────────────────────────────────────── -->
      <table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #555;margin-bottom:10px;table-layout:fixed;">
        <thead>
          <tr style="background:#1e3a8a;color:#fff;">
            <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:5%;">S.No</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:47%;">Work Description</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:11%;white-space:nowrap;">Qty</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:7%;">Unit</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:13%;white-space:nowrap;">Rate</th>
            <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:17%;white-space:nowrap;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${tbodyContent}
          <tr>
            <td colspan="5" style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;border-right:none;background:#fff;">Gross Total</td>
            <td style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;">${fmt2(itemTotalAmount)}</td>
          </tr>
        </tbody>
      </table>

      <!-- ── Deductions & Adjustments Table (right-aligned) ────────────────── -->
      <div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
        <table style="width:450px;border-collapse:collapse;font-size:11px;border:1px solid #555;">
          <thead>
            <tr style="background:#1e3a8a;color:#fff;">
              <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:55%;">Particulars</th>
              <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:10%;">Type</th>
              <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:10%;">%</th>
              <th style="padding:6px 6px;text-align:center;border:1px solid #555;width:25%;">Amt</th>
            </tr>
          </thead>
          <tbody>
            ${addLessRows}
            ${adjustmentRows}
            <tr style="background:#f3f4f6;">
              <td colspan="3" style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;border-right:none;">Net Pay Amount</td>
              <td style="padding:5px 6px;text-align:right;font-weight:700;font-size:12px;border:1px solid #555;white-space:nowrap;color:#1e3a8a;">${fmt2(netAmount)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ── Amount in Words ───────────────────────────────────────────── -->
      <div style="border:1px solid #555;padding:6px 12px;margin-bottom:8px;font-size:12px;font-weight:600;">
        Rupees : ${esc(netAmountInRupees)}
      </div>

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
          <div style="min-height:28px;display:flex;align-items:flex-end;justify-content:center;width:100%;">
            <span style="font-size:11px;word-break:break-word;">${esc(master.ApprovedByName ?? '')}</span>
          </div>
          <div style="width:80%;height:1px;background:#333;margin:4px 0;"></div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;">Approved By</div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
          <div style="min-height:28px;display:flex;align-items:flex-end;justify-content:center;width:100%">&nbsp;</div>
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

function buildBillDirectHtml(data: {
  header: any; master: any; itemDetails: any[]; itemTotalAmount: number;
  addLessDetails: any[]; netAmount: number; netAmountInRupees: string; logoBase64: string;
}): string {
  const billNo = (data.master?.BillNo ?? 'Bill').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `BillDirect_${billNo}.pdf`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(data.master?.BillNo ?? 'Subcontractor Direct Bill')}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; }
    body { background: #525659; }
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
              pdf.text('Subcontractor Direct Bill', 8, ph - 4);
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
