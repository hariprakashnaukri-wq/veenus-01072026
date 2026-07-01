import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PurchaseBillReportService {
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

  getMaterialHeadItems(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`,
    );
  }

  getAllMaterialSubHeads(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialSubMas`,
    );
  }

  getMaterialSubByHead(headId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubByHead?HeadId=${headId}`,
    );
  }

  getAllMaterials(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterials`,
    );
  }

  getMaterialsBySubItem(subId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubWiseMaterial?MaterialSubId=${subId}`,
    );
  }

  getPoBillReportDetails(
    projectId?: number,
    siteId?: number,
    materialHeadId?: number,
    materialSubId?: number,
    materialId?: number,
    billType?: string,
    supplierId?: number,
    fromDate?: string,
    toDate?: string,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('projectId', String(projectId));
    if (siteId) params = params.set('siteId', String(siteId));
    if (materialHeadId) params = params.set('MaterialHeadId', String(materialHeadId));
    if (materialSubId) params = params.set('materialSubId', String(materialSubId));
    if (materialId) params = params.set('MaterialId', String(materialId));
    if (billType) params = params.set('BillType', billType);
    if (supplierId) params = params.set('supplierId', String(supplierId));
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    if (reportType) params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/POReport/GetPoBillReportDetails`,
      { params },
    );
  }
}
