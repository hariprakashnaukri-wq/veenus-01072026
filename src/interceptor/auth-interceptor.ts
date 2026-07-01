import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse, HttpContextToken } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../app/services/api/auth/auth.service';


export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Skip if explicitly marked to skip auth
  if (req.context.get(SKIP_AUTH)) {
    return next(req);
  }

  const url = req.url.toLowerCase();

  // 2. Skip only actual auth endpoints (be very specific)
  if (
    url.includes('/api/login/') ||
    url.includes('/api/loginuser') ||
    url.includes('/logout') ||
    url.includes('/is-authenticated')
  ) {
    return next(req);
  }

  // 3. Get token (normal + mobile fallback)
  let token = authService.getAccessToken();

  if (!token && !authService.isMobileReportSession()) {
    const queryToken = new URLSearchParams(window.location.search).get('access_token');
    if (queryToken) {
      authService.storeTokenFromQueryParam(queryToken);
      token = queryToken;
    }
  }

  // 4. Clone request with token
  const authenticatedReq = addToken(req, token);

  return next(authenticatedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        if (!authService.isMobileReportSession()) {
          authService.logout();
        }
        return throwError(() => error);
      }
      return throwError(() => error);
    })
  );
};

function addToken(req: HttpRequest<any>, token: string | null): HttpRequest<any> {
  if (!token) {
    return req;
  }
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });
}
