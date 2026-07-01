import {
  Component, OnInit, OnDestroy, NgZone,
  ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import {
  trigger, transition, style, animate, query, stagger
} from '@angular/animations';
import { catchError, throwError, timeout } from 'rxjs';
import { environment } from '../../../../environment/environment';
import { AuthService } from '../../../services/api/auth/auth.service';

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface MaterialHeadResult {
  activeMaterialHeadCount: number;
  highestMatHead: string;
  highestTotalNetAmount: string;
  overBilledMaterialHeadCount: number;
  mostMatchingHead: string;
  mostMatchingHeadPercentage: string;
  avgBillPercent: string;
  pendingBillAmount: string;
}

export interface PoVsBillChartValue {
  materialHeadName: string;
  totalPOAmount: string;   // e.g. "64.0 L"
  totalBillAmount: string; // e.g. "48.0 L"
  varianceLabel: string;   // e.g. "Under ₹16.0 L"
}

export interface PoVsBillTableRow {
  materialHeadName: string;
  totalPOs: number;
  poValue: string;
  billed: string;
  unbilled: string;
  overBilled: string;
  billingPercent: string; // e.g. "75 %"
  variance: string;
}

export interface MaterialHeadDashboardData {
  success: boolean;
  result: MaterialHeadResult;
  poVsBillChartValues: PoVsBillChartValue[];
  poVsbillTable: PoVsBillTableRow[];
}

// ── Component ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-material-head-wise-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './material-head-wise-filter.html',
  animations: [
    trigger('fadeSlideIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('500ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('tableStagger', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateX(-16px)' }),
          stagger(20, [
            animate('200ms ease-out', style({ opacity: 1, transform: 'translateX(0)' }))
          ])
        ], { optional: true })
      ])
    ])
  ]
})
export class MaterialHeadWiseFilter implements OnInit, OnDestroy {

  dashboardData: MaterialHeadDashboardData | null = null;
  isLoading = true;
  hasError = false;

  /** Animated card values keyed by field name */
  cardValues: { [key: string]: number } = {};

  private barObserver: IntersectionObserver | null = null;
  private intervals: ReturnType<typeof setInterval>[] = [];

  // ── Date filter ─────────────────────────────────────────────────────────────

  filterTabs = [
    { key: 'today',   label: 'Today' },
    { key: 'week',    label: 'This Week' },
    { key: 'month',   label: 'This Month' },
    { key: 'quarter', label: 'This Quarter' },
    { key: 'fy',      label: 'This FY' },
    { key: 'lastfy',  label: 'Last FY' },
  ];
  activeFilterTab = 'month';
  filterFromDate = '';
  filterToDate   = '';
  filterRangeLabel = '';

  // ────────────────────────────────────────────────────────────────────────────

  constructor(
    private http: HttpClient,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef,
        public authService:AuthService
  ) {}

  ngOnInit(): void {
    this.selectFilterTab('month');
  }

  ngOnDestroy(): void {
    this.intervals.forEach(i => clearInterval(i));
    if (this.barObserver) this.barObserver.disconnect();
  }


