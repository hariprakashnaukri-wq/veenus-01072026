import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class PurchaseOrderAmdRateService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  // Get Amendment Number
  getAmendmentNo(): Observable<any> {
    const url = `${this.baseUrl}/api/GenericMaster/GetAutoNumber?fieldName=AmdNo&tableName=MaterialPurOrdAmdMas&formName=MaterialPurOrdAmd`;
    return this.http.get<any>(url);
  }

  revertAmendmentRate(amdId: number, payload: any) {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/AmdRevertRateDetail`;
    return this.http.put<any>(url, payload);

  }

  // Get Amendment Master Data
  getAmendmentMaster(poId: number, type?: string): Observable<any> {
    const paramsType = type === "amdid" ? "PoAmdId" : "PoId";
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/GetAmendmentMas?PoId=${poId}`;
    return this.http.get<any>(url);
  }

  // Get Qty Amendment Details
  getQtyAmendmentDetails(poId: number): Observable<any> {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/GetQtyAmendmentDet?PoId=${poId}`;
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

  getRateAmendmentDetails(poId: number, podeids?: string): Observable<any> {
    // const paramsType = type === "amdid" ? "PoAmdId" : "PoId";
    return this.http.get<any>(`${this.baseUrl}/api/MaterialPurOrdAmd/GetRateAmendmentDet?PoId=${poId}&podetid=${podeids}`);
  }

  addAmendmentRate(payload: any) {
    return this.http.post<any>(`${this.baseUrl}/api/MaterialPurOrdAmd/AddRateAmendment`, payload);
  }

  getRateAmendmentMaster(poAmdId: number, poId: number): Observable<any> {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/GetRateAmendmentMas?PoAmdid=${poAmdId}&poid=${poId}`;
    return this.http.get<any>(url);
  }

  getRateAmendmentDetailsForEdit(poAmdId: number): Observable<any> {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/GetRateAmendmentDetails?PoAmdid=${poAmdId}`;
    return this.http.get<any>(url);
  }

  updateAmendmentRate(id: number, payload: any): Observable<any> {
    const url = `${this.baseUrl}/api/MaterialPurOrdAmd/UpdateAmendmentDetails?id=${id}`;
    return this.http.put<any>(url, payload);
  }
}
