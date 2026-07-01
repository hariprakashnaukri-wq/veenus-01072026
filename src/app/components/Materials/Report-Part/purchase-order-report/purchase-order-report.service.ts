import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PurchaseOrderReportService {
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

  getPurchaseOrderPDFReport(
    projectId?: number,
    siteId?: number,
    supplierId?: number,
    matHeadId?: number,
    matSubId?: number,
    matId?: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectID', String(projectId));
    if (siteId) params = params.set('SiteID', String(siteId));
    if (supplierId) params = params.set('SupplierID', String(supplierId));
    if (matHeadId) params = params.set('MatHeadID', String(matHeadId));
    if (matSubId) params = params.set('MatSubID', String(matSubId));
    if (matId) params = params.set('MatID', String(matId));
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/POReport/GetPurchaseOrderPDFReport`,
      { params },
    );
  }

  getPurchaseOrderExcelReport(
    projectId?: number,
    siteId?: number,
    supplierId?: number,
    matHeadId?: number,
    matSubId?: number,
    matId?: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectID', String(projectId));
    if (siteId) params = params.set('SiteID', String(siteId));
    if (supplierId) params = params.set('SupplierID', String(supplierId));
    if (matHeadId) params = params.set('MatHeadID', String(matHeadId));
    if (matSubId) params = params.set('MatSubID', String(matSubId));
    if (matId) params = params.set('MatID', String(matId));
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/POReport/GetPurchaseOrderTallyTypeAndPDFReport`,
      { params },
    );
  }
}
