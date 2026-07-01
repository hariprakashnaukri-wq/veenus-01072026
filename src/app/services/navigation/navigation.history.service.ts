import { Injectable, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class NavigationHistoryService implements OnDestroy {
  private history: string[] = [];
  private isNavigatingBack = false; // 🔑 Guards against back-nav polluting history
  private subscription: Subscription;

  constructor(private router: Router) {
    this.subscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        // Skip recording history entries triggered by goBack() itself
        if (this.isNavigatingBack) {
          this.isNavigatingBack = false;
          return;
        }

        const url = event.urlAfterRedirects;

        // Deduplicate: only push if genuinely different from current
        if (this.history[this.history.length - 1] !== url) {
          this.history.push(url);
        }
      });
  }

  goBack(fallbackUrl: string = '/'): void {
    // Remove current page from history
    this.history.pop();

    const previousUrl = this.history[this.history.length - 1];

    // Set flag BEFORE navigating so the subscription skips this event
    this.isNavigatingBack = true;

    if (previousUrl) {
      this.router.navigateByUrl(previousUrl);
    } else {
      this.router.navigate([fallbackUrl]);
    }
  }

  getPreviousUrl(): string | null {
    // history[-1] is current, history[-2] is previous
    if (this.history.length < 2) return null;
    return this.history[this.history.length - 2];
  }

  getCurrentUrl(): string | null {
    return this.history[this.history.length - 1] ?? null;
  }

  getHistory(): string[] {
    return [...this.history];
  }

  clearHistory(): void {
    this.history = [];
  }

  // Prevent memory leak — unsubscribe when service is destroyed
  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
