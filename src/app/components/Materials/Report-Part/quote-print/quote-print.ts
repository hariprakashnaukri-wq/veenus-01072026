import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { QuoteReportService } from './quote-report-service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';
import { generateQuotePDF } from './quote-print-pdf.service';

@Component({
  selector: 'app-quote-print',
  imports: [CommonModule, DragDropModule],
  templateUrl: './quote-print.html',
})
export class QuotePrint {
  @ViewChild('reportContainer') reportContainer!: ElementRef;
  quoteData: any = {
    CompanyName: '',
    CompanyAddress: '',
    CompanyPhone: '',
    CompanyEmail: '',
    GSTNO: '',
    SupplierName: '',
    AddressLine1: '',
    SupPhone: '',
    email: '',
    deliveryAddress: '',
    billingAddress: '',
    QuoteNo: '',
    PurchaseOrdNo: '',
    QuoteDate: '',
    DeliveryDate: '',
    paymode: '',
    payterms: '',
    ContactPerson: '',
    ContactNo: '',
    items: [],
    logoBase64: '',
    FrieghtCharges: 0,
    LabCharges: 0,
    OtherCharges: 0,
    RoundOff: 0,
    currency: '₹',
    TermsAndCondition: [],
    remarks: '',
  };

  QuoteId: number = 0;

  constructor(
    private quoteReportService: QuoteReportService,
    private cd: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.QuoteId = Number(params['id']);
      this.loadQuoteData();
    });
  }

  goBack(): void {
    this.router.navigate(['/supplier-quotation-list'])
  }

  loadQuoteData() {
    this.quoteReportService.getQuoteMasPrint(this.QuoteId).subscribe({
      next: (res) => {
        if (!res.result?.[0]) return;

        const first = res.result[0];

        this.quoteData = { ...this.quoteData, ...first };
        this.quoteData.deliveryAddress = first.ProjectAddress?.trim() ?? '';
        this.quoteData.billingAddress = first.CompanyAddress?.trim() ?? '';

        this.quoteData.CreatedBy = (first.preparedby ?? '').trim().replace(/^-+$/, '');
        this.quoteData.verifiedby = (first.verifiedby ?? '').trim().replace(/^-+$/, '');
        this.quoteData.approvedby = (first.approvedby ?? '').trim().replace(/^-+$/, '');

        this.quoteData.TermsAndCondition = res.result
          .map((r: any) => ({ termsCond: r.TermsAndCondition }))
          .filter((t: any) => t.termsCond && t.termsCond !== '-');

        // Set logo from the main record first, if available
        this.setLogoFromBase64(first.CompanyLogo);

        forkJoin({
          items: this.quoteReportService.getQuoteDetPrint(this.QuoteId),
          companyList: this.quoteReportService.getCompanyLogoById().pipe(catchError(() => of({ result: [] }))),
        }).subscribe({
          next: ({ items, companyList }) => {
            this.quoteData.items = items.result ?? [];

            // Only use fallback if the main record didn't provide a logo
            if (!this.quoteData.logoBase64) {
              const matchedCompany = (companyList.result ?? []).find(
                (c: any) => c.CompanyLogo && c.CompanyLogo.length > 0,
              );
              this.setLogoFromBase64(matchedCompany?.CompanyLogo);
            }

            this.cd.detectChanges();
          },
          error: (err) => {
            console.error('Error loading quote items', err);
            this.cd.detectChanges();
          },
        });
      },
      error: (err) => console.error('Error loading quote data', err),
    });
  }

  private setLogoFromBase64(logo: string | undefined | null): void {
    if (!logo) return;
    const mime = logo.startsWith('/9j/') ? 'image/jpeg'
      : logo.startsWith('iVBORw0KGgo') ? 'image/png'
        : 'image/jpeg';
    this.quoteData.logoBase64 = `data:${mime};base64,${logo}`;
  }

  formatINR(value: number | string): string {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0';
    return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  printInvoice(): void {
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
        <title>Material Quotation</title>
        <style>
          ${styles}

          /* Force critical styles that Tailwind may not carry over */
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

    // Small delay to ensure images are loaded before print dialog
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }

  print(): void {
    generateQuotePDF(this.quoteData);
  }

  /** Items subtotal — comes directly from the quote master record's TotalAmount field. */
  itemsSubtotal(): number {
    return this.quoteData?.TotalAmount ?? 0;
  }

  /** Final grand total — comes directly from the quote master record's NetAmount field. */
  grandTotalValue(): number {
    return this.quoteData?.NetAmount ?? 0;
  }

  grandTotal(): string {
    if (!this.quoteData) return '';
    return `${this.quoteData.currency ?? '₹'} ${this.formatINR(this.grandTotalValue())}`;
  }

  grandTotalInWords(): string {
    if (!this.quoteData) return '';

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
      if (num < 100)
        return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '') + ' ';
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
}
