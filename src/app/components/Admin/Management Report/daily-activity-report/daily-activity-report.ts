import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { ExportModalComponent, ExportType } from '../../../../shared/form/modal/export-modal/export-modal';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { environment } from '../../../../../environment/environment';
import { generateDailyActivitiesPDF } from './daily-activity-pdf.service';


// ─── Interfaces matching the API response ────────────────────────────────────

export interface DateCount {
  rdate: string;   // "14-Apr-2026"
  counts: number;  // 0 or 1
}

export interface TypeEntry {
  typeName: string;
  data: DateCount[];
}

export interface ProjectEntry {
  projectName: string;
  typeName: TypeEntry[];
}

export interface CompanyEntry {
  companyName: string;
  projectName: ProjectEntry[];
}

// ─── Derived view models ──────────────────────────────────────────────────────

export interface TypeColumn {
  typeName: string;
  dates: { raw: string; label: string }[];  // sorted unique dates for this type
}

export interface CompanyRow {
  kind: 'company';
  companyName: string;
}

export interface ProjectRow {
  kind: 'project';
  projectName: string;
  dateCells: (number | null)[][];
}

export type TableRow = CompanyRow | ProjectRow;

export interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-daily-activities-summary',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SmartContainerComponent,
    ExportModalComponent,
  ],
  templateUrl: './daily-activity-report.html',
})
export class DailyActivitiesSummaryComponent implements OnInit {

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Daily Activities Summary',
    redirectURL: '/dashboard',
    rightButtonText: '',
    isListScreen: true,
  };

  // ── Filter state ────────────────────────────────────────────────────────────
  fromDate: string = '';
  toDate: string = '';
  maxDate: string = '';
  selectedTypeId: number = 0;

  typeOptions: { value: number; label: string }[] = [
    { value: 0, label: '-- ALL --' },
    { value: 1, label: 'INDENT' },
    { value: 2, label: 'INWARD' },
    { value: 3, label: 'DLR' },
  ];

  // ── Raw API data ────────────────────────────────────────────────────────────
  rawData: CompanyEntry[] = [];
  loading = false;

  // ── Derived display data ────────────────────────────────────────────────────
  typeColumns: TypeColumn[] = [];
  tableRows: TableRow[] = [];

  get totalDateCols(): number {
    return this.typeColumns.reduce((s, t) => s + t.dates.length, 0);
  }

  // ── Pagination ───────────────────────────────────────────────────────────────
  currentPage = 1;
  entriesPerPage = 10;

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.tableRows.length / this.entriesPerPage));
  }

  get pagedRows(): TableRow[] {
    const start = (this.currentPage - 1) * this.entriesPerPage;
    return this.tableRows.slice(start, start + this.entriesPerPage);
  }

  getStartIndex(): number {
    return this.tableRows.length === 0 ? 0 : (this.currentPage - 1) * this.entriesPerPage + 1;
  }

  getEndIndex(): number {
    return Math.min(this.currentPage * this.entriesPerPage, this.tableRows.length);
  }

  getPageNumbers(): (number | string)[] {
    const total = this.totalPages;
    const pages: (number | string)[] = [];
    if (total <= 5) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else if (this.currentPage <= 3) {
      pages.push(1, 2, 3, '...', total);
    } else if (this.currentPage >= total - 2) {
      pages.push(1, '...', total - 2, total - 1, total);
    } else {
      pages.push(1, '...', this.currentPage, '...', total);
    }
    return pages;
  }

  goToPage(page: number | string): void {
    if (typeof page !== 'number') return;
    if (page >= 1 && page <= this.totalPages) this.currentPage = page;
  }

  onEntriesChange(): void {
    this.currentPage = 1;
  }

  // ── Export ───────────────────────────────────────────────────────────────────
  exportModalOpen = false;
  currentExportType: ExportType = 'pdf';

  columns: ExportColumn[] = [
    { key: 'companyName', label: 'COMPANY NAME', selected: true },
    { key: 'projectName', label: 'PROJECT NAME', selected: true },
    { key: 'typeName',    label: 'TYPE NAME',    selected: true },
  ];

  icons: Record<string, string> = {
    pdf:   `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11.5756 20.5557C11.3179 20.5557 11.1443 20.5809 11.0547 20.6061V22.2555C11.1611 22.2808 11.2941 22.2878 11.4776 22.2878C12.1483 22.2878 12.5613 21.9489 12.5613 21.3762C12.5613 20.8637 12.2057 20.5557 11.5756 20.5557ZM16.4582 20.5725C16.1781 20.5725 15.9961 20.5977 15.8883 20.6229V24.2775C15.9961 24.3027 16.1697 24.3027 16.3266 24.3027C17.4706 24.3111 18.2155 23.681 18.2155 22.348C18.2239 21.1858 17.5448 20.5725 16.4582 20.5725Z" fill="#D14747"/><path d="M19.6034 2.80029H8.40154C7.65881 2.80029 6.9465 3.09534 6.42131 3.62053C5.89612 4.14572 5.60107 4.85803 5.60107 5.60076V28.0045C5.60107 28.7472 5.89612 29.4595 6.42131 29.9847C6.9465 30.5099 7.65881 30.805 8.40154 30.805H25.2043C25.9471 30.805 26.6594 30.5099 27.1846 29.9847C27.7098 29.4595 28.0048 28.7472 28.0048 28.0045V11.2017L19.6034 2.80029ZM13.2996 22.6696C12.8669 23.0757 12.2284 23.2577 11.4849 23.2577C11.3407 23.2604 11.1965 23.252 11.0536 23.2325V25.2292H9.80177V19.7179C10.3667 19.6339 10.9375 19.5955 11.5087 19.6031C12.2886 19.6031 12.8431 19.7515 13.2169 20.0498C13.5726 20.3326 13.8134 20.7961 13.8134 21.3422C13.812 21.8911 13.63 22.3546 13.2996 22.6696ZM18.6302 24.5669C18.0421 25.0556 17.1474 25.288 16.0538 25.288C15.3985 25.288 14.935 25.246 14.62 25.204V19.7193C15.1851 19.6371 15.7558 19.5983 16.3269 19.6031C17.3868 19.6031 18.0758 19.7935 18.6134 20.1996C19.1945 20.6309 19.5586 21.3184 19.5586 22.3055C19.5586 23.3739 19.1679 24.1118 18.6302 24.5669ZM23.8041 20.6813H21.659V21.9569H23.6641V22.9847H21.659V25.2306H20.3903V19.6451H23.8041V20.6813ZM19.6034 12.6019H18.2032V5.60076L25.2043 12.6019H19.6034Z" fill="#D14747"/></svg>`,
    excel: `<svg width="28" height="33" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M29.769 17.5606H24.4244V14.8883H29.769V17.5606ZM29.769 19.0875H24.4244V21.7598H29.769V19.0875ZM29.769 6.48975H24.4244V9.16199H29.769V6.48975ZM29.769 10.689H24.4244V13.3612H29.769V10.689ZM29.769 23.2868H24.4244V25.9591H29.769V23.2868ZM33.4605 28.555C33.3078 29.349 32.3534 29.3681 31.7159 29.3949H19.8434V32.8306H17.4727L0 29.7765V3.05785L17.5759 0H19.8434V3.04255H31.3074C31.9526 3.06927 32.6627 3.02345 33.2238 3.409C33.617 3.97399 33.5789 4.69172 33.6056 5.34067L33.5903 25.2146C33.5713 26.3255 33.6934 27.4594 33.4605 28.555ZM13.9988 22.5653C12.9452 20.4275 11.8725 18.3049 10.8226 16.1671C11.861 14.0866 12.8841 11.9984 13.9034 9.91024C13.0368 9.95225 12.1702 10.0057 11.3075 10.0668C10.6623 11.6357 9.91024 13.1628 9.40635 14.7852C8.93679 13.2544 8.31456 11.7808 7.74576 10.2882C6.90588 10.334 6.06601 10.3836 5.2262 10.4332C6.11182 12.3879 7.05481 14.3156 7.91372 16.2817C6.90208 18.1904 5.95535 20.1259 4.97422 22.0461C5.81022 22.0805 6.64629 22.1149 7.4823 22.1263C8.07788 20.6069 8.81845 19.1448 9.33763 17.5949C9.80338 19.2594 10.5936 20.7978 11.2426 22.3897C12.1626 22.4546 13.0787 22.5119 13.9988 22.5653ZM31.7849 4.85562H19.8434V6.48975H22.8975V9.16199H19.8434V10.689H22.8975V13.3612H19.8434V14.8883H22.8975V17.5606H19.8434V19.0875H22.8975V21.7598H19.8434V23.2868H22.8975V25.9591H19.8434V27.7245H31.7849V4.85562Z" fill="#007B3E"/></svg>`,
    print: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11.2017 29.4049C10.4316 29.4049 9.77252 29.1309 9.22456 28.5829C8.67661 28.035 8.40216 27.3755 8.40123 26.6044V23.804H5.60076C4.83063 23.804 4.17159 23.53 3.62363 22.982C3.07567 22.4341 2.80123 21.7745 2.80029 21.0035V15.4026C2.80029 14.2124 3.20869 13.2149 4.0255 12.4103C4.8423 11.6056 5.83413 11.2028 7.00099 11.2019H26.6043C27.7945 11.2019 28.7924 11.6047 29.598 12.4103C30.4036 13.2159 30.8059 14.2133 30.805 15.4026V21.0035C30.805 21.7736 30.531 22.4331 29.983 22.982C29.4351 23.5309 28.7756 23.8049 28.0045 23.804H25.204V26.6044C25.204 27.3745 24.93 28.0341 24.3821 28.5829C23.8341 29.1318 23.1746 29.4058 22.4036 29.4049H11.2017ZM25.204 9.80162H8.40123V7.00115C8.40123 6.23102 8.67567 5.57198 9.22456 5.02402C9.77345 4.47606 10.4325 4.20162 11.2017 4.20068H22.4036C23.1737 4.20068 23.8332 4.47513 24.3821 5.02402C24.931 5.57291 25.205 6.23196 25.204 7.00115V9.80162ZM25.204 17.5029C25.6008 17.5029 25.9335 17.3685 26.2024 17.0996C26.4712 16.8308 26.6052 16.4985 26.6043 16.1027C26.6033 15.7069 26.4689 15.3745 26.201 15.1057C25.9331 14.8369 25.6008 14.7024 25.204 14.7024C24.8073 14.7024 24.475 14.8369 24.2071 15.1057C23.9391 15.3745 23.8047 15.7069 23.8038 16.1027C23.8029 16.4985 23.9373 16.8313 24.2071 17.101C24.4768 17.3708 24.8092 17.5048 25.204 17.5029ZM11.2017 26.6044H22.4036V21.0035H11.2017V26.6044Z" fill="#585858"/></svg>`,
  };

  exportButtons = [
    { icon: 'pdf',   label: 'PDF',   action: 'pdf',   textColor: 'text-[#D14747]' },
    { icon: 'excel', label: 'Excel', action: 'excel', textColor: 'text-[#007B3E]' },
    { icon: 'print', label: 'Print', action: 'print', textColor: 'text-[#585858]' },
  ];

  constructor(
    private http: HttpClient,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
  ) {}

  // ── Lifecycle ────────────────────────────────────────────────────────────────

  ngOnInit(): void {
    const today = new Date();
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(today.getDate() - 7);
    this.maxDate  = today.toISOString().split('T')[0];
    this.toDate   = today.toISOString().split('T')[0];
    this.fromDate = oneWeekAgo.toISOString().split('T')[0];
    this.fetchData();
  }

  // ── API Call ─────────────────────────────────────────────────────────────────

  fetchData(): void {
    this.loading = true;

    const params = new URLSearchParams();
    if (this.fromDate)  params.append('fromDate',   this.fromDate);
    if (this.toDate)    params.append('toDate',     this.toDate);
    params.append('typeId',     String(this.selectedTypeId));
    params.append('ReportType', 'P');

    const url = `${environment.apiBaseUrl}/api/AdminReports/DailyActivitesSummaryReports?${params.toString()}`;

    this.http.get<{ success: boolean; result: CompanyEntry[] }>(url).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.rawData = res.result;
        } else {
          this.rawData = [];
        }
        this.buildTableData();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching daily activities summary', err);
        this.rawData = [];
        this.buildTableData();
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.fetchData();
  }

  // ── Data Transform ───────────────────────────────────────────────────────────

  /**
   * New structure:
   *   Header row 1 : Company | Project | INDENT (span=n dates) | INWARD (span=m dates) | …
   *   Header row 2 : (blank) | (blank) | 17 Apr | 18 Apr | … | 17 Apr | 18 Apr | …
   *   Data rows    : one row per project, tick/cross per type×date cell
   */
  buildTableData(): void {

    // 1. Collect unique typeNames (ordered by first appearance) and their dates
    const typeOrder: string[] = [];
    const typeDateMap: Record<string, Set<string>> = {};

    for (const company of this.rawData) {
      for (const project of company.projectName) {
        for (const type of project.typeName) {
          if (!typeDateMap[type.typeName]) {
            typeOrder.push(type.typeName);
            typeDateMap[type.typeName] = new Set();
          }
          // Always add dates regardless of whether typeName was already seen
          for (const d of type.data) {
            typeDateMap[type.typeName].add(d.rdate);
          }
        }
      }
    }

    // 2. Build typeColumns — each type gets its own sorted date list
    this.typeColumns = typeOrder.map(typeName => ({
      typeName,
      dates: Array.from(typeDateMap[typeName])
        .sort((a, b) => this.parseDateStr(a).getTime() - this.parseDateStr(b).getTime())
        .map(raw => ({ raw, label: this.formatDay(raw) })),
    }));

    // 3. Emit: CompanyRow → ProjectRow → ProjectRow → CompanyRow → …
    const rows: TableRow[] = [];

    for (const company of this.rawData) {
      // Full-width company header row
      rows.push({ kind: 'company', companyName: company.companyName });

      for (const project of company.projectName) {
        // Build lookup: typeName → rdate → total count
        const lookup: Record<string, Record<string, number>> = {};
        for (const type of project.typeName) {
          lookup[type.typeName] = {};
          for (const d of type.data) {
            lookup[type.typeName][d.rdate] =
              (lookup[type.typeName][d.rdate] ?? 0) + d.counts;
          }
        }

        // dateCells[typeIdx][dateIdx]
        const dateCells: (number | null)[][] = this.typeColumns.map(tc => {
          const typeData = lookup[tc.typeName];
          return tc.dates.map(d =>
            typeData && d.raw in typeData ? typeData[d.raw] : null
          );
        });

        rows.push({ kind: 'project', projectName: project.projectName, dateCells });
      }
    }

    this.tableRows   = rows;
    this.currentPage = 1;
  }

  /** Template helpers to cast discriminated union rows without $any() */
  asCompany(row: TableRow): CompanyRow   { return row as CompanyRow; }
  asProject(row: TableRow): ProjectRow   { return row as ProjectRow; }

  // ── Date Helpers ─────────────────────────────────────────────────────────────

  /** "14-Apr-2026" → Date */
  private parseDateStr(raw: string): Date {
    const [day, mon, year] = raw.split('-');
    return new Date(`${mon} ${day} ${year}`);
  }

  /** "14-Apr-2026" → "14 Apr" */
  formatDay(raw: string): string {
    const parts = raw.split('-');
    return `${parts[0]} ${parts[1]}`;
  }

  /** "14-Apr-2026" → "Apr 2026" */
  formatMonth(raw: string): string {
    const parts = raw.split('-');
    return `${parts[1]} ${parts[2]}`;
  }

  // ── Export Handlers ──────────────────────────────────────────────────────────

  onExport(action: string): void {
    this.currentExportType = action as ExportType;
    this.exportModalOpen = true;
  }

  onExportConfirm(event: { columns: ExportColumn[]; options: any }): void {
    const { columns, options } = event;
    const selectedKeys = columns.map(c => c.key);

    if (this.currentExportType === 'pdf') {
      generateDailyActivitiesPDF(this.rawData, this.typeColumns, options);
    } else if (this.currentExportType === 'excel') {
      // generateDailyActivitiesExcel(this.rawData, this.dateColumns, selectedKeys);
    } else if (this.currentExportType === 'print') {
      // printDailyActivitiesTable(this.rawData, this.dateColumns, selectedKeys);
    }

    this.exportModalOpen = false;
  }

  getIcon(name: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.icons[name] || '');
  }
}
