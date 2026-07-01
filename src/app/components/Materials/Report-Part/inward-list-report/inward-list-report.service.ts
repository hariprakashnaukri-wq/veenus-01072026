// src/app/components/Accounts/Voucher/inward-list-report/inward-list-report.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class InwardListReportService {
  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getInwardReportList(
    projectId?: number,
    fromDate?: string,
    toDate?: string
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectID', projectId.toString());
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/InwardReport/GetInwardReportList`,
      { params }
    );
  }
}