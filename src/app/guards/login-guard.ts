// login.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/api/auth/auth.service';

export const loginGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  console.log('[LoginGuard] ▶ Checking if already logged in...');

  return authService.isAuthenticated().pipe(
    map(isAuth => {
      if (isAuth) {
        console.warn('[LoginGuard] ⚠️ Already authenticated — redirecting to /dashboard');
        return router.createUrlTree(['/dashboard']);
      }
      console.log('[LoginGuard] ✅ Not logged in — allowing access to /login');
      return true;
    })
  );
};
