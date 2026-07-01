import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DailyWorkDoneService {
  constructor(private http: HttpClient) {}

  getEntryAutoNumber(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=WorkNo&tableName=SubContractDailyWorkMas&formName=SubContractDailyWorkMas`,
    );
  }

  getProjects(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getSitesByProject(projectId: string): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`,
    );
  }

  getSubContractorsByProjectSite(projectId: string, siteId: string): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/GetSubcontractorNameDailyWrk?projectId=${projectId}&siteId=${siteId}`,
    );
  }

  getDPRDetLoad(projectId: string, siteId: string, subcontractorId: string): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/GetDPRDetLoad?projectId=${projectId}&siteId=${siteId}&subcontractorId=${subcontractorId}`,
    );
  }

  addDailyWorkDone(payload: any): Observable<any> {
    return this.http.post(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/AddDailyWorkMas`,
      payload,
    );
  }

  updateDailyWorkDone(id: number, payload: any): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/UpdateDailyWork?id=${id}`,
      payload,
    );
  }

  getAllDailyWorkDone(fromDate: string, toDate: string, projectId?: number, subcontractId?: number): Observable<any> {
    let url = `${environment.apiBaseUrl}/api/SubContractorDailyWork/GetAllDailyWorkMas?fromDate=${fromDate}&toDate=${toDate}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (subcontractId) url += `&subcontractId=${subcontractId}`;
    return this.http.get(url);
  }

  getSubContractors(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`);
  }

  getSubContractorsByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`,
    );
  }

  getDPRDetById(id: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/GetDPRDetById?id=${id}`,
    );
  }

  deleteDailyWorkDone(id: number): Observable<any> {
    return this.http.delete(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/DeleteDailyWork?id=${id}`,
    );
  }

  revertDPRApproval(id: number): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/RevertDPRApproval?id=${id}`,
      {},
    );
  }

}
