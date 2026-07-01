// maintenance.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { MaintenanceService, MaintenanceStatus } from '../services/api/maintenance/maintenance.service';

const MAINTENANCE_STATES: MaintenanceStatus[] = ['FREEZE', 'UNDER_MAINTENANCE'];

export const maintenanceGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  const maintenance = inject(MaintenanceService);
  const router      = inject(Router);
  const status      = maintenance.status();

  console.log(`[MaintenanceGuard] ▶ URL: "${state.url}" | Status: "${status}"`);

  if (state.url.startsWith('/maintenance')) {
    console.log('[MaintenanceGuard] ✅ Already on /maintenance — passing through');
    return true;
  }

  if (MAINTENANCE_STATES.includes(status)) {
    console.warn(`[MaintenanceGuard] 🔧 Status is "${status}" — redirecting to /maintenance`);
    return router.createUrlTree(['/maintenance']);
  }

  console.log(`[MaintenanceGuard] ✅ Status is "${status}" — allowing navigation to "${state.url}"`);
  return true;
};
