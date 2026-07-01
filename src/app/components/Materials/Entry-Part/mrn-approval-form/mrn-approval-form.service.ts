import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface MaterialPreApprovalMas {
  id: number | null;
  approvalRemarks?: string;
  items?: any[];
  existingItems?: any[];
  updatedBy?: number;
  updatedDate?: string;
}

@Injectable({
  providedIn: 'root',
})
export class MaterialRequestPreApproval {
  private readonly apiBaseUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest`;

  constructor(private http: HttpClient) { }

  getTransferProject(materialId: number, projectId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GettransferProjectById?materialId=${materialId}&ProId=${projectId}`;
    return this.http.get<any>(apiUrl);
  }

  // old approval transfer project
  // getProjectsByProjectId(projectId:number): Observable<any> {
  //   const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/ToProDiff?projectId=${projectId}`;
  //   return this.http.get<any>(apiUrl);
  // }

  getApprovalDropDown(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/MaterialReqOrdMas/ApprovalType`);
  }

  getAllMaterialHeads(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterial`);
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

  getToBeApproveById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiBaseUrl}/GetFinalApproveMasById/${id}`);
  }

  getDecisionPendingById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiBaseUrl}/DecisionPendingDetByIdEditLoad?ReqMasId=${id}&ApproveType=w`);
  }

  // getToBeApproveById(id: number): Observable<any> {
  //   return this.http.get<any>(`${environment.apiBaseUrl}/api/MaterialReqOrdMas/DecisionPendingDetByIdEditLoad?ReqMasId=${id}&ApproveType=w`);
  // }

  getScaleNameById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${id}`,
    );
  }

  updatePreApproval(payload: MaterialPreApprovalMas): Observable<any> {
    return this.http.put<any>(`${this.apiBaseUrl}/UpdateFinalApprovalMas/${payload.id}`, payload);
  }

  revertMRNPreApproval(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiBaseUrl}/RevertMRNPreApproval/${id}`);
  }
}
