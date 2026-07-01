// mobile-report.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/api/auth/auth.service';

export const mobileReportGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const tokenFromQuery = route.queryParamMap.get('access_token');
  const isMobileSession = authService.isMobileReportSession();

  console.log('[MobileReportGuard] Checking access for:', state.url);

  // Case 1: Token in URL → Start mobile session
  if (tokenFromQuery) {
    authService.storeTokenFromQueryParam(tokenFromQuery);
    authService.markMobileReportSession();
    console.log('[MobileReportGuard] ✅ New mobile session started with token');
    return true;
  }

  // Case 2: Already in valid mobile session
  if (isMobileSession && authService.getAccessToken()) {
    console.log('[MobileReportGuard] ✅ Existing mobile session — allowing');
    return true;
  }

  // Case 3: Not mobile session → redirect to login
  console.warn('[MobileReportGuard] ❌ Unauthorized access to mobile report');
  return router.createUrlTree(['/login']);
};
