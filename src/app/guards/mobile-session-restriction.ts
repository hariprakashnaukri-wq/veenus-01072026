// mobile-session-restriction.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/api/auth/auth.service';

export const mobileSessionRestrictionGuard: CanActivateFn = (
  _: any,
  state: RouterStateSnapshot
) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isMobileSession = authService.isMobileReportSession();

  if (!isMobileSession) {
    return true;
  }

  const allowedMobilePaths = [
    '/mobile-mrn-report',
    '/mobile-inward-report',
    '/mobile-stock-report',
    '/mobile-nmr-weekly-report',
    '/mobile-pending-quote-list-comparison',
    '/mobile-pending-quote-verification-comparison',
    '/mobile-pending-quote-approval-comparison',
  ];

  const isAllowed = allowedMobilePaths.some(path => state.url.startsWith(path));

  if (isAllowed) {
    return true;
  }

  console.warn(`[MobileRestrictionGuard] ❌ Mobile session user tried to access restricted route: ${state.url}`);

  return router.createUrlTree(['/mobile-inward-report']);
};
