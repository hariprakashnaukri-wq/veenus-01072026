import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/api/auth/auth.service';
import { catchError, map, of } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.getAccessToken()) {
    router.navigate(['/login'], { replaceUrl: true });
    return false;
  }

  return authService.isAuthenticated().pipe(
    map(isValid => {
      return isValid;
    }),
    catchError(() => {
      router.navigate(['/login'], { queryParams: { reason: 'unauthorized' } });
      return of(false);
    })
  );
};
