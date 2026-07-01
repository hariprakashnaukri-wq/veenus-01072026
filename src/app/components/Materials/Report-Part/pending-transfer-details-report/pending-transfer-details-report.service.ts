import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PendingTransferDetailsReportService {
  constructor(private http: HttpClient) {}

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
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

  getPendingTransferReport(
    projectId?: number,
    siteId?: number,
    materialId?: number,
    fromDate?: string,
    toDate?: string,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectId', String(projectId));
    if (siteId) params = params.set('siteId', String(siteId));
    if (materialId) params = params.set('MaterialId', String(materialId));
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);
    if (reportType) params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/TransferBetweenProjectReport/GetTransferpendingReport`,
      { params },
    );
  }
}
