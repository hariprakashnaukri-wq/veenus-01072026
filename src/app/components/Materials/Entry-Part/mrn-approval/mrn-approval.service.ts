import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface FinalApprovalItemPayload {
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
  materialName: string;
  scaleName: string;
  refProjectName: string;
}


export interface FinalApprovalMasPayload {
  id: number;
  approveOrdNo: string;
  approveDate: string; // ISO string
  projectID: number;
  siteID: number;
  materialReqOrdMasid: number;
  approvedBy: number;
  approveRemarks: string;
  approveStatus: string;
  preApproveBy: number;
  preApproveStatus: string;
  preApproveDate: string; // ISO string
  projectName: string;
  siteName: string;
  createdName: string;
  mMatReqMas: FinalApprovalItemPayload[];
}


@Injectable({
  providedIn: 'root',
})
export class MaterialRequestApproval {
  private readonly apiBaseUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest`;

  constructor(private http: HttpClient) {}

  // Final Approval MRN List
  getAllToBeFinalApproval(): Observable<{ success: boolean; result: any[] }> {
    return this.http
      .get<any>(`${this.apiBaseUrl}/GetAllFinalApprovalMas`)
      .pipe(map((response: any) => response));
  }

  // Get All Final Approval List
  getAllFinalApproval(): Observable<{ success: boolean; result: any[] }> {
    return this.http
      .get<any>(`${this.apiBaseUrl}/GetAllFinalApprovedList`)
      .pipe(map((response: any) => response));
  }

  // Get Final Approval By Id
  getAllFinalApprovalById(id: number): Observable<{ success: boolean; result: any[] }> {
    return this.http.get<any>(`${this.apiBaseUrl}/GetFinalApproveMasById/${id}`);
  }

  // Update Final Approval
  updateFinalApproval(id: number, payload: FinalApprovalMasPayload): Observable<any> {
    return this.http.put<any>(`${this.apiBaseUrl}/UpdateFinalApprovalMas/${id}`, payload);
  }
  getAllFinalApprovalWithFilters(fromDate: string, toDate: string, projectId: number | null): Observable<{ success: boolean; result: any[] }> {
    const params: string[] = [`fromDate=${fromDate}`, `toDate=${toDate}`];
    if (projectId) params.push(`projectId=${projectId}`);
    return this.http.get<any>(`${this.apiBaseUrl}/GetAllFinalApprovedList?${params.join('&')}`).pipe(map((response: any) => response));
  }
  // Revert MRN Pre Approval
  revertMRNFinalApproval(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiBaseUrl}/RevertFinalApproval/${id}`);
  }

  deleteMaterialRequest(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiBaseUrl}/RevertFinalApproval`);
  }

  /**
   *
   * Common methods
   */
  getApprovalDropDown(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/MaterialReqOrdMas/ApprovalType`);
  }

  getMaterialSubItem(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItem`);
  }

  getMaterialSubHeadName(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubItemWiseMaterial?MaterialSubId=${id}`;
    return this.http.get<any>(apiUrl);
  }

  getProjects(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjects`;
    return this.http.get<any>(apiUrl);
  }
}
