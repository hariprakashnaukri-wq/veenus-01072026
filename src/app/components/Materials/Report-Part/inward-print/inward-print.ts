import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { generateInwardPDF } from './inward-print-pdf.service';

@Component({
  selector: 'app-inward-print',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './inward-print.html',
})
export class InwardPrint implements OnInit {
  @ViewChild('reportContainer') reportContainer!: ElementRef;

  inwardData: any = null;
  logoBase64 = '';
  loading = true;
  error = '';
  inwardId = 0;
  pdfLoading = false;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
     private router:Router
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.inwardId = Number(params['id']);
      if (this.inwardId) this.loadData();
    });
  }


  goBack(): void {
    this.router.navigate(['/inward-list'])
  }


  loadData(): void {
    this.loading = true;

    this.http.get<any>(
      `${environment.apiBaseUrl}/api/InwardReport/GetInwardPrint?InwardId=${this.inwardId}`,
    ).subscribe({
      next: (inward) => {
        if (!inward?.success) {
          this.error = inward?.message || 'No data found.';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.inwardData = inward.result;

        const logo = (this.inwardData?.Logo ?? '').trim();
        if (logo) {
          const mime = logo.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg';
          this.logoBase64 = `data:${mime};base64,${logo}`;
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load inward data.';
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

  print(): void {
    if (!this.inwardData) return;
    this.pdfLoading = true;
    generateInwardPDF(this.inwardData, this.logoBase64)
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
        <title>Material Inward</title>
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
