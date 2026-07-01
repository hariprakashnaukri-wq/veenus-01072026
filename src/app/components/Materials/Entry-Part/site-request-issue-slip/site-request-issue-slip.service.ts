import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AutoNumberResponse,
  ProjectApiResponse,
  SiteApiResponse,
  MaterialSubHeadApiResponse,
  MaterialdataApiResponse,
  ScaleNameResponse,
} from './site-request-issue-slip.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SiteRequestIssueSlipService {
  constructor(private http: HttpClient) {}

  generateNextRequestNo(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=ReqOrdNo&tableName=MaterialReqOrdMas&formName=SiteRequest`;
    return this.http.get<AutoNumberResponse>(apiUrl);
  }

  getProjects(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectApiResponse>(apiUrl);
  }

  getSitesByProject(projectId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<SiteApiResponse>(apiUrl);
  }

  getMaterialSubHeads(): Observable<MaterialSubHeadApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialSubMas`;
    return this.http.get<MaterialSubHeadApiResponse>(apiUrl);
  }

  getMaterialsBySubHead(subHeadId: number): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${subHeadId}`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  getMaterialsByRequestType(isAsset: boolean): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetMRNRequestType?asset=${isAsset}`;
    return this.http.get<any>(apiUrl);
  }

  getMaterials(assets: boolean, projectId: number, siteId: number, subId: number = 0): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetMRNMatByReqTypeProNdSite?asset=${assets}&projectId=${projectId}&siteId=${siteId}&SubId=${subId}`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  getScaleName(materialId: number): Observable<ScaleNameResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
    return this.http.get<ScaleNameResponse>(apiUrl);
  }

  // ─── Site Request Issue Slip CRUD ────────────────────────────────────────

  createRequest(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/AddPreIndentDetails`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateRequest(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/UpdatePreIndent?id=${id}`;
    return this.http.put(apiUrl, payload, { responseType: 'json' });
  }

  getRequestById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/GetPreIndentByID?id=${id}`,
    );
  }

  getAllRequests(fromDate: string, toDate: string, projectId?: number | null): Observable<any> {
    const params: string[] = [`fromDate=${fromDate}`, `toDate=${toDate}`];
    if (projectId) params.push(`projectId=${projectId}`);
    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/GetAllPreIndent?${params.join('&')}`;
    return this.http.get<any>(apiUrl);
  }

  deleteRequest(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/SiteRequest/DeletePreIndent?id=${id}`;
    return this.http.delete<any>(apiUrl);
  }
}
