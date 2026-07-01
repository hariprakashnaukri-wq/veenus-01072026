import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
    AutoNumberResponse,
    ProjectApiResponse,
    SiteApiResponse,
    SupplierApiResponse,
    MaterialApiResponse,
    ScaleNameResponse,
    StockApiResponse,
    StockDetailResponse,
} from './material-return.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root',
})
export class MaterialReturnService {
    constructor(private http: HttpClient) { }

    generateNextReturnNo(): Observable<AutoNumberResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=ReturnNo&tableName=MaterialReturnMas&formName=MaterialReturn`;
        return this.http.get<AutoNumberResponse>(apiUrl);
    }

    getProjects(): Observable<ProjectApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<ProjectApiResponse>(apiUrl);
    }

    getSitesByProject(projectId: number): Observable<SiteApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
        return this.http.get<SiteApiResponse>(apiUrl);
    }

    getSuppliers(): Observable<SupplierApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;
        return this.http.get<SupplierApiResponse>(apiUrl);
    }

    getMaterialsForReturn(projectId: number, siteId: number, supplierId: number): Observable<MaterialApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/MaterialRetDropdown?projectId=${projectId}&siteId=${siteId}&supplierId=${supplierId}`;
        return this.http.get<MaterialApiResponse>(apiUrl);
    }

    getScaleName(materialId: number): Observable<ScaleNameResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
        return this.http.get<ScaleNameResponse>(apiUrl);
    }

    getStocks(siteId: number, materialId: number, supplierId: number): Observable<StockApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/GetStocks?SiteId=${siteId}&MaterialId=${materialId}&SupplierId=${supplierId}`;
        return this.http.get<StockApiResponse>(apiUrl);
    }

    getStockDetail(stockInId: number): Observable<StockDetailResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/GetStockDet?StockInId=${stockInId}`;
        return this.http.get<StockDetailResponse>(apiUrl);
    }

    createMaterialReturn(payload: any): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/AddMaterialReturn`;
        return this.http.post(apiUrl, payload, { responseType: 'json' });
    }

    updateMaterialReturn(id: number, payload: any): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/UpdateMaterialReturn/${id}`;
        return this.http.put(apiUrl, payload, { responseType: 'json' });
    }

    getMaterialReturnById(id: number): Observable<any> {
        return this.http.get<any>(
            `${environment.apiBaseUrl}/api/MaterialReturn/GetMaterialReturnMasById/${id}`
        );
    }
}
