// ==========================================================
// ================= WITH SIDEBAR TOGGLE ===================
// ==========================================================

import { Component, OnDestroy, OnInit, inject, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { LayoutService } from './LayoutService';
import { MaintenanceService } from '../../services/api/maintenance/maintenance.service';
import { TopnavbarComponent } from '../../shared/common/navigation/topnavbar/topnavbar';
import { SidebarComponent } from '../../shared/common/navigation/sidenavbar/sidenavbar';
import { NotificationSidenavComponent } from '../../shared/common/navigation/notification-side-nav/notification-side-nav';
import { MobileNavElement } from '../../shared/common/navigation/mobile-nav-element/mobile-nav-element';
import { Footer } from '../../shared/common/footer/footer';
import { MaintenanceBannerComponent } from '../../shared/ui/maintenance-banner/maintenance-banner';


@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    TopnavbarComponent,
    SidebarComponent,
    NotificationSidenavComponent,
    MobileNavElement,
    Footer,
    MaintenanceBannerComponent,
  ],
  templateUrl: './layout.html',
})
export class LayoutComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private maintenanceSvc = inject(MaintenanceService);

  showDesktopNavbar = true;
  showSidenav = true;
  isMobile = false;
  isSidebarCollapsed = false;

  showBanner = computed(
    () => this.maintenanceSvc.status() === 'MAINTENANCE_SOON'
  );

  private resizeHandler!: () => void;

  constructor(public layoutService: LayoutService) {}

  ngOnInit(): void {
    this.layoutService.showDesktopNavbar$
      .pipe(takeUntil(this.destroy$))
      .subscribe(show => (this.showDesktopNavbar = show));

    this.layoutService.showSidenav$
      .pipe(takeUntil(this.destroy$))
      .subscribe(show => (this.showSidenav = show));

    this.resizeHandler = this.debounce(() => this.checkScreenSize(), 120);
    window.addEventListener('resize', this.resizeHandler);
    this.checkScreenSize();
  }

  onSidebarToggle(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  private checkScreenSize(): void {
    const isNowMobile = window.innerWidth < 1024;
    if (isNowMobile !== this.isMobile) {
      this.isMobile = isNowMobile;
      this.isSidebarCollapsed = isNowMobile;
    }
  }

  private debounce(fn: () => void, ms: number): () => void {
    let timer: ReturnType<typeof setTimeout>;
    return () => {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.destroy$.next();
    this.destroy$.complete();
  }
}
