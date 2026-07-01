// import { Injectable } from '@angular/core';
// import { catchError, map, Observable, of, take, tap, delay } from 'rxjs';
// import { environment } from '../../../../environment/environment';
// import { Router } from '@angular/router';
// import { HttpClient } from '@angular/common/http';
// import { AppConfigService } from '../../../app-config.service';

// export interface LoginResponse {
//   success: boolean;
//   message: string;
//   access_token: string;
//   refresh_token: string;
//   token_type: string;
//   expires_in: number;
//   userIdleTime: number;
//   employeeID: number;
// }

// // Mobile session keys
// const MOBILE_TOKEN_KEY = 'mobile_access_token';
// const MOBILE_SESSION_KEY = 'mobile_report_session';

// @Injectable({
//   providedIn: 'root'
// })
// export class AuthService {

//   private loginUrl = `${environment.apiBaseUrl}/api/Login/LoginUser`;
//   private logoutUrl = `${environment.apiBaseUrl}/api/Login/logout`;
//   private authCheckUrl = `${environment.apiBaseUrl}/api/Admin/is-authenticated`;

//   private _logoutInProgress = false;
//   private idleTimeoutId: any = null;
//   private idleDurationSeconds: number = 0;

//   private readonly ACTIVITY_EVENTS = [
//     'mousemove', 'mousedown', 'keydown', 'wheel', 'scroll', 'touchstart', 'touchmove'
//   ];

//   constructor(
//     private http: HttpClient,
//     private router: Router,
//     private appConfig: AppConfigService
//   ) { }

//   private getAppPrefix(): string {
//     const companyName = this.appConfig.companyName;
//     if (companyName && companyName !== 'App') {
//       return companyName.replace(/\s+/g, '_');
//     }

//     const segments = window.location.pathname.split('/').filter(Boolean);
//     const firstSegment = segments[0] ?? '';
//     return firstSegment || 'app';
//   }

//   private scopedKey(name: string): string {
//     return `${this.getAppPrefix()}_${name}`;
//   }

//   private get ACCESS_TOKEN_KEY(): string { return this.scopedKey('access_token'); }
//   private get REFRESH_TOKEN_KEY(): string { return this.scopedKey('refresh_token'); }
//   private get EMPLOYEE_ID_KEY(): string { return this.scopedKey('employee_id'); }

//   // ====================== LOGIN ======================

//   login(payload: { username: string; password: string }): Observable<LoginResponse> {
//     return this.http.post<LoginResponse>(this.loginUrl, payload).pipe(
//       map(res => {
//         if (res?.success && res.access_token) {
//           this.clearMobileSessionOnNormalLogin();
//           this.saveTokens(res);
//           this.idleDurationSeconds = res.userIdleTime || 1800; // fallback 30 mins
//           this.startInactivityMonitoring();

//           return { ...res, tokensSaved: true };
//         }
//         return res;
//       }),
//       // Small delay to ensure localStorage is updated before navigation
//       delay(50)
//     );
//   }

//   // ====================== TOKEN MANAGEMENT ======================

//   private saveTokens(res: LoginResponse): void {
//     localStorage.setItem(this.ACCESS_TOKEN_KEY, res.access_token);
//     localStorage.setItem(this.REFRESH_TOKEN_KEY, res.refresh_token);

//     if (res.employeeID) {
//       localStorage.setItem(this.EMPLOYEE_ID_KEY, String(res.employeeID));
//     }
//   }

//   getAccessToken(): string | null {
//     if (this.isMobileReportSession()) {
//       return sessionStorage.getItem(MOBILE_TOKEN_KEY);
//     }
//     return localStorage.getItem(this.ACCESS_TOKEN_KEY);
//   }

//   isNormalAuthenticatedUser(): boolean {
//     return !this.isMobileReportSession() && !!this.getAccessToken();
//   }

//   // ====================== USER INFO ======================

//   getEmployeeName(): string {
//     try {
//       const token = this.getAccessToken();
//       if (!token) return '';
//       return this.decodeToken(token)['EmployeeName']?.trim() ?? '';
//     } catch {
//       return '';
//     }
//   }

//   getUserId(): number {
//     try {
//       const token = this.getAccessToken();
//       if (!token) return 0;
//       return Number(this.decodeToken(token)['UserId']) || 0;
//     } catch {
//       return 0;
//     }
//   }

