import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  PLATFORM_ID,
  Inject,
  HostListener,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationSidenavService } from '../../../../services/api/common/notificationsidenav-modal';
import {
  NotificationService,
  MenuItem,
} from '../../../../services/api/common/notification-services';
import { Subscription } from 'rxjs';
import { IconService } from '../../../../services/ui/icons/IconService.service';
import { FormsModule } from '@angular/forms';


interface SubModule {
  name: string;
  displayName: string;
  items: MenuItem[];
  totalCount: number;
  isOpen: boolean;
}

@Component({
  selector: 'app-notification-sidenav',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notification-side-nav.html',
})
export class NotificationSidenavComponent implements OnInit, OnDestroy {
  isOpen = false;
  isLoading = false;
  /** Source of truth — never replaced, only mutated in-place */
  notificationModules: SubModule[] = [];
  totalCount = 0;
  searchTerm: string = '';

  private subscriptions: Subscription[] = [];
  private displayNameMap: { [key: string]: string } = {
    mdPart: 'MD Part',
    material: 'Material',
  };

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef,
    private notificationSidenavService: NotificationSidenavService,
    private notificationService: NotificationService,
    private router: Router,
    public iconService: IconService,
  ) {}

  ngOnInit(): void {
    this.subscriptions.push(
      this.notificationSidenavService.isOpen$.subscribe((isOpen) => {
        this.isOpen = isOpen;
        if (isOpen) {
          this.loadNotifications();
        }
        this.cdr.detectChanges();
      }),
    );

    this.subscriptions.push(
      this.notificationService.notificationCount$.subscribe((count) => {
        this.totalCount = count;
        this.cdr.detectChanges();
      }),
    );
  }

  @HostListener('document:keydown.Escape')
  onEscapeKey(): void {
    if (this.isOpen) {
      this.close();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }
  }

  // ── Search / filter ───────────────────────────────────────────────────────

  /**
   * ROOT CAUSE OF ORIGINAL BUG:
   *   The old getter returned `{ ...module, items: filteredItems }` — a NEW object
   *   each render cycle. When the template called toggleModule(module) it mutated
   *   that throwaway copy, never the real entry in notificationModules[]. So isOpen
   *   never changed, the chevron never rotated, the dropdown never opened.
   *
   * FIX:
   *   When no search term → return the real array directly (no copies).
   *   When filtering → build a thin wrapper whose isOpen getter/setter
   *   read/write the ORIGINAL module object via Object.defineProperty.
   *   toggleModule() always finds and mutates the real object by name.
   */
  get filteredModules(): SubModule[] {
    const term = this.searchTerm.toLowerCase().trim();

    if (!term) {
      return this.notificationModules;   // real references, toggle works directly
    }

    const result: SubModule[] = [];

    for (const module of this.notificationModules) {
      const moduleMatches = module.displayName.toLowerCase().includes(term);
      const filteredItems = module.items.filter((item) =>
        item.ENTRYTYPE?.toLowerCase().includes(term),
      );

      if (!moduleMatches && filteredItems.length === 0) continue;

      // Thin wrapper — isOpen proxies back to the real module object
      const wrapper = {
        name: module.name,
        displayName: module.displayName,
        items: filteredItems,
        totalCount: filteredItems.reduce((sum, item) => sum + (item.COUNT || 0), 0),
      } as SubModule;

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

  clearSearch(): void {
    this.searchTerm = '';
    this.cdr.detectChanges();
  }

  // ── Data ──────────────────────────────────────────────────────────────────

  loadNotifications(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.notificationService.getNotificationData().subscribe({
      next: (data) => {
        setTimeout(() => {
          this.processNotificationData(data);
          this.isLoading = false;
          this.cdr.detectChanges();
        }, 0);
      },
      error: (error) => {
        console.error('Error loading notifications:', error);
        setTimeout(() => {
          this.isLoading = false;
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
      const totalCount = items.reduce((sum: number, item: MenuItem) => sum + (item.COUNT || 0), 0);

      this.notificationModules.push({
        name: key,
        displayName: this.displayNameMap[key] || this.formatDisplayName(key),
        items,
        totalCount,
        isOpen: keys.length === 1,
      });
    });
  }

  private formatDisplayName(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  }

  // ── Interaction ───────────────────────────────────────────────────────────

  /**
   * Always toggle the ORIGINAL object in notificationModules[].
   * Lookup by name so it works whether called from the raw list or a filtered wrapper.
   */
  toggleModule(module: SubModule): void {
    const original = this.notificationModules.find((m) => m.name === module.name);
    if (original) {
      original.isOpen = !original.isOpen;
      this.cdr.detectChanges();
    }
  }

  close(): void {
    this.notificationSidenavService.close();
  }

  /**
   * FIX: Normalize path (add leading slash), handle same-route force-reload.
   */
  navigateToRoute(pathName: string, menuId?: number): void {
    if (!pathName) return;

    if (menuId) {
      sessionStorage.setItem('pendingMenuId', menuId.toString());
    }

    const path = pathName.startsWith('/') ? pathName : `/${pathName}`;
    const currentPath = this.router.url.split('?')[0];

    this.close();

    if (currentPath === path) {
      this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        this.router.navigate([path]);
      });
      return;
    }

    this.router.navigate([path]);
  }
}
