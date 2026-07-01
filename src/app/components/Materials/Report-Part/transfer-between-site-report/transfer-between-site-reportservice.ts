import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TransferBetweenSiteReportservice {
  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getFromSitesByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`,
    );
  }

  getToSitesByFromSite(projectId: number, fromSiteId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetToSitesByFrSiteDd?projectId=${projectId}&fromSiteId=${fromSiteId}`,
    );
  }

  getMaterialsByProjectAndSite(projectId: number, siteId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/MaterialExpenseMas/materialExpStckQty?projectId=${projectId}&siteId=${siteId}`,
    );
  }

  getTransferBetweenSiteReport(
    projectId?: number,
    fromSiteId?: number,
    toSiteId?: number,
    materialId?: number,
    fromDate?: string,
    toDate?: string,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams().set('ReportType', (reportType || 'P').toUpperCase());
    if (projectId) params = params.set('projectId', String(projectId));
    if (fromSiteId) params = params.set('fromSiteId', String(fromSiteId));
    if (toSiteId) params = params.set('toSiteId', String(toSiteId));
    if (materialId) params = params.set('materialId', String(materialId));
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/TransferBetweenProjectReport/GetTransferBetweenSiteReport`,
      { params },
    );
  }
}
