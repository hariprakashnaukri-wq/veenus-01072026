import { esc, fmt, fmtNum } from '../../../../services/form/report-pdf-generator';
// @ts-ignore
import html2pdf from 'html2pdf.js';

const fmt2 = (v: any): string =>
  Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function generatePoBillInvoicePDF(billData: any): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildBillHtml(billData));
    win.document.close();

    const onMessage = (event: MessageEvent) => {
      if (event.data === 'pdf-preview-ready' || event.data === 'pdf-error') {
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

export function generatePoBillInvoicePdfBlob(billData: any): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Wrapper mirrors the popup window: white page, fully visible to html2canvas
    // DO NOT use visibility:hidden or opacity:0 — html2canvas renders those as blank
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'position:fixed;left:-9999px;top:0;width:100%;min-height:100vh;background:#f1f5f9;overflow:auto;z-index:-1;';

    const container = document.createElement('div');
    container.style.cssText = 'background:#fff;padding:6px;width:870px;min-height:277mm;margin:0 auto;overflow:visible;';
    container.innerHTML = buildBillInnerHtml(billData);

    wrapper.appendChild(container);
    document.body.appendChild(wrapper);

    const cleanup = () => {
      if (document.body.contains(wrapper)) document.body.removeChild(wrapper);
    };

    setTimeout(() => {
      const filename = `Purchase_Bill_${(billData.BillNo ?? 'Bill').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      const opt = {
        margin: [6, 6, 10, 6] as [number, number, number, number],
        filename,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
        pagebreak: { mode: ['legacy'], avoid: ['table', 'tr'] },
      };

      try {
        html2pdf()
          .set(opt)
          .from(container)
          .outputPdf('blob')
          .then((blob: Blob) => {
            cleanup();
            resolve(new Blob([blob], { type: 'application/pdf' }));
          })
          .catch((err: any) => {
            cleanup();
            reject(err);
          });
      } catch (err) {
        cleanup();
        reject(err);
      }
    }, 500);
  });
}

/** Grand total — comes directly from the bill master record's NetAmount field. Not calculated. */
function calcGrandTotal(billData: any): number {
  return billData.NetAmount ?? 0;
}

/** Items subtotal — comes directly from the bill master record's TotalAmount field. Not calculated. */
function itemsSubtotal(billData: any): number {
  return billData.TotalAmount ?? 0;
}

function numberToWords(n: number): string {
  if (n === 0) return 'Zero';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const getBelowThousand = (num: number): string => {
    if (num === 0) return '';
    if (num < 20) return ones[num] + ' ';
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '') + ' ';
    return ones[Math.floor(num / 100)] + ' Hundred ' + getBelowThousand(num % 100);
  };

  let result = '';
  if (n >= 10000000) {
    result += getBelowThousand(Math.floor(n / 10000000)) + 'Crore ';
    n %= 10000000;
  }
  if (n >= 100000) {
    result += getBelowThousand(Math.floor(n / 100000)) + 'Lakh ';
    n %= 100000;
  }
  if (n >= 1000) {
    result += getBelowThousand(Math.floor(n / 1000)) + 'Thousand ';
    n %= 1000;
  }
  result += getBelowThousand(n);

  return result.trim();
}

function amountInWords(total: number): string {
  const rupees = Math.floor(total);
  const paise = Math.round((total - rupees) * 100);

  const rupeesWords = numberToWords(rupees);
  const paiseWords = paise > 0 ? ` and ${numberToWords(paise)} Paise` : '';

  return `Rupees : ${rupeesWords}${paiseWords} Only`;
}


function buildBillInnerHtml(billData: any): string {
  const currency = billData.currency ?? '₹';
  const total = calcGrandTotal(billData);
  const subtotal = itemsSubtotal(billData);

  // Item rows — SI No. | Description | GST | Quantity | Rate | Unit | Amount
  const itemRows = (billData.items ?? [])
    .map(
      (item: any, i: number) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'};font-size:11px;page-break-inside:avoid;break-inside:avoid;">
      <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${i + 1}</td>
      <td style="padding:5px 4px;border:1px solid #e2e8f0;word-break:break-word;overflow-wrap:break-word;">${esc(item.PoBillDescription)}</td>
      <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${item.Tax ?? 0}%</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${fmt2(item.Qty)}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${fmt2(item.Rate)}</td>
      <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${esc(item.ScaleName ?? '')}</td>
      <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;font-size:11px;">${fmt2(item['Amount'])}</td>
    </tr>`
    )
    .join('');

  const termsHtml = (billData.TermsAndCondition ?? [])
    .map(
      (term: any, i: number) => `
    <div style="display:flex;align-items:flex-start;font-size:12px;padding:6px 0;border-bottom:1px dashed #fde68a;">
      <span style="flex-shrink:0;width:25px;font-weight:500;">${i + 1}.</span>
      <span style="flex-grow:1;min-width:0;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">${esc(term.termsCond)}</span>
    </div>`
    )
    .join('');

  return `

  <div style="width:100%; max-width:870px; margin:0 auto; box-sizing:border-box;">

    <!-- Main flexible container -->
    <div style="display:flex; flex-direction:column; min-height:255mm; page-break-inside:avoid;">

      <!-- All dynamic content (grows as needed) -->
      <div style="flex: 1 0 auto;">

        <!-- Title -->
        <div style="text-align:center;font-size:16px;font-weight:700;color:#1e3a8a;margin:12px 0;text-transform:uppercase;letter-spacing:1px;">
          Purchase Bill Invoice
        </div>

        <!-- Header: Logo | Company | Supplier -->
        <div style="margin-bottom:10px;border:1px solid #e2e8f0;border-radius:6px;padding:10px;">

          <div style="display:grid;grid-template-columns:120px 2fr 2fr;gap:12px;align-items:start;padding:6px;">

<div style="display:flex;justify-content:center;align-items:flex-start;width:100%;height:100%;">
  ${billData.logoBase64 ? `
    <img
      src="${billData.logoBase64}"
      alt="Logo"
      style="
        width:100%;
        object-fit:contain;
        border:1px solid #e2e8f0;
         border-radius:4px;
         padding:5px 0px;
        box-sizing:border-box;
      "
    />
  ` : ''}
</div>

            <!-- Company Info -->
            <div style="display:flex;flex-direction:column;min-width:0;">
              <div style="font-size:14px;font-weight:700;color:#1e3a8a;margin-bottom:2px;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;">${esc(billData.CompanyName ?? 'N/A')}</div>
              <div style="font-size:12px;line-height:1.4;white-space:pre-line;word-break:break-word;overflow-wrap:break-word;">${esc(billData.company_address ?? '')}</div>
              ${billData.GSTNO ? `<div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">GSTIN: ${esc(billData.GSTNO)}</div>` : ''}
              ${billData.company_phone ? `<div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(billData.company_phone)}</div>` : ''}
              ${billData.company_email ? `<div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(billData.company_email)}</div>` : ''}
            </div>

            <!-- Supplier Info -->
            <div style="display:flex;flex-direction:column;min-width:0;overflow:hidden;">
              <div style="position:relative;font-size:14px;font-weight:700;text-transform:uppercase;color:#1e3a8a;padding-bottom:4px;margin-bottom:4px;display:inline-block;">
                Supplier Information
                <div style="position:absolute;left:0;bottom:0;width:70%;height:2px;background:#1e3a8a;"></div>
              </div>
              <div style="font-size:14px;font-weight:700;color:#1e3a8a;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(billData.SupplierName ?? '')}</div>
              <div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;white-space:pre-line;">${esc(billData.AddressLine1 ?? '')}</div>
              ${billData.SupPhone ? `<div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(billData.SupPhone)}</div>` : ''}
              ${billData.email ? `<div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(billData.email)}</div>` : ''}
              ${billData.SupplierGSTNO ? `<div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">GSTIN: ${esc(billData.SupplierGSTNO)}</div>` : ''}
            </div>

          </div>

       <hr style="height:1px !important;background:#e2e8f0 !important;border:none !important;margin:0;" />

          <!-- Bill No / Bill Date / Place of Delivery -->
          <div style="display:flex;flex-direction:row;align-items:start;gap:24px;padding:8px 6px 6px;">

<div style="display:flex;flex-direction:column;gap:6px;font-size:12px;min-width:220px;">
              <div style="display:flex;flex-direction:row;align-items:center;">
                <span style="color:#1e3a8a;text-transform:uppercase;font-weight:600;min-width:85px;">Bill No:&nbsp;</span>
                <span>${esc(billData.PurchaseOrdNo ?? '')}</span>
              </div>
              <div style="display:flex;flex-direction:row;align-items:center;">
                <span style="color:#1e3a8a;text-transform:uppercase;font-weight:600;min-width:85px;">Bill Date:&nbsp;</span>
                <span>${fmt(billData.PurchaseOrdDate ?? '')}</span>
              </div>
            </div>

            <div style="display:flex;align-items:flex-start;gap:8px;flex:1;min-width:0;">
              <div style="color:#1e3a8a;font-weight:600;font-size:12px;white-space:nowrap;">
                Place Of Delivery:
              </div>
              <div style="font-size:12px;line-height:1.4;word-break:break-word;overflow-wrap:anywhere;min-width:0;">
                ${[
      billData.ProjectName,
      billData.SiteName,
      billData.deliveryAddress
    ]
      .filter(Boolean)
      .map(v => esc(v))
      .join(', ')}
              </div>
            </div>
          </div>

        </div>

        <!-- Items Table -->
        <div style="margin-bottom:0;overflow:visible;page-break-inside:avoid;">
          <table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #e2e8f0;table-layout:fixed;">
            <thead>
              <tr style="background:#1e3a8a;color:#fff;">
                <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:6%;">SI No.</th>
                <th style="padding:5px 4px;text-align:left;border:1px solid #2563eb;width:42%;">Description of Goods</th>
                <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:10%;">GST</th>
                <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;width:10%;white-space:nowrap;">Quantity</th>
                <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;width:12%;white-space:nowrap;">Rate</th>
                <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:8%;">Unit</th>
                <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;width:12%;white-space:nowrap;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
        </div>

        <!-- Summary rows -->
        <table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #e2e8f0;border-top:none;table-layout:fixed;margin-bottom:10px;">
          <tbody>
            <tr>
              <td colspan="6" style="border:none;"></td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;font-weight:600;border:1px solid #e2e8f0;">${fmt2(subtotal)}</td>
            </tr>
            ${billData.FrieghtCharge ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Freight Charges</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.FrieghtCharge)}</td>
            </tr>` : ''}
            ${billData.LabCharge ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Labour Charges</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.LabCharge)}</td>
            </tr>` : ''}
            ${billData.Othercharges ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Other Charges</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.Othercharges)}</td>
            </tr>` : ''}

            ${billData.NETCGSTAmt ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Input Cgst</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.NETCGSTAmt)}</td>
            </tr>` : ''}
            ${billData.NetSGSTAmt ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Input Sgst</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.NetSGSTAmt)}</td>
            </tr>` : ''}
            ${billData.NetIGSTAmt ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Input Igst</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.NetIGSTAmt)}</td>
            </tr>` : ''}

            ${billData.roundoff ? `
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-style:italic;border:1px solid #e2e8f0;border-right:none;">Rounded Off</td>
              <td style="padding:5px 4px;text-align:right;font-size:11px;border:1px solid #e2e8f0;">${fmt2(billData.roundoff)}</td>
            </tr>` : ''}
            <tr>
              <td colspan="6" style="padding:5px 4px;text-align:right;font-weight:700;border:1px solid #e2e8f0;border-right:none;">Net Amount</td>
              <td style="padding:5px 4px;text-align:right;font-size:12px;font-weight:700;border:1px solid #e2e8f0;">${currency} ${fmt2(total)}</td>
            </tr>
          </tbody>
        </table>

        <!-- Amount in words -->
        <div style="margin-bottom:10px;font-size:12px;font-weight:600;color:#222;padding:0 4px;word-break:break-word;overflow-wrap:break-word;">
          ${esc(amountInWords(total))}
        </div>

        <!-- Notes -->
        ${billData.remarks ? `
        <div style="border-radius:6px;padding:12px 16px;margin-bottom:10px;border:1px solid #e2e8f0;background:#fff;">
          <div style="font-size:13px;font-weight:700;margin-bottom:6px;color:#222;">Notes:</div>
          <div style="font-size:12px;line-height:1.6;color:#444;white-space:pre-line;word-break:break-word;overflow-wrap:break-word;">${esc(billData.remarks)}</div>
        </div>` : ''}

        <!-- Terms & Conditions -->
        ${(billData.TermsAndCondition ?? []).length ? `
        <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px 14px;margin-bottom:10px;">
          <div style="font-size:10px;font-weight:700;color:#92400e;text-transform:uppercase;margin-bottom:8px;">Terms &amp; Conditions</div>
          ${termsHtml}
        </div>` : ''}

      </div>

      <!-- Signature + Footer (pushed to bottom) -->
      <div style="margin-top: auto; padding-top: 20px;">

        <!-- Signatures -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:40px;padding:5px 10px;margin-bottom:10px;border:1px solid #e2e8f0;border-radius:6px;align-items:end;background:#fff;">
          <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:45px;text-align:center;min-width:0;">
            <div style="min-height:18px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;">
              <span style="font-size:12px;word-break:break-word;overflow-wrap:break-word;max-width:100%;">${esc((billData.CreatedBy ?? '').trim() || '-')}</span>
            </div>
            <div style="width:80%;height:1px;background:#333;margin:4px 0;"></div>
            <div style="font-size:12px;font-weight:600;color:#222;">Prepared By</div>
          </div>
        </div>

        <!-- Footer -->
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font-size:10px;font-weight:600;color:#000;border:1px solid #e2e8f0;border-radius:6px;background:#fff;">
          <span>Subject to Coimbatore Jurisdiction</span>
          <span>This is a Computer Generated Document</span>
        </div>

      </div>

    </div>
  </div>
  `;
}

function buildBillHtml(billData: any): string {
  const filename = `Purchase_Bill_${(billData.BillNo ?? 'Bill').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(billData.BillNo ?? 'Purchase Bill Invoice')}</title>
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

<div id="report" style="display:none;background:#fff;padding:12px;width:720px;min-height:277mm;margin:0 auto;overflow:visible;">
    ${buildBillInnerHtml(billData)}
  </div><!-- /#report -->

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
          pagebreak:   { mode: ['legacy'], avoid: ['table', 'tr'] }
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
              pdf.text('Purchase Bill Invoice', 8, ph - 4);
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
            if (window.opener) window.opener.postMessage('pdf-preview-ready', '*');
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
