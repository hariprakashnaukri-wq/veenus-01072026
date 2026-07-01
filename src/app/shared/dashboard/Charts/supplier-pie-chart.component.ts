import {
  Component, Input, OnChanges, SimpleChanges,
  AfterViewInit, OnDestroy, ElementRef, ViewChild,
  ChangeDetectionStrategy, NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, ArcElement, DoughnutController, Tooltip, Legend } from 'chart.js';

Chart.register(ArcElement, DoughnutController, Tooltip, Legend);

// ── Inline interface matching the API response ────────────────────────────────

export interface PovsBill {
  supplierName: string;
  totalPO: string;
  billAmount: string;
  billingPercent: string; // e.g. "139.250000 %"
  variance: string;       // e.g. "Under ₹89.47 CR" | "Over ₹2.0 CR"
}

// ── Internal models ───────────────────────────────────────────────────────────

type BillingStatus = 'Over-Billed' | 'Completed' | 'Partial' | 'Not Started';

interface SupplierEntry {
  name: string;
  totalPO: string;
  billAmount: string;
  billingPct: number;
  variance: string;
  status: BillingStatus;
}

interface StatusGroup {
  status: BillingStatus;
  count: number;
  entries: SupplierEntry[];
  pct: number;
  color: string;
}

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<BillingStatus, { color: string }> = {
  'Over-Billed':  { color: '#E24B4A' },
  'Completed':    { color: '#639922' },
  'Partial':      { color: '#EF9F27' },
  'Not Started':  { color: '#888780' },
};

const STATUS_ORDER: BillingStatus[] = ['Over-Billed', 'Completed', 'Partial', 'Not Started'];

