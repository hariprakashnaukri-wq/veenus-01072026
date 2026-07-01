import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { generateWorkorderPDF } from './workorder-pdf-service';

@Component({
  selector: 'app-workorder-print',
  imports: [CommonModule],
  templateUrl: './workorder-print.html',
})
export class WorkorderPrint implements OnInit {
  @ViewChild('reportContainer') reportContainer!: ElementRef;

  workOrderId: number = 0;
  loading = true;
  error = '';
  isBoq = false;
  groupedHeads: any[] = [];

  header: any = {};
  master: any = {};
  itemDetails: any[] = [];
  itemTotalAmount: number = 0;
  addLessDetails: any[] = [];
  netAmount: number = 0;
  netAmountInRupees: string = '';
  logoBase64: string = '';

  constructor(
    private http: HttpClient,
    private cd: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.workOrderId = Number(params['id']);
      this.loadData();
    });
  }

  loadData(): void {
    this.loading = true;
    this.error = '';

    const entryType = this.route.snapshot.queryParams['entryType'];
    const fromPage = this.route.snapshot.queryParams['fromPage'] || '';
    const isBoq = entryType === 'B' || fromPage.includes('boq');
    this.isBoq = isBoq;

    const apiPath = isBoq
      ? `GetWorkOrderBOQPrint?workOrderId=${this.workOrderId}`
      : `GetWorkOrderDirectPrint?workOrderId=${this.workOrderId}`;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/${apiPath}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res?.result) {
            const r = res.result;

            this.header = r.header || {};
            if (!r.header && r.master) {
              this.header = {
                CompanyName: r.master.CompanyName,
                CompanyAddress: r.master.CompanyAddress,
                ContactPerson: r.master.ContactPerson,
                Website: r.master.Website,
                Email: r.master.Email,
                CompanyGSTNo: r.master.CompanyGSTNo,
                Logo: r.master.Logo,
                SubcontractName: r.master.SubcontractName,
                SubContAddress: r.master.SubContAddress,
                SubContractorContactNo: r.master.ContactNo || r.master.SubContractorContactNo,
                SubContractorEmail: r.master.SubContEmail || r.master.SubContractorEmail,
                SubcontractorGSTNo: r.master.SubcontractorGSTNo
              };
            }

            this.master = r.master || {};
            this.itemDetails = r.itemDetails || [];
            this.itemTotalAmount = r.itemTotalAmount || 0;
            this.addLessDetails = r.addLessDetails || [];
            this.netAmount = r.netAmount || 0;
            this.netAmountInRupees = r.netAmountInRupees || r.Rupees || '';
            this.setLogo(this.header.Logo);

            // Populate grouped heads if BOQ
            if (isBoq) {
              this.groupedHeads = [];
              const trimVal = (v: any) => typeof v === 'string' ? v.trim() : (v ?? '');
              const headsMap = new Map<string, any>();

              this.itemDetails.forEach((item: any) => {
                const headKey = trimVal(item.HeadItem) || 'General';
                const siteKey = trimVal(item.SiteName) || 'General';
                const subItemKey = trimVal(item.SubItem);

                if (!headsMap.has(headKey)) {
                  headsMap.set(headKey, {
                    name: headKey,
                    sites: new Map<string, any>()
                  });
                }
                const headGroup = headsMap.get(headKey);

                if (!headGroup.sites.has(siteKey)) {
                  headGroup.sites.set(siteKey, {
                    name: siteKey,
                    subItems: new Map<string, any>()
                  });
                }
                const siteGroup = headGroup.sites.get(siteKey);

                const subItemStr = subItemKey !== undefined && subItemKey !== null ? String(subItemKey).trim() : '-';
                if (!siteGroup.subItems.has(subItemStr)) {
                  siteGroup.subItems.set(subItemStr, {
                    name: subItemStr,
                    items: []
                  });
                }
                siteGroup.subItems.get(subItemStr).items.push(item);
              });

              this.groupedHeads = Array.from(headsMap.values()).map(hg => ({
                name: hg.name,
                sites: Array.from(hg.sites.values()).map((sg: any) => ({
                  name: sg.name,
                  subItems: Array.from(sg.subItems.values()).map((subg: any) => ({
                    name: subg.name,
                    items: subg.items
                  }))
                }))
              }));
            }
          } else {
            this.error = 'No data found.';
          }
          this.loading = false;
          this.cd.detectChanges();
        },
        error: (err) => {
          this.error = err?.error?.message || 'Failed to load work order print data.';
          this.loading = false;
          this.cd.detectChanges();
        },
      });
  }

  private setLogo(logo: string | undefined | null): void {
    if (!logo) return;
    const mime = logo.startsWith('/9j/') ? 'image/jpeg'
      : logo.startsWith('iVBORw0KGgo') ? 'image/png'
        : 'image/jpeg';
    this.logoBase64 = `data:${mime};base64,${logo}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
  }

  formatINR(value: number | string): string {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0.00';
    return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  getGlobalIndex(item: any): number {
    return this.itemDetails.indexOf(item) + 1;
  }

  goBack(): void {
    const fromPage = this.route.snapshot.queryParams['fromPage'] || 'workorder-direct-list';
    this.router.navigate([`/${fromPage}`]);
  }

  print(): void {
    const payload = {
      header: this.header,
      master: this.master,
      itemDetails: this.itemDetails,
      itemTotalAmount: this.itemTotalAmount,
      addLessDetails: this.addLessDetails,
      netAmount: this.netAmount,
      netAmountInRupees: this.netAmountInRupees,
      logoBase64: this.logoBase64,
      isBoq: this.isBoq,
      groupedHeads: this.groupedHeads
    };
    generateWorkorderPDF(payload).catch((err) => console.error('PDF generation error:', err));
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
          <title>Sub Contractor Work Order</title>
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
            .rpt-tbl th, .rpt-tbl td {
              padding: 6px 8px !important;
              border: 1px solid #555 !important;
              font-size: 11px;
            }
            .rpt-tbl thead tr th {
              background-color: #1e3a8a !important;
              color: white !important;
            }
            .rpt-tbl tbody tr:nth-child(even) {
              background-color: #eff6ff !important;
            }
            @media print {
              body { padding: 0; }
              * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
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
