import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';


interface ApiResponse {
  success: boolean;
  result: any;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class PoWoVerificationService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  /**
   * Get pending PO/WO verification list
   */
  getPendingVerificationList(): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(
      `${this.baseUrl}/api/MaterialPurOrdMas/GetPurOrdVerificationList`
    );
  }

  /**
   * Verify multiple PO/WO records
   * @param payload Object containing ponoList array
   */
  verifyMultiple(payload: { id: number; poWoType: string }[]): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(
      `${this.baseUrl}/api/MaterialPurOrdMas/VerifySelectedRowsbyId`,
      payload
    );
  }




  /**
   * Delete a PO/WO record
   * @param pono The PONO ID to delete
   */
  deletePoWo(pono: number): Observable<ApiResponse> {
    return this.http.delete<ApiResponse>(
      `${this.baseUrl}/api/MaterialPurOrdMas/DeletePOVerification?id=${pono}`
    );
  }
}
