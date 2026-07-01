import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { generateAdvanceReqVoucherPDF } from './advance-requisition-voucher-print-pdf.service';

@Component({
  selector: 'app-advance-req-voucher-print',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './advance-requisition-voucher-print.html',
})
export class AdvanceReqVoucherPrint implements OnInit {
  @ViewChild('reportContainer') reportContainer!: ElementRef;

  voucherData: any = null;
  logoBase64 = '';
  loading = true;
  error = '';
  voucherId = 0;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
      private router:Router
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.voucherId = Number(params['id']);
      if (this.voucherId) this.loadData();
    });
  }


  goBack(): void {
    this.router.navigate(['/adv-req-voucher-list'])
  }


  loadData(): void {
    this.loading = true;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/AccountsReports/getAdvReqPrint?VocId=${this.voucherId}`,
    ).subscribe({
      next: (res) => {
        if (!res?.success || !res?.result) {
          this.error = res?.message || 'No data found.';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.voucherData = res.result;

        const logo = (this.voucherData?.CompanyLogo ?? '').trim();
        if (logo) {
          this.logoBase64 = logo.startsWith('data:')
            ? logo
            : `data:${logo.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg'};base64,${logo}`;
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load voucher data.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatDate(dateStr: string | null): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatINR(value: number | null | undefined): string {
    const n = Number(value ?? 0);
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /** Items subtotal — sum of the pre-tax Amount across all AdvReqDet lines. */
  itemsSubtotal(): number {
    const items: any[] = this.voucherData?.AdvReqDet ?? [];
    return items.reduce((sum, item) => sum + (item.Amount ?? 0), 0);
  }

  /** Grand total — sum of NetAmount across all AdvReqDet lines (used for Amount + Rupees). */
  grandTotalValue(): number {
    const items: any[] = this.voucherData?.AdvReqDet ?? [];
    return items.reduce((sum, item) => sum + (item.NetAmount ?? 0), 0);
  }

  rupeesInWords(): string {
    const total = this.grandTotalValue();
    const rupees = Math.floor(total);
    const paise = Math.round((total - rupees) * 100);

    const rupeesWords = this.toWords(rupees);
    const paiseWords = paise > 0 ? ` and ${this.toWords(paise)} Paise` : '';

    return `Rupees : ${rupeesWords}${paiseWords} Only`;
  }

  private toWords(n: number): string {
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

  pdfLoading = false;

  downloadPdf(): void {
    if (!this.voucherData) return;
    this.pdfLoading = true;
    generateAdvanceReqVoucherPDF(this.voucherData, this.logoBase64)
      .finally(() => { this.pdfLoading = false; this.cdr.detectChanges(); });
  }

  printReport(): void {
    const reportEl = this.reportContainer?.nativeElement as HTMLElement;
    if (!reportEl) return;

    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;

    // Clone the node so we can fix image srcs to be absolute
    const cloned = reportEl.cloneNode(true) as HTMLElement;

    // Fix all relative image srcs to absolute
    cloned.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src');
      if (src && !src.startsWith('data:') && !src.startsWith('http')) {
        img.setAttribute('src', window.location.origin + '/' + src);
      }
    });

    const styles = Array.from(document.styleSheets)
      .map((sheet) => {
        try {
          return Array.from(sheet.cssRules)
            .map((r) => r.cssText)
            .join('\n');
        } catch {
          return '';
        }
      })
      .join('\n');

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Advance Requisition Voucher</title>
        <style>
          ${styles}

          body {
            margin: 0;
            padding: 16px;
            font-family: Verdana, Helvetica, Arial, sans-serif;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          table { border-collapse: collapse; width: 100%; }

          .rpt-tbl th,
          .rpt-tbl td {
            padding: 7px 8px !important;
            border: 1px solid #e2e8f0 !important;
            font-size: 12px;
            text-align: left;
          }

          .rpt-tbl thead {
            background-color: #1e3a8a !important;
            color: white !important;
          }

          .rpt-tbl thead tr th {
            background-color: #1e3a8a !important;
            color: white !important;
          }

          .rpt-tbl tbody tr:nth-child(even) {
            background-color: #eff6ff !important;
          }

          .meta-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 4px 0;
            border-bottom: 1px dotted #ddd;
            font-size: 12px;
            min-height: 24px;
          }

          img {
            display: block;
            max-width: 100%;
          }

          @media print {
            body { padding: 0; }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        </style>
      </head>
      <body>${cloned.innerHTML}</body>
    </html>
  `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }
}
