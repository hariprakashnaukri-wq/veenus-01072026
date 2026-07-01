// src/app/components/Accounts/Voucher/material-qty-fixing-comparison/material-qty-fixing-comparison.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MaterialQtyFixingComparisonService {
  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getMaterialQtyFixComparison(
    projectId?: number,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectId', projectId.toString());

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/QtyRateFixReport/GetMaterialQtyFixComparison`,
      { params }
    );
  }
}