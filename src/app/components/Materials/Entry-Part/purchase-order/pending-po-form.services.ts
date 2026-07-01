import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import { MaterialPurchaseOrder, PurchaseOrder } from "./purchase-order-interface"

@Injectable({
  providedIn: 'root',
})
export class MaterialRequestService {
  constructor(private http: HttpClient) { }

  getPendingPOById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetPendingRequestById?id=${id}`
    );
  }

  createPurchaseOrder(payload: MaterialPurchaseOrder): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/AddPurchaseOrder`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }


  updatePendingPO(id: number, payload: PurchaseOrder): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/UpdatePurchaseOrderDetails?id=${id}`;
    return this.http.put(apiUrl, payload, { responseType: 'json' });
  }


  deletePendingPO(poid: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/DeletePurchaseOrder?poId=${poid}`;
    return this.http.delete(apiUrl);
  }


  // ====================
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
