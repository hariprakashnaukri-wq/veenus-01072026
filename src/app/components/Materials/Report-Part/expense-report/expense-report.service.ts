import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ExpenseReportService {
  constructor(private http: HttpClient) { }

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

  getSubContractorByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`,
    );
  }

  getMaterialHeadItems(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`,
    );
  }

  getMaterialSubByHead(headId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubByHead?HeadId=${headId}`,
    );
  }

  getMaterialSubItemWiseMaterial(materialSubId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${materialSubId}`,
    );
  }

  getExpenseReport(
    projectId?: number,
    siteId?: number,
    materialId?: number,
    fromDate?: string,
    toDate?: string,
    materialHeadId?: number,
    materialSubId?: number,
    uType?: string,
    subId?: number,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectID', String(projectId));
    if (siteId) params = params.set('SiteID', String(siteId));
    if (materialId) params = params.set('MaterialID', String(materialId));
    if (fromDate) params = params.set('FromeDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);
    if (materialHeadId) params = params.set('MaterialHeadID', String(materialHeadId));
    if (materialSubId) params = params.set('MaterialSubID', String(materialSubId));
    if (uType) params = params.set('UType', uType);
    if (subId) params = params.set('SubID', String(subId));
    if (reportType) params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/MRNReport/GetMaterialExpensesReport`,
      { params },
    );
  }
}
