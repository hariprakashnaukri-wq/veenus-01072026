import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AutoNumberResponse,
  ProjectApiResponse,
  SiteApiResponse,
  MaterialSubHeadApiResponse,
  MaterialdataApiResponse,
  ScaleNameResponse,
} from './opening-stock.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class OpeningStockService {
  constructor(private http: HttpClient) { }


  generateNextOpStockNo(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=OpStockNo&tableName=MaterialOpenStockMas&formName=MaterialOpenStockMas`;

    return this.http.get<AutoNumberResponse>(apiUrl);
  }


  // Project APIs
  getProjects(): Observable<ProjectApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

    return this.http.get<ProjectApiResponse>(apiUrl);
  }


  getAllOpeningStockReport(
    fromDate: string,
    toDate: string,
    groupBy: string,
    projectId?: number,
    materialId?: number,
    siteId?: number,
    materialHeadId?: number,
    materialSubId?: number
  ): Observable<any> {

    let apiUrl = `${environment.apiBaseUrl}/api/MRNReport/GetAllOpeningStockReport?FromDate=${fromDate}&ToDate=${toDate}&groupBy=${groupBy}`;

    if (projectId) apiUrl += `&ProjectId=${projectId}`;
    if (materialId) apiUrl += `&MaterialId=${materialId}`;
    if (siteId) apiUrl += `&SiteId=${siteId}`;
    if (materialHeadId) apiUrl += `&materialHeadId=${materialHeadId}`;
    if (materialSubId) apiUrl += `&materialSubId=${materialSubId}`;

    return this.http.get(apiUrl);
  }


  getProjectsList(): Observable<any> {
    // const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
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

  getAllMaterials(): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialMas`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  getMaterialsBySubHead(subHeadId: number): Observable<MaterialdataApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${subHeadId}`;
    return this.http.get<MaterialdataApiResponse>(apiUrl);
  }

  getScaleName(materialId: number): Observable<ScaleNameResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
    return this.http.get<ScaleNameResponse>(apiUrl);
  }


  createOpeningStock(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialOpenStock/AddMaterialOpenStock`;

    console.log("payload.opStockNo :", payload.opStockNo)

    return this.http.post(apiUrl, payload, {
      responseType: 'json',
    });
  }


  updateOpeningStock(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialOpenStock/UpdateMaterialOpenStock/${id}`;

    // console.log("ayload.opStockNo :",payload.OpStockNo)
    return this.http.put(apiUrl, payload, {
      responseType: 'json',
    });
  }


getOpeningStockById(id: number, isEdit?: boolean): Observable<any> {
  const apiUrl = `${environment.apiBaseUrl}/api/MaterialOpenStock/GetOpenStockMasById/${id}`;

  let params: any = {};
  if (isEdit !== undefined) {
    params.isEdit = isEdit;
  }

  return this.http.get<any>(apiUrl, { params });
}


  getAllMaterialForModal(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterial`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialBySearch(searchText: string): Observable<any> {
    const encodedText = encodeURIComponent(searchText);
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialBySearch?searchtext=${encodedText}`;
    return this.http.get<any>(apiUrl);
  }

  getSubWiseMaterial(materialSubId: number = 0): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSubWiseMaterial?materialSubId=${materialSubId}`;
    const response = this.http.get<any>(apiUrl);
    return response;
  }

  getMatByHeadSubProNdSite(headId: number, subId: number, projectId: number, siteId: number): Observable<any> {
  const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMatByHeadSubProNdSite?HeadId=${headId}&SubId=${subId}&ProjectId=${projectId}&SiteId=${siteId}`;
  return this.http.get<any>(apiUrl);
}
}
