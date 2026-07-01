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
import { SupplierPieChartComponent } from "../../../shared/dashboard/Charts/supplier-pie-chart.component";

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface SupplierResult {
  activeSuppliers: number;
  poTotalValue: string;
  totalBilledAmount: string;
  overBilledCount: number;
  avgBillPercentage: string;
  pendingBillAmount: string;
}

export interface PovsBill {
  supplierName: string;
  totalPO: string;
  billAmount: string;
  billingPercent: string; // "79.73 %"
  variance: string;       // "Over ₹2.0 CR" | "Under ₹x L"
}

export interface PovsBillReg {
  supplierName: string;
  pOs: number;
  totalPO: string;
  totalBill: string;
  approved: string;
  pending: string;
  overBill: string;
  billingPercent: number;
}

export interface SupplierDashboardData {
  success: boolean;
  result: SupplierResult;
  povsbill: PovsBill[];
  povsbillreg: PovsBillReg[];
}

// ── Supplier card view model ──────────────────────────────────────────────────

export interface SupplierCard {
  name: string;
  poValue: string;
  billed: string;
  approved: string;
  pendingOrOverBill: string;
  billingPct: number;
  variance: string;
  status: 'Over-Billed' | 'Partial' | 'Not Started' | 'Completed';
}

// ── Component ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-supplier-wise-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './supplier-wise-filter.html',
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
export class SupplierWiseFilter implements OnInit, OnDestroy {

  dashboardData: SupplierDashboardData | null = null;
  isLoading = true;
  hasError = false;

  cardValues: { [key: string]: number } = {};
  cardUnits: { [key: string]: string } = {};
  suppliers: SupplierCard[] = [];

  private barObserver: IntersectionObserver | null = null;
  private intervals: ReturnType<typeof setInterval>[] = [];

  // ── Date filter ─────────────────────────────────────────────────────────────

