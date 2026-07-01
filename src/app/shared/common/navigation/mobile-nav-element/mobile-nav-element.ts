import { Component, OnInit, OnDestroy, HostListener, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { Menu, Module, SubModule, Menudata } from '../../../../services/navigation/menuData';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { AppConfigService } from '../../../../app-config.service';
import {
  NotificationService,
  MenuItem,
} from '../../../../services/api/common/notification-services';

interface NotificationSubModule {
  name: string;
  displayName: string;
  items: MenuItem[];
  totalCount: number;
  isOpen: boolean;
}

@Component({
  selector: 'app-mobile-nav-element',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mobile-nav-element.html',
})
export class MobileNavElement implements OnInit, OnDestroy {
  // ── Menu state ────────────────────────────────────────────────────────────
  visibleModules: Module[] = [];
  activeMenuId: number | null = null;
  isMobileSidebarOpen = false;
  expandedModuleId: number | null = null;
  expandedSubModuleId: number | null = null;
  isLoading = true;
  hasError = false;
  searchText: string = '';
  originalModules: Module[] = [];
  isLogoutModalOpen = false;

  filteredMenuResults: { moduleName: string; subModuleName: string; menu: Menu }[] = [];

  // ── Notification state ────────────────────────────────────────────────────
  isNotificationPanelOpen = false;
  isNotificationLoading = false;
  /** Source of truth — never replaced, only mutated in-place */
  notificationModules: NotificationSubModule[] = [];
  notificationTotalCount = 0;
  notificationSearchTerm = '';

  private readonly displayNameMap: { [key: string]: string } = {
    mdPart: 'MD Part',
    material: 'Material',
  };

  private destroy$ = new Subject<void>();
  private notificationSubscriptions: Subscription[] = [];

  constructor(
    private menuService: Menudata,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    public appConfigService: AppConfigService,
    private notificationService: NotificationService,
  ) {}

  ngOnInit() {
    this.loadMenuData();
    this.subscribeToNotificationCount();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    this.notificationSubscriptions.forEach((s) => s.unsubscribe());
    document.body.style.overflow = '';
  }

  // ── Menu search ───────────────────────────────────────────────────────────

  filterMenus() {
    const text = this.searchText.trim().toLowerCase();
    this.filteredMenuResults = [];

    if (!text) {
      this.visibleModules = this.originalModules;
      return;
    }

    this.originalModules.forEach((module) => {
      module.subModules?.forEach((sub) => {
        this.getSubModuleMenus(sub).forEach((menu) => {
          if (menu.menuName.toLowerCase().includes(text)) {
            this.filteredMenuResults.push({
              moduleName: module.moduleName,
              subModuleName: sub.subModuleName,
              menu,
            });
          }
        });
      });
    });
  }

  /** Navigate using menu.pathname (consistent with desktop sidenavbar). */
  navigateTo(menu: Menu) {
    const raw = menu.pathname || menu.actionName;
    if (!raw) { console.warn('No route for menu:', menu); return; }
    const path = raw.startsWith('/') ? raw : `/${raw}`;
    this.closeMobileSidebar();
    this.router.navigate([path]);
  }

  // ── Logout ────────────────────────────────────────────────────────────────

  openLogoutModal() {
    this.isLogoutModalOpen = true;
    document.body.style.overflow = 'hidden';
  }

  closeLogoutModal() {
    this.isLogoutModalOpen = false;
    document.body.style.overflow = '';
  }

  confirmLogout() {
    this.closeLogoutModal();
    this.authService.logout();
  }

  logout(): void {
    this.authService.logout();
  }

  // ── Menu data ─────────────────────────────────────────────────────────────

  private loadMenuData() {
    this.isLoading = true;
    this.hasError = false;

    this.menuService
      .getMenubyId()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const modules = res?.data ?? [];
          if (!Array.isArray(modules)) {
            this.hasError = true;
            this.isLoading = false;
            this.cdr.detectChanges();
            return;
          }
          this.originalModules = modules;
          this.visibleModules = modules.sort(
            (a: Module, b: Module) => (a.moduleSqno ?? 0) - (b.moduleSqno ?? 0),
          );
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.hasError = true;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // ── Mobile sidebar ────────────────────────────────────────────────────────

  toggleMobileSidebar() {
    this.isMobileSidebarOpen = !this.isMobileSidebarOpen;
    document.body.style.overflow = this.isMobileSidebarOpen ? 'hidden' : '';
    if (!this.isMobileSidebarOpen) this.resetMobileMenuState();
  }

  closeMobileSidebar() {
    this.isMobileSidebarOpen = false;
    document.body.style.overflow = '';
    this.resetMobileMenuState();
  }

  resetMobileMenuState() {
    this.expandedModuleId = null;
    this.expandedSubModuleId = null;
  }

  toggleModule(module: Module) {
    if (!this.hasMenus(module)) return;
    if (this.expandedModuleId === module.moduleId) {
      this.expandedModuleId = null;
      this.expandedSubModuleId = null;
    } else {
      this.expandedModuleId = module.moduleId;
      this.expandedSubModuleId = null;
    }
  }

  toggleSubModule(subModule: SubModule, event: Event) {
    event.stopPropagation();
    this.expandedSubModuleId =
      this.expandedSubModuleId === subModule.subModuleId ? null : subModule.subModuleId;
  }

  hasMenus(module: Module): boolean {
    if (!module?.subModules?.length) return false;
    return module.subModules.some((sub) => sub?.menuTypes?.some((mt) => mt?.menus?.length > 0));
  }

  getSubModuleMenus(subModule: SubModule): Menu[] {
    if (!subModule?.menuTypes?.length) return [];
    const menus: Menu[] = [];
    subModule.menuTypes.forEach((mt) => {
      if (mt?.menus?.length) menus.push(...mt.menus);
    });
    return menus.sort((a, b) => (a.menuSqno ?? 0) - (b.menuSqno ?? 0));
  }

  onMobileMenuClick(menu: Menu) {
    if (!menu) return;
    this.setActive(menu.menuId);
    this.navigateMenu(menu);
    this.closeMobileSidebar();
  }

  setActive(menuId: number) { this.activeMenuId = menuId; }
  isActive(menuId: number): boolean { return this.activeMenuId === menuId; }

  /** Fixed: uses menu.pathname directly, with same-route force-reload guard. */
  navigateMenu(menu: Menu) {
    const raw = menu.pathname || menu.actionName;
    if (!raw) { console.warn('No route for menu:', menu); return; }
    const path = raw.startsWith('/') ? raw : `/${raw}`;
    const currentPath = this.router.url.split('?')[0];

    if (currentPath === path) {
      this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        this.router.navigate([path]);
      });
      return;
    }
    this.router.navigate([path]);
  }

  // ── TrackBy ───────────────────────────────────────────────────────────────

  trackByModuleId(index: number, module: Module): number { return module?.moduleId ?? index; }
  trackBySubModuleId(index: number, sub: SubModule): number { return sub?.subModuleId ?? index; }
  trackByMenuId(index: number, menu: Menu): number { return menu?.menuId ?? index; }

  // ── Notification panel ────────────────────────────────────────────────────

  private subscribeToNotificationCount(): void {
    this.notificationSubscriptions.push(
      this.notificationService.notificationCount$.subscribe((count) => {
        this.notificationTotalCount = count;
        this.cdr.detectChanges();
      }),
    );
  }

  toggleNotificationPanel(): void {
    if (this.isNotificationPanelOpen) {
      this.closeNotificationPanel();
    } else {
      if (this.isMobileSidebarOpen) this.closeMobileSidebar();
      this.isNotificationPanelOpen = true;
      this.loadNotifications();
      this.cdr.detectChanges();
    }
  }

  closeNotificationPanel(): void {
    this.isNotificationPanelOpen = false;
    this.notificationSearchTerm = '';
    this.cdr.detectChanges();
  }

  private loadNotifications(): void {
    this.isNotificationLoading = true;
    this.cdr.detectChanges();

    this.notificationService.getNotificationData().subscribe({
      next: (data) => {
        setTimeout(() => {
          this.processNotificationData(data);
          this.isNotificationLoading = false;
          this.cdr.detectChanges();
        }, 0);
      },
      error: (err) => {
        console.error('Error loading notifications:', err);
        setTimeout(() => {
          this.isNotificationLoading = false;
          this.cdr.detectChanges();
        }, 0);
      },
    });
  }

  private processNotificationData(data: any): void {
    this.notificationModules = [];
    const keys = Object.keys(data).filter(
      (key) => Array.isArray(data[key]) && data[key].length > 0,
    );
    keys.forEach((key) => {
      const items: MenuItem[] = data[key];
      this.notificationModules.push({
        name: key,
        displayName: this.displayNameMap[key] || this.formatDisplayName(key),
        items,
        totalCount: items.reduce((sum, item) => sum + (item.COUNT || 0), 0),
        isOpen: keys.length === 1,
      });
    });
  }

  private formatDisplayName(key: string): string {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim();
  }

  /**
   * Same fix as desktop: filteredNotificationModules returns thin wrappers whose
   * isOpen getter/setter proxy back to the real notificationModules[] entry.
   * toggleNotificationModule() always mutates the real object by name lookup.
   */
  get filteredNotificationModules(): NotificationSubModule[] {
    const term = this.notificationSearchTerm.toLowerCase().trim();

    if (!term) return this.notificationModules;

    const result: NotificationSubModule[] = [];

    for (const module of this.notificationModules) {
      const moduleMatches = module.displayName.toLowerCase().includes(term);
      const filteredItems = module.items.filter((item) =>
        item.ENTRYTYPE?.toLowerCase().includes(term),
      );

      if (!moduleMatches && filteredItems.length === 0) continue;

      const wrapper = {
        name: module.name,
        displayName: module.displayName,
        items: filteredItems,
        totalCount: filteredItems.reduce((sum, item) => sum + (item.COUNT || 0), 0),
      } as NotificationSubModule;

      Object.defineProperty(wrapper, 'isOpen', {
        get: () => module.isOpen,
        set: (v: boolean) => { module.isOpen = v; },
        enumerable: true,
        configurable: true,
      });

      result.push(wrapper);
    }

    return result;
  }

  toggleNotificationModule(module: NotificationSubModule): void {
    const original = this.notificationModules.find((m) => m.name === module.name);
    if (original) {
      original.isOpen = !original.isOpen;
      this.cdr.detectChanges();
    }
  }

  clearNotificationSearch(): void {
    this.notificationSearchTerm = '';
    this.cdr.detectChanges();
  }

  navigateToNotificationRoute(pathName: string, menuId?: number): void {
    if (!pathName) return;
    if (menuId) sessionStorage.setItem('pendingMenuId', menuId.toString());

    const path = pathName.startsWith('/') ? pathName : `/${pathName}`;
    const currentPath = this.router.url.split('?')[0];

    this.closeNotificationPanel();

    if (currentPath === path) {
      this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        this.router.navigate([path]);
      });
      return;
    }
    this.router.navigate([path]);
  }

  // ── Keyboard ──────────────────────────────────────────────────────────────

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    if (this.isNotificationPanelOpen) { this.closeNotificationPanel(); return; }
    if (this.isMobileSidebarOpen) { this.closeMobileSidebar(); }
  }
}