// ── Component ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-supplier-pie-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="pie-wrapper">
      <div class="chart-inner">

        <!-- Doughnut canvas -->
        <div class="canvas-container">
          <canvas #pieCanvas role="img" [attr.aria-label]="ariaLabel">
            Supplier billing status distribution.
          </canvas>
          <div class="center-overlay">
            <span class="center-num" [style.color]="activeGroup ? activeGroup.color : '#374151'">
              {{ activeGroup ? activeGroup.count : total }}
            </span>
            <span class="center-sub">
              {{ activeGroup ? activeGroup.status : 'suppliers' }}
            </span>
          </div>
        </div>

        <!-- Legend -->
        <div class="legend">
          <p class="legend-heading">Billing Status</p>
          <div
            *ngFor="let g of groups; let i = index"
            class="legend-row"
            [class.legend-row--faded]="activeGroup !== null && activeGroup !== g"
            (mouseenter)="onLegendHover(i)"
            (mouseleave)="onLegendLeave()"
          >
            <span class="legend-dot" [style.background]="g.color"></span>
            <span class="legend-name">{{ g.status }}</span>
            <span class="legend-count">{{ g.count }} supplier{{ g.count !== 1 ? 's' : '' }}</span>
            <span class="legend-pct" [style.color]="g.color">{{ g.pct }}%</span>
          </div>

          <!-- Hover detail card -->
          <div class="detail-card" *ngIf="activeGroup">
            <p class="detail-title" [style.color]="activeGroup.color">{{ activeGroup.status }}</p>
            <div *ngFor="let e of activeGroup.entries" class="detail-row">
              <span class="detail-name" [title]="e.name">{{ e.name }}</span>
              <span class="detail-meta">{{ e.billAmount }} / {{ e.totalPO }}</span>
              <span class="detail-pct" [style.color]="activeGroup.color">
                {{ e.billingPct | number:'1.1-1' }}%
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .pie-wrapper {
      position: relative;
      padding: 1.25rem 0;
      font-family: inherit;
    }

    .chart-inner {
      display: flex;
      flex-wrap: wrap;
      gap: 28px;
      align-items: flex-start;
      justify-content: center;
    }

    /* ── Canvas ── */
    .canvas-container {
      position: relative;
      width: 240px;
      height: 240px;
      flex-shrink: 0;
    }

    canvas {
      display: block;
      width: 240px !important;
      height: 240px !important;
    }

    .center-overlay {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-align: center;
      pointer-events: none;
      width: 120px;
    }

    .center-num {
      display: block;
      font-size: 30px;
      font-weight: 500;
      transition: color 0.2s;
      line-height: 1;
    }

    .center-sub {
      display: block;
      font-size: 10px;
      color: #9ca3af;
      margin-top: 5px;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      line-height: 1.3;
    }

    /* ── Legend ── */
    .legend {
      flex: 1;
      min-width: 220px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .legend-heading {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #9ca3af;
      margin: 0 0 8px 14px;
    }

    .legend-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 14px;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.15s, opacity 0.2s;
    }

    .legend-row:hover {
      background: #f9fafb;
    }

    .legend-row--faded {
      opacity: 0.35;
    }

    .legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      flex-shrink: 0;
    }

    .legend-name {
      font-size: 13px;
      color: #374151;
      flex: 1;
    }

    .legend-count {
      font-size: 12px;
      color: #9ca3af;
    }

    .legend-pct {
      font-size: 13px;
      font-weight: 500;
      min-width: 38px;
      text-align: right;
    }

    /* ── Detail card ── */
    .detail-card {
      margin-top: 10px;
      border: 0.5px solid #e5e7eb;
      border-radius: 8px;
      padding: 10px 14px;
      background: #fff;
    }

    .detail-title {
      font-size: 11px;
      font-weight: 500;
      margin: 0 0 8px 0;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .detail-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 0;
      border-top: 0.5px solid #f3f4f6;
    }

    .detail-name {
      font-size: 12px;
      color: #374151;
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 140px;
    }

    .detail-meta {
      font-size: 11px;
      color: #9ca3af;
      white-space: nowrap;
    }

    .detail-pct {
      font-size: 12px;
      font-weight: 500;
      min-width: 44px;
      text-align: right;
    }
  `]
})
export class SupplierPieChartComponent implements OnChanges, AfterViewInit, OnDestroy {

  /** Pass the raw povsbill array from the API response */
  @Input() povsBill: PovsBill[] = [];

  @ViewChild('pieCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  groups: StatusGroup[] = [];
  total = 0;
  activeGroup: StatusGroup | null = null;
  ariaLabel = '';

  private chart: Chart | null = null;
  private viewReady = false;

  constructor(private ngZone: NgZone) {}

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.buildChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['povsBill']) {
      this.buildGroups();
      if (this.viewReady) this.buildChart();
    }
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  // ── Parse helpers ─────────────────────────────────────────────────────────

  private parsePct(val: string): number {
    const n = parseFloat(val.replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  private resolveStatus(entry: PovsBill): BillingStatus {
    const pct = this.parsePct(entry.billingPercent);
    const isOver = entry.variance.trim().toLowerCase().startsWith('over');
    if (isOver || pct > 100) return 'Over-Billed';
    if (pct >= 100)          return 'Completed';
    if (pct > 0)             return 'Partial';
    return 'Not Started';
  }

  // ── Build groups ──────────────────────────────────────────────────────────

  private buildGroups(): void {
    const map: Record<BillingStatus, SupplierEntry[]> = {
      'Over-Billed': [], 'Completed': [], 'Partial': [], 'Not Started': []
    };

    for (const p of this.povsBill) {
      const status = this.resolveStatus(p);
      map[status].push({
        name: p.supplierName.trim(),
        totalPO: p.totalPO,
        billAmount: p.billAmount,
        billingPct: this.parsePct(p.billingPercent),
        variance: p.variance,
        status,
      });
    }

    this.total = this.povsBill.length;

    this.groups = STATUS_ORDER
      .filter(k => map[k].length > 0)
      .map(k => ({
        status: k,
        count: map[k].length,
        entries: map[k],
        pct: Math.round((map[k].length / this.total) * 100),
        color: STATUS_CONFIG[k].color,
      }));

    this.ariaLabel = this.groups
      .map(g => `${g.status}: ${g.count} (${g.pct}%)`)
      .join(', ');
  }

  // ── Chart ─────────────────────────────────────────────────────────────────

  private buildChart(): void {
    if (!this.canvasRef?.nativeElement || !this.groups.length) return;

    this.chart?.destroy();

    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: this.groups.map(g => g.status),
        datasets: [{
          data: this.groups.map(g => g.count),
          backgroundColor: this.groups.map(g => g.color),
          borderColor: '#ffffff',
          borderWidth: 2,
          hoverOffset: 10,
          hoverBorderWidth: 2,
        }]
      },
      options: {
        responsive: false,
        cutout: '62%',
        animation: {
          animateRotate: true,
          animateScale: false,
          duration: 900,
          easing: 'easeOutQuart',
        },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
        },
        onHover: (_event, elements) => {
          const idx = elements.length ? elements[0].index : -1;
          this.ngZone.run(() => {
            this.activeGroup = idx >= 0 ? this.groups[idx] : null;
          });
        },
      }
    };

    this.ngZone.runOutsideAngular(() => {
      this.chart = new Chart(this.canvasRef.nativeElement, config);
    });
  }

  // ── Legend hover ──────────────────────────────────────────────────────────

  onLegendHover(index: number): void {
    this.activeGroup = this.groups[index];
    if (this.chart) {
      this.chart.setActiveElements([{ datasetIndex: 0, index }]);
      this.chart.update('none');
    }
  }

  onLegendLeave(): void {
    this.activeGroup = null;
    if (this.chart) {
      this.chart.setActiveElements([]);
      this.chart.update('none');
    }
  }
}