//   getEmployeeId(): number {
//     try {
//       const token = this.getAccessToken();
//       if (!token) return 0;
//       return Number(this.decodeToken(token)['EmployeeID']) || 0;
//     } catch {
//       return 0;
//     }
//   }

//   getEmployeeIdFromStorage(): number {
//     return Number(localStorage.getItem(this.EMPLOYEE_ID_KEY)) || 0;
//   }

//   private decodeToken(token: string): any {
//     try {
//       const payload = token.split('.')[1];
//       return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
//     } catch {
//       return {};
//     }
//   }

//   // ====================== MOBILE SESSION ======================

//   clearMobileSessionOnNormalLogin(): void {
//     if (this.isMobileReportSession()) {
//       this.clearMobileSession();
//     }
//   }

//   storeTokenFromQueryParam(token: string): void {
//     sessionStorage.setItem(MOBILE_TOKEN_KEY, token);
//     this._logoutInProgress = false;
//   }

//   isMobileReportSession(): boolean {
//     return sessionStorage.getItem(MOBILE_SESSION_KEY) === 'true';
//   }

//   markMobileReportSession(): void {
//     sessionStorage.setItem(MOBILE_SESSION_KEY, 'true');
//   }

//   clearMobileSession(): void {
//     sessionStorage.removeItem(MOBILE_TOKEN_KEY);
//     sessionStorage.removeItem(MOBILE_SESSION_KEY);
//   }

//   // ====================== INACTIVITY MONITORING ======================

//   private startInactivityMonitoring(): void {
//     this.stopInactivityMonitoring();
//     if (this.idleDurationSeconds <= 0) return;

//     this.resetIdleTimer();
//     this.ACTIVITY_EVENTS.forEach(event => {
//       window.addEventListener(event, this.onUserActivity, { passive: true });
//     });
//   }

//   private stopInactivityMonitoring(): void {
//     if (this.idleTimeoutId) {
//       clearTimeout(this.idleTimeoutId);
//       this.idleTimeoutId = null;
//     }
//     this.ACTIVITY_EVENTS.forEach(event => {
//       window.removeEventListener(event, this.onUserActivity);
//     });
//   }

//   private readonly onUserActivity = () => this.resetIdleTimer();

//   private resetIdleTimer(): void {
//     if (this.idleTimeoutId) clearTimeout(this.idleTimeoutId);

//     if (this.idleDurationSeconds > 0) {
//       this.idleTimeoutId = setTimeout(() => {
//         this.autoLogout('inactivity');
//       }, this.idleDurationSeconds * 1000);
//     }
//   }

//   // ====================== LOGOUT ======================

//   private autoLogout(reason: 'inactivity' | 'manual' | 'unauthorized'): void {
//     if (this._logoutInProgress) return;
//     this._logoutInProgress = true;

//     this.stopInactivityMonitoring();
//     this.clearTokens();

//     this.http.post(this.logoutUrl, {}, { responseType: 'text' as 'json' })
//       .pipe(
//         catchError(() => of(null)),
//         take(1)
//       )
//       .subscribe(() => {
//         this.router.navigate(['/login'], {
//           queryParams: { reason },
//           replaceUrl: true
//         });
//       });
//   }

//   logout(): void {
//     this.autoLogout('manual');
//   }

//   private clearTokens(): void {
//     localStorage.removeItem(this.ACCESS_TOKEN_KEY);
//     localStorage.removeItem(this.REFRESH_TOKEN_KEY);
//     localStorage.removeItem(this.EMPLOYEE_ID_KEY);

//     if (this.isMobileReportSession()) {
//       this.clearMobileSession();
//     }

//     this.idleDurationSeconds = 0;
//     this.stopInactivityMonitoring();
//   }

//   // ====================== AUTH CHECK ======================

//   isAuthenticated(): Observable<boolean> {
//     if (this._logoutInProgress) return of(false);

//     if (this.isMobileReportSession()) {
//       return of(!!sessionStorage.getItem(MOBILE_TOKEN_KEY));
//     }

//     const token = this.getAccessToken();
//     if (!token) return of(false);

//     return this.http.get<any>(this.authCheckUrl, {
//       headers: {
//         Authorization: `Bearer ${token}`
//       }
//     }).pipe(
//       map(res => !!res?.userId && !!res?.userName?.trim()),
//       catchError(() => {
//         // Small delay before auto logout to prevent race condition after login
//         setTimeout(() => {
//           if (!this._logoutInProgress) this.autoLogout('unauthorized');
//         }, 600);
//         return of(false);
//       })
//     );
//   }
// }

