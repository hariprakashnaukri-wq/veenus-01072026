import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class WorkOrderReportService {
  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`,
    );
  }

  getSubContractors(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/BOQReports/GetAllActiveSubContractorName`,
    );
  }

  getUsers(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetUser`,
    );
  }

  getWorkOrderReport(
    fromDate: string,
    toDate: string,
    projectId?: number | null,
    siteId?: number | null,
    subContId?: number | null,
    preparedById?: number | null,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    if (projectId) params = params.set('projectId', String(projectId));
    if (siteId) params = params.set('siteId', String(siteId));
    if (subContId) params = params.set('subContId', String(subContId));
    if (preparedById) params = params.set('preparedById', String(preparedById));
    if (reportType) params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/BOQReports/WorkOrderReport`,
      { params },
    );
  }
}
