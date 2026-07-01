import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class BoqRevisedReportService {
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

  getMaterialHeads(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`,
    );
  }

  getBoqRevisedReport(
    fromDate?: string,
    toDate?: string,
    projectId?: number,
    siteId?: number,
    headId?: number,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (fromDate)    params = params.set('fromDate', fromDate);
    if (toDate)      params = params.set('toDate', toDate);
    if (projectId)   params = params.set('projectId', String(projectId));
    if (siteId)      params = params.set('siteId', String(siteId));
    if (headId)      params = params.set('headId', String(headId));
    if (reportType)  params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/BOQReports/BoqRevisedReport`,
      { params },
    );
  }
}