import { Injectable } from '@angular/core';
import { catchError, map, Observable, of, take } from 'rxjs';
import { environment } from '../../../../environment/environment';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../../../app-config.service';

export interface LoginResponse {
  success: boolean;
  message: string;
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  userIdleTime: number;
  employeeID: number;
}

export interface AuthCheckResponse {
  authenticated?: boolean;
  message?: string;
  userId?: string;
  userName?: string;
  employeeName?: string;
  sessionExpiry?: number; // in minutes
}

// Mobile session keys (not scoped — mobile is always per tab/session)
const MOBILE_TOKEN_KEY = 'mobile_access_token';
const MOBILE_SESSION_KEY = 'mobile_report_session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private loginUrl = `${environment.apiBaseUrl}/api/Login/LoginUser`;
  private logoutUrl = `${environment.apiBaseUrl}/api/Login/logout`;
  private authCheckUrl = `${environment.apiBaseUrl}/api/Admin/is-authenticated`;
private cachedAppPrefix: string | null = null;
  private _logoutInProgress = false;
  private idleTimeoutId: any = null;

  private idleDurationSeconds: number = 0;

  private readonly ACTIVITY_EVENTS = [
    'mousemove', 'mousedown', 'keydown', 'wheel', 'scroll', 'touchstart', 'touchmove'
  ];

  constructor(
    private http: HttpClient,
    private router: Router,
    private appConfig: AppConfigService
  ) { }

  // ====================== SCOPED KEY PREFIX ======================

