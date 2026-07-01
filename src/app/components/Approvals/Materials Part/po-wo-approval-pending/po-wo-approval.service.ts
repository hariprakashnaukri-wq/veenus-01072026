import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';


interface ApiResponse {
  success: boolean;
  result: any;
  message?: string;
  totalNetAmount?: number;
}

@Injectable({
  providedIn: 'root',
})
export class PoWoApprovalService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  /**
   * Get pending PO/WO approval list
   */
  getPendingApprovalList(): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(
      `${this.baseUrl}/api/MaterialPurOrdMas/GetAllPoAppPending`
    );
  }

  /**
   * Approve multiple PO/WO records
   * @param payload Object containing poIds array
   */
  // approveMultiple(payload: any): Observable<ApiResponse> {
  //   return this.http.put<ApiResponse>(
  //     `${this.baseUrl}/api/MaterialPurOrdMas/ApproveSelectedRowById`,
  //     payload
  //   );
  // }

  approveMultiple(payload: { id: number; poWoType: string }[]): Observable<any> {
    return this.http.put(`${this.baseUrl}/api/MaterialPurOrdMas/ApproveSelectedRowById`, payload);
  }

  /**
   * Delete a PO/WO record
   * @param id The ID to delete
   */
  deletePoWo(id: number): Observable<ApiResponse> {
    return this.http.delete<ApiResponse>(
      `${this.baseUrl}/api/MaterialPurOrdMas/DeletePOVerification?id=${id}`
    );
  }
}
