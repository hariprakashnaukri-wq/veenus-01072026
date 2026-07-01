import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';


export interface ApiResponse<T = any> {
  success: boolean;
  result: T;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class PoQtyAmendmentService {
  private apiUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  /**
   * Get list of pending PO qty amendments waiting for approval
   */
  getPendingApprovals(): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(
      `${this.apiUrl}/api/MaterialPurOrdAmd/GetPendingPORateAmendmentList`
    );
  }

  getAmendmentMas(poId: number): Observable<any> {
  return this.http.get(`${this.apiUrl}/api/MaterialPurOrdAmd/GetAmendmentMas?PoId=${poId}`);
}

getRateAmendmentDet(poId: number, poDetId: number): Observable<any> {
  return this.http.get(`${this.apiUrl}/api/MaterialPurOrdAmd/GetRateAmendmentDetails?PoAmdid=${poId}`);
}

  /**
   * Get list of approved PO qty amendments
   */
  getApprovedList(): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(
      `${this.apiUrl}/api/MaterialPurOrdAmd/GetApprovedMatPOQtyAmendment`
    );
  }

  /**
   * Approve a PO qty amendment
   * @param id - Amendment ID
   */
  approvePOAmendment(id: number): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(
      `${this.apiUrl}/api/MaterialPurOrdAmd/ApproveMatPOQtyAmendment/${id}`,
      {}
    );
  }

  /**
   * Revert an approved PO qty amendment
   * @param id - Amendment ID
   */
  revertPOAmendment(id: number): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(
      `${this.apiUrl}/api/MaterialPurOrdAmd/RevertMatPOQtyAmendment/${id}`,
      {}
    );
  }

  /**
   * Delete a PO qty amendment
   * @param id - Amendment ID
   */
  deletePOAmendment(id: number): Observable<ApiResponse> {
    return this.http.delete<ApiResponse>(
      `${this.apiUrl}/api/MaterialPurOrdAmd/DeleteAmd?id=${id}`
    );
  }

  /**
   * Get PO qty amendment details by ID
   * @param id - Amendment ID
   */
  getPOAmendmentById(id: number): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(
      `${this.apiUrl}/api/MaterialPurOrdAmd/GetMatPOQtyAmendmentById/${id}`
    );
  }
}
