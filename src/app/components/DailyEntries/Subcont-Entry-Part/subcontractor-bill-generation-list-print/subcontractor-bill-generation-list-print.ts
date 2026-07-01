import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { generateBillBOQPDF } from './subcontractor-bill-generation-list-print-pdf-service';

@Component({
  selector: 'app-subcontractor-bill-generation-list-print',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subcontractor-bill-generation-list-print.html',
})
export class SubcontractorBillGenerationListPrint implements OnInit {
  @ViewChild('reportContainer') reportContainer!: ElementRef;

  billId: number = 0;
  loading = true;
  error = '';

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
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.billId = Number(params['id']);
      if (this.billId) {
        this.loadData();
      } else {
        this.error = 'Invalid Bill ID.';
        this.loading = false;
      }
    });
  }

  loadData(): void {
    this.loading = true;
    this.error = '';

    // Fetch the bill print details using the new API
    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/SubContractorBillBOQPrint?id=${this.billId}&WorkId=${this.billId}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res?.result) {
            const resultData = res.result;
            const masterData = resultData.master || resultData || {};
            this.master = masterData;

            // Process item details (with headItem grouping)
            this.itemDetails = resultData.itemDetails || [];

            // Compute total item amount
            this.itemTotalAmount = resultData.itemTotalAmount || 0;
            if (!this.itemTotalAmount) {
              let totalSum = 0;
              this.itemDetails.forEach((head: any) => {
                if (head.subItems) {
                  head.subItems.forEach((sub: any) => {
                    totalSum += (sub.amount || 0);
                  });
                }
              });
              this.itemTotalAmount = totalSum;
            }

            // Process Add/Less setups
            const rawAddLess = resultData.addLessDetails || [];
            this.addLessDetails = rawAddLess.map((al: any) => {
              const name = al.AddLessName || al.addLessName || '';
              const lowerName = name.toLowerCase();
              let type = al.AddLessType || al.addLessType || '+';
              if (!al.AddLessType && !al.addLessType) {
                if (
                  lowerName.includes('retention') ||
                  lowerName.includes('tds') ||
                  lowerName.includes('deduct') ||
                  lowerName.includes('less') ||
                  lowerName.includes('penalty')
                ) {
                  type = '-';
                }
              }
              return {
                AddLessName: name,
                AddLessType: type,
                PercentValue: al.PercentValue ?? al.percentValue ?? 0,
                PercentAmount: al.AddLessAmount ?? al.PercentAmount ?? al.subContractorBillAddLessSetupAmount ?? al.amount ?? 0,
              };
            });

            // Fetch extra adjustments if they exist in master
            this.master.MaterialDebitAmount = masterData.MaterialDebitAmount ?? masterData.materialDebitAmount ?? 0;
            this.master.MaterialDebitRemarks = masterData.MaterialDebitRemarks ?? masterData.materialDebitRemarks ?? '';
            this.master.CreditAmount = masterData.CreditAmount ?? masterData.creditAmount ?? 0;
            this.master.CreditRemarks = masterData.CreditRemarks ?? masterData.creditRemarks ?? '';
            this.master.DebitAmount = masterData.DebitAmount ?? masterData.debitAmount ?? 0;
            this.master.DebitRemarks = masterData.DebitRemarks ?? masterData.debitRemarks ?? '';
            this.master.RoundOff = masterData.RoundOff ?? masterData.roundOff ?? 0;
            this.master.AdvanceAmount = masterData.AdvanceAmount ?? masterData.advanceAmount ?? 0;
            this.master.PenaltyAmount = masterData.PenaltyAmount ?? masterData.penaltyAmount ?? 0;
            this.master.FinalBillAmount = masterData.FinalBillAmount ?? masterData.finalBillAmount ?? 0;
            this.master.BalanceAmount = masterData.BalanceAmount ?? masterData.balanceAmount ?? 0;
            this.master.NetPayAmount = masterData.NetPayAmount ?? masterData.netPayAmount ?? 0;

            // Map header details from the company info in master or header if exists
            const headerData = resultData.header || {};
            this.header = {
              CompanyName: headerData.CompanyName || masterData.CompanyName || 'Test Constructions Company',
              CompanyAddress: headerData.CompanyAddress || masterData.CompanyAddress || '',
              ContactPerson: headerData.ContactPerson || masterData.ContactPerson || '',
              ContactNo: headerData.ContactNo || masterData.ContactNo || masterData.ContactPerson || '',
              CompanyEmail: headerData.CompanyEmail || masterData.CompanyEmail || '',
              Website: headerData.Website || masterData.Website || '',
              Logo: headerData.Logo || headerData.CompanyLogo || masterData.CompanyLogo || masterData.Logo || '',
              CompanyGSTNo: headerData.CompanyGSTNo || headerData.CompanyGSTNO || masterData.CompanyGSTNO || masterData.CompanyGSTNo || '',
              SubcontractName: headerData.SubcontractName || headerData.SubContractName || masterData.SubContractName || masterData.SubcontractorName || '',
              SubContAddress: headerData.SubContractorAddress || headerData.SubContAddress || headerData.SubContAddressLine1 || masterData.SubContAddressLine1 || '',
              SubContractorContactNo: headerData.SubContractorContactNo || headerData.SubConContactNo || masterData.SubConContactNo || '',
              SubContractorEmail: headerData.SubContractorEmail || headerData.SubContEmail || masterData.SubContEmail || '',
              SubcontractorGSTNo: headerData.SubContractorGSTNo || headerData.SubcontractorGSTNo || headerData.SubConGSTNO || masterData.SubConGSTNO || masterData.GSTNO || '',
              SubcontractorPAN: headerData.SubcontractorPANno || headerData.SubcontractorPAN || masterData.PANNo || '',
              SubContractorCategoryName: headerData.SubContractorCategoryName || masterData.SubContractorCategoryName || '',
              BillNo: (headerData.BillNo || masterData.WorkNo || masterData.BillNo || '').trim(),
              RABillNo: (headerData.RABillNo || masterData.RABillNo || masterData.BillNo || '').trim(),
              WorkOrderNo: (headerData.WorkOrderNo || masterData.WorkOrderNo || '').trim()
            };

            this.setLogo(this.header.Logo);

            // Map total values
            this.netAmount = resultData.netAmount || masterData.NetPayAmount || masterData.netPayAmount || 0;

            // Set up signature names
            this.master.PreparedByName = masterData.PreparedByName || masterData.CreatedByName || masterData.CreatedName || masterData.createdName || '';
            this.master.VerifiedByName = masterData.VerifiedByName || masterData.VerifyName || masterData.verifyName || '';
            this.master.ApprovedByName = masterData.ApprovedByName || masterData.ApprovedName || masterData.approvedName || '';

            // Compute Rupees in words dynamically
            this.netAmountInRupees = resultData.netAmountInRupees || this.rupeesInWords(this.netAmount);

            this.loading = false;
            this.cd.detectChanges();
          } else {
            this.error = 'No bill print data found.';
            this.loading = false;
            this.cd.detectChanges();
          }
        },
        error: (err) => {
          this.error = err?.error?.message || 'Failed to load bill print data.';
          this.loading = false;
          this.cd.detectChanges();
        },
      });
  }

  private setLogo(logo: string | undefined | null): void {
    if (!logo) return;
    const cleanLogo = logo.trim();
    if (cleanLogo.startsWith('data:')) {
      this.logoBase64 = cleanLogo;
    } else {
      const mime = cleanLogo.startsWith('/9j/') ? 'image/jpeg'
        : cleanLogo.startsWith('iVBORw0KGgo') ? 'image/png'
          : 'image/jpeg';
      this.logoBase64 = `data:${mime};base64,${cleanLogo}`;
    }
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
  }

  formatINR(value: number | string): string {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0.00';
    return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  getGlobalIndex(head: any, sub: any): number {
    let index = 0;
    for (const h of this.itemDetails) {
      if (h.subItems) {
        for (const s of h.subItems) {
          index++;
          if (h === head && s === sub) {
            return index;
          }
        }
      }
    }
    return index;
  }

  goBack(): void {
    const fromPage = this.route.snapshot.queryParams['fromPage'] || 'subcontractor-bill-generation-list';
    this.router.navigate([`/${fromPage}`]);
  }

  rupeesInWords(total: number): string {
    if (total === 0) return 'Zero Only';
    const rupees = Math.floor(Math.abs(total));
    const paise = Math.round((Math.abs(total) - rupees) * 100);

    const rupeesWords = this.toWords(rupees);
    const paiseWords = paise > 0 ? ` and ${this.toWords(paise)} Paise` : '';
    const prefix = total < 0 ? 'Minus ' : '';

    return `${prefix}${rupeesWords}${paiseWords} Only`;
  }

  private toWords(n: number): string {
    if (n === 0) return 'Zero';

    const ones = [
      '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
    ];
    const tokens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const getBelowThousand = (num: number): string => {
      if (num === 0) return '';
      if (num < 20) return ones[num] + ' ';
      if (num < 100) return tokens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '') + ' ';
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

  print(): void {
    console.log("print() triggered on click");
    const payload = {
      header: this.header,
      master: this.master,
      itemDetails: this.itemDetails,
      itemTotalAmount: this.itemTotalAmount,
      addLessDetails: this.addLessDetails,
      netAmount: this.netAmount,
      netAmountInRupees: this.netAmountInRupees,
      logoBase64: this.logoBase64
    };
    console.log("payload structured:", payload);
    generateBillBOQPDF(payload).catch((err) => console.error('PDF generation error:', err));
  }

  printInvoice(): void {
    const reportEl = this.reportContainer?.nativeElement as HTMLElement;
    if (!reportEl) return;

    reportEl.classList.add('print-section-active');
    document.body.classList.add('printing-invoice');

    window.print();

    document.body.classList.remove('printing-invoice');
    reportEl.classList.remove('print-section-active');
  }
}
