import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AutoNumberResponse,
  ProjectApiResponse,
  SiteApiResponse,
  SubContractorApiResponse,
  MaterialSubHeadApiResponse,
  MaterialdataApiResponse,
  ScaleNameResponse,
} from './transfer-between-sites.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class TransferBetweenSitesService {
  constructor(private http: HttpClient) { }

  private getHeaders(
    menuId: number,
    entryMode: string,
    entryNo: string | number
  ): HttpHeaders {
    return new HttpHeaders({
      MenuID: menuId.toString(),
      EntryMode: entryMode,
      EntryNo: entryNo,
    });
  }


  generateNextTransferNo(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=TransferNo&tableName=MaterialSitetoSitetransferMas&formName=MaterialSitetosite`;

    return this.http.get<AutoNumberResponse>(apiUrl, {
      headers: this.getHeaders(201, 'A', 0),
    });
  }


  // Project APIs
  getProjects(): Observable<ProjectApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

    return this.http.get<ProjectApiResponse>(apiUrl, {
      headers: this.getHeaders(80, 'V', 0),
    });
  }


  getProjectsList(userId: number, userType: string): Observable<any> {
    // const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectApiResponse>(apiUrl);
  }

  getSitesByProject(projectId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<SiteApiResponse>(apiUrl);
  }

  getStoreTransferSites(projectId: number, toSiteId?: number): Observable<SiteApiResponse> {
    let apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetSiteDRP?projectId=${projectId}`;
    if (toSiteId) apiUrl += `&ToSiteID=${toSiteId}`;
    return new Observable((observer) => {
      this.http.get<any>(apiUrl).subscribe({
        next: (res) => observer.next({
          success: res.success,
          result: (res.result || []).map((s: any) => ({
            id: s.id,
            siteName: s.siteName,
            projectId,
          })),
        }),
        error: (e) => observer.error(e),
        complete: () => observer.complete(),
      });
    });
  }

  getMaterialCheckingBalQty() {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/Admin/Getmaterialcheckingbalqty`);
  }

  getToSitesByFromSite(projectId: number, fromSiteId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetToSitesByFrSiteDd?projectId=${projectId}&fromSiteId=${fromSiteId}`;
    return this.http.get<SiteApiResponse>(apiUrl);
  }

  getSubContractors(projectId: number): Observable<SubContractorApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`;
    return this.http.get<SubContractorApiResponse>(apiUrl);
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


  //
  createTransfer(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/AddMaterialSitetoSite`;

    console.log("payload.transferNo :", payload.transferNo)

    return this.http.post(apiUrl, payload, {
      headers: this.getHeaders(80, 'SAVE', payload.transferNo),
      responseType: 'json',
    });
  }

  updateTransfer(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/UpdateMaterialSitetoSiteMas?id=${id}`;
    return this.http.put(apiUrl, payload, { // NOTE: User request 8 shows POST body but URL has ?id=. Angular http.put or post? Usually Update is Put, but if backend expects Post...
      headers: this.getHeaders(80, 'EDIT', payload.transferNo),
      responseType: 'json',
    });
  }

  getTransferById(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetMaterialTransferById/${id}`;
    return this.http.get<any>(apiUrl);
  }

  getStoreTransferPendingById(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetStoreTransferPendingById?id=${id}`;
    return this.http.get<any>(apiUrl);
  }

  getReqordDetailsById(reqOrdMasId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetReqordDetailsById?ReqordId=${reqOrdMasId}`;
    return this.http.get<any>(apiUrl);
  }

  getReqordDetailsByIdAndFromSite(reqOrdMasId: number, fromSiteId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/GetReqordDetailsById?ReqordId=${reqOrdMasId}&FromSite=${fromSiteId}`;
    return this.http.get<any>(apiUrl);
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

  // Get Stock Qty and Bal Qty for a material
  getStockAndBalQty(projectId: number, materialId: number, fromSiteId?: number, toSiteId?: number, isBalqty?: boolean): Observable<any> {
    const siteId = isBalqty ? toSiteId : fromSiteId;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectId=${projectId}&siteId=${siteId}&materialId=${materialId}`;
    return this.http.get<any>(apiUrl);
  }

  // New API to get materials by project and site for dropdown
  getMaterialsByProjectAndSite(projectId: number, siteId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/GetMaterialBasedOnProjAndSite?projectId=${projectId}&siteId=${siteId}`;
    return this.http.get<any>(apiUrl);
  }

  getTransferBetweenSiteDet(projectId: number, siteId: number, fromSiteId: number, transferId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/StoreTransferPending/loadTransferBetweensiteDet?ProjectId=${projectId}&SiteId=${siteId}&FromSiteId=${fromSiteId}&TransferId=${transferId}`;
    return this.http.get<any>(apiUrl);
  }
}
