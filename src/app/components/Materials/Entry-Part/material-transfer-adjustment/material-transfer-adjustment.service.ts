import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
    AutoNumberResponse,
    ProjectApiResponse,
    SiteApiResponse,
    ScaleNameResponse,
} from './material-transfer-adjustment.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root',
})
export class MaterialTransferAdjustmentService {
    constructor(private http: HttpClient) {}

    private getHeaders(
        menuId: number,
        entryMode: string,
        entryNo: string | number
    ): HttpHeaders {
        return new HttpHeaders({
            MenuID: menuId.toString(),
            EntryMode: entryMode,
            EntryNo: entryNo.toString(),
        });
    }

    generateNextAdjustmentNo(): Observable<AutoNumberResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=AdjustmentNo&tableName=MaterialTransferAdjustmentMas&formName=MaterialTransferAdjustmentMas`;
        return this.http.get<AutoNumberResponse>(apiUrl, {
            headers: this.getHeaders(201, 'A', 0),
        });
    }

    getProjectsList(userId: number, userType: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<ProjectApiResponse>(apiUrl);
    }

    getSitesByProject(projectId: number): Observable<SiteApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
        return this.http.get<SiteApiResponse>(apiUrl);
    }

    getMaterialHeadItems(): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`;
        return this.http.get<any>(apiUrl);
    }

    getMaterialSubByHead(headId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubByHead?HeadId=${headId}`;
        return this.http.get<any>(apiUrl);
    }

    getFromMaterialName(projectId: number, siteId: number, materialSubId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/materialTransferAdjustment/FromMaterialName?projectId=${projectId}&siteId=${siteId}&materialSubId=${materialSubId}`;
        return this.http.get<any>(apiUrl);
    }

    getToMaterialName(materialHeadId: number, materialSubItemId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/materialTransferAdjustment/ToMaterialName?materialHeadId=${materialHeadId}&materialSubItemId=${materialSubItemId}`;
        return this.http.get<any>(apiUrl);
    }

    getStockAndBalQty(projectId: number, siteId: number, materialId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectId=${projectId}&siteId=${siteId}&materialId=${materialId}`;
        return this.http.get<any>(apiUrl);
    }

    getScaleName(materialId: number): Observable<ScaleNameResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
        return this.http.get<ScaleNameResponse>(apiUrl);
    }

    addOrUpdateAdjustment(payload: any): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/materialTransferAdjustment/AddOrUpdateTransferAdjust`;
        return this.http.post(apiUrl, payload, {
            headers: this.getHeaders(80, 'SAVE', payload.adjustmentNo || 0),
            responseType: 'json',
        });
    }

    getAdjustmentById(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/materialTransferAdjustment/GetByIdTransferAdjust?id=${id}`;
        return this.http.get<any>(apiUrl);
    }
}
