import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class InwardReportService {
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

  getAllSuppliers(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SupplierMas/GetAllSupplierMas`,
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

  getInwardReport(
    projectId?: number,
    siteId?: number,
    supplierId?: number,
    materialId?: number,
    fromDate?: string,
    toDate?: string,
    materialHeadId?: number,
    materialSubId?: number,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectID', String(projectId));
    if (siteId) params = params.set('SiteID', String(siteId));
    if (supplierId) params = params.set('SupplierID', String(supplierId));
    if (materialId) params = params.set('MaterialID', String(materialId));
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);
    if (materialHeadId) params = params.set('MaterialHeadId', String(materialHeadId));
    if (materialSubId) params = params.set('MaterilaSubId', String(materialSubId));

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/InwardReport/GetAllInwardReport`,
      { params },
    );
  }
}
