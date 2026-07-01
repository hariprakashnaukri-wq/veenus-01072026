import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { PoReportService } from './po-report-service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';
import { generatePoInvoicePDF } from './po-invoice-pdf-service';

@Component({
  selector: 'app-vrindhavana-po-invoice',
  imports: [CommonModule, DragDropModule],
  templateUrl: './vrindhavana-po-invoice.html',
})
export class VrindhavanaPoInvoice {
  @ViewChild('reportContainer') reportContainer!: ElementRef;
  poData: any = {
    CompanyName: '',
    company_address: '',
    company_email: '',
    SupplierName: '',
    SiteAddress: '',
    email: '',
    deliveryAddress: '',
    billingAddress: '',
    PurchaseOrdNo: '',
    PurchaseOrdDate: '',
    DeliveryDate: '',
    paymode: '',
    contactperson: '',
    items: [],
    logoBase64: '',
    FrieghtCharge: 0,
    LabCharge: 0,
    Othercharges: 0,
    roundoff: 0,
    currency: '₹',
    TermsAndCondition: [],
    remarks: '',
    signatureLabel1: '',
    signatureLabel2: '',
    signatureLabel3: '',
    authorizedSignImage: '',
  };

  PoId: number = 0;
  private readonly useDummyWrapTestData = false;

