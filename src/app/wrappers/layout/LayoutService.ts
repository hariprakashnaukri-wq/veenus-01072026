// src/app/core/services/layout.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class LayoutService {
  private showDesktopNavbarSubject = new BehaviorSubject<boolean>(true);
  public showDesktopNavbar$: Observable<boolean> = this.showDesktopNavbarSubject.asObservable();

  private showSidenavSubject = new BehaviorSubject<boolean>(true);
  public showSidenav$: Observable<boolean> = this.showSidenavSubject.asObservable();

  showDesktopNavbar(): void {
    this.showDesktopNavbarSubject.next(true);
  }

  hideDesktopNavbar(): void {
    this.showDesktopNavbarSubject.next(false);
  }

  toggleDesktopNavbar(): void {
    this.showDesktopNavbarSubject.next(!this.showDesktopNavbarSubject.value);
  }

  showSidenav(): void {
    this.showSidenavSubject.next(true);
  }

  hideSidenav(): void {
    this.showSidenavSubject.next(false);
  }

  toggleSidenav(): void {
    this.showSidenavSubject.next(!this.showSidenavSubject.value);
  }

  hideBoth(): void {
    this.hideDesktopNavbar();
    this.hideSidenav();
  }

  showBoth(): void {
    this.showDesktopNavbar();
    this.showSidenav();
  }
}
