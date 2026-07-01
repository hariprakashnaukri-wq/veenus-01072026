import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class EntryPartApiServices {
  constructor(private http: HttpClient) { }


    getStockNdBalQty(prodID: number, siteID: number, materialID: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectId=${prodID}&siteId=${siteID}&materialId=${materialID}`;
    return this.http.get<any>(apiUrl);
  }

    getBalanceQuantity(prodID: number, siteID: number, materialID: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetBalanceQuantity?proId=${prodID}&siteId=${siteID}&materialId=${materialID}`;
    return this.http.get<any>(apiUrl);
  }

  getStockQuantity(prodID: number, siteID: number, materialID: number): Observable<any> {
    // const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetStockQuantity?projectID=${prodID}&siteId=${siteID}&materialId=${materialID}`;
    // const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetStockQuantity?projectID=1024&siteId=1017&materialId=3`;
          const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectID=${prodID}&siteId=${siteID}&materialId=${materialID}`;

    return this.http.get<any>(apiUrl);
  }

  getMRNRequestType(asset: boolean): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetMRNRequestType?asset=${asset}`;
    return this.http.get<any>(apiUrl);
  }

  getGetSubNameBasedonRequestType(asset: boolean): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetSubNameBasedonRequestType?asset=${asset}`;
    return this.http.get<any>(apiUrl);
  }

  getApproveStockList(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/MrnApprovalStockList/${id}`;
    return this.http.get<any>(apiUrl);
  }
}
