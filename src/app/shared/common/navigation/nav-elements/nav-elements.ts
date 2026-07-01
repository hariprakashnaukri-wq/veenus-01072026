import {  NORMALIZED_MENU_ROUTE_MAP } from '../../../../../../data/menuRouteMap';
import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ChangeDetectorRef,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Module, SubModule, Menu, Menudata } from '../../../../services/navigation/menuData';
import { Router } from '@angular/router';
import { gsap } from 'gsap';
import { Subject, takeUntil } from 'rxjs';

interface SubModuleColumn {
  subModule: SubModule;
  menus: Menu[];
}

@Component({
  selector: 'app-nav-element',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './nav-elements.html',
})
export class NavElementComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('navContainer') navContainer!: ElementRef;
  @ViewChild('scrollContainer') scrollContainer!: ElementRef;
  @ViewChild('mainNavScroll') mainNavScroll!: ElementRef;

  allModules: Module[] = [];
  visibleModules: Module[] = [];
  hoveredModule: Module | null = null;
  showMoreMenu = false;
  activeMenuId: number | null = null;
  canScrollLeft = false;
  canScrollRight = false;
  canScrollMainLeft = false;
  canScrollMainRight = false;
  activeModuleName = '';
  dropdownAlignClass = 'center-align-dropdown';

  // Loading state
  isLoading = true;
  hasError = false;

  private currentDropdownAnimation: gsap.core.Timeline | null = null;
  private hoverTimeout: ReturnType<typeof setTimeout> | null = null;
  private destroy$ = new Subject<void>();
  private viewInitialized = false;

  constructor(
    private menuService: Menudata,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) { }

  ngOnInit() {
    this.loadMenuData();
  }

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
            console.error('Invalid data format:', res);
            this.hasError = true;
            this.isLoading = false;
            this.cdr.detectChanges();
            return;
          }

          this.allModules = modules.sort(
            (a: Module, b: Module) => (a.moduleSqno ?? 0) - (b.moduleSqno ?? 0)
          );
          this.visibleModules = [...this.allModules];
          this.isLoading = false;
          this.cdr.detectChanges();

          // Check scroll buttons after data loads
          if (this.viewInitialized) {
            this.ngZone.runOutsideAngular(() => {
              requestAnimationFrame(() => this.checkMainScrollButtons());
            });
          }
        },
        error: (err) => {
          console.error('API Error:', err);
          this.hasError = true;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  ngAfterViewInit() {
    this.viewInitialized = true;

    // Use requestAnimationFrame instead of setTimeout for better reliability
    this.ngZone.runOutsideAngular(() => {
      requestAnimationFrame(() => {
        this.ngZone.run(() => this.checkMainScrollButtons());
      });
    });
  }

  ngOnDestroy() {
    // Clean up subscriptions
    this.destroy$.next();
    this.destroy$.complete();

    // Clear any pending timeouts
    this.clearHoverTimeout();

    // Kill any running animations
    if (this.currentDropdownAnimation) {
      this.currentDropdownAnimation.kill();
      this.currentDropdownAnimation = null;
    }
  }

  private clearHoverTimeout() {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
  }

  // Retry loading if failed
  retryLoad() {
    this.loadMenuData();
  }

  private normalizeMenuKey(value: string): string {
    return value
      .toLowerCase()
      .replace(/[–—-]/g, ' ')
      .replace(/[()]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  navigateMenu(menu: Menu) {
    if (!menu?.menuName) {
      console.warn('Empty menu name', menu);
      return;
    }

    const normalizedName = this.normalizeMenuKey(menu.menuName);

    const route = NORMALIZED_MENU_ROUTE_MAP[normalizedName];

    if (!route) {
      console.error('Route not found for:', normalizedName);
      console.log('Original:', menu.menuName);
      return;
    }

    this.router.navigate([route]);
    this.activeMenuId = menu.menuId;
    this.closeMoreMenu();
  }

  onMenuClick(menu: Menu) {
    if (!menu) return;
    this.setActive(menu.menuId);
    this.navigateMenu(menu);
  }

  @HostListener('window:resize')
  onResize() {
    this.ngZone.runOutsideAngular(() => {
      requestAnimationFrame(() => {
        this.ngZone.run(() => {
          this.checkMainScrollButtons();
          if (this.showMoreMenu) {
            this.checkScrollButtons();
          }
        });
      });
    });
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;

    if (this.mainNavScroll?.nativeElement && !this.mainNavScroll.nativeElement.contains(target)) {
      this.animateDropdownClose();
    }
  }

  setActive(menuId: number) {
    this.activeMenuId = menuId;
    this.closeMoreMenu();
  }

  isActive(menuId: number): boolean {
    return this.activeMenuId === menuId;
  }

  toggleMoreMenu() {
    this.showMoreMenu = !this.showMoreMenu;
    if (this.showMoreMenu) {
      this.hoveredModule = null;
      requestAnimationFrame(() => this.checkScrollButtons());
    }
  }

  closeMoreMenu() {
    this.showMoreMenu = false;
    this.hoveredModule = null;
  }

  scrollLeft() {
    this.scrollContainer?.nativeElement?.scrollBy({
      left: -300,
      behavior: 'smooth',
    });
  }

  scrollRight() {
    this.scrollContainer?.nativeElement?.scrollBy({
      left: 300,
      behavior: 'smooth',
    });
  }

  scrollMainLeft() {
    this.mainNavScroll?.nativeElement?.scrollBy({
      left: -200,
      behavior: 'smooth',
    });
  }

  scrollMainRight() {
    this.mainNavScroll?.nativeElement?.scrollBy({
      left: 200,
      behavior: 'smooth',
    });
  }

  onScroll() {
    this.checkScrollButtons();
  }

  onMainNavScroll() {
    this.checkMainScrollButtons();
  }

  checkScrollButtons() {
    const el = this.scrollContainer?.nativeElement;
    if (!el) return;

    this.canScrollLeft = el.scrollLeft > 0;
    this.canScrollRight = el.scrollLeft < el.scrollWidth - el.clientWidth - 5;
  }

  checkMainScrollButtons() {
    const el = this.mainNavScroll?.nativeElement;
    if (!el) return;

    this.canScrollMainLeft = el.scrollLeft > 0;
    this.canScrollMainRight = el.scrollLeft < el.scrollWidth - el.clientWidth - 5;
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.animateDropdownClose();
  }

  onMouseEnterModule(module: Module, moduleRef: HTMLElement) {
    if (!module || !moduleRef) return;

    this.clearHoverTimeout();

    const previousModule = this.hoveredModule;
    this.hoveredModule = module;

    const rect = moduleRef.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const screenWidth = window.innerWidth;

    const leftThreshold = screenWidth * 0.33;
    const rightThreshold = screenWidth * 0.66;

    if (centerX < leftThreshold) {
      this.dropdownAlignClass = 'left-align-dropdown';
    } else if (centerX > rightThreshold) {
      this.dropdownAlignClass = 'right-align-dropdown';
    } else {
      this.dropdownAlignClass = 'center-align-dropdown';
    }

    if (previousModule !== module) {
      requestAnimationFrame(() => this.animateDropdownOpen());
    }
  }

  onMouseLeaveModule() {
    this.clearHoverTimeout();
    this.hoverTimeout = setTimeout(() => {
      this.animateDropdownClose();
    }, 100);
  }

  private animateDropdownOpen() {
    const dropdown = document.querySelector('.dropdown-menu-container') as HTMLElement;

    if (!dropdown) return;

    if (this.currentDropdownAnimation) {
      this.currentDropdownAnimation.kill();
    }

    this.currentDropdownAnimation = gsap.timeline();

    gsap.set(dropdown, {
      opacity: 0,
      y: -20,
      scaleY: 0,
      transformOrigin: 'top center',
    });

    const contentWrapper = dropdown.querySelectorAll('.dropdown-content-wrapper');
    const menuItems = dropdown.querySelectorAll('.menu-item');

    this.currentDropdownAnimation.to(dropdown, {
      opacity: 1,
      y: 0,
      scaleY: 1,
      duration: 0.4,
      ease: 'power2.out',
    });

    if (contentWrapper.length > 0) {
      this.currentDropdownAnimation.from(
        contentWrapper,
        {
          opacity: 0,
          y: -10,
          duration: 0.3,
          ease: 'power1.out',
        },
        '-=0.2'
      );
    }

    if (menuItems.length > 0) {
      this.currentDropdownAnimation.from(
        menuItems,
        {
          opacity: 0,
          x: -10,
          duration: 0.25,
          stagger: 0.015,
          ease: 'power1.out',
        },
        '-=0.15'
      );
    }
  }

  private animateDropdownClose() {
    const dropdown = document.querySelector('.dropdown-menu-container') as HTMLElement;

    if (dropdown && this.hoveredModule) {
      if (this.currentDropdownAnimation) {
        this.currentDropdownAnimation.kill();
      }

      const menuItems = dropdown.querySelectorAll('.menu-item');

      this.currentDropdownAnimation = gsap.timeline({
        onComplete: () => {
          this.hoveredModule = null;
          this.cdr.detectChanges();
        },
      });

      if (menuItems.length > 0) {
        this.currentDropdownAnimation.to(menuItems, {
          opacity: 0,
          x: -5,
          duration: 0.15,
          stagger: 0.008,
          ease: 'power1.in',
        });
      }

      this.currentDropdownAnimation.to(
        dropdown,
        {
          opacity: 0,
          y: -15,
          scaleY: 0,
          duration: 0.25,
          ease: 'power2.in',
        },
        menuItems.length > 0 ? '-=0.1' : 0
      );
    } else {
      this.hoveredModule = null;
    }
  }

  hasMenus(module: Module): boolean {
    if (!module?.subModules?.length) return false;

    return module.subModules.some((subModule) => {
      if (!subModule?.menuTypes?.length) return false;
      return subModule.menuTypes.some((menuType) => menuType?.menus?.length > 0);
    });
  }

  getSubModuleMenus(subModule: SubModule): Menu[] {
    if (!subModule?.menuTypes?.length) return [];

    const allMenus: Menu[] = [];
    subModule.menuTypes.forEach((menuType) => {
      if (menuType?.menus?.length > 0) {
        allMenus.push(...menuType.menus);
      }
    });

    return allMenus.sort((a, b) => (a.menuSqno ?? 0) - (b.menuSqno ?? 0));
  }

  getSubModuleColumns(module: Module): {
    subModule: SubModule;
    menuChunks: Menu[][];
  }[] {
    if (!module?.subModules) return [];

    const subModuleGroups: { subModule: SubModule; menuChunks: Menu[][] }[] = [];

    module.subModules.forEach((subModule: SubModule) => {
      const menus = this.getSubModuleMenus(subModule);
      if (menus.length === 0) return;

      const menuChunks =
        menus.length > 15 ? this.chunkArray(menus, Math.ceil(menus.length / 2)) : [menus];

      subModuleGroups.push({ subModule, menuChunks });
    });

    return subModuleGroups;
  }

  chunkArray<T>(array: T[], chunkSize: number): T[][] {
    if (!array?.length || chunkSize <= 0) return [];

    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  getColumnTopOffset(column: { menus: Menu[] }): number {
    const count = column?.menus?.length ?? 0;
    if (count < 10) return 0;
    const maxPerColumn = 10;
    const remainder = count % maxPerColumn;
    if (remainder === 0) return 0;

    return (maxPerColumn - remainder) * 8;
  }

  getGridColumns(subModule: SubModule): string {
    const menus = this.getSubModuleMenus(subModule);
    return menus.length > 15 ? 'repeat(2, minmax(200px, 1fr))' : 'repeat(1, minmax(200px, 1fr))';
  }

  formatMenuName(menuName: string): string {
    return menuName?.replace(/\s+/g, '') ?? '';
  }

  // Track by functions for better ngFor performance
  trackByModuleId(index: number, module: Module): number {
    return module?.moduleId ?? index;
  }

  trackByMenuId(index: number, menu: Menu): number {
    return menu?.menuId ?? index;
  }

  trackBySubModuleId(index: number, item: { subModule: SubModule }): number {
    return item?.subModule?.subModuleId ?? index;
  }
}
