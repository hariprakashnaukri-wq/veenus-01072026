import { style } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  NgZone,
} from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Subject, takeUntil, filter, Observable } from 'rxjs';
import { IconService } from '../../../../services/ui/icons/IconService.service';
import { NORMALIZED_MENU_ROUTE_MAP } from '../../../../../../data/menuRouteMap';
import { LayoutService } from '../../../../wrappers/layout/LayoutService';
import { NavigationService } from '../../../../services/navigation/navigation.service';
import { Menudata } from '../../../../services/navigation/menuData';
import { AppConfigService } from '../../../../app-config.service';

// Interfaces
export interface Menu {
  menuId: number;
  menuName: string;
  menuSqno: number;
  pathname: string;
  actionName: string;
  controllerName: string;
}

export interface MenuType {
  menuType: string;
  menus: Menu[];
}

export interface SubModule {
  subModuleId: number;
  subModuleName: string;
  subModuleSqno: number;
  menuTypes: MenuType[];
}

export interface Module {
  moduleId: number;
  moduleName: string;
  moduleSqno: number;
  subModules: SubModule[];
  isOpen?: boolean;
}

export interface MenuResponse {
  success: boolean;
  data: Module[];
}

export interface SearchResult {
  menu: Menu;
  moduleName: string;
  subModuleName: string;
  menuType: string;
}

