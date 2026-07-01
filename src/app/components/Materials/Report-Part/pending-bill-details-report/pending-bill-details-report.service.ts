import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PendingBillDetailsReportService {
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

  getAllSuppliers(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SupplierMas/GetAllSupplierMas`,
    );
  }

  getMaterialHeads(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`,
    );
  }

  getMaterialSubByHead(headId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubByHead?HeadId=${headId}`,
    );
  }

  getMaterialsBySubItem(materialSubId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${materialSubId}`,
    );
  }

  getPendingBillDetailsReport(
    reportType: string,
    fromDate?: string,
    toDate?: string,
    projectId?: number,
    siteId?: number,
    supplierId?: number,
    materialHeadId?: number,
    materialSubId?: number,
    materialId?: number,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('projectId', String(projectId));
    if (supplierId) params = params.set('supplierId', String(supplierId));
    if (siteId) params = params.set('siteId', String(siteId));
    if (materialId) params = params.set('materialId', String(materialId));
    if (materialHeadId) params = params.set('materialHeadId', String(materialHeadId));
    if (materialSubId) params = params.set('materialsubId', String(materialSubId));
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/POReport/GetPendingBillDetails`,
      { params },
    );
  }
}
