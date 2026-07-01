import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import { AutoNumberResponse, ApiResponse, ProjectData, SiteData, MaterialData } from './transfer-between-projects.interfaces';

@Injectable({
    providedIn: 'root'
})
export class TransferBetweenProjectsService {

    constructor(private http: HttpClient) { }

    private getHeaders(menuId: number, entryMode: string, entryNo: string | number): HttpHeaders {
        return new HttpHeaders({
            MenuID: menuId.toString(),
            EntryMode: entryMode,
            EntryNo: entryNo.toString(),
        });
    }

    generateNextTransferNo(): Observable<AutoNumberResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=TransferNo&tableName=MaterialTransferMas&formName=MaterialTransfer`;
        return this.http.get<AutoNumberResponse>(apiUrl, {
            headers: this.getHeaders(0, 'A', 0)
        });
    }

    getFromProjects(userId: number = 1, userType: string = 'A'): Observable<ApiResponse<ProjectData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<ApiResponse<ProjectData[]>>(apiUrl);
    }

    getToProjects(): Observable<ApiResponse<ProjectData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjects`;
        return this.http.get<ApiResponse<ProjectData[]>>(apiUrl);
    }

    getToProjectsExcludingCurrent(projectId: number): Observable<ApiResponse<ProjectData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAllToPro?projectId=${projectId}`;
        return this.http.get<ApiResponse<ProjectData[]>>(apiUrl);
    }

    getSitesByProject(projectId: number): Observable<ApiResponse<SiteData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
        return this.http.get<ApiResponse<SiteData[]>>(apiUrl);
    }

    getMaterialsByProjectAndSite(projectId: number, siteId: number): Observable<ApiResponse<MaterialData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/GetMaterialBasedOnProjAndSite?projectId=${projectId}&siteId=${siteId}`;
        return this.http.get<ApiResponse<MaterialData[]>>(apiUrl);
    }

    // old
    // getMaterialsByProjectAndSite(projectId: number, siteId: number): Observable<ApiResponse<MaterialData[]>> {
    //     const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetMaterialsBasedOnProjectAndSite?projectId=${projectId}&siteId=${siteId}`;
    //     return this.http.get<ApiResponse<MaterialData[]>>(apiUrl);
    // }

    getScaleName(materialId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
        return this.http.get<any>(apiUrl);
    }

    addOrUpdateTransfer(payload: any): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/AddOrUpdateMaterialTransfer`;
        return this.http.post<ApiResponse<any>>(apiUrl, payload);
    }

    getTransferById(id: number): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/GetMaterialTransferbtnProById?id=${id}`;
        return this.http.get<ApiResponse<any>>(apiUrl);
    }

    getApprovalNumbers(fromDate: string, toDate: string): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetAllMaterialTransferRequestMas?fromDate=${fromDate}&toDate=${toDate}`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    getNoDropdown(projectId: number, siteId: number, type: string): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/GetNoDropdown?projectId=${projectId}&siteId=${siteId}&type=${type}`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    getStockQty(projectId: number, siteId: number, materialId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetStockQty?FromProjectId=${projectId}&FromSiteId=${siteId}&MaterialId=${materialId}`;
        return this.http.get<any>(apiUrl);
    }

    getBalanceQuantity(projectId: number, siteId: number, materialId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetBalanceQuantity?proId=${projectId}&siteId=${siteId}&materialId=${materialId}`;
        return this.http.get<any>(apiUrl);
    }

    getDetLoadBasedOnNo(no: number, projectId: number, siteId: number, type: string): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/DetLoadBasedOnNo?No=${no}&projectId=${projectId}&siteId=${siteId}&type=${type}`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    getFromProjectsForPendingTransfer(reqMasId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/FromPrject?id=${reqMasId}`;
        return this.http.get<any>(apiUrl);
    }

    getLoadDetBasedOnPro(reqMasId: number, fromProjectId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/LoadDetBasedOnPro?reqMasId=${reqMasId}&fromProjectId=${fromProjectId}`;
        return this.http.get<any>(apiUrl);
    }

    getTransferDetails(reqMasId: number, reqDetIds?: number[]): Observable<ApiResponse<any[]>> {
        let apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/GetTransferDetails?reqMasId=${reqMasId}`;
        if (reqDetIds && reqDetIds.length > 0) {
            apiUrl += `&reqDetId=${reqDetIds.join(',')}`;
        }
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    getMTRViewAndSearch(id: number): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest/GetMTRViewAndSearch?id=${id}`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }
}

