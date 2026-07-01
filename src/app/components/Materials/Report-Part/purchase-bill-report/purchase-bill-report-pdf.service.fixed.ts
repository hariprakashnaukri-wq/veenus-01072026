import { esc } from '../../../../services/form/report-pdf-generator';

const fmtDec = (v: any): string => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface PurchaseBillReportFilters {
  fromDate: string;
  toDate: string;
  projectName?: string;
  siteName?: string;
  supplierName?: string;
  materialHeadName?: string;
  materialSubName?: string;
  materialName?: string;
  billTypeName?: string;
}


function buildPrintableHTML(reportData: any[], filters: PurchaseBillReportFilters): string {
  let tableRows = '';
  let sno = 1;
  let grandQty = 0, grandAmount = 0, grandTaxAmount = 0, grandNetAmount = 0, grandTotalAmount = 0;

  reportData.forEach((proj: any) => {
    const projectName = proj.projectName?.trim() || '-';

    (proj.supplierName || []).forEach((supplierData: any) => {
      const supplierNameVal = supplierData.supplierName?.trim() || '-';
      const preparedBy = supplierData.createdBy?.trim() || '';

      let suppQty = 0, suppAmount = 0, suppTaxAmount = 0, suppNetAmount = 0, suppTotalAmount = 0;

      // Project and Supplier on Separate Rows
      tableRows += `
        <tr class="group-header">
          <td colspan="15" style="background:#eff6ff; padding:9px 12px; border:0.75px solid #64748b; font-weight:600; color:#1e293b;">
            Project : ${esc(projectName)}
          </td>
        </tr>
        <tr class="group-header">
          <td colspan="15" style="background:#eff6ff; padding:9px 12px; border:0.75px solid #64748b; border-top:none; font-weight:600; color:#1e293b;">
            Supplier : ${esc(supplierNameVal)}
          </td>
        </tr>`;

      (supplierData.transfers || []).forEach((transfer: any) => {
        const qty = Number(transfer.qty) || 0;
        const rate = Number(transfer.rate) || 0;
        const amount = Number(transfer.amount) || 0;
        const taxPer = Number(transfer.taxPer) || 0;
        const taxAmount = Number(transfer.taxAmount) || 0;
        const netAmount = Number(transfer.netAmount) || 0;
        const totalAmount = Number(transfer.totalAmount) || 0;

        suppQty += qty; suppAmount += amount; suppTaxAmount += taxAmount;
        suppNetAmount += netAmount; suppTotalAmount += totalAmount;
        grandQty += qty; grandAmount += amount; grandTaxAmount += taxAmount;
        grandNetAmount += netAmount; grandTotalAmount += totalAmount;

        tableRows += `
        <tr>
          <td class="center">${sno++}</td>
          <td>${esc(transfer.materialName || '-')}</td>
          <td class="center">${esc(transfer.invoiceNo || '-')}</td>
          <td class="center">${esc(transfer.billDate || '-')}</td>
          <td>${esc(transfer.purOrdNo || '-')}</td>
          <td class="center">${esc(transfer.scaleName || '-')}</td>
          <td class="right">${fmtDec(transfer.qty)}</td>
          <td class="right">${fmtDec(transfer.rate)}</td>
          <td class="right">${fmtDec(transfer.amount)}</td>
          <td class="right">${fmtDec(transfer.taxPer)}</td>
          <td class="right">${fmtDec(transfer.taxAmount)}</td>
          <td class="right">${fmtDec(transfer.netAmount)}</td>
          <td class="right">${fmtDec(transfer.totalAmount)}</td>
          <td>${esc(transfer.pobillTypeName?.trim() || '-')}</td>
          <td>${esc(preparedBy)}</td>
        </tr>`;
      });

      // Supplier Total
      tableRows += `
        <tr class="total-row">
          <td colspan="6" class="total-label">${esc(supplierNameVal)} Total</td>
          <td class="right total-value">${fmtDec(suppQty)}</td>
          <td></td>
          <td class="right total-value">${fmtDec(suppAmount)}</td>
          <td></td>
          <td class="right total-value">${fmtDec(suppTaxAmount)}</td>
          <td class="right total-value">${fmtDec(suppNetAmount)}</td>
          <td class="right total-value">${fmtDec(suppTotalAmount)}</td>
          <td colspan="2"></td>
        </tr>`;
    });
  });

  // Grand Total
  tableRows += `
    <tr class="grand-total">
      <td colspan="6" class="total-label">GRAND TOTAL</td>
      <td class="right total-value">${fmtDec(grandQty)}</td>
      <td></td>
      <td class="right total-value">${fmtDec(grandAmount)}</td>
      <td></td>
      <td class="right total-value">${fmtDec(grandTaxAmount)}</td>
      <td class="right total-value">${fmtDec(grandNetAmount)}</td>
      <td class="right total-value">${fmtDec(grandTotalAmount)}</td>
      <td colspan="2"></td>
    </tr>`;

  const genDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Purchase Bill Report</title>
  <style>
    @page { size: landscape; margin: 8mm; }
    body {
      font-family: 'Helvetica Neue', Arial, sans-serif;
      margin: 0;
      padding: 20px;
      color: #1e293b;
      background: white;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 4px solid #1e40af;
      padding-bottom: 15px;
      margin-bottom: 20px;
    }
    .title { font-size: 24px; font-weight: 700; color: #1e3a8a; margin: 0; }
    .subtitle { font-size: 14px; color: #64748b; margin: 4px 0 0; }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5px;
    }

    /* ==================== HEADER STYLING ==================== */
    th, td {
      border: 0.75px solid #64748b;     /* Reduced border width by 25% */
      padding: 7px 8px;
      vertical-align: middle;
    }
    th {
      background: #2563eb;
      color: white;
      font-weight: 700;
      text-align: center;
      border-bottom: 2px solid #ffffff !important;   /* White bottom border for header */
      border-top: 0.75px solid #1e40af;
      border-left: 0.75px solid #1e40af;
      border-right: 0.75px solid #1e40af;
    }

    /* Group Header (Project & Supplier) - Black text */
    .group-header td {
      background: #eff6ff;
      font-weight: 600;
      color: #1e293b !important;        /* Black color */
      font-size: 11px;
    }

    .total-row td, .grand-total td {
      background: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
      border: 0.75px solid #64748b;
    }
    .grand-total td {
      border: 2px solid #1e40af;
    }

    .right { text-align: right; }
    .center { text-align: center; }
    .total-label { text-align: right; }

    @media print {
      th, td { border: 0.75px solid #64748b !important; }
    }
  </style>
</head>
<body>
<div class="header">
    <div>
      <h1 class="title">Purchase Bill Report</h1>
      <p class="subtitle">PO Bill Report Details</p>
    </div>
    <div style="text-align:right;">
      <strong style="font-size:13px;">${esc(filters.fromDate || '')} — ${esc(filters.toDate || '')}</strong><br>
      <span style="color:#64748b; font-size:11px;">Generated: ${genDate}</span>
    </div>
  </div>

  <table>
  <!-- Column Widths - Must be BEFORE <thead> -->
  <colgroup>
    <col style="width: 4%">    <!-- S.No -->
    <col style="width: 13%">   <!-- Material -->
    <col style="width: 5%">    <!-- Inv No -->
    <col style="width: 9%">    <!-- Inv Date -->
    <col style="width: 10%">   <!-- PO / Req Number -->
    <col style="width: 5%">    <!-- Scale -->
    <col style="width: 5%">    <!-- Qty -->
    <col style="width: 6%">    <!-- Rate -->
    <col style="width: 7%">    <!-- Amount -->
    <col style="width: 5%">    <!-- Tax % -->
    <col style="width: 7%">    <!-- Tax Amount -->
    <col style="width: 7%">    <!-- Net Amount -->
    <col style="width: 7%">    <!-- Net Bill Amt -->
    <col style="width: 6%">    <!-- Bill Type -->
    <col style="width: 9%">    <!-- Prepared By -->
  </colgroup>

  <thead>
    <tr>
      <th>S.No</th>
      <th>Material</th>
      <th>Inv No</th>
      <th>Inv Date</th>
      <th>PO / Req Number</th>
      <th>Scale</th>
      <th>Qty</th>
      <th>Rate</th>
      <th>Amount</th>
      <th>Tax %</th>
      <th>Tax Amount</th>
      <th>Net Amount</th>
      <th>Net Bill Amt</th>
      <th>Bill Type</th>
      <th>Prepared By</th>
    </tr>
  </thead>

  <tbody>${tableRows}</tbody>
</table>
</body>
</html>`;
}

// ────────────────────────────────────────────────────────────────
// Main Function - Compatible with your existing call
// ────────────────────────────────────────────────────────────────
export function generatePurchaseBillPDF(
  reportData: any[],
  filters: PurchaseBillReportFilters,
  config: any = {}  
): Promise<void> {
  return new Promise((resolve) => {
    const htmlContent = buildPrintableHTML(reportData, filters);

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Popup blocked! Please allow popups to generate the report.");
      resolve();
      return;
    }

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        resolve();
      }, 800);
    };
  });
}