  filterTabs = [
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'quarter', label: 'This Quarter' },
    { key: 'fy', label: 'This FY' },
    { key: 'lastfy', label: 'Last FY' },
  ];
  activeFilterTab = 'month';
  filterFromDate = '';
  filterToDate = '';
  filterRangeLabel = '';

  // ────────────────────────────────────────────────────────────────────────────

  constructor(
    private http: HttpClient,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef,
    public authService: AuthService
  ) { }

  ngOnInit(): void { this.selectFilterTab('month'); }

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
    this.filterToDate = this.fmtDate(to);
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
      case 'today': return { from: new Date(y, m, d), to: new Date(y, m, d) };
      case 'week': {
        const day = now.getDay();
        const from = new Date(y, m, d - day + (day === 0 ? -6 : 1));
        const to = new Date(from); to.setDate(from.getDate() + 6);
        return { from, to };
      }
      case 'month': return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) };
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
    return `${environment.apiBaseUrl}/api/DashBoard/DashBoardMaterialSupplierWise` +
      `?startDate=${this.filterFromDate}&endDate=${this.filterToDate}`;
  }

  // fetchDashboard(): void {
  //   this.isLoading = true;
  //   this.hasError = false;
  //   this.cdr.markForCheck();

  //   this.http.get<SupplierDashboardData>(this.getApiUrl())
  //     .pipe(
  //       timeout(10000),
  //       catchError(() => {
  //         this.hasError = true;
  //         this.isLoading = false;
  //         this.cdr.markForCheck();
  //         return throwError(() => new Error('Request timed out or failed'));
  //       })
  //     )
  //     .subscribe({
  //       next: (res) => {
  //         if (res?.success) {
  //           this.dashboardData = res;
  //           this.suppliers = this.buildSupplierCards(res);
  //           this.isLoading = false;
  //           this.cdr.markForCheck();
  //           this.startAnimations();
  //         } else {
  //           this.hasError = true;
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
  // console.log('📡 Fetching Supplier Dashboard:', url);

  const token = this.authService.getAccessToken();
  // console.log('🔑 Token present?', !!token ? 'YES' : 'NO');

  const headers: any = token ? { Authorization: `Bearer ${token}` } : {};

  this.http.get<SupplierDashboardData>(url, { headers })
    .pipe(
      timeout(10000),
      catchError(err => {
        console.error('Supplier Dashboard API Error:', err);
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
          this.suppliers = this.buildSupplierCards(res);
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
        console.error('Supplier Subscription Error:', err);
        this.hasError = true;
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
}

  // ── Build supplier cards ──────────────────────────────────────────────────────

  private buildSupplierCards(res: SupplierDashboardData): SupplierCard[] {
    return res.povsbill.map(p => {
      const reg = res.povsbillreg.find(r => r.supplierName.trim() === p.supplierName.trim());
      const pct = this.parsePct(p.billingPercent);
      const over = this.isVarianceOver(p.variance) || this.parseAmount(reg?.overBill ?? '0') > 0;

      let status: SupplierCard['status'];
      if (over) status = 'Over-Billed';
      else if (pct >= 100) status = 'Completed';
      else if (pct > 0) status = 'Partial';
      else status = 'Not Started';

      return {
        name: p.supplierName.trim(),
        poValue: p.totalPO,
        billed: p.billAmount,
        approved: reg?.approved ?? '—',
        pendingOrOverBill: over ? (reg?.overBill ?? p.variance) : (reg?.pending ?? '0'),
        billingPct: pct,
        variance: p.variance,
        status,
      };
    });
  }

  // ── Animations ────────────────────────────────────────────────────────────────

  private startAnimations(): void {
    this.intervals.forEach(i => clearInterval(i));
    this.intervals = [];

    const r = this.dashboardData!.result;
    const cards: { key: string; raw: string }[] = [
      { key: 'activeSuppliers', raw: String(r.activeSuppliers) },
      { key: 'poTotalValue', raw: r.poTotalValue },
      { key: 'totalBilledAmount', raw: r.totalBilledAmount },
      { key: 'overBilledCount', raw: String(r.overBilledCount) },
      { key: 'avgBillPercentage', raw: r.avgBillPercentage },
      { key: 'pendingBillAmount', raw: r.pendingBillAmount },
    ];

    cards.forEach(c => {
      // Extract numeric value and unit suffix separately
      const target = parseFloat(c.raw.replace(/[^0-9.]/g, ''));
      this.cardUnits[c.key] = this.extractUnit(c.raw);
      this.animateCountUp(c.key, isNaN(target) ? 0 : target);
    });

    setTimeout(() => this.triggerBarAnimations(), 50);
  }

  /** Extracts unit token: 'CR', 'L', '%', or '' */
  extractUnit(raw: string): string {
    const upper = (raw ?? '').toUpperCase();
    if (upper.includes('CR')) return 'CR';
    if (upper.includes('%')) return '%';
    if (upper.includes('L')) return 'L';
    return '';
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
      document.querySelectorAll('.bar-animate-trigger').forEach(el => this.barObserver?.observe(el));
    }, 80);
  }

  private animateCountUp(key: string, target: number): void {
    const steps = 60, interval = 1200 / steps, increment = target / steps;
    let current = 0;
    this.cardValues[key] = 0;

    this.ngZone.runOutsideAngular(() => {
      const id = setInterval(() => {
        current += increment;
        const done = current >= target;
        if (done) { current = target; clearInterval(id); }
        this.ngZone.run(() => { this.cardValues[key] = parseFloat(current.toFixed(2)); this.cdr.markForCheck(); });
      }, interval);
      this.intervals.push(id);
    });
  }

  // ── Parse helpers ─────────────────────────────────────────────────────────────

  parseAmount(val: string): number {
    const n = parseFloat((val ?? '').replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  parsePct(val: string | number): number {
    if (typeof val === 'number') return val;
    const n = parseFloat((val ?? '').replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  isVarianceOver(label: string): boolean {
    return (label ?? '').trim().toLowerCase().startsWith('over');
  }

  // ── Table totals ──────────────────────────────────────────────────────────────

  getTotalPO(): number {
    return (this.dashboardData?.povsbillreg ?? []).reduce((s, r) => s + this.parseAmount(r.totalPO), 0);
  }

  getTotalBill(): number {
    return (this.dashboardData?.povsbillreg ?? []).reduce((s, r) => s + this.parseAmount(r.totalBill), 0);
  }

  getTotalApproved(): number {
    return (this.dashboardData?.povsbillreg ?? []).reduce((s, r) => s + this.parseAmount(r.approved), 0);
  }

  // ── Color / style helpers ─────────────────────────────────────────────────────

  billingBarColor(pct: number): string {
    if (pct > 100) return '#ef4444';
    if (pct >= 85) return '#16a34a';
    if (pct >= 1) return '#d97706';
    return '#2563eb';
  }

  statusBadgeCls(status: string): string {
    switch (status) {
      case 'Over-Billed': return 'bg-red-50 text-red-700';
      case 'Partial': return 'bg-amber-50 text-amber-700';
      default: return 'bg-green-50 text-green-700';
    }
  }

  statusDotCls(status: string): string {
    switch (status) {
      case 'Over-Billed': return 'bg-red-500';
      case 'Partial': return 'bg-amber-500';
      default: return 'bg-green-500';
    }
  }

  statusTextCls(status: string): string {
    switch (status) {
      case 'Over-Billed': return 'text-red-600';
      case 'Partial': return 'text-amber-600';
      default: return 'text-green-600';
    }
  }

  tableStatusCls(row: PovsBillReg): string {
    if (this.parseAmount(row.overBill) > 0) return 'bg-red-50 text-red-600 border border-red-200';
    if (row.billingPercent >= 100) return 'bg-emerald-50 text-emerald-600 border border-emerald-200';
    if (row.billingPercent >= 1) return 'bg-amber-50 text-amber-600 border border-amber-200';
    return 'bg-gray-100 text-gray-500 border border-gray-200';
  }

  tableStatusLabel(row: PovsBillReg): string {
    if (this.parseAmount(row.overBill) > 0) return 'Over-Billed';
    if (row.billingPercent >= 100) return 'Completed';
    if (row.billingPercent >= 1) return 'Partial';
    return 'Not Started';
  }

  dash(v: number): string { return v > 0 ? String(v) : '—'; }
}
