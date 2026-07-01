import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class PurchaseOrderAmdService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  // Get Amendment Number
  getAmendmentNo(): Observable<any> {
    const url = `${this.baseUrl}/api/GenericMaster/GetAutoNumber?fieldName=AmdNo&tableName=MaterialPurOrdAmdMas&formName=MaterialPurOrdAmd`;
    return this.http.get<any>(url);
  }

  revertAmendmentQty(payload: any) {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/AmdApproveddetailsRevert`;
    return this.http.put<any>(url, payload);
  }

  // Get Amendment Master Data
  getAmendmentMaster(poId: number, type?: string): Observable<any> {
    const paramsType = type === "amdid" ? "PoAmdId" : "PoId";
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/GetAmendmentMas?${paramsType}=${poId}`;
    return this.http.get<any>(url);
  }

  // Get Qty Amendment Details
  getQtyAmendmentDetails(poId: number, type?: string): Observable<any> {
    const paramsType = type === "amdid" ? "PoAmdId" : "PoId";
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/GetAmendmentDet?${paramsType}=${poId}`;
    return this.http.get<any>(url);
  }

  // Get Scale/Unit Name
  getScaleName(scaleId: number): Observable<any> {
    const url = `${this.baseUrl}/api/GenericMaster/GetScaleName/${scaleId}`;
    return this.http.get<any>(url);
  }

  // Add Amendment Qty
  addAmendmentQty(payload: any): Observable<any> {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/AddAmendmentQty`;
    return this.http.post<any>(url, payload);
  }

  getRateAmendmentDetails(poId: number) {
    return this.http.get<any>(`${this.baseUrl}/api/MaterialPurOrdAmd/GetRateAmendmentDet?PoId=${poId}`);
  }

  addAmendmentRate(payload: any) {
    return this.http.post<any>(`${this.baseUrl}/api/MaterialPurOrdAmd/AddRateAmendment`, payload);
  }


  updateAmendmentQty(id: number, payload: any): Observable<any> {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/UpdateAmendmentDetails?id=${id}`;
    return this.http.put<any>(url, payload);
  }
}