@Component({
  selector: 'app-sidenavbar',
  templateUrl: './sidenavbar.html',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-8px); max-height: 0; }
      to   { opacity: 1; transform: translateY(0);    max-height: 500px; }
    }
    .animate-slide-down {
      animation: slideDown 0.25s ease forwards;
    }

    @keyframes modalEnter {
      from { opacity: 0; transform: translateX(-20px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    .animate-modal-enter {
      animation: modalEnter 0.2s ease forwards;
    }
  `]
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() isSidebarCollapsed = false;
  @Output() sidebarToggle = new EventEmitter<void>();
  @Output() sidebarExpand = new EventEmitter<void>();

  // Module data
  allModules: Module[] = [];
  visibleModules: Module[] = [];

  selectedSubModule: SubModule | null = null;
  selectedModuleName: string = '';

  activeModuleName: string = '';
  activeSubModuleName: string = '';
  activeMenuName: string = '';

  // Search
  searchQuery: string = '';
  searchResults: SearchResult[] = [];

  // Loading states
  isLoading = false;
  hasError = false;
  viewInitialized = false;

  tooltipText: string = '';
  tooltipVisible: boolean = false;
  tooltipX: number = 0;
  tooltipY: number = 0;

  private destroy$ = new Subject<void>();
  private isPopup = false;
  public showSidenav$!: Observable<boolean>;

  constructor(
    private menuService: Menudata,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private iconService: IconService,
    private layoutService: LayoutService,
    public navigationService: NavigationService,
    public appConfigService: AppConfigService
  ) { }

  ngOnInit(): void {
    this.loadMenuData();
    this.subscribeToRouteChanges();

    // Expose the observable to the template
    this.showSidenav$ = this.layoutService.showSidenav$;

    // Popup detection and hiding
    this.isPopup = window.name === 'MaterialCreationPopup';

    if (this.isPopup) {
      this.layoutService.hideDesktopNavbar();
      this.layoutService.hideSidenav();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    if (this.isPopup) {
      this.layoutService.showDesktopNavbar();
      this.layoutService.showSidenav();
    }
  }

  /**
   * Subscribe to route changes to update active states
   */
  private subscribeToRouteChanges(): void {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.updateActiveStateFromRoute();
      });
  }

  isSubModuleSelected(subModule: SubModule): boolean {
    return this.selectedSubModule?.subModuleId === subModule.subModuleId;
  }

  isMenuActive(menu: Menu): boolean {
    return (
      this.activeMenuName === menu.menuName &&
      this.activeSubModuleName !== ''
    );
  }

  /**
   * Update active state based on current route
   */
  private updateActiveStateFromRoute(): void {
    const currentUrl = this.router.url.split('?')[0];

    for (const module of this.allModules) {
      for (const subModule of module.subModules || []) {
        for (const menuType of subModule.menuTypes || []) {
          for (const menu of menuType.menus || []) {
            const menuPath = menu.pathname?.startsWith('/')
              ? menu.pathname
              : `/${menu.pathname}`;

            if (menuPath && currentUrl === menuPath) {
              this.activeMenuName = menu.menuName;
              this.activeSubModuleName = subModule.subModuleName;
              this.activeModuleName = module.moduleName;
              module.isOpen = true;
              this.cdr.detectChanges();
              return;
            }
          }
        }
      }
    }
  }

  private lockBodyScroll(): void {
    document.body.style.overflow = 'hidden';
    document.body.style.height = '100vh';
  }

  private unlockBodyScroll(): void {
    document.body.style.overflow = '';
    document.body.style.height = '';
  }

  showTooltip(event: MouseEvent, moduleName: string) {
    if (this.isSidebarCollapsed) {
      this.tooltipText = moduleName;
      this.tooltipVisible = true;
      this.updateTooltipPosition(event);
    }
  }

  hideTooltip() {
    this.tooltipVisible = false;
  }

  updateTooltipPosition(event: MouseEvent) {
    this.tooltipX = event.clientX + 15;
    this.tooltipY = event.clientY + 15;
  }

  getModuleIcon(moduleName: string): string {
    return this.iconService.getModuleIcon(moduleName);
  }

  private normalizeMenuKey(value: string): string {
    return value
      .toLowerCase()
      .replace(/[–—-]/g, ' ')
      .replace(/[()]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  onSearchChange(): void {
    if (!this.searchQuery.trim()) {
      this.searchResults = [];
      return;
    }

    const query = this.searchQuery.toLowerCase();
    const results: SearchResult[] = [];

    this.allModules.forEach((module) => {
      module.subModules?.forEach((subModule) => {
        subModule.menuTypes?.forEach((menuType) => {
          menuType.menus?.forEach((menu) => {
            if (menu.menuName.toLowerCase().includes(query)) {
              results.push({
                menu: menu,
                moduleName: module.moduleName,
                subModuleName: subModule.subModuleName,
                menuType: menuType.menuType,
              });
            }
          });
        });
      });
    });

    this.searchResults = results.sort((a, b) => a.menu.menuName.localeCompare(b.menu.menuName));
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.searchResults = [];
    this.cdr.detectChanges();
  }

  private loadMenuData(): void {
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

          this.allModules = modules
            .sort((a: Module, b: Module) => (a.moduleSqno ?? 0) - (b.moduleSqno ?? 0))
            .map((module) => ({
              ...module,
              isOpen: false,
              subModules:
                module.subModules?.sort(
                  (a: any, b: any) => (a.subModuleSqno ?? 0) - (b.subModuleSqno ?? 0)
                ) ?? [],
            }));

          this.visibleModules = [...this.allModules];
          this.isLoading = false;

          this.updateActiveStateFromRoute();

          this.cdr.detectChanges();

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

  toggleModule(module: Module): void {
    if (this.isSidebarCollapsed) {
      this.sidebarExpand.emit();

      setTimeout(() => {
        this.allModules.forEach((m) => {
          if (m.moduleId !== module.moduleId) {
            m.isOpen = false;
          }
        });

        if (module.subModules?.length) {
          module.isOpen = true;
        }

        this.cdr.detectChanges();
      }, 300);
    } else {
      if (module.subModules?.length) {
        module.isOpen = !module.isOpen;
        this.cdr.detectChanges();
      }
    }
  }

  openMenuModal(subModule: SubModule, moduleName: string): void {
    this.selectedSubModule = subModule;
    this.selectedModuleName = moduleName;
    this.lockBodyScroll();
    this.cdr.detectChanges();

    // Scroll to active menu after modal renders
    setTimeout(() => {
      const modalBody = document.querySelector('.modal-body-scroll');
      const activeItem = document.querySelector('.menu-item-active');
      if (modalBody && activeItem) {
        const itemOffset = (activeItem as HTMLElement).offsetTop;
        const modalHeight = (modalBody as HTMLElement).clientHeight;
        modalBody.scrollTop = itemOffset - modalHeight / 2;
      }
    }, 50);
  }

  closeMenuModal(): void {
    this.selectedSubModule = null;
    this.selectedModuleName = '';

    this.unlockBodyScroll();
    this.cdr.detectChanges();
  }

  navigateToMenu(event: MouseEvent, menu: Menu): void {
    if (!menu?.menuName) {
      console.warn('Empty menu name', menu);
      return;
    }

    const menuPath = menu.pathname?.startsWith('/') ? menu.pathname : `/${menu.pathname}`;
    const currentPath = this.router.url.split('?')[0];

    // If same page, force reload
    if (currentPath === menuPath) {
      event.preventDefault();
      this.closeMenuModal();
      this.searchQuery = '';
      this.searchResults = [];

      this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        this.router.navigate([menuPath]);
      });
      return;
    }

    this.navigationService.handleMenuClick(event, menu, () => {
      this.closeMenuModal();
      this.searchQuery = '';
      this.searchResults = [];
    });
  }

  getMenuHref(menu: Menu): string {
    if (!menu?.pathname) return '#';

    const path = menu.pathname.startsWith('/')
      ? menu.pathname
      : `/${menu.pathname}`;
    const baseHref = this.appConfigService.baseHref.replace(/\/$/, '');

    return `${baseHref}${path}`;
  }

  toggleSidebar(): void {
    this.sidebarToggle.emit();
  }

  private checkMainScrollButtons(): void { }

  isSubModuleActive(subModule: SubModule): boolean {
    const isSubModuleMatch = this.activeSubModuleName === subModule.subModuleName;

    if (!isSubModuleMatch) return false;

    const hasActiveMenu = subModule.menuTypes?.some((menuType) =>
      menuType.menus?.some((menu) => menu.menuName === this.activeMenuName)
    );

    return hasActiveMenu;
  }
}
