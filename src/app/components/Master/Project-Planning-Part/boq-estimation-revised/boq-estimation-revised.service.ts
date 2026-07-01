import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class BoqEstimationRevisedService {
  constructor(private http: HttpClient) {}

  getEntryAutoNumber(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=ReviseNo&tableName=BOQReviseMas&formName=BOQReviseMas`);
  }

  getProjects(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getSitesByProject(projectId: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`);
  }

  getHeadItemBySite(siteId: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetHeadItemBySite?siteId=${siteId}`);
  }

  getBOQItemDescription(revisedId: number, projectId: string, siteId: string, headItemId: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetBOQItemDescription?revisedId=${revisedId}&projectId=${projectId}&siteId=${siteId}&headItemId=${headItemId}`);
  }

  addBoqRevised(payload: any): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/BOQRevised/AddBoqRevised`, payload);
  }

  updateBoqRevised(id: number, payload: any): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/api/BOQRevised/UpdateBoqRevise?id=${id}`, payload);
  }

  getAllBoqRevised(fromDate?: string, toDate?: string, projectId?: number): Observable<any> {
    const params: string[] = [];
    if (fromDate) params.push(`FromDate=${fromDate}`);
    if (toDate) params.push(`ToDate=${toDate}`);
    if (projectId) params.push(`ProjectId=${projectId}`);
    const queryString = params.length ? `?${params.join('&')}` : '';
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetAllBOQRevise${queryString}`);
  }

  getBoqRevisedById(id: number, checkEdit: boolean = true): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetBOQRevisedById?id=${id}&checkEdit=${checkEdit}`);
  }

  deleteBoqRevised(id: number): Observable<any> {
    return this.http.delete(`${environment.apiBaseUrl}/api/BOQRevised/DeleteBOQRevised?id=${id}`);
  }

  getBoqRevisedToBeApproved(fromDate: string, toDate: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetBOQRevisedToBeApproved?fromDate=${fromDate}&toDate=${toDate}`);
  }

  getBoqRevisedByIdApprove(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetBOQRevisedByIdApprove?id=${id}`);
  }

  getBoqReviseApprovedList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetBOQReviseApprovedList`);
  }

  approveBoqRevised(id: number, payload: any): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/api/BOQRevised/ApproveBoqRevise?id=${id}`, payload);
  }

  getBoqByIdApproved(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/BOQRevised/GetBOQByIdApproved?id=${id}`);
  }

  approvedListDelete(id: number): Observable<any> {
    return this.http.delete(`${environment.apiBaseUrl}/api/BOQRevised/ApprovedListDelete?id=${id}`);
  }

  revertApproveBOQRevised(ids: number[]): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/api/BOQRevised/RevertApproveBOQRevised`, ids);
  }

  deleteSelectedBOQRevisedItems(ids: number[]): Observable<any> {
    return this.http.delete(`${environment.apiBaseUrl}/api/BOQRevised/DeleteSelectedBOQRevisedItems`, { body: ids });
  }
}
