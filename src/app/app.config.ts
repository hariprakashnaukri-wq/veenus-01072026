import { provideAnimations } from '@angular/platform-browser/animations';
import {
  APP_INITIALIZER,
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { APP_BASE_HREF } from '@angular/common';
import { provideCacheableAnimationLoader, provideLottieOptions } from 'ngx-lottie';
import player from 'lottie-web';
import { routes } from './app.routes';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ssrBlockInterceptor } from './ssr-block-interceptor';
import { menuIdInterceptor } from '../interceptor/menu-interceptor';
import { authInterceptor } from '../interceptor/auth-interceptor';
import { NotificationService } from './services/api/common/notification-services';
import { catchError, firstValueFrom, of } from 'rxjs';
import { MaintenanceService } from './services/api/maintenance/maintenance.service';

const config = (window as any).__APP_CONFIG__ ?? {};

// console.log('[APP_CONFIG] Loaded window config:', config);

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: APP_BASE_HREF,
      useValue: (() => {
        const env = config.isProduction ? config.production : config.local;
        const baseHref = env?.baseHref ?? '/';
        // console.log('[APP_CONFIG] APP_BASE_HREF set to:', baseHref);
        return baseHref;
      })()
    },

    {
      provide: APP_INITIALIZER,
      useFactory: (ms: MaintenanceService) => () => ms.start(),
      deps: [MaintenanceService],
      multi: true,
    },


    provideHttpClient(
      withFetch(),
      withInterceptors([
        (req, next) => {
          // console.log('[HTTP] Request:', req.url);
          return next(req);
        },
        ssrBlockInterceptor,
        menuIdInterceptor,
        authInterceptor
      ])
    ),

    {
      provide: APP_INITIALIZER,
      useFactory: (ns: NotificationService) => () => {
        // console.log('[APP_INIT] Starting NotificationService call...');

        const isMobileSession = new URLSearchParams(window.location.search).has('access_token');
        if (isMobileSession) {
          // console.log('[APP_INIT] Mobile session detected — skipping notification fetch.');
          return Promise.resolve();
        }

        return firstValueFrom(
          ns.getNotificationData().pipe(
            catchError((err) => {
              console.error('[APP_INIT] Notification API failed:', err);
              return of(null);
            })
          )
        ).then((res) => {
          // console.log('[APP_INIT] Notification API response:', res);
        });
      },
      deps: [NotificationService],
      multi: true,
    },

    provideBrowserGlobalErrorListeners(),

    provideLottieOptions({
      player: () => {
        // console.log('[LOTTIE] Player initialized');
        return player;
      }
    }),

    provideCacheableAnimationLoader(),

    provideZonelessChangeDetection(),

    provideRouter(routes),

    provideAnimations(),
  ],
};
