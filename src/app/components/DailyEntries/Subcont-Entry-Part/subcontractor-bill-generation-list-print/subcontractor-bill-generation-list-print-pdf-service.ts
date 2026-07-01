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

export function generateBillBOQPDF(data: {
  header: any;
  master: any;
  itemDetails: any[];
  itemTotalAmount: number;
  addLessDetails: any[];
  netAmount: number;
  netAmountInRupees: string;
  logoBase64: string;
}): Promise<void> {
  console.log("generateBillBOQPDF called with data:", data);
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildBillBOQHtml(data));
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

  (itemDetails || []).forEach((head: any) => {
    tbodyContent += `
    <tr style="background-color: #f3f4f6; font-weight: bold; font-size: 11px; page-break-inside:avoid; break-inside:avoid;">
      <td colspan="12" style="padding: 6px 8px; text-align: left; border: 1px solid #ccc; color: #1e3a8a;">
        <strong>${esc((head.headItem || 'General').toUpperCase())}</strong>
      </td>
    </tr>`;

    (head.subItems || []).forEach((sub: any) => {
      tbodyContent += `
      <tr style="font-size:11px; page-break-inside:avoid; break-inside:avoid;">
        <td style="padding:5px 6px; text-align:center; border:1px solid #ccc;">${esc(sub.seqNo || '-')}</td>
        <td style="padding:5px 6px; text-align:left; border:1px solid #ccc; word-break:break-word;">${esc(sub.subItem || '')}</td>
        <td style="padding:5px 6px; text-align:center; border:1px solid #ccc;">${esc(sub.unit ?? '')}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.rate)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.boqQty)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.preQty)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.qty)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.totalQty)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.boqBalQty)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.preAmount)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.amount)}</td>
        <td style="padding:5px 6px; text-align:right; border:1px solid #ccc; white-space:nowrap;">${fmt2(sub.cumAmount)}</td>
      </tr>`;
    });
  });

  let summaryItemsHtml = `  
      <!-- Total Amt -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 13px; color: #333; border-bottom: 1px dashed #e5e5e5; font-weight: 600;">
        <span>Total Amt:</span>
        <span>₹ ${fmt2(itemTotalAmount)}</span>
      </div>`;

  const matAmt = master.MaterialDebitAmount || master.materialDebitAmount || 0;
  const matRem = master.MaterialDebitRemarks || master.materialDebitRemarks || '';
  const matLabel = matRem ? `${matRem.toUpperCase()} Material Debit Amount:` : 'Material Debit Amount:';
  summaryItemsHtml += `
      <!-- Material Debit -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 11px; color: #333; border-bottom: 1px dashed #e5e5e5;">
        <span>${esc(matLabel)}</span>
        <span>-₹ ${fmt2(matAmt)}</span>
      </div>`;

  const debAmt = master.DebitAmount || master.debitAmount || 0;
  const debRem = master.DebitRemarks || master.debitRemarks || '';
  const debLabel = debRem ? `${debRem.toUpperCase()} Debit Amount:` : 'Debit Amount:';
  summaryItemsHtml += `
      <!-- Debit Amount -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 11px; color: #333; border-bottom: 1px dashed #e5e5e5;">
        <span>${esc(debLabel)}</span>
        <span>-₹ ${fmt2(debAmt)}</span>
      </div>`;

  const credAmt = master.CreditAmount || master.creditAmount || 0;
  const credRem = master.CreditRemarks || master.creditRemarks || '';
  const credLabel = credRem ? `${credRem.toUpperCase()} Credit Amount:` : 'Credit Amount:';
  summaryItemsHtml += `
      <!-- Credit Amount -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 11px; color: #333; border-bottom: 1px dashed #e5e5e5;">
        <span>${esc(credLabel)}</span>
        <span>+₹ ${fmt2(credAmt)}</span>
      </div>`;

  const roundOffAmt = master.RoundOff || master.roundOff || 0;
  const roundSign = roundOffAmt >= 0 ? '+' : '';
  summaryItemsHtml += `
      <!-- Round Off -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 11px; color: #333; border-bottom: 1px dashed #e5e5e5;">
        <span>Round Off:</span>
        <span>${roundSign}₹ ${fmt2(roundOffAmt)}</span>
      </div>`;

  return `
    <div style="display:flex;flex-direction:column;min-height:1030px;font-family:Verdana,Helvetica,Arial,sans-serif;">
      <div style="display:flex;flex-direction:column;flex:1;">

        <!-- Header -->
        <div style="display:grid;grid-template-columns:150px 1fr 1fr;gap:12px;align-items:start;border:1px solid #555;padding:8px;margin-bottom:8px;">
          <!-- Logo -->
          <div style="display:flex;justify-content:center;align-items:center;">
            ${logoBase64 ? `<img src="${logoBase64}" alt="Logo" style="max-width:100%;max-height:110px;object-fit:contain;"/>` : ''}
          </div>

          <!-- Company Info -->
          <div style="display:flex;flex-direction:column;min-width:0;font-size:11px;">
            <div style="font-size:14px;font-weight:bold;text-transform:uppercase;">${esc(header.CompanyName || '')}</div>
            <div style="margin-top:2px;white-space:pre-line;">${esc(header.CompanyAddress || '')}</div>
            ${header.ContactNo || header.ContactPerson ? `<div style="margin-top:2px;">TEL: ${esc(header.ContactNo || header.ContactPerson)}</div>` : ''}
            ${header.Website ? `<div style="margin-top:2px;">Website: ${esc(header.Website)}</div>` : ''}
            ${header.CompanyEmail ? `<div style="margin-top:2px;">Email: ${esc(header.CompanyEmail)}</div>` : ''}
            ${header.CompanyGSTNo ? `<div style="margin-top:2px;">GSTIN: ${esc(header.CompanyGSTNo)}</div>` : ''}
          </div>

          <!-- Subcontractor Details -->
          <div style="display:flex;flex-direction:column;min-width:0;font-size:11px;">
            <div style="font-weight:bold;color:#1e3a8a;text-transform:uppercase;margin-bottom:2px;">Name of the Contractor</div>
            <div style="font-size:12px;font-weight:bold;text-transform:uppercase;">${esc(header.SubcontractName || '')}</div>
            ${header.SubContAddress && header.SubContAddress !== '-' ? `<div style="margin-top:2px;white-space:pre-line;">${esc(header.SubContAddress)}</div>` : ''}
            ${header.SubContractorContactNo && header.SubContractorContactNo !== '-' ? `<div style="margin-top:2px;">TEL: ${esc(header.SubContractorContactNo)}</div>` : ''}
            ${header.SubContractorEmail && header.SubContractorEmail !== '-' ? `<div style="margin-top:2px;">Email: ${esc(header.SubContractorEmail)}</div>` : ''}
            ${header.SubcontractorGSTNo ? `<div style="margin-top:2px;">GST Number: ${esc(header.SubcontractorGSTNo)}</div>` : ''}
            ${header.SubcontractorPAN ? `<div style="margin-top:2px;">PAN Number: ${esc(header.SubcontractorPAN)}</div>` : ''}
            ${header.SubContractorCategoryName && header.SubContractorCategoryName !== '-' ? `<div style="margin-top:2px;">Category: ${esc(header.SubContractorCategoryName)}</div>` : ''}
          </div>
        </div>

        <!-- Bill No / Dates -->
      <!-- Bill Details -->
     <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;border:1px solid #555;padding:8px;margin-bottom:8px;font-size:11px;">
        <div>
          <div><strong>Bill No:</strong> ${esc(master.WorkNo || master.workNo || '-')}</div>
          <div><strong>RABill No:</strong> ${esc(header.RABillNo || master.RABillNo || master.raBillNo || '-')}</div>
          <div><strong>Work Order No:</strong> ${esc(header.WorkOrderNo || master.WorkOrderNo || master.workOrderNo || '-')}</div>
        </div>
        <div>
          <div><strong>Date:</strong> ${fmtDate(master.WorkDate || master.workDate)}</div>
          <div><strong>Period:</strong> From: ${fmtDate(master.FromWorkDate || master.fromWorkDate)} To: ${fmtDate(master.ToWorkDate || master.toWorkDate)}</div>
        </div>
      </div>

        <!-- Title -->
        <div style="text-align:center;font-weight:bold;font-size:13px;text-decoration:underline;margin:4px 0 6px 0;">Labour Contractor Bill (LC)</div>

        <!-- Project details -->
        <div style="display:grid;grid-template-columns:1fr 1fr;border:1px solid #555;padding:8px;margin-bottom:8px;font-size:11px;">
          <div>
            <div><strong>Project:</strong> ${esc(master.ProjectName || master.projectName || '-')}</div>
            ${header.WorkType || master.SubContWorkType ? `<div><strong>Category:</strong> ${esc((header.WorkType || master.SubContWorkType || '').trim() || '-')}</div>` : ''}
          </div>
          <div>
            <div><strong>Site Name:</strong> ${esc(master.SiteName || master.siteName || '-')}</div>
          </div>
        </div>

        <!-- Items Table -->
        <div style="margin-bottom:8px;overflow:visible; ">
          <table>
            <thead>
              <tr>
                <th rowspan="2" style="width:7%;vertical-align:middle;padding:6px 4px;">CODE</th>
                <th rowspan="2" style="width:16%;vertical-align:middle;padding:6px 4px;">Description of Work</th>
                <th rowspan="2" style="width:4%;vertical-align:middle;padding:6px 4px;">Unit</th>
                <th rowspan="2" style="width:5%;vertical-align:middle;padding:6px 4px;">Rate</th>
                <th rowspan="2" style="width:5%;vertical-align:middle;padding:6px 4px;">BOQ Qty</th>
                <th colspan="3" style="width:24%;padding:6px 4px;border-bottom:1px solid white;">Qty</th>
                <th style="width:6%;padding:6px 4px;border-bottom:1px solid white;">BOQ</th>
                <th colspan="3" style="width:33%;padding:6px 4px;border-bottom:1px solid white;">Amount</th>
              </tr>
              <tr>
                <th style="width:8%;padding:8px 4px;">Previous</th>
                <th style="width:8%;padding:6px 4px;">Current</th>
                <th style="width:8%;padding:6px 4px;">Total</th>
                <th style="width:6%;padding:6px 4px;">Bal Qty</th>
                <th style="width:10%;padding:6px 4px;">Previous</th>
                <th style="width:10%;padding:6px 4px;">Current</th>
                <th style="width:13%;padding:6px 4px;">Cum. Amt</th>
              </tr>
            </thead>
            <tbody>
              ${tbodyContent}
            </tbody>
          </table>
        </div>

        <!-- Invoice Summary (PO-Invoice style) -->
        <div style="margin-bottom:16px;background:white;border:1px solid #e2e8f0;border-radius:6px;font-family:Verdana,Helvetica,Arial,sans-serif;page-break-inside:avoid;break-inside:avoid;">
          <div style="padding:12px 16px;">
            ${summaryItemsHtml}
            <!-- Net Pay Amount -->
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;margin-top:8px;font-size:11px;font-weight:bold;color:black;border-top:1px solid #333;">
              <span>Net Pay Amount:</span>
              <span style="color:#1e3a8a;">₹ ${fmt2(netAmount)}</span>
            </div>
            <!-- Rupees in Words -->
            <div style="margin-top:8px;font-size:11px;font-weight:600;color:#222;">
              Rupees : ${esc(netAmountInRupees)}
            </div>
          </div>
        </div>

        <!-- Remarks / Notes -->
        ${master.Remarks && master.Remarks !== '-' ? `
        <div style="border:1px solid #e2e8f0;border-radius:6px;padding:12px 16px;margin-bottom:10px;background:white;font-family:Verdana,Helvetica,Arial,sans-serif;page-break-inside:avoid;break-inside:avoid;">
          <div style="font-size:11px;font-weight:bold;margin-bottom:6px;color:#222;">Remarks:</div>
          <div style="font-size:11px;font-weight:medium;line-height:1.6;color:#444;white-space:pre-line;">${esc(master.Remarks)}</div>
        </div>` : ''}

        <!-- Signature + Footer -->
        <div style="margin-top:auto;page-break-inside:avoid;break-inside:avoid;">
          <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:16px;border-top:1px solid #555;padding-top:12px;font-size:11px;">
            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
              <div style="min-height:24px;display:flex;align-items:end;justify-content:center;width:100%;">
                <span>${esc(master.PreparedByName || master.CreatedName || '')}</span>
              </div>
              <div style="width:80%;height:1px;background:#555;margin:4px 0;"></div>
              <div style="font-size:9px;font-weight:bold;text-transform:uppercase;">Prepared By</div>
            </div>

            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
              <div style="min-height:24px;display:flex;align-items:end;justify-content:center;width:100%;">
                <span>${esc(master.VerifiedByName || master.VerifyName || '')}</span>
              </div>
              <div style="width:80%;height:1px;background:#555;margin:4px 0;"></div>
              <div style="font-size:9px;font-weight:bold;text-transform:uppercase;">Verified By</div>
            </div>

            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
              <div style="min-height:24px;display:flex;align-items:end;justify-content:center;width:100%;">
                <span>${esc(master.ApprovedByName || master.ApprovedName || '')}</span>
              </div>
              <div style="width:80%;height:1px;background:#555;margin:4px 0;"></div>
              <div style="font-size:9px;font-weight:bold;text-transform:uppercase;">Approved By</div>
            </div>

            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
              <div style="min-height:24px;display:flex;align-items:end;justify-content:center;width:100%;"></div>
              <div style="width:80%;height:1px;background:#555;margin:4px 0;"></div>
              <div style="font-size:9px;font-weight:bold;text-transform:uppercase;">Authorized Signature</div>
            </div>
          </div>

          <div style="display:flex;justify-content:end;border-top:1px solid #555;margin-top:12px;padding-top:6px;font-size:9px;font-weight:bold;color:#666;">
            This is a Computer Generated Document
          </div>
        </div>

      </div>
    </div>`;
}

