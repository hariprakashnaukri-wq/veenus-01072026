import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

interface MMatReqMasLink {
  id: number;
  materialReqOrdMasid: number;
  materialID: number;
  qty: number;
  scaleID: number;
  siteID: number;
  approveStatus: string;
  approveType: string;
  refProjectId: number;
  reqQty: number;
  remarks: string;
  reqDescription: string;
  preApproveType: string;
  preApproveStatus: string;
stockQty?: number;
  materialName: string;
  scaleName: string | null;
  refProjectName: string | null;

  // Add this new optional field
  balQty?: number;
}

interface MrnVerificationData {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectID: number;
  siteID: number;
  reqRemarks: string;
  approveStatus: string;
  verifyBy: number | null;
  verifyStatus: string;
  requestType: string;
  verifyDate: string | null;
  createdBy: number;
  createdDt: string;
  updatedDate: string;
  updatedBy: number;
  projectName: string;
  fromProjectName: string | null;
  siteName: string;
  createdName: string;
  verifyName: string | null;
  approvedName: string | null;
  approveNo: string | null;
  preApproveBy: number;
  preApproveStatus: string;
  preApproveDate: string;
  approvedBy: number;
  approveDate: string;
  mMatReqMasLink: MMatReqMasLink[];
  transType?: string;
  siteNames?: string | null;
  toProjectName?: string | null;
  balQty: number
}

interface ApiResponse<T> {
  success: boolean;
  result?: T;
  message?: string;
}

interface NestedApiResponse {
  success: boolean;
  result: MrnVerificationData
}

@Injectable({
  providedIn: 'root',
})
export class MaterialRequestVerificationService {
  private readonly apiBaseUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas`;



  constructor(private http: HttpClient) { }

  /**
   * Get all pending verification requests
   */
  getTobeVerified(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiBaseUrl}/GetAllReqordVerifyPending`);
  }

  // stockqty,balqty,unit
  getStockNdBalQty(projectId: number, siteId: number, materialId: number): Observable<any> {
  return this.http.get<any>(`${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectId=${projectId}&siteId=${siteId}&materialId=${materialId}`);
}

  /**
   * Get all verified requests
   */
  getVerified(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiBaseUrl}/GetAllReqOrdVerifiedLst`);
  }


  getVerifiedWithFilters(fromDate: string, toDate: string, projectId: number | null): Observable<ApiResponse<any>> {
    const params: string[] = [`fromDate=${fromDate}`, `toDate=${toDate}`];
    if (projectId) params.push(`projectId=${projectId}`);
    return this.http.get<ApiResponse<any>>(`${this.apiBaseUrl}/GetAllReqOrdVerifiedLst?${params.join('&')}`);
  }

  /**
   * Get request details by ID
   */
  getVerifiedById(id: number): Observable<NestedApiResponse> {
    return this.http.get<NestedApiResponse>(`${this.apiBaseUrl}/GetReqOrdMasById/${id}`);
  }

  /**
   * Update request order master
   */
  updateReqOrdMas(id: number, payload: MrnVerificationData): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.apiBaseUrl}/UpdateReqOrdMas/${id}`, payload);
  }

  /**
   * Update verification status - specific endpoint for verification
   */
  updateVerifyReqOrdMas(id: number, payload: MrnVerificationData): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(
      `${this.apiBaseUrl}/UpdateVerifyReqOrdMas?id=${id}`,
      payload
    );
  }

  /**
   * Delete request order master
   */
  deleteReqOrdMas(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiBaseUrl}/Delete/${id}`);
  }

  /**
   * Revert verification
   */
  revertOrdMas(id: number): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(
      `${this.apiBaseUrl}/Revortverification/${id}`,
      null
    );
  }

}

// Export types for use in components
export type { MrnVerificationData, MMatReqMasLink, ApiResponse };
