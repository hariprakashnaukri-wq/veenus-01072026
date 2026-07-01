import { Component, OnInit, OnDestroy, NgZone, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { catchError, throwError, timeout } from 'rxjs';
import { environment } from '../../../../environment/environment';
import { AuthService } from '../../../services/api/auth/auth.service';

export interface DashboardResult {
  poTotalValue: string;
  activeprojectCounts: number;
  totalBillApproved: string;
  totalBillPending: string;
  totalBilledAmount: string;
  unBilledAmount: string;
  overBilledAmount: string;
  projectCountOverBiller: number;
  overBilledProjects: number;
}

export interface BillingCompletion {
  projectName: string;
  billingCompletionPercentage: number;
}

export interface ProjectComparison {
  projectName: string;
  poAmountInLakhs: string;
  billAmountInLakhs: string;
}

export interface PoVsBillReg {
  projectName: string;
  address: string;
  totalPos: number;
  poAmountInLakhs: number;
  billAmountInLakhs: number;
  approvedAmountInLakhs: number;
  unbilledAmountInLakhs: number;
  overBillAmountInLakhs: number;
  billingPercentage: number;
  billingStatus: string;
}

export interface DashboardData {
  success: boolean;
  result: DashboardResult;
  billingCompletion: BillingCompletion[];
  projectComparison: ProjectComparison[];
  poVsBillReg: PoVsBillReg[];
}

@Component({
  selector: 'app-project-wise-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './project-wise-filter.html',
  styleUrls: ['./project-wise-filter.scss'],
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
export class ProjectWiseFilter implements OnInit, OnDestroy {

  dashboardData: DashboardData | null = null;
  isLoading = true;
  hasError = false;

  animatedValues: { [key: string]: number } = {};
  cardValues: { [key: string]: number } = {};
  tableSearchTerm = '';
  filteredPoVsBillReg: PoVsBillReg[] = [];

  // Filter related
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

  private barObserver: IntersectionObserver | null = null;
  private intervals: ReturnType<typeof setInterval>[] = [];

  constructor(
    private http: HttpClient,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef,
    public authService: AuthService
  ) { }

  ngOnInit(): void {
    this.selectFilterTab('month');
  }

  ngOnDestroy(): void {
    this.intervals.forEach(i => clearInterval(i));
    this.barObserver?.disconnect();
  }

  // ====================== API ======================
  private getApiUrl(): string {
    return `${environment.apiBaseUrl}/api/DashBoard/DashBoardProjectWiseFilter` +
      `?startDate=${this.filterFromDate}&endDate=${this.filterToDate}`;
  }

  fetchDashboard(): void {
    this.isLoading = true;
    this.hasError = false;

    const url = this.getApiUrl();
    // console.log('Fetching dashboard with URL:', url);

    const token = this.authService.getAccessToken();
    // console.log('Current Token:', token ? 'YES (length: ' + token.length + ')' : 'NO');

    const headers: any = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      // console.log('✅ Token added manually to request');
    } 

    this.http.get<DashboardData>(url, { headers })
      .pipe(
        timeout(10000),
        catchError(err => {
          console.error('Dashboard API Error:', err);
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
            this.filteredPoVsBillReg = [...(res.poVsBillReg ?? [])];
            this.tableSearchTerm = '';
            this.isLoading = false;
            this.cdr.markForCheck();
            this.startBillingAnimation();
          } else {
            this.hasError = true;
            this.isLoading = false;
            this.cdr.markForCheck();
          }
        },
        error: (err) => {
          console.error('Subscription Error:', err);
          this.hasError = true;
          this.isLoading = false;
          this.cdr.markForCheck();
        }
      });
  }

  // ====================== Search ======================
  onTableSearch(event: Event): void {
    this.tableSearchTerm = (event.target as HTMLInputElement).value.trim();
    const term = this.tableSearchTerm.toLowerCase();

    const data = this.dashboardData?.poVsBillReg ?? [];
    this.filteredPoVsBillReg = term
      ? data.filter(r =>
        r.projectName.toLowerCase().includes(term) ||
        r.address.toLowerCase().includes(term) ||
        r.billingStatus.toLowerCase().includes(term)
      )
      : [...data];

    this.cdr.markForCheck();
  }

  // ====================== Filter Tabs ======================
  selectFilterTab(tab: string): void {
    this.activeFilterTab = tab;
    const { from, to } = this.getRangeForTab(tab);
    this.filterFromDate = this.fmtDate(from);
    this.filterToDate = this.fmtDate(to);
    this.updateRangeLabel();
    this.fetchDashboard();
  }

  onCustomRange(): void {
    this.activeFilterTab = 'custom';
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

  private getRangeForTab(tab: string): { from: Date; to: Date } {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();

    switch (tab) {
      case 'today':
        return { from: new Date(y, m, d), to: new Date(y, m, d) };

      case 'week': {
        const day = now.getDay();
        const from = new Date(y, m, d - day + (day === 0 ? -6 : 1));
        const to = new Date(from);
        to.setDate(from.getDate() + 6);
        return { from, to };
      }

      case 'month':
        return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) };

      case 'quarter': {
        const q = Math.floor(m / 3);
        return { from: new Date(y, q * 3, 1), to: new Date(y, q * 3 + 3, 0) };
      }

      case 'fy': {
        const startYear = m >= 3 ? y : y - 1;
        return { from: new Date(startYear, 3, 1), to: new Date(startYear + 1, 2, 31) };
      }

      case 'lastfy': {
        const startYear = (m >= 3 ? y : y - 1) - 1;
        return { from: new Date(startYear, 3, 1), to: new Date(startYear + 1, 2, 31) };
      }

      default:
        return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) };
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

    if (this.filterFromDate === this.filterToDate) {
      this.filterRangeLabel = fmt(this.filterFromDate);
    } else {
      this.filterRangeLabel = `${fmt(this.filterFromDate)} – ${fmt(this.filterToDate)}`;
    }
  }

  // ====================== Animations ======================
  private startBillingAnimation(): void {
    this.intervals.forEach(i => clearInterval(i));
    this.intervals = [];

    const cards = [
      { key: 'poTotalValue', rawValue: this.dashboardData!.result.poTotalValue },
      { key: 'totalBilledAmount', rawValue: this.dashboardData!.result.totalBilledAmount },
      { key: 'unBilledAmount', rawValue: this.dashboardData!.result.unBilledAmount },
      { key: 'overBilledAmount', rawValue: this.dashboardData!.result.overBilledAmount },
      { key: 'totalBillApproved', rawValue: this.dashboardData!.result.totalBillApproved },
      { key: 'totalBillPending', rawValue: this.dashboardData!.result.totalBillPending },
    ];

    cards.forEach(card => {
      const target = this.parseAmount(card.rawValue);
      this.animateCountUp(card.key, target);
    });

    setTimeout(() => this.triggerBarAnimations(), 100);
  }

  private triggerBarAnimations(): void {
    if (this.barObserver) this.barObserver.disconnect();

    document.querySelectorAll<HTMLElement>('.bar-fill').forEach(bar => {
      bar.style.width = '0%';
    });

    this.barObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.querySelectorAll<HTMLElement>('.bar-fill').forEach(bar => {
            const target = bar.getAttribute('data-target');
            if (target) bar.style.width = target + '%';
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

  // ====================== Time-based Greeting ======================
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

  private animateCountUp(key: string, target: number): void {
    const duration = 1200;
    const steps = 60;
    const intervalTime = duration / steps;
    let current = 0;
    const increment = target / steps;

    this.cardValues[key] = 0;

    this.ngZone.runOutsideAngular(() => {
      const id = setInterval(() => {
        current += increment;
        if (current >= target) {
          current = target;
          clearInterval(id);
        }

        this.ngZone.run(() => {
          // Keep decimals (was Math.floor before, which truncated Cr values to 0)
          this.cardValues[key] = parseFloat(current.toFixed(2));
          this.cdr.markForCheck();
        });
      }, intervalTime);

      this.intervals.push(id);
    });
  }

  // ====================== Helper Methods ======================
  parseAmount(val: string): number {
    if (!val || val.trim() === '') return 0;

    // Extract only the numeric part (handles "317.44 CR", "45.67 L", etc.)
    const numStr = val.replace(/[^0-9.]/g, '').trim();
    const num = parseFloat(numStr);

    return isNaN(num) ? 0 : num;
  }

  parseLakh(val: string): number {
    if (!val) return 0;
    const num = parseFloat(val.replace(/[^0-9.]/g, ''));
    return isNaN(num) ? 0 : num;
  }

  /**
   * Returns "X.XX L (Y.YY Cr)" — shows both Lakh (raw API value) and
   * the Crore equivalent (divided by 100).
   */
  toCr(val: string | number): string {
    const lakhs = typeof val === 'number' ? val : this.parseLakh(val);
    const crore = lakhs / 100;
    return `${lakhs.toFixed(2)} L (${crore.toFixed(2)} Cr)`;
  }

  /** Convert a LAKHS number into CRORE (number only) */
  lakhToCr(lakhs: number): number {
    return lakhs / 100;
  }

  getTotalPoAmount(): number {
    const totalLakhs = this.filteredPoVsBillReg.reduce((sum, r) => sum + r.poAmountInLakhs, 0);
    return this.lakhToCr(totalLakhs);
  }

  getTotalBillAmount(): number {
    const totalLakhs = this.filteredPoVsBillReg.reduce((sum, r) => sum + r.billAmountInLakhs, 0);
    return this.lakhToCr(totalLakhs);
  }

  getTotalApprovedAmount(): number {
    const totalLakhs = this.filteredPoVsBillReg.reduce((sum, r) => sum + r.approvedAmountInLakhs, 0);
    return this.lakhToCr(totalLakhs);
  }

  getBillBarPct(p: ProjectComparison): number {
    const po = this.parseAmount(p.poAmountInLakhs);
    if (po === 0) return 0;
    return Math.min((this.parseAmount(p.billAmountInLakhs) / po) * 100, 100);
  }

  isOverBilledComp(p: ProjectComparison): boolean {
    return this.parseAmount(p.billAmountInLakhs) > this.parseAmount(p.poAmountInLakhs);
  }

  getOverBillPct(p: ProjectComparison): number {
    const po = this.parseAmount(p.poAmountInLakhs);
    const bill = this.parseAmount(p.billAmountInLakhs);
    if (po === 0) return 0;
    return Math.min(((bill - po) / po) * 100, 100);
  }

  getPoBarPct(p: ProjectComparison): number {
    const maxPo = this.compMaxPo;
    return (this.parseLakh(p.poAmountInLakhs) / maxPo) * 100;
  }

  private get compMaxPo(): number {
    const vals = (this.dashboardData?.projectComparison ?? [])
      .map(p => this.parseLakh(p.poAmountInLakhs));
    return Math.max(...vals, 1);
  }

  getTablePoWidth(r: PoVsBillReg): number {
    return (r.poAmountInLakhs / this.tableMaxPo) * 100;
  }

  getTableBillWidth(r: PoVsBillReg): number {
    return (r.billAmountInLakhs / this.tableMaxPo) * 100;
  }

  private get tableMaxPo(): number {
    const vals = (this.dashboardData?.poVsBillReg ?? []).map(r => r.poAmountInLakhs);
    return Math.max(...vals, 1);
  }

  barColor(pct: number): string {
    if (pct > 100) return '#ef4444';
    if (pct >= 85) return '#16a34a';
    if (pct >= 1) return '#d97706';
    return '#2563eb';
  }

  statusCls(status: string): string {
    const map: Record<string, string> = {
      'Over-Billed': 'bg-red-50 text-red-600 border border-red-200',
      'Partial': 'bg-amber-50 text-amber-600 border border-amber-200',
      'Not Started': 'bg-gray-100 text-gray-500 border border-gray-200',
      'Completed': 'bg-emerald-50 text-emerald-600 border border-emerald-200',
    };
    return map[status] ?? 'bg-blue-50 text-blue-600 border border-blue-200';
  }

  /**
   * Convert a plain numeric LAKHS value to CRORE for display, "—" if zero.
   */
  dash(v: number): string {
    return v > 0 ? `${v.toFixed(2)} L (${(v / 100).toFixed(2)} Cr)` : '—';
  }
}