    getGreeting(): string {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
      return 'Good Morning';
    } else if (hour >= 12 && hour < 17) {
      return 'Good Afternoon';
    } else if (hour >= 17 && hour < 21) {
      return 'Good Evening';
    } else {
      return 'Good Night';
    }
  }
  // ── Date helpers ─────────────────────────────────────────────────────────────

  selectFilterTab(tab: string): void {
    this.activeFilterTab = tab;
    const { from, to } = this.getRangeForTab(tab);
    this.filterFromDate = this.fmtDate(from);
    this.filterToDate   = this.fmtDate(to);
    this.updateRangeLabel();
    this.fetchDashboard();
  }

  onFromDateChange(event: Event): void {
    this.filterFromDate = (event.target as HTMLInputElement).value;
    this.onCustomRange();
  }

  onToDateChange(event: Event): void {
    this.filterToDate = (event.target as HTMLInputElement).value;
    this.onCustomRange();
  }

  onCustomRange(): void {
    this.activeFilterTab = 'custom';
    this.updateRangeLabel();
    this.fetchDashboard();
  }

  private getRangeForTab(tab: string): { from: Date; to: Date } {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    switch (tab) {
      case 'today':   return { from: new Date(y, m, d), to: new Date(y, m, d) };
      case 'week': {
        const day = now.getDay();
        const from = new Date(y, m, d - day + (day === 0 ? -6 : 1));
        const to   = new Date(from); to.setDate(from.getDate() + 6);
        return { from, to };
      }
      case 'month':   return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) };
      case 'quarter': {
        const q = Math.floor(m / 3);
        return { from: new Date(y, q * 3, 1), to: new Date(y, q * 3 + 3, 0) };
      }
      case 'fy': {
        const s = m >= 3 ? y : y - 1;
        return { from: new Date(s, 3, 1), to: new Date(s + 1, 2, 31) };
      }
      case 'lastfy': {
        const s = (m >= 3 ? y : y - 1) - 1;
        return { from: new Date(s, 3, 1), to: new Date(s + 1, 2, 31) };
      }
      default: return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) };
    }
  }

  private fmtDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private updateRangeLabel(): void {
    const fmt = (s: string) => {
      const d = new Date(s + 'T00:00:00');
      return `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })} ${d.getFullYear()}`;
    };
    this.filterRangeLabel =
      this.filterFromDate === this.filterToDate
        ? fmt(this.filterFromDate)
        : `${fmt(this.filterFromDate)} – ${fmt(this.filterToDate)}`;
  }

  // ── API ───────────────────────────────────────────────────────────────────────

  private getApiUrl(): string {
    return `${environment.apiBaseUrl}/api/DashBoard/DashBoardMaterialHeadWise` +
      `?startDate=${this.filterFromDate}&endDate=${this.filterToDate}`;
  }

  // fetchDashboard(): void {
  //   this.isLoading = true;
  //   this.hasError  = false;
  //   this.cdr.markForCheck();

  //   this.http.get<MaterialHeadDashboardData>(this.getApiUrl())
  //     .pipe(
  //       timeout(10000),
  //       catchError(() => {
  //         this.hasError  = true;
  //         this.isLoading = false;
  //         this.cdr.markForCheck();
  //         return throwError(() => new Error('Request timed out or failed'));
  //       })
  //     )
  //     .subscribe({
  //       next: (res) => {
  //         if (res?.success) {
  //           this.dashboardData = res;
  //           this.isLoading     = false;
  //           this.cdr.markForCheck();
  //           this.startAnimations();
  //         } else {
  //           this.hasError  = true;
  //           this.isLoading = false;
  //           this.cdr.markForCheck();
  //         }
  //       }
  //     });
  // }

  fetchDashboard(): void {
  this.isLoading = true;
  this.hasError = false;
  this.cdr.markForCheck();

  const url = this.getApiUrl();
  // console.log('📡 Fetching Material Head Dashboard:', url);

  const token = this.authService.getAccessToken();
  // console.log('🔑 Token present?', !!token ? 'YES' : 'NO');

  const headers: any = token ? { Authorization: `Bearer ${token}` } : {};

  this.http.get<MaterialHeadDashboardData>(url, { headers })
    .pipe(
      timeout(10000),
      catchError(err => {
        console.error('Material Head API Error:', err);
        this.hasError = true;
        this.isLoading = false;
        this.cdr.markForCheck();
        return throwError(() => err);
      })
    )
    .subscribe({
      next: (res) => {
        if (res?.success) {
          this.dashboardData = res;
          this.isLoading = false;
          this.cdr.markForCheck();
          this.startAnimations();
        } else {
          this.hasError = true;
          this.isLoading = false;
          this.cdr.markForCheck();
        }
      },
      error: (err) => {
        console.error('Material Head Subscription Error:', err);
        this.hasError = true;
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
}

  // ── Animations ────────────────────────────────────────────────────────────────

  private startAnimations(): void {
    this.intervals.forEach(i => clearInterval(i));
    this.intervals = [];

    const r = this.dashboardData!.result;

    const cards: { key: string; raw: string }[] = [
      { key: 'activeMaterialHeadCount',    raw: String(r.activeMaterialHeadCount) },
      { key: 'overBilledMaterialHeadCount', raw: String(r.overBilledMaterialHeadCount) },
      { key: 'highestTotalNetAmount',       raw: r.highestTotalNetAmount },
      { key: 'avgBillPercent',              raw: r.avgBillPercent },
      { key: 'pendingBillAmount',           raw: r.pendingBillAmount },
      { key: 'mostMatchingHeadPercentage',  raw: r.mostMatchingHeadPercentage },
    ];

    cards.forEach(c => {
      const target = parseFloat(c.raw.replace(/[^0-9.]/g, ''));
      this.animateCountUp(c.key, isNaN(target) ? 0 : target);
    });

    setTimeout(() => this.triggerBarAnimations(), 50);
  }

  private triggerBarAnimations(): void {
    if (this.barObserver) this.barObserver.disconnect();

    document.querySelectorAll<HTMLElement>('.bar-fill').forEach(b => b.style.width = '0%');

    this.barObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.querySelectorAll<HTMLElement>('.bar-fill').forEach(bar => {
            const t = bar.getAttribute('data-target');
            if (t) bar.style.width = t + '%';
          });
          this.barObserver?.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    setTimeout(() => {
      document.querySelectorAll('.bar-animate-trigger').forEach(el => {
        this.barObserver?.observe(el);
      });
    }, 80);
  }

  private animateCountUp(key: string, target: number): void {
    const steps    = 60;
    const interval = 1200 / steps;
    const increment = target / steps;
    let current = 0;
    this.cardValues[key] = 0;

    this.ngZone.runOutsideAngular(() => {
      const id = setInterval(() => {
        current += increment;
        const done = current >= target;
        if (done) { current = target; clearInterval(id); }
        this.ngZone.run(() => {
          this.cardValues[key] = parseFloat(current.toFixed(1));
          this.cdr.markForCheck();
        });
      }, interval);
      this.intervals.push(id);
    });
  }

  // ── Parse helpers ─────────────────────────────────────────────────────────────

  /** Parse "64.0 L" → 64.0 */
  parseLakh(val: string): number {
    const n = parseFloat((val ?? '').replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  /** Parse "75 %" → 75 */
  parsePct(val: string): number {
    const n = parseFloat((val ?? '').replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  // ── Chart helpers ─────────────────────────────────────────────────────────────

  private get chartMaxPO(): number {
    const vals = (this.dashboardData?.poVsBillChartValues ?? [])
      .map(p => this.parseLakh(p.totalPOAmount));
    return Math.max(...vals, 1);
  }

  getPoBarPct(p: PoVsBillChartValue): number {
    return (this.parseLakh(p.totalPOAmount) / this.chartMaxPO) * 100;
  }

  getBillBarPct(p: PoVsBillChartValue): number {
    const po   = this.parseLakh(p.totalPOAmount);
    const bill = this.parseLakh(p.totalBillAmount);
    if (this.isOverBilled(p)) return 100;
    return (bill / Math.max(po, 1)) * 100;
  }

  isOverBilled(p: PoVsBillChartValue): boolean {
    return this.parseLakh(p.totalBillAmount) > this.parseLakh(p.totalPOAmount);
  }

  getOverBillPct(p: PoVsBillChartValue): number {
    const po   = this.parseLakh(p.totalPOAmount);
    const bill = this.parseLakh(p.totalBillAmount);
    if (po === 0) return 0;
    return Math.min(((bill - po) / po) * 100, 100);
  }

  isVarianceOver(label: string): boolean {
    return (label ?? '').toLowerCase().startsWith('over');
  }

  // ── Table helpers ─────────────────────────────────────────────────────────────

  getTotalPOValue(): number {
    return (this.dashboardData?.poVsbillTable ?? [])
      .reduce((s, r) => s + this.parseLakh(r.poValue), 0);
  }

  getTotalBilled(): number {
    return (this.dashboardData?.poVsbillTable ?? [])
      .reduce((s, r) => s + this.parseLakh(r.billed), 0);
  }

  getTotalUnbilled(): number {
    return (this.dashboardData?.poVsbillTable ?? [])
      .reduce((s, r) => s + this.parseLakh(r.unbilled), 0);
  }

  // ── Color / status helpers ────────────────────────────────────────────────────

  barColor(pct: number): string {
    if (pct > 100) return '#ef4444';
    if (pct >= 85) return '#16a34a';
    if (pct >= 1)  return '#d97706';
    return '#2563eb';
  }

  varianceCls(label: string): string {
    return this.isVarianceOver(label)
      ? 'text-red-500 font-medium'
      : 'text-amber-500 font-medium';
  }

  dash(v: number): string { return v > 0 ? v.toFixed(2) : '—'; }
}
