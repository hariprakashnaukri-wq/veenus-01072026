import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { generateOfficeVoucherPDF } from './office-voucher-print-pdf.service';

@Component({
  selector: 'app-office-voucher-print',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './office-voucher-print.html',
})
export class OfficeVoucherPrint implements OnInit {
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
    this.router.navigate(['/office-voucher-list'])
  }

  loadData(): void {
    this.loading = true;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/OfficeVoucher/GetAccountOfficeVocPrint?officeVoucherId=${this.voucherId}`,
    ).subscribe({
      next: (res) => {
        if (!res?.success || !res?.result?.length) {
          this.error = res?.message || 'No data found.';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.voucherData = res.result[0];

        const logo = (this.voucherData?.companyLogo ?? '').trim();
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

  formatINR(value: number | null | undefined): string {
    const n = Number(value ?? 0);
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  pdfLoading = false;

  print(): void {
    if (!this.voucherData) return;
    this.pdfLoading = true;
    generateOfficeVoucherPDF(this.voucherData, this.logoBase64)
      .finally(() => { this.pdfLoading = false; this.cdr.detectChanges(); });
  }

  printInvoice(): void {
    const reportEl = this.reportContainer?.nativeElement as HTMLElement;
    if (!reportEl) return;

    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;

    const cloned = reportEl.cloneNode(true) as HTMLElement;

    cloned.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src');
      if (src && !src.startsWith('data:') && !src.startsWith('http')) {
        img.setAttribute('src', window.location.origin + '/' + src);
      }
    });

    const styles = Array.from(document.styleSheets)
      .map((sheet) => {
        try {
          return Array.from(sheet.cssRules).map((r) => r.cssText).join('\n');
        } catch {
          return '';
        }
      })
      .join('\n');

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Office Voucher</title>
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
