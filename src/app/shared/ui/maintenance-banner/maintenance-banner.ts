import {
  Component,
  inject,
  computed,
  signal,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaintenanceService } from '../../../services/api/maintenance/maintenance.service';

type Phase = 'hidden' | 'popup' | 'floating';

@Component({
  selector: 'app-maintenance-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (svc.status() === 'MAINTENANCE_SOON') {
      <!-- Backdrop -->
      <div
        class="fixed inset-0 z-[9997] pointer-events-none transition-all duration-700"
        [style.background]="phase() === 'popup' ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0)'"
        [style.backdrop-filter]="phase() === 'popup' ? 'blur(6px)' : 'blur(0px)'"
        [style.pointer-events]="phase() === 'popup' ? 'auto' : 'none'"
      ></div>

      <!-- Morphing card → bubble (single element, JS-driven pixel transitions) -->
      <div
        #morphCard
        class="fixed z-[9999]"
        style="will-change: width, height, top, left, border-radius, background;"
        (mouseenter)="onEnter()"
        (mouseleave)="onLeave()"
      >
        <!-- Popup content -->
        <div
          class="absolute inset-0 flex flex-col items-center justify-center px-7 py-6 text-center"
          [style.opacity]="phase() === 'popup' ? '1' : '0'"
          style="transition: opacity 0.25s ease;"
        >
          <div class="text-3xl mb-2">⚠️</div>
          <p class="font-bold text-black text-[15px] mb-1">Scheduled Maintenance</p>
          <p class="text-xs text-black/70 leading-relaxed mb-3">
            {{ svc.message() || 'System maintenance starting soon. Please save your work.' }}
          </p>
          <div class="text-[32px] font-extrabold tabular-nums tracking-wide text-black">
            {{ timeLabel() }}
          </div>
        </div>

        <!-- Bubble content — fades in only after phase=floating, which is post-morph -->
        <div
          class="absolute inset-0 flex items-center justify-center"
          [style.opacity]="phase() === 'floating' ? '1' : '0'"
          style="transition: opacity 0.3s ease;"
        >
          <svg
            viewBox="0 0 56 56"
            width="56"
            height="56"
            style="position:absolute;inset:0;transform:rotate(-90deg)"
          >
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke-width="4"
              [attr.stroke]="isDanger() ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.15)'"
            />
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke-width="4"
              stroke-linecap="round"
              style="transition: stroke-dashoffset 1s linear, stroke 0.4s ease;"
              [attr.stroke]="isDanger() ? '#ffffff' : '#000000'"
              [attr.stroke-dasharray]="CIRC"
              [attr.stroke-dashoffset]="dashOffset()"
            />
          </svg>
          <span
            class="relative z-10 text-[9px] font-extrabold tracking-tight tabular-nums"
            [class.text-black]="!isDanger()"
            [class.text-white]="isDanger()"
            >{{ timeLabel() }}</span
          >
        </div>
      </div>

      <!-- Hover popup (full card above the bubble) -->
      <div
        #hoverCard
        class="fixed z-[10000] w-[280px] rounded-2xl px-6 py-5 text-center"
        style="bottom: 88px; right: 20px; transition: opacity 0.3s cubic-bezier(0.34,1.56,0.64,1), transform 0.3s cubic-bezier(0.34,1.56,0.64,1); pointer-events: none;"
        [style.background]="isDanger() ? '#dc2626' : '#f59e0b'"
        [style.opacity]="hoverVisible() && phase() === 'floating' ? '1' : '0'"
        [style.transform]="
          hoverVisible() && phase() === 'floating'
            ? 'translateY(0) scale(1)'
            : 'translateY(14px) scale(0.95)'
        "
        [style.pointer-events]="hoverVisible() && phase() === 'floating' ? 'auto' : 'none'"
        (mouseenter)="onEnter()"
        (mouseleave)="onLeave()"
      >
        <button
          class="absolute top-2.5 right-3 text-black/40 hover:text-black text-xl leading-none bg-transparent border-none cursor-pointer"
          (click)="closeHover()"
        >
          ×
        </button>
        <div class="text-2xl mb-2">⚠️</div>
        <p class="font-bold text-black text-[15px] mb-1">Scheduled Maintenance</p>
        <p class="text-xs text-black/70 leading-relaxed mb-3">
          {{
            svc.message() ||
              'System maintenance starting soon. Please save your work before the timer runs out.'
          }}
        </p>
        <div class="text-[28px] font-extrabold tabular-nums tracking-wide text-black">
          {{ timeLabel() }}
        </div>
      </div>
    }

  `,
})
export class MaintenanceBannerComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('morphCard', { static: false }) morphCardRef!: ElementRef<HTMLDivElement>;

  svc = inject(MaintenanceService);

  readonly CIRC = 2 * Math.PI * 22; // r=22 → ≈138.2

  phase = signal<Phase>('hidden');
  hoverVisible = signal(false);
  hoverLocked = signal(false);

  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private hoverTimer: ReturnType<typeof setTimeout> | null = null;

  isDanger = computed(() => this.svc.secondsLeft() <= 60 && this.svc.secondsLeft() > 0);

  timeLabel = computed(() => {
    const s = Math.max(0, this.svc.secondsLeft());
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  });

  dashOffset = computed(() => {
    const total = this.svc.duration() * 60;
    if (total <= 0) return 0;
    return this.CIRC * (1 - this.svc.secondsLeft() / total);
  });

  ngOnInit() {
    this.pollTimer = setInterval(() => {
      if (this.svc.status() === 'MAINTENANCE_SOON' && this.phase() === 'hidden') {
        this.startSequence();
      }
      if (this.svc.status() === 'ACTIVE') {
        this.phase.set('hidden');
        this.hoverVisible.set(false);
        this.hoverLocked.set(false);
      }
      // Sync danger colour on the morphCard background
      if (this.phase() === 'floating' && this.morphCardRef) {
        this.morphCardRef.nativeElement.style.background = this.isDanger() ? '#dc2626' : '#f59e0b';
      }
    }, 300);
  }

  ngAfterViewInit() {}

  private startSequence() {
    this.phase.set('popup');
    this.setAsPopup();

    // After 3.2s → morph smoothly to corner
    setTimeout(() => this.morphToCorner(), 3200);
  }

  private setAsPopup() {
    // Retry until ViewChild is available
    if (!this.morphCardRef?.nativeElement) {
      setTimeout(() => this.setAsPopup(), 50);
      return;
    }
    const el = this.morphCardRef.nativeElement;
    const vw = window.innerWidth,
      vh = window.innerHeight;
    const w = 280,
      h = 220;

    el.style.transition = 'none';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.top = (vh - h) / 2 + 'px';
    el.style.left = (vw - w) / 2 + 'px';
    el.style.borderRadius = '20px';
    el.style.background = '#f59e0b';
    el.style.cursor = 'default';
    el.style.opacity = '0';

    // Force reflow then fade in
    el.getBoundingClientRect();
    el.style.transition = 'opacity 0.35s ease';
    el.style.opacity = '1';
  }

  private morphToCorner() {
    const el = this.morphCardRef?.nativeElement;
    if (!el) return;

    const size = 56;
    const vw = window.innerWidth,
      vh = window.innerHeight;

    el.style.transition = [
      'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
      'height 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
      'top 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
      'left 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
      'border-radius 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
    ].join(', ');

    el.getBoundingClientRect();

    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.top = vh - size - 20 + 'px';
    el.style.left = vw - size - 20 + 'px';
    el.style.borderRadius = '50%';
    el.style.cursor = 'pointer';

    // ── Phase switches AFTER transition fully done (800ms) ──
    // Bubble content has its own opacity delay in template:
    // [style.opacity]="phase() === 'floating' ? '1' : '0'"
    // style="transition: opacity 0.3s ease;"   ← NO delay needed now
    setTimeout(() => this.phase.set('floating'), 820);
  }

  onEnter() {
    if (this.hoverLocked()) return;
    if (this.hoverTimer) {
      clearTimeout(this.hoverTimer);
      this.hoverTimer = null;
    }
    this.hoverVisible.set(true);
  }

  onLeave() {
    this.hoverTimer = setTimeout(() => this.hoverVisible.set(false), 200);
  }

  closeHover() {
    this.hoverVisible.set(false);
    this.hoverLocked.set(true);
  }

  ngOnDestroy() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this.hoverTimer) clearTimeout(this.hoverTimer);
  }
}
