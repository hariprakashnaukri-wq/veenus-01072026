// @ts-ignore
import html2pdf from 'html2pdf.js';
import { esc, fmt, fmtNum } from '../../../../services/form/report-pdf-generator';


const fmt2 = (v: any): string =>
  Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function generatePoInvoicePDF(poData: any): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window.open('', '_blank');
    if (!win) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    win.document.open();
    win.document.write(buildPoHtml(poData));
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

export function generatePoInvoicePdfBlob(poData: any): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Wrapper mirrors the popup window: white page, 720px wide, fully visible
    // DO NOT use visibility:hidden or opacity:0 — html2canvas renders those as blank
    // position:fixed + negative left keeps it off-screen but fully rendered by html2canvas
    const wrapper = document.createElement('div');
    wrapper.style.cssText =
      'position:fixed;left:-9999px;top:0;width:100%;min-height:100vh;background:#f1f5f9;overflow:auto;z-index:-1;';

    const container = document.createElement('div');
    container.style.cssText =
      'background:#fff;padding:6px;width:870px;margin:0 auto;overflow:visible;';
    container.innerHTML = buildReportInnerHtml(poData);

    wrapper.appendChild(container);
    document.body.appendChild(wrapper);

    const cleanup = () => {
      if (document.body.contains(wrapper)) document.body.removeChild(wrapper);
    };

    // Small delay so browser fully paints the content before html2canvas captures it
    setTimeout(() => {
      const filename = `Purchase_Order_${(poData.PurchaseOrdNo ?? 'PO').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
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

function calcGrandTotal(poData: any): number {
  const itemTotal = (poData.items ?? []).reduce(
    (s: number, i: any) => s + (i['Net Amount'] ?? 0),
    0,
  );
  return (
    itemTotal +
    (poData.FrieghtCharge ?? 0) +
    (poData.LabCharge ?? 0) +
    (poData.Othercharges ?? 0) +
    (poData.roundoff ?? 0)
  );
}

function numberToWords(n: number): string {
  if (n === 0) return 'Zero';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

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

function buildReportInnerHtml(poData: any): string {
  const currency = poData.currency ?? '₹';
  const total = calcGrandTotal(poData);

  const itemRows = (poData.items ?? [])
    .map(
      (item: any, i: number) => `
  <tr style="background:${i % 2 === 0 ? '#fff' : '#eff6ff'};font-size:11px;page-break-inside:avoid;break-inside:avoid;">
    <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${i + 1}</td>
    <td style="padding:5px 4px;border:1px solid #e2e8f0;word-break:break-word;overflow-wrap:break-word;">${esc(item.MaterialName)}</td>
    <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:clip;font-size:10px;">${Number(item.Qty ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
    <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;word-break:break-word;overflow-wrap:break-word;">${esc(item.Unit ?? '')}</td>
    <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:clip;font-size:10px;">${currency} ${Number(item.Rate ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
    <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${item.DiscntPercentage ?? 0}%</td>
    <td style="padding:5px 4px;text-align:center;border:1px solid #e2e8f0;">${item.Tax ?? 0}%</td>
    <td style="padding:5px 4px;text-align:right;border:1px solid #e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:clip;font-size:10px;">${currency} ${fmtNum(item['Net Amount'])}</td>
  </tr>`,
    )
    .join('');

  const termsHtml = (poData.TermsAndCondition ?? [])
    .map(
      (term: any, i: number) => `
    <div style="display:flex;align-items:flex-start;font-size:12px;padding:6px 0;border-bottom:1px dashed #fde68a;">
      <span style="flex-shrink:0;width:25px;font-weight:500;">${i + 1}.</span>
      <span style="flex-grow:1;min-width:0;line-height:1.4;word-break:break-word;overflow-wrap:break-word;">${esc(term.termsCond)}</span>
    </div>`,
    )
    .join('');

  return `
    <!-- Title -->
    <div style="text-align:center;font-size:16px;font-weight:700;color:#1e3a8a;margin:12px 0;text-transform:uppercase;letter-spacing:1px;">
      Purchase Order Details
    </div>

    <!-- Header: Logo | Company | Supplier -->
    <div style="display:grid;grid-template-columns:150px 2fr 2fr;gap:20px;align-items:start;margin-bottom:10px;border:1px solid #e2e8f0;border-radius:6px;padding:10px;">

      <!-- Logo -->
      <div style="display:flex;justify-content:center;align-items:flex-start;">
        ${poData.logoBase64 ? `<img src="${poData.logoBase64}" alt="Logo" style="width:100%;object-fit:contain;"/>` : ''}
      </div>

      <!-- Company Info -->
      <div style="display:flex;flex-direction:column;min-width:0;">
        <div style="font-size:14px;font-weight:700;color:#1e3a8a;margin-bottom:2px;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;">${esc(poData.CompanyName ?? '')}</div>
        <div style="font-size:12px;line-height:1.5;white-space:pre-line;word-break:break-word;overflow-wrap:break-word;">${esc(poData.company_address ?? '')}</div>
        ${poData.GSTNO ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">GSTIN: ${esc(poData.GSTNO)}</div>` : ''}
        ${poData.company_phone ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(poData.company_phone)}</div>` : ''}
        ${poData.company_email ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(poData.company_email)}</div>` : ''}
      </div>

      <!-- Supplier Info -->
      <div style="display:flex;flex-direction:column;min-width:0;">
        <div style="font-size:14px;font-weight:700;text-transform:uppercase;color:#1e3a8a;padding-bottom:4px;margin-bottom:4px;border-bottom:2px solid #1e3a8a;">Supplier Information</div>
        <div style="font-size:14px;font-weight:700;color:#1e3a8a;text-transform:uppercase;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(poData.SupplierName ?? '')}</div>
        <div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;white-space:pre-line;">${esc(poData.AddressLine1 ?? '')}</div>
        ${poData.SupPhone ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Ph.No: ${esc(poData.SupPhone)}</div>` : ''}
        ${poData.email ? `<div style="font-size:12px;line-height:1.5;word-break:break-word;overflow-wrap:break-word;">Email: ${esc(poData.email)}</div>` : ''}
      </div>
    </div>

    <!-- Address + Order Info grid -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:10px;">

      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;min-width:0;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:2px;">Delivery Address</div>
        <p style="font-size:12px;line-height:1.6;margin-top:4px;word-break:break-word;overflow-wrap:break-word;">${esc(poData.deliveryAddress ?? '')}</p>
      </div>

      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;min-width:0;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:2px;">Billing Address</div>
        <p style="font-size:12px;line-height:1.6;margin-top:4px;word-break:break-word;overflow-wrap:break-word;">${esc(poData.company_address ?? '')}</p>
      </div>

      <div style="border:1px solid #e2e8f0;border-radius:6px;padding:10px;font-size:12px;line-height:1.4;min-width:0;">
        <div style="font-size:10px;font-weight:700;color:#1e3a8a;text-transform:uppercase;padding-bottom:4px;">Order Info</div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
          <span style="flex-shrink:0;">PO No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(poData.PurchaseOrdNo ?? '')}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;">
          <span style="flex-shrink:0;">Date:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${fmt(poData.PurchaseOrdDate ?? '')}</strong>
        </div>
        ${poData.DeliveryDate ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">Delivery Date:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${fmt(poData.DeliveryDate)}</strong></div>` : ''}
        ${poData.paymode ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">Mode of Payment:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(poData.paymode)}</strong></div>` : ''}
        ${poData.payterms ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">Terms of Payment:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(poData.payterms)}</strong></div>` : ''}
        ${poData.contactperson ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;border-bottom:1px dotted #ddd;"><span style="flex-shrink:0;">Contact Person:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(poData.contactperson)}</strong></div>` : ''}
        ${poData.Contactno ? `<div style="display:flex;justify-content:space-between;padding:3px 0;align-items:flex-start;gap:6px;"><span style="flex-shrink:0;">Contact No:</span><strong style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${esc(poData.Contactno)}</strong></div>` : ''}
      </div>
    </div>

    <!-- Items Table -->
    <div style="margin-bottom:10px;overflow:visible;page-break-inside:avoid;">
<table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #e2e8f0;table-layout:fixed;">
  <thead>
    <tr style="background:#1e3a8a;color:#fff;">
      <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:5%;">S.No</th>
      <th style="padding:5px 4px;text-align:left;border:1px solid #2563eb;width:22%;">Description of Goods</th>
      <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;width:9%;white-space:nowrap;">Qty</th>
      <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:7%;">Unit</th>
      <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;width:11%;white-space:nowrap;">Rate</th>
      <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:7%;">Disc %</th>
      <th style="padding:5px 4px;text-align:center;border:1px solid #2563eb;width:7%;">Tax %</th>
      <th style="padding:5px 4px;text-align:right;border:1px solid #2563eb;width:12%;white-space:nowrap;">Net Amount</th>
    </tr>
  </thead>
  <tbody>${itemRows}</tbody>
</table>
    </div>

<!-- Invoice Summary -->
    <div style="margin-bottom:15px;background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:12px 16px;">
      ${poData.FrieghtCharge
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">Freight Charges:</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.FrieghtCharge)}</span>
      </div>`
      : ''
    }
      ${poData.LabCharge
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">Labour Charges:</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.LabCharge)}</span>
      </div>`
      : ''
    }
      ${poData.Othercharges
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">Other Charges:</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.Othercharges)}</span>
      </div>`
      : ''
    }
      ${poData.roundoff
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">Round Off:</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.roundoff)}</span>
      </div>`
      : ''
    }
      ${poData.SGSTPercentage
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">SGST (${poData.SGSTPercentage}%):</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.SGSTAmount)}</span>
      </div>`
      : ''
    }
      ${poData.CGSTPercentage
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">CGST (${poData.CGSTPercentage}%):</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.CGSTAmount)}</span>
      </div>`
      : ''
    }
      ${poData.IGSTPercentage
      ? `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#333;border-bottom:1px dashed #e5e5e5;gap:6px;">
        <span style="flex-shrink:0;">IGST (${poData.IGSTPercentage}%):</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(poData.IGSTAmount)}</span>
      </div>`
      : ''
    }
      <div style="display:flex;justify-content:space-between;padding:8px 0 6px;font-size:14px;font-weight:700;color:#000;border-top:1px solid #333;margin-top:8px;gap:6px;">
        <span style="flex-shrink:0;">Net Amount:</span><span style="word-break:break-word;overflow-wrap:break-word;text-align:right;min-width:0;">${currency} ${fmt2(total)}</span>
      </div>
      <div style="margin-top:8px;font-size:12px;font-weight:600;color:#222;word-break:break-word;overflow-wrap:break-word;">
        ${esc(amountInWords(total))}
      </div>
    </div>

    <!-- Notes -->
    ${poData.remarks
      ? `
    <div style="border-radius:6px;padding:12px 16px;margin-bottom:10px;border:1px solid #e2e8f0;">
      <div style="font-size:13px;font-weight:700;margin-bottom:6px;color:#222;">Notes:</div>
      <div style="font-size:12px;line-height:1.6;color:#444;white-space:pre-line;word-break:break-word;overflow-wrap:break-word;">${esc(poData.remarks)}</div>
    </div>`
      : ''
    }

    <!-- Terms & Conditions -->
    ${(poData.TermsAndCondition ?? []).length
      ? `
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px 14px;margin-bottom:10px;">
      <div style="font-size:10px;font-weight:700;color:#92400e;text-transform:uppercase;margin-bottom:8px;">Terms &amp; Conditions</div>
      ${termsHtml}
    </div>`
      : ''
    }

    <!-- Signatures -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:40px;padding:15px 20px;margin-bottom:15px;border:1px solid #e2e8f0;border-radius:6px;align-items:end;">

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:130px;text-align:center;min-width:0;">
        <div style="min-height:75px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;">
          <span style="font-size:12px;word-break:break-word;overflow-wrap:break-word;max-width:100%;">${esc((poData.CreatedBy ?? '').trim() || '-')}</span>
        </div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Prepared By</div>
      </div>

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:130px;text-align:center;min-width:0;">
        <div style="min-height:75px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;">
          <span style="font-size:12px;word-break:break-word;overflow-wrap:break-word;max-width:100%;">${esc((poData.verifiedby ?? '').trim() || '-')}</span>
        </div>
        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Verified By</div>
      </div>

      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:130px;text-align:center;">

        <div style="width:80%;height:1px;background:#333;margin:6px 0;"></div>
        <div style="font-size:12px;font-weight:600;color:#222;">Authorized Signatory</div>
      </div>
    </div>

    <!-- Footer -->
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font-size:10px;font-weight:600;color:#000;border:1px solid #e2e8f0;border-radius:6px;">
      <span>Subject to Coimbatore Jurisdiction</span>
      <span>This is a Computer Generated Document</span>
    </div>
  `;
}

function buildPoHtml(poData: any): string {
  const filename = `Purchase_Order_${(poData.PurchaseOrdNo ?? 'PO').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(poData.PurchaseOrdNo ?? 'Purchase Order')}</title>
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
    ${buildReportInnerHtml(poData)}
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
              pdf.text('Purchase Order', 8, ph - 4);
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
