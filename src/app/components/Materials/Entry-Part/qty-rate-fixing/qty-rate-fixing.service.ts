import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ProjectApiResponse,
  SiteApiResponse,
  MaterialdataApiResponse,
  ScaleNameResponse,
  MaterialScaleRateResponse,
  SubWiseMaterialResponse,
  SubWiseMaterialResult
} from './qty-rate-fixing.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class QtyRateFixingService {
  constructor(private http: HttpClient) { }

  // Project APIs
  getProjects(): Observable<ProjectApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectApiResponse>(apiUrl);
  }

  getSitesByProject(projectId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<SiteApiResponse>(apiUrl);
  }

  // Material APIs
  getAllMaterials(): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterial`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  // Scale/Unit APIs
  getScaleName(materialId: number): Observable<ScaleNameResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
    return this.http.get<ScaleNameResponse>(apiUrl);
  }

  getMatByHeadSubProNdSite(headId: number, subId: number, projectId: number, siteId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMatByHeadSubProNdSite?HeadId=${headId}&SubId=${subId}&ProjectId=${projectId}&SiteId=${siteId}`;
    return this.http.get<any>(apiUrl);
  }

  // New API: Get Scale and Rate for a specific material
  getMaterialScaleAndRate(materialId: number): Observable<MaterialScaleRateResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialScaleAndRate?materialId=${materialId}`;
    return this.http.get<MaterialScaleRateResponse>(apiUrl);
  }

  // New API: Get Sub Wise Materials
  getSubWiseMaterial(): Observable<SubWiseMaterialResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterial`;
    return this.http.get<SubWiseMaterialResponse>(apiUrl);
  }

  // Auto Number API
  getAutoNumber(fieldName: string = 'MQFNO', tableName: string = 'MaterialQtyFixingMas', formName: string = 'MaterialQtyFixingMas'): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoWithoutyearwise?fieldName=${fieldName}&tableName=${tableName}&formName=${formName}`;
    return this.http.get<any>(apiUrl);
  }

  // CRUD
  createQtyRateFixing(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQtyFixingMas/AddQtyRateFixMas`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateQtyRateFixing(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialQtyFixingMas/UpdateQtyRateMas/${id}`;
    return this.http.put(apiUrl, payload, { responseType: 'json' });
  }

  getQtyRateFixingById(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/MaterialQtyFixingMas/GetQtyFixById/${id}`);
  }
}
