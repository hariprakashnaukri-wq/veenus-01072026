import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { generateBillDirectPDF } from './bill-direct-print-pdf-service';

@Component({
  selector: 'app-bill-direct-print',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bill-direct-print.html',
})
export class BillDirectPrint implements OnInit {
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
        `${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/SubConBillGenrationDirectPrint?WorkId=${this.billId}`,
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res?.result) {
            const resultData = res.result;
            const masterData = resultData.master || {};
            this.master = masterData;

            // Process item details to extract unique items and unique Add/Less setups
            const rawItems = resultData.itemDetails || [];
            const firstRaw = rawItems[0] || {};
            const uniqueItemsMap = new Map<number, any>();
            const uniqueAddLessMap = new Map<string, any>();

            rawItems.forEach((item: any) => {
              const detId = item.SubcontractorWorkQtyDetId;
              if (detId && !uniqueItemsMap.has(detId)) {
                uniqueItemsMap.set(detId, {
                  itemDescription: item.ItemDescription,
                  qty: item.Qty,
                  unit: item.Unit,
                  rate: item.Rate,
                  amount: item.Amount,
                });
              }

              // Extract unique Add/Less items
              if (item.AddLessName) {
                const addLessKey = item.AddLessName.trim();
                if (!uniqueAddLessMap.has(addLessKey)) {
                  const lowerName = addLessKey.toLowerCase();
                  let addLessType: '+' | '-' = '+';
                  if (
                    lowerName.includes('retention') ||
                    lowerName.includes('tds') ||
                    lowerName.includes('deduct') ||
                    lowerName.includes('less') ||
                    lowerName.includes('penalty')
                  ) {
                    addLessType = '-';
                  }

                  uniqueAddLessMap.set(addLessKey, {
                    AddLessName: addLessKey,
                    AddLessType: addLessType,
                    PercentValue: item.PercentValue || 0,
                    PercentAmount: item.SubContractorBillAddLessSetupAmount || 0,
                  });
                }
              }
            });

            this.itemDetails = Array.from(uniqueItemsMap.values());
            this.addLessDetails = Array.from(uniqueAddLessMap.values());

            // Compute total item amount
            this.itemTotalAmount = this.itemDetails.reduce(
              (sum, item) => sum + (item.amount || 0),
              0
            );

            // Fetch extra adjustments if they exist in the first raw item
            if (rawItems.length > 0) {
              this.master.MaterialDebitAmount = firstRaw.MaterialDebitAmount || 0;
              this.master.MaterialDebitRemarks = firstRaw.MaterialDebitRemarks || '';
              this.master.CreditAmount = firstRaw.CreditAmount || 0;
              this.master.CreditRemarks = firstRaw.CreditRemarks || '';
              this.master.DebitAmount = firstRaw.DebitAmount || 0;
              this.master.DebitRemarks = firstRaw.DebitRemarks || '';
            }

            // Map header details from the company info in master
            this.header = {
              CompanyName: masterData.CompanyName || 'Test Constructions Company',
              CompanyAddress: masterData.CompanyAddress || '',
              ContactPerson: masterData.ContactPerson || '',
              ContactNo: masterData.ContactNo || '',
              CompanyEmail: masterData.CompanyEmail || '',
              Website: masterData.Website || '',
              Logo: masterData.CompanyLogo || '',
              CompanyGSTNo: masterData.CompanyGSTNO || masterData.CompanyGSTNo || '',
              GSTNo: masterData.CompanyGSTNO || masterData.CompanyGSTNo || masterData.CompanyGST || masterData.GSTNo || '',
              SubcontractName: masterData.SubContractName || '',
              SubContAddress: masterData.SubContAddressLine1 || '',
              SubContractorContactNo: masterData.SubConContactNo || '',
              SubContractorEmail: masterData.SubContEmail || '',
              SubcontractorGSTNo: masterData.SubConGSTNO || masterData.GSTNO || '',
              SubcontractorPAN: masterData.PANNo || '',
              SubContractorCategoryName: masterData.SubContractorCategoryName || '',
              BillNo: (firstRaw.BillNo || masterData.WorkNo || masterData.BillNo || '').trim(),
              RABillNo: (masterData.RABillNo || firstRaw.RABillNo || masterData.BillNo || '').trim(),
              WorkOrderNo: (masterData.WorkOrderNo || '').trim()
            };

            this.setLogo(this.header.Logo);

            // Map total values
            this.netAmount = masterData.NetPayAmount || 0;

            // Set up signature names
            this.master.PreparedByName = masterData.CreatedName || '';
            this.master.VerifiedByName = masterData.VerifyName || '';
            this.master.ApprovedByName = masterData.ApprovedName || '';

            // Compute Rupees in words dynamically
            this.netAmountInRupees = this.rupeesInWords(this.netAmount);

            this.loading = false;
            this.cd.detectChanges();
          } else {
            this.error = 'No direct bill print data found.';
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

  goBack(): void {
    const fromPage = this.route.snapshot.queryParams['fromPage'] || 'subcontractor-bill-direct-list';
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
    generateBillDirectPDF(payload).catch((err) => console.error('PDF generation error:', err));
  }

  printInvoice(): void {
    window.print();
  }
}
