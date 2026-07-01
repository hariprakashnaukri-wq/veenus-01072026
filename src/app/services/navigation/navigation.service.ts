import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Menu } from './menuData';

@Injectable({
  providedIn: 'root',
})
export class NavigationService {
  constructor(private router: Router) { }

  /**
   * Resolves a menu item's pathname to a full browser-usable href.
   * This allows <a [href]="getMenuHref(menu)"> so the browser treats it
   * as a real link — enabling right-click → "Open in new tab", drag-to-tab, etc.
   */
  getMenuHref(menu: Menu): string {
    if (!menu?.pathname) return '#';
    // Ensure the path starts with /
    const path = menu.pathname.startsWith('/') ? menu.pathname : `/${menu.pathname}`;
    return path;
  }

  /**
   * Programmatic navigation (used for same-tab clicks).
   * Keeps Angular router state intact (active route detection, etc.)
   */
  navigateTo(menu: Menu): Promise<boolean> {
    if (!menu?.pathname) {
      console.warn('Empty pathname', menu);
      return Promise.resolve(false);
    }
    return this.router.navigate([menu.pathname]);
  }

  /**
   * Handles a click event on a menu link.
   * - If Ctrl/Cmd/Middle-click → let the browser open a new tab naturally (do nothing)
   * - Otherwise → use Angular router for SPA navigation and prevent full reload
   */
  handleMenuClick(event: MouseEvent, menu: Menu, onNavigated?: () => void): void {
    const isNewTabIntent =
      event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1;

    if (isNewTabIntent) {
      // Let the browser handle it via the href on the <a> tag
      return;
    }

    // Prevent full page reload; use Angular router instead
    event.preventDefault();

    this.navigateTo(menu).then((success) => {
      if (success && onNavigated) {
        onNavigated();
      }
    }).catch((err) => console.error('Navigation error:', err));
  }
}
