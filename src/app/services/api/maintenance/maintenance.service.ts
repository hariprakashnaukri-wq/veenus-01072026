import { Injectable, signal, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

export type MaintenanceStatus = 'ACTIVE' | 'MAINTENANCE_SOON' | 'FREEZE' | 'UNDER_MAINTENANCE';

interface MaintenancePayload {
  isMaintenance: boolean;
  message: string;
  durationMinutes?: number;
  updatedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class MaintenanceService {

  readonly status = signal<MaintenanceStatus>('ACTIVE');
  readonly message = signal<string>('');
  readonly duration = signal<number>(0);
  readonly secondsLeft = signal<number>(0);

  private hub: signalR.HubConnection;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private router = inject(Router);
  private lastActiveUrl: string = '/dashboard';

  constructor() {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => {
        if (!e.urlAfterRedirects.startsWith('/maintenance')) {
          this.lastActiveUrl = e.urlAfterRedirects;
          // console.log('[MaintenanceService] 📍 lastActiveUrl updated to:', this.lastActiveUrl);
        }
      });

    this.hub = new signalR.HubConnectionBuilder()
      .withUrl(environment.hubUrl)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.hub.on('MaintenanceStatus', (payload: MaintenancePayload) => {
      // console.log('[SignalR] ← MaintenanceStatus received:', payload);
      this.handlePayload(payload);
    });

    this.hub.onreconnecting((error) => {
      console.warn('[SignalR] Reconnecting...', error);
      this.status.set('UNDER_MAINTENANCE');
    });

    this.hub.onreconnected((connectionId) => {
      // console.log('[SignalR] Reconnected. ID:', connectionId);
    });

    this.hub.onclose((error) => {
      console.error('[SignalR] Permanently closed.', error ?? 'No error');
    });
  }

  private handlePayload(payload: MaintenancePayload): void {
    this.message.set(payload.message ?? '');
    this.clearTimer();

    if (!payload.isMaintenance) {
      const wasInMaintenance =
        this.status() === 'FREEZE' || this.status() === 'UNDER_MAINTENANCE';

      this.status.set('ACTIVE');
      this.duration.set(0);
      this.secondsLeft.set(0);

      const isOnMaintenancePage = this.router.url.startsWith('/maintenance');

      if (wasInMaintenance || isOnMaintenancePage) {
        // console.log('[MaintenanceService] ✅ Maintenance ended — redirecting to:', this.lastActiveUrl);
        this.router.navigate([this.lastActiveUrl], { replaceUrl: true });
      } else {
        // console.log('[MaintenanceService] ✅ Already ACTIVE — no redirect needed');
      }
      return;
    }

    const totalMinutes = payload.durationMinutes ?? 0;
    this.duration.set(totalMinutes);

    if (totalMinutes > 0) {
      const totalSeconds = totalMinutes * 60;
      let remainingSeconds = totalSeconds;

      if (payload.updatedAt) {
        const broadcastAt = new Date(payload.updatedAt).getTime();
        const deadlineMs = broadcastAt + totalSeconds * 1000;
        const now = Date.now();
        remainingSeconds = Math.max(0, Math.floor((deadlineMs - now) / 1000));

        // console.log(
        //   `[MaintenanceService] ⏱ broadcast=${new Date(broadcastAt).toISOString()} ` +
        //   `deadline=${new Date(deadlineMs).toISOString()} ` +
        //   `now=${new Date(now).toISOString()} ` +
        //   `remaining=${remainingSeconds}s`
        // );
      } else {
        console.warn('[MaintenanceService] updatedAt missing — using full duration');
      }

      // console.log('[MaintenanceService] remainingSeconds:', remainingSeconds, '| will FREEZE?', remainingSeconds <= 0);

      if (remainingSeconds <= 0) {
        this.status.set('FREEZE');
        this.secondsLeft.set(0);
        this.redirectToMaintenance();
      } else {
        this.status.set('MAINTENANCE_SOON');
        this.startCountdown(remainingSeconds);
      }

    } else {
      // durationMinutes = 0 → immediate maintenance, no countdown
      this.status.set('FREEZE');
      this.secondsLeft.set(0);
      this.redirectToMaintenance();
    }
  }

  private startCountdown(totalSeconds: number): void {
    this.secondsLeft.set(totalSeconds);

    this.intervalId = setInterval(() => {
      const next = this.secondsLeft() - 1;
      if (next <= 0) {
        this.secondsLeft.set(0);
        this.clearTimer();
        this.status.set('FREEZE');
        this.redirectToMaintenance();
      } else {
        this.secondsLeft.set(next);
      }
    }, 1000);
  }

  private redirectToMaintenance(): void {
    // console.log('[MaintenanceService] 🔧 Redirecting to /maintenance');
    this.router.navigate(['/maintenance'], { replaceUrl: true });
  }

  private clearTimer(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  async start(): Promise<void> {
    try {
      await this.hub.start();
      // console.log('[SignalR] ✓ Connected. ID:', this.hub.connectionId);
    } catch (err) {
      // console.error('[SignalR] ✗ Failed:', err);
    }
  }
}
