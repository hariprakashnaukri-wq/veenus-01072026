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
} from './material-request.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class MaterialRequestService {
  constructor(private http: HttpClient) { }

  generateNextRequestNo(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=ReqOrdNo&tableName=MaterialReqOrdMas&formName=MaterialReqOrdMas`;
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

  getStoreTransferSites(projectId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetSiteDRP?projectId=${projectId}`;
    return this.http.get<any>(apiUrl).pipe(
      (source) => new Observable<SiteApiResponse>((observer) => {
        source.subscribe({
          next: (res) => observer.next({
            success: res.success,
            result: (res.result || []).map((s: any) => ({
              id: s.SiteId || s.SiteID || s.siteId || s.siteID || s.id || 0,
              siteName: (s.SiteName || s.siteName || '').trim(),
              projectId,
            })),
          }),
          error: (e) => observer.error(e),
          complete: () => observer.complete(),
        });
      })
    );
  }

  getMaterialSubHeads(): Observable<MaterialSubHeadApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialSubMas`;
    return this.http.get<MaterialSubHeadApiResponse>(apiUrl);
  }

  getMaterialsBySubHead(subHeadId: number): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${subHeadId}`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }


  getAllMaterials(): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialMas`;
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

  createMaterialRequest(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/AddReqOrdMas`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateMaterialRequest(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/UpdateReqOrdMas/${id}`;
    return this.http.put(apiUrl, payload, { responseType: 'json' });
  }

  getMaterialRequestById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetReqOrdMasById/${id}`,
    );
  }

  getMakeIndentCheck(projectID: number, materialId: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/StoreTransferPending/MakeIndentCheck?projectID=${projectID}&materialId=${materialId}`
    );
  }


  getAllMaterialForModal(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterial`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialBySearch(searchText: string): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl
      }/api/GenericMaster/GetMaterialBySearch?materialName=${encodeURIComponent(searchText)}`;
    return this.http.get<any>(apiUrl);
  }

  getLevel3ItemsForMRN(projectId: number, siteId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetLevel3itemforMRN?projectId=${projectId}&SiteId=${siteId}`;
    return this.http.get<any>(apiUrl);
  }

  getLevel3ItemsByIds(ids: string): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetLevel3ItemIds?ids=${encodeURIComponent(ids)}`;
    return this.http.get<any>(apiUrl);
  }
}
