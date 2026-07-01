import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PendingTransferAcknowledgementReportService {
  constructor(private http: HttpClient) {}

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getToProjects(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/ToProDiff?projectId=${projectId}`,
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`,
    );
  }

  getMaterials(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterials`,
    );
  }

  getPendingTransferAckReport(
    fromProjectId?: number,
    toProjectId?: number,
    siteId?: number,
    materialId?: number,
    fromDate?: string,
    toDate?: string,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (fromProjectId) params = params.set('FromProjectId', String(fromProjectId));
    if (toProjectId)   params = params.set('ToProjectId',   String(toProjectId));
    if (siteId)        params = params.set('siteId',        String(siteId));
    if (materialId)    params = params.set('MaterialId',    String(materialId));
    if (fromDate)      params = params.set('FromDate',      fromDate);
    if (toDate)        params = params.set('ToDate',        toDate);
    if (reportType)    params = params.set('ReportType',    reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/TransferBetweenProjectReport/GetTransferACk`,
      { params },
    );
  }
}
