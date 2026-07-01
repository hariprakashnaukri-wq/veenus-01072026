import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MENU_DATA } from '../app/services/navigation/menuData';

let lastResolvedMenuId: number | null = null;
export const SKIP_MENU_ID = new HttpContextToken<boolean>(() => false);
export const notificationMenuIdMap: Map<string, number> = new Map();

function findMenuIdByPath(currentPath: string): number | null {
  const normalized = currentPath.toLowerCase().replace(/^\//, '').split('?')[0].split('#')[0].trim();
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


export const menuIdInterceptor: HttpInterceptorFn = (req, next) => {
   if (req.context.get(SKIP_MENU_ID)) return next(req);

  const router = inject(Router);
  const currentPath = router.url.split('?')[0].replace(/^\//, '').trim();

  const menuIdFromPath = findMenuIdByPath(currentPath);

  // Only trust the path-based lookup for the persistent cache
  if (menuIdFromPath !== null) {
    lastResolvedMenuId = menuIdFromPath;
  }

  if (req.method === 'GET') {
    return next(req);
  }

  // For non-GETs, also check notification map as fallback
  const menuId = menuIdFromPath
    ?? notificationMenuIdMap.get(currentPath.toLowerCase())
    ?? lastResolvedMenuId;

  if (menuId !== null) {
    return next(req.clone({ setHeaders: { menuId: menuId.toString() } }));
  }
  return next(req);
};


export function clearLastResolvedMenuId(): void {
  lastResolvedMenuId = null;
}