function buildBillBOQHtml(data: {
  header: any;
  master: any;
  itemDetails: any[];
  itemTotalAmount: number;
  addLessDetails: any[];
  netAmount: number;
  netAmountInRupees: string;
  logoBase64: string;
}): string {
  const billNo = (data.master?.WorkNo || data.master?.workNo || 'Bill').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `BillBOQ_${billNo}.pdf`;

  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8"/>
    <title>${esc(data.master?.WorkNo || data.master?.workNo || 'Subcontractor BOQ Bill')}</title>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: Verdana, Geneva, sans-serif; }
      body { background: #525659; }
      @keyframes spin { to { transform: rotate(360deg); } }
      .spin { animation: spin 0.8s linear infinite; }
      #preparing { position:fixed;inset:0;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:200; }
      
      /* Table styles */
      table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
      th, td {
        border: 0.5px solid white;
        font-size: 10px !important;
        word-break: break-word;
        padding: 4px !important;
      }
      thead tr th {
        background-color: #1e3a8a !important;
        color: white !important;
        text-align: center;
        font-size: 8px !important;
        font-weight: bold;
        padding: 2px !important;
      }
      tbody tr:nth-child(even) {
        background-color: #eff6ff;
      }
    </style>
  </head>
  <body>

    <div id="preparing">
      <div style="width:44px;height:44px;border-radius:50%;border:4px solid #dbeafe;border-top-color:#2563eb;margin-bottom:16px;" class="spin"></div>
      <p style="color:#1e3a8a;font-weight:700;font-size:15px;margin:0;">Preparing PDF…</p>
      <small style="color:#94a3b8;font-size:11px;margin-top:6px;">Please wait</small>
    </div>

    <div id="report" style="display:none;background:#fff;padding:12px;width:750px;min-height:1060px;margin:0 auto;overflow:visible;">
      ${buildInnerHtml(data)}
    </div>

    <script>
      window.addEventListener('load', function () {
        setTimeout(function () {
          var el  = document.getElementById('report');
          var pre = document.getElementById('preparing');
          el.style.display = 'block';
          void el.offsetHeight;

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
                pdf.text('Labour Contractor Bill (LC)', 8, ph - 4);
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