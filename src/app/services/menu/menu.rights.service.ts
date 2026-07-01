import { Injectable, OnDestroy, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Router, NavigationEnd } from '@angular/router';
import { BehaviorSubject, Subscription, of } from 'rxjs';
import { filter, catchError } from 'rxjs/operators';
import { MENU_DATA } from '../navigation/menuData';
import { SKIP_MENU_ID } from '../../../interceptor/menu-interceptor';
import { environment } from '../../../environment/environment';

export interface MenuRights {
  allowAdd: boolean;
  allowEdit: boolean;
  allowDelete: boolean;
  allowView: boolean;
}

const DEFAULT_RIGHTS: MenuRights = {
  allowAdd: true,
  allowEdit: true,
  allowDelete: true,
  allowView: true,
};

const LAST_MENU_ID_KEY = 'lastKnownMenuId';

function findMenuIdByPath(currentPath: string): number | null {
  const normalized = currentPath
    .toLowerCase()
    .replace(/^\//, '')
    .split('?')[0]
    .split('#')[0]
    .trim();

  let bestMatch: { menuId: number; matchLength: number } | null = null;

  for (const module of MENU_DATA.data || []) {
    for (const subModule of module.subModules || []) {
      for (const menuType of subModule.menuTypes || []) {
        for (const menu of menuType.menus || []) {
          const p = (menu.pathname || '').toLowerCase().trim();
          if (!p || p === '-') continue;

          if (normalized === p || normalized.startsWith(p + '/')) {
            if (!bestMatch || p.length > bestMatch.matchLength) {
              bestMatch = { menuId: menu.menuId, matchLength: p.length };
            }
          }
        }
      }
    }
  }

  return bestMatch ? bestMatch.menuId : null;
}

@Injectable({ providedIn: 'root' })
export class MenuRightsService implements OnDestroy {
  private http = inject(HttpClient);
  private router = inject(Router);

  private rightsSubject = new BehaviorSubject<MenuRights>(DEFAULT_RIGHTS);
  readonly rights$ = this.rightsSubject.asObservable();

  private loadingSubject = new BehaviorSubject<boolean>(false);
  readonly loading$ = this.loadingSubject.asObservable();

  private get lastKnownMenuId(): number | null {
    const stored = sessionStorage.getItem(LAST_MENU_ID_KEY);
    return stored ? Number(stored) : null;
  }

  private set lastKnownMenuId(id: number | null) {
    if (id !== null) {
      sessionStorage.setItem(LAST_MENU_ID_KEY, String(id));
    }
  }

  private routerSub: Subscription;

  constructor() {
    this.fetchRightsForPath(this.router.url);

    this.routerSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.fetchRightsForPath(e.urlAfterRedirects);
      });
  }

  private fetchRightsForPath(rawUrl: string): void {
    if (!rawUrl || rawUrl === '/' || rawUrl === '') {
      const fallbackId = this.lastKnownMenuId;
      if (fallbackId !== null) {
        // console.log(`[MenuRightsService] Using lastKnownMenuId=${fallbackId} for root path`);
        this.callApi(fallbackId);
      } else {
        this.rightsSubject.next(DEFAULT_RIGHTS);
        this.loadingSubject.next(false);
      }
      return;
    }

    const path = rawUrl.split('?')[0].replace(/^\//, '').trim();
    const menuIdFromPath = findMenuIdByPath(path);

    if (menuIdFromPath !== null) {
      this.lastKnownMenuId = menuIdFromPath;
    }

    const menuId = menuIdFromPath ?? this.lastKnownMenuId;

    // console.log(`[MenuRightsService] path="${path}" → menuIdFromPath=${menuIdFromPath}, lastKnown=${this.lastKnownMenuId} → using=${menuId}`);

    if (menuId === null) {
      this.rightsSubject.next(DEFAULT_RIGHTS);
      this.loadingSubject.next(false);
      return;
    }

    this.callApi(menuId);
  }

private callApi(menuId: number): void {
  this.loadingSubject.next(true);

  const ctx = new HttpContext().set(SKIP_MENU_ID, true);

  this.http
    .get<{ success: boolean; result: MenuRights }>(
      `${environment.apiBaseUrl}/api/Admin/GetMenuRightsBasedonMenuIdUserID?MenuID=${menuId}`,
      { context: ctx }
    )
    .pipe(
      catchError((err) => {
        // console.error('[MenuRightsService] API error:', err);
        return of({ success: false, result: DEFAULT_RIGHTS });
      })
    )
    .subscribe((res) => {
      const rights = res?.success && res?.result ? res.result : DEFAULT_RIGHTS;

      const finalRights: MenuRights = {
        ...DEFAULT_RIGHTS,
        ...rights,
      };

      // console.log(`[MenuRightsService] MenuID=${menuId} rights:`, finalRights);

      // ── ADD THIS ONE LINE ──────────────────────────────────────
      // console.trace('[MenuRightsService] 📢 rights emitted — who reacts?');
      // ──────────────────────────────────────────────────────────

      this.rightsSubject.next(finalRights);
      this.loadingSubject.next(false);
    });
}

  get currentRights(): MenuRights {
    return this.rightsSubject.getValue();
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }
}