  constructor(
    private poReportService: PoReportService,
    private cd: ChangeDetectorRef,
    private route: ActivatedRoute,
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.PoId = Number(params['id']);
      this.loadPoData();
    });
  }


  loadPoData() {
    this.poReportService.getPOReportMass(this.PoId).subscribe({
      next: (res) => {
        console.log(res);
        if (!res.result?.[0]) return;

        const first = res.result[0];

        this.poData = { ...this.poData, ...first };
        this.poData.deliveryAddress = first.ProjectAddress?.trim() ?? '';
        this.poData.billingAddress = first.company_address?.trim() ?? '';

        this.poData.CreatedBy = (first.preparedby ?? '').trim().replace(/^-+$/, '');
        this.poData.verifiedby = (first.verifiedby ?? '').trim().replace(/^-+$/, '');
        this.poData.approvedby = (first.approvedby ?? '').trim().replace(/^-+$/, '');

        this.poData.TermsAndCondition = res.result
          .map((r: any) => ({ termsCond: r.TermsAndCondition }))
          .filter((t: any) => t.termsCond);

        // Set logo from the main record first, if available
        this.setLogoFromBase64(first.CompanyLogo);

        forkJoin({
          items: this.poReportService.getItemsByReportByPoID(this.PoId),
          companyList: this.poReportService.getCompanyLogoById().pipe(catchError(() => of({ result: [] }))),
        }).subscribe({
          next: ({ items, companyList }) => {
            this.poData.items = items.result ?? [];

            // Only use fallback if the main record didn't provide a logo
            if (!this.poData.logoBase64) {
              const matchedCompany = (companyList.result ?? []).find(
                (c: any) => c.CompanyLogo && c.CompanyLogo.length > 0,
              );
              this.setLogoFromBase64(matchedCompany?.CompanyLogo);
            }

            if (this.useDummyWrapTestData) {
              this.applyDummyWrapTestData();
            }
            this.cd.detectChanges();
          },
          error: (err) => {
            console.error('Error loading items', err);
            this.cd.detectChanges();
          },
        });
      },
      error: (err) => console.error('Error loading PO data', err),
    });
  }

  private setLogoFromBase64(logo: string | undefined | null): void {
    if (!logo) return;
    const mime = logo.startsWith('/9j/') ? 'image/jpeg'
      : logo.startsWith('iVBORw0KGgo') ? 'image/png'
        : 'image/jpeg';
    this.poData.logoBase64 = `data:${mime};base64,${logo}`;
  }

  /** TEMP QA HELPER: overrides poData with deliberately oversized text/numbers to verify
   * word-break / overflow-wrap across the form and PDF. Remove this method along with
   * `useDummyWrapTestData` once wrap testing is complete. */
  private applyDummyWrapTestData(): void {
    this.poData = {
      ...this.poData,
      CompanyName: 'Sri Venkateswara Constructions And Engineering Infrastructure Private Limited Company',
      company_address:
        'No. 123/45-A, Extra Long Industrial Estate Road, Behind Big Water Tank,\r\nNear Old Bus Stand, Ganapathy,\r\nCoimbatore, Tamil Nadu - 641006, India',
      GSTNO: '33AAAAA0000A1Z5EXTRALONGGSTNUMBERFORTESTINGWRAP',
      company_phone: '+91-9876543210 / +91-9123456789 / +91-8001234567',
      company_email:
        'accounts.department.purchaseorders.longmailboxname@sriveenkateswaraconstructionsengineering.example.com',

      SupplierName: 'Thiru Murugan Steel Traders And Hardware Wholesale Suppliers Private Limited',
      AddressLine1:
        'Plot No. 56/7, Sundar Nagar Industrial Area, Opposite Petrol Bunk,\r\nNear Railway Crossing, Tiruppur,\r\nTamil Nadu - 641604, India',
      SupPhone: '+91-9988776655 / +91-9112233445',
      email:
        'sales.enquiry.ordersupport.longmailboxname@thirumuruganssteeltradersandhardware.example.com',

      deliveryAddress:
        'Site No. 8, Phase 2, Mega Construction Project Site, Behind Textile Mills Compound,\r\nAvinashi Road Extension, Tiruppur,\r\nTamil Nadu - 641602, India',
      billingAddress: '',

      PurchaseOrdNo: 'PO-2026-EXTRALONGNUMBER-0001234567890-WRAPTEST',
      PurchaseOrdDate: '2026-06-08',
      DeliveryDate: '2026-07-15',
      paymode: 'Bank Transfer / NEFT / RTGS / Cheque / Demand Draft Combined Mode',
      payterms: '50% Advance and 50% on Delivery within 90 Days of Invoice Date Subject to Approval by Site Engineer',
      contactperson: 'Mr. Ravichandran Subramaniam Pillai Venkataramanan Iyer',
      Contactno: '+91-9876543210 / +91-9988776655 / 0422-1234567',

      currency: '₹',
      FrieghtCharge: 1234567.891,
      LabCharge: 98765.4,
      Othercharges: 50000,
      roundoff: -0.49,

      remarks:
        'This is an extra-long remarks/notes section meant purely to test text wrapping and overflow behavior inside the generated PDF and on-screen form. ' +
        'SupercalifragilisticexpialidociouspneumonoultramicroscopicsilicovolcanoconiosisThisIsAVeryLongUnbrokenWordToTestOverflowWrapBehaviorInTheReportRendering1234567890.',

      TermsAndCondition: [
        {
          termsCond:
            'All goods must be delivered in good condition without any damage and the supplier is solely responsible for any transit damages, breakages, or losses occurring during transportation to the delivery site mentioned above.',
        },
        {
          termsCond:
            'Paymentwillonlybereleasedafterfullinspectionandverificationofthematerialsbytheauthorizedsiteengineerandqualitycontrolteamasperthecompanypolicyguidelinesandprocedures1234567890wraptest.',
        },
        { termsCond: 'Short term.' },
      ],

      CreatedBy: 'Mr. Sundaramoorthy Krishnamachari Venkataramanan Iyer',
      verifiedby: 'Mrs. Lakshmipriya Balasubramaniam Chandrasekaran Nachiyar',

      items: [
        {
          MaterialName:
            'TMT Steel Reinforcement Bars Fe-500D Grade High Strength Corrosion Resistant Long Description Item One',
          Description:
            'Premium quality thermo-mechanically treated steel bars suitable for heavy-duty construction projects requiring superior strength and corrosion resistance over long durations of exposure to weather',
          Qty: 1234567.891,
          Unit: 'METRICTONNESEXTRALONGUNITCODE',
          Rate: 123456.789,
          DiscntPercentage: 12.5,
          Tax: 18,
          'Net Amount': 9876543.21,
        },
        {
          MaterialName: 'Cement',
          Description: 'OPC 53 Grade',
          Qty: 5,
          Unit: 'BAG',
          Rate: 350,
          DiscntPercentage: 0,
          Tax: 5,
          'Net Amount': 1750,
        },
        {
          MaterialName:
            'Supercalifragilisticexpialidociousconstructionmaterialnamewithoutanyspacesatallusedfortestingoverflowwrap',
          Description:
            'AnotherSuperLongUnbrokenWordDescriptionToVerifyThatTheTableCellsWrapCorrectlyWithoutBreakingTheLayoutOfTheEntireReportPage1234567890',
          Qty: 0.005,
          Unit: 'NOS',
          Rate: 0.99,
          DiscntPercentage: 100,
          Tax: 0,
          'Net Amount': 0,
        },
      ],
    };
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
        <title>Purchase Order</title>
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
    generatePoInvoicePDF(this.poData);
  }

  grandTotal(): string {
    if (!this.poData) return '';
    const itemTotal =
      this.poData.items?.reduce((sum: number, item: any) => sum + (item['Net Amount'] ?? 0), 0) ??
      0;
    const total =
      itemTotal +
      (this.poData.FrieghtCharge ?? 0) +
      (this.poData.LabCharge ?? 0) +
      (this.poData.Othercharges ?? 0) +
      (this.poData.roundoff ?? 0);
    return `${this.poData.currency ?? '₹'} ${this.formatINR(total)}`;
  }

  grandTotalInWords(): string {
    if (!this.poData) return '';

    const itemTotal =
      this.poData.items?.reduce((sum: number, item: any) => sum + (item['Net Amount'] ?? 0), 0) ??
      0;

    const total =
      itemTotal +
      (this.poData.FrieghtCharge ?? 0) +
      (this.poData.LabCharge ?? 0) +
      (this.poData.Othercharges ?? 0) +
      (this.poData.roundoff ?? 0);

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
