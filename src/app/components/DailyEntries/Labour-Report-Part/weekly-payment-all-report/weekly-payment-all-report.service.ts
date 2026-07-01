import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class WeeklyPaymentAllReportService {
  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getSubcontractors(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`,
    );
  }

  getWeeklyPaymentAllReport(
    fromDate?: string,
    toDate?: string,
    projectId?: number,
    subcontractId?: number,
    type?: number,
  ): Observable<any> {
    let params = new HttpParams();
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    if (projectId) params = params.set('ProjectId', String(projectId));
    if (subcontractId) params = params.set('subcontractId', String(subcontractId));
    if (type) params = params.set('Type', String(type));

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/DLRRepots/WeeklyPaymentAllReport`,
      { params },
    );
  }
}