private getAppPrefix(): string {
  if (this.cachedAppPrefix) return this.cachedAppPrefix;

  let prefix: string | null = null;

  const baseEl = document.querySelector('base');
  if (baseEl) {
    const href = baseEl.getAttribute('href') ?? '/';
    const segment = href.replace(/\//g, '').trim();
    if (segment) prefix = segment;
  }

  if (!prefix) {
    const companyName = this.appConfig.companyName;
    if (companyName && companyName !== 'App') {
      prefix = companyName.replace(/\s+/g, '_');
    }
  }

  if (!prefix) {
    const segments = window.location.pathname.split('/').filter(Boolean);
    prefix = segments[0] ?? 'app';
  }

  this.cachedAppPrefix = prefix;
  return prefix;
}

  private scopedKey(name: string): string {
    return `${this.getAppPrefix()}_${name}`;
  }

  private get ACCESS_TOKEN_KEY(): string { return this.scopedKey('access_token'); }
  private get REFRESH_TOKEN_KEY(): string { return this.scopedKey('refresh_token'); }
  private get EMPLOYEE_ID_KEY(): string { return this.scopedKey('employee_id'); }

  // ====================== LOGIN ======================

  login(payload: { username: string; password: string }): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(this.loginUrl, payload).pipe(
      map(res => {
        if (res?.success && res.access_token) {
          this.clearMobileSessionOnNormalLogin();
          this.saveTokens(res);
          this.idleDurationSeconds = (res.userIdleTime || 1800);
          this.startInactivityMonitoring();
        }
        return res;
      }),
    );
  }

  // ====================== TOKEN MANAGEMENT ======================

  private saveTokens(res: LoginResponse): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, res.access_token);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, res.refresh_token);
    if (res.employeeID) {
      localStorage.setItem(this.EMPLOYEE_ID_KEY, String(res.employeeID));
    }
  }

  getAccessToken(): string | null {
    if (this.isMobileReportSession()) {
      return sessionStorage.getItem(MOBILE_TOKEN_KEY);
    }
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  isNormalAuthenticatedUser(): boolean {
    return !this.isMobileReportSession() && !!this.getAccessToken();
  }

  // ====================== USER INFO ======================

  getEmployeeName(): string {
    try {
      const token = this.getAccessToken();
      if (!token) return '';
      return this.decodeToken(token)['EmployeeName']?.trim() ?? '';
    } catch { return ''; }
  }

  getUserId(): number {
    try {
      const token = this.getAccessToken();
      if (!token) return 0;
      return Number(this.decodeToken(token)['UserId']) || 0;
    } catch { return 0; }
  }

  getEmployeeId(): number {
    try {
      const token = this.getAccessToken();
      if (!token) return 0;
      return Number(this.decodeToken(token)['EmployeeID']) || 0;
    } catch { return 0; }
  }

  getEmployeeIdFromStorage(): number {
    return Number(localStorage.getItem(this.EMPLOYEE_ID_KEY)) || 0;
  }

  private decodeToken(token: string): any {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    } catch { return {}; }
  }

  // ====================== MOBILE SESSION ======================

  clearMobileSessionOnNormalLogin(): void {
    if (this.isMobileReportSession()) {
      this.clearMobileSession();
    }
  }

  storeTokenFromQueryParam(token: string): void {
    sessionStorage.setItem(MOBILE_TOKEN_KEY, token);
    this._logoutInProgress = false;
  }

  isMobileReportSession(): boolean {
    return sessionStorage.getItem(MOBILE_SESSION_KEY) === 'true';
  }

  markMobileReportSession(): void {
    sessionStorage.setItem(MOBILE_SESSION_KEY, 'true');
  }

  clearMobileSession(): void {
    sessionStorage.removeItem(MOBILE_TOKEN_KEY);
    sessionStorage.removeItem(MOBILE_SESSION_KEY);
  }

  // ====================== INACTIVITY MONITORING ======================

  private startInactivityMonitoring(): void {
    this.stopInactivityMonitoring();
    if (this.idleDurationSeconds <= 0) return;

    this.resetIdleTimer();
    this.ACTIVITY_EVENTS.forEach(event => {
      window.addEventListener(event, this.onUserActivity, { passive: true });
    });
  }

  private stopInactivityMonitoring(): void {
    if (this.idleTimeoutId) {
      clearTimeout(this.idleTimeoutId);
      this.idleTimeoutId = null;
    }
    this.ACTIVITY_EVENTS.forEach(event => {
      window.removeEventListener(event, this.onUserActivity);
    });
  }

  private readonly onUserActivity = () => this.resetIdleTimer();

  private resetIdleTimer(): void {
    if (this.idleTimeoutId) clearTimeout(this.idleTimeoutId);
    if (this.idleDurationSeconds > 0) {
      this.idleTimeoutId = setTimeout(() => {
        this.autoLogout('inactivity');
      }, this.idleDurationSeconds * 1000);
    }
  }

  // ====================== AUTH CHECK ======================

  isAuthenticated(): Observable<boolean> {
    if (this._logoutInProgress) return of(false);


    if (this.isMobileReportSession()) {
      return of(!!sessionStorage.getItem(MOBILE_TOKEN_KEY));
    }

    const token = this.getAccessToken();
    if (!token) return of(false);

    return this.http.get<AuthCheckResponse>(this.authCheckUrl, {
      headers: { Authorization: `Bearer ${token}` }
    }).pipe(
      map((res: AuthCheckResponse) => {

        if (res?.authenticated === false) {
          this.scheduleAutoLogout('unauthorized');
          return false;
        }

        if (res?.sessionExpiry && res.sessionExpiry > 0) {
          this.idleDurationSeconds = res.sessionExpiry * 60;
          this.startInactivityMonitoring();
        }

        const isValid = !!res?.userId && !!res?.userName?.trim();
        if (!isValid) {
          this.scheduleAutoLogout('unauthorized');
        }
        return isValid;
      }),
      catchError(() => {
        this.scheduleAutoLogout('unauthorized');
        return of(false);
      })
    );
  }


  private scheduleAutoLogout(reason: 'inactivity' | 'manual' | 'unauthorized'): void {
    setTimeout(() => {
      if (!this._logoutInProgress) this.autoLogout(reason);
    }, 600);
  }

  // ====================== LOGOUT ======================

  private autoLogout(reason: 'inactivity' | 'manual' | 'unauthorized'): void {
    if (this._logoutInProgress) return;
    this._logoutInProgress = true;

    this.stopInactivityMonitoring();
    this.clearAllStorage();

    this.http.post(this.logoutUrl, {}, { responseType: 'text' as 'json' })
      .pipe(
        catchError(() => of(null)),
        take(1)
      )
      .subscribe(() => {
        this.router.navigate(['/login'], {
          queryParams: { reason },
          replaceUrl: true
        }).then(() => {
          this._logoutInProgress = false;
        });
      });
  }

  logout(): void {
    this.autoLogout('manual');
  }

  /**
   * Clears ALL scoped keys for this client from localStorage plus any mobile session.
   * Does NOT touch other clients' keys.
   */
  private clearAllStorage(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.EMPLOYEE_ID_KEY);

    this.clearMobileSession(); // safe to call even if not a mobile session

    this.idleDurationSeconds = 0;
  }
}
