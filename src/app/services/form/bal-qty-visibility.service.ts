// src/app/services/api/common/bal-qty-visibility.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, shareReplay, catchError, map } from 'rxjs';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class BalQtyVisibilityService {

  private visibility$: Observable<boolean> | null = null;

  constructor(private http: HttpClient) { }

  getShowBalQty(): Observable<boolean> {
    if (!this.visibility$) {
      this.visibility$ = this.http
        .get<any>(`${environment.apiBaseUrl}/api/Admin/Getmaterialcheckingbalqty`)
        .pipe(
          map(response => {
            if (response?.success && Array.isArray(response.result) && response.result.length > 0) {
              const config = response.result[0];
              return !!(config.projectWise || config.siteIWise || config.materialWise || config.materialHeadWise);
            }
            return false;
          }),
          catchError(() => of(false)),
          shareReplay(1)
        );
    }
    return this.visibility$;
  }

  invalidateCache(): void {
    this.visibility$ = null;
  }
}
