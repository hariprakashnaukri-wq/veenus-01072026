import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class MRNApprovalReportservice {

  constructor(private http: HttpClient) { }

  getProjects(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllProjectMas`;
    return this.http.get<any>(apiUrl);
  }

  getProjectsList(): Observable<any> {
    // const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation?userId=1&userType=A`;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<any>(apiUrl);
  }

  getSitesByProject(projectId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialSubHeads(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialSubMas`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialHeadName() {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialByHead(headID: string) {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialByHead?headId=${headID}`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialSubHeadName(id: number) {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubByHead?HeadId=${id}`;
    return this.http.get<any>(apiUrl);
  }

  getAllMaterials(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialMas`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialsBySubHead(subHeadId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${subHeadId}`;
    return this.http.get<any>(apiUrl);
  }

  getProjectNames(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjects`;
    return this.http.get<any>(url);
  }

  getMaterialNames(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterials`;
    console.log(url);
    return this.http.get<any>(url);
  }

  getApprovalTypes(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/ApprovalType`;
    return this.http.get<any>(apiUrl);
  }

  getMRNApprovalReportData(mrnData: any): Observable<any> {

    let params = new HttpParams()
      .set('ReportType', mrnData.reportType || 'P')
      .set('FromDate', mrnData.fromDate || '')
      .set('ToDate', mrnData.toDate || '')
      .set('groupBy', mrnData.groupBy || '');

    if (mrnData.projectId) params = params.set('ProjectId', String(mrnData.projectId));
    if (mrnData.siteId) params = params.set('SiteId', String(mrnData.siteId));
    if (mrnData.materialId) params = params.set('MaterialId', String(mrnData.materialId));
    if (mrnData.materialHeadId) params = params.set('materialHeadId', String(mrnData.materialHeadId));
    if (mrnData.materialSubId) params = params.set('materialSubId', String(mrnData.materialSubId));
    if (mrnData.approvalType) params = params.set('ApprovalType', String(mrnData.approvalType));

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/MRNReport/MRNApprovalReport`,
      { params }
    );

  }


}
