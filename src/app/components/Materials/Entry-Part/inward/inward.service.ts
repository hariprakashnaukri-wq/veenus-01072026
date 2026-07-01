import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';
import {
    AutoNumberResponse,
    ProjectApiResponse,
    SiteApiResponse,
    SupplierApiResponse
} from './inward.interfaces';

@Injectable({
    providedIn: 'root',
})
export class InwardService {
    constructor(private http: HttpClient) { }

    getServerDate(): Observable<Date> {
        // Use a lightweight endpoint to read the server Date response header
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=InwardNo%20&tableName=MaterialInwardMas%20&formName=MaterialInward`;
        return this.http.get(apiUrl, { observe: 'response' }).pipe(
            map(response => {
                const dateHeader = response.headers.get('Date');
                if (dateHeader) {
                    return new Date(dateHeader);
                }
                return new Date(); // Fallback to system time if header is missing
            }),
            catchError((error: HttpErrorResponse) => {
                // Determine if we can still extract the date from the error headers (e.g. 500 or 404 response)
                const dateHeader = error.headers?.get('Date');
                if (dateHeader) {
                    return of(new Date(dateHeader));
                }
                // Fallback to system time for network errors where no response occurred
                return of(new Date());
            })
        );
    }

    generateNextGrnNo(): Observable<AutoNumberResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=InwardNo%20&tableName=MaterialInwardMas%20&formName=MaterialInward`;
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

    getAllSuppliers(): Observable<SupplierApiResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/SupplierMas/GetAllSupplierMas`;
        return this.http.get<SupplierApiResponse>(apiUrl);
    }

    getInwardImages(inwardId: number): Observable<any[]> {
        return this.http.get<any[]>(
            `${environment.apiBaseUrl}/api/MaterialInward/GetInwardImageList?id=${inwardId}`
        );
    }

    deleteInwardImage(inwId: number): Observable<any> {
        return this.http.delete<any>(
            `${environment.apiBaseUrl}/api/MaterialInward/DeleteInwardImg?inwId=${inwId}`
        );
    }

    getNos(projectId: number, siteId: number, supplierId: number, type: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetNo?supplierID=${supplierId}&siteID=${siteId}&ProjectId=${projectId}&Type=${type}`;
        return this.http.get<any>(apiUrl);
    }

    // Get Details for a specific Ref No (to populate the table)
    getOrderDetails(orderId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetOrderDetails?OrderId=${orderId}`;
        return this.http.get<any>(apiUrl);
    }

    getLoadDetails(noId: string | number, type: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetLoadDet?NoID=${noId}&Type=${type}`;
        return this.http.get<any>(apiUrl);
    }

    createInward(payload: any): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/AddMaterialInward`;
        return this.http.post(apiUrl, payload);
    }

    updateInward(id: number, payload: any): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/UpdateMaterialInward/${id}`;
        return this.http.put(apiUrl, payload);
    }

    getInwardById(id: number, type?: string): Observable<any> {
        let apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetbyIdMaterialInward/${id}`;
        if (type) {
            apiUrl += `?Type=${type}`;
        }
        return this.http.get<any>(apiUrl);
    }

    getInwardMasById(inwardId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardMasById?InwardId=${inwardId}`;
        return this.http.get<any>(apiUrl);
    }

    getInwardDetById(inwardId: number, inwardType: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardDetById?InwardId=${inwardId}&InwardType=${inwardType}`;
        return this.http.get<any>(apiUrl);
    }

    getAllInwards(): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/Inward/GetAllInwards`;
        return this.http.get<any>(apiUrl);
    }

    deleteInward(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/Inward/Delete/${id}`;
        return this.http.delete<any>(apiUrl);
    }

    getInwardPendingById(poId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardPendingById?PoId=${poId}`;
        return this.http.get<any>(apiUrl);
    }

    getInwardPendingWoById(woId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/InwardWoLoadMasById?WoId=${woId}`;
        return this.http.get<any>(apiUrl);
    }

    getInwardPendingWoDetById(woId: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/InwardWoLoadDetById?WoId=${woId}`;
        return this.http.get<any>(apiUrl);
    }
}
