import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AutoNumberResponse,
  ProjectApiResponse,
  MaterialdataApiResponse,
  ScaleNameResponse,
} from './material-transfer-request.interfaces';
import { environment } from '../../../../../environment/environment';
import { SiteApiResponse } from '../material-request/material-request.interfaces';

@Injectable({
  providedIn: 'root',
})
export class MaterialTransferRequestService {
  constructor(private http: HttpClient) { }

  generateNextRequestNo(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=TransferNo&tableName=MaterialTransferRequestMas&formName=MaterialTransferRequest`;
    return this.http.get<AutoNumberResponse>(apiUrl);
  }

  getToProjectsByFromProject(fromProjectId: number): Observable<any> {
  return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetAllToPro?projectId=${fromProjectId}`);
}

  getProjects(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectApiResponse>(apiUrl);
  }

  verifyMaterialTransferRequest(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestVerify/ToVerify`;
    return this.http.post<any>(apiUrl, payload);
  }

  getAllMaterials(): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialMas`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  getProjectByProjectIdSiteId(projectId:number,SiteId:number): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetMaterialsBasedOnProjectAndSite?projectId=${projectId}&siteId=${SiteId}`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  // Get projects based on user allocation (for From Project)
  getProjectBasedOnUserAllocation(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getScaleName(materialId: number): Observable<ScaleNameResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
    return this.http.get<ScaleNameResponse>(apiUrl);
  }

  createMaterialTransferRequest(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/AddOrUpdateTransferReq`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateMaterialTransferRequest(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/AddOrUpdateTransferReq`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

    getStockQuantity(prodID: number, siteID: number, materialID: number): Observable<any> {
      const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectID=${prodID}&siteId=${siteID}&materialId=${materialID}`;
      // const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetStockQuantity?projectID=1024&siteId=1017&materialId=3`;
      return this.http.get<any>(apiUrl);
    }

  approveMaterialTransferRequest(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequestApproval/ToApproval`;
    return this.http.post<any>(apiUrl, payload, { responseType: 'json' });
  }

  getMaterialTransferById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetByIdMTR?id=${id}`
    );
  }

  getSitesByProject(projectId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<SiteApiResponse>(apiUrl);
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
}
