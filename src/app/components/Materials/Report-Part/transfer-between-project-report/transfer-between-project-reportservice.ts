import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TransferBetweenProjectReportservice {

  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation() {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getToProDiff(projectId: number) {
    const params = new HttpParams().set('projectId', projectId.toString());
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/ToProDiff`, { params });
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

  gettransferBwReport(
    FromProject?: number,
    ToProject?: number,
    siteId?: number,
    MaterialId?: number,
    FromDate?: string,
    ToDate?: string,
    MatHeadId?: number,
    MatSubId?: number,
    ReportType?: string
  ): Observable<any> {

    let params = new HttpParams();

    if (FromProject != null) params = params.set('FromProject', String(FromProject));
    if (ToProject != null)   params = params.set('ToProject', String(ToProject));
    if (siteId != null)      params = params.set('siteId', String(siteId));
    if (MaterialId != null)  params = params.set('MaterialId', String(MaterialId));
    if (FromDate)            params = params.set('FromDate', FromDate);
    if (ToDate)              params = params.set('ToDate', ToDate);
    if (MatHeadId != null)   params = params.set('MatHeadId', String(MatHeadId));
    if (MatSubId != null)    params = params.set('MatSubId', String(MatSubId));
    params = params.set('ReportType', (ReportType || 'P').toUpperCase());

    const url = `${environment.apiBaseUrl}/api/TransferBetweenProjectReport/GetTransferBetweenProjectReport`;
    return this.http.get<any>(url, { params });
  }


}
