import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DailyWorkDoneApprovalListService {
  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getSubContractors(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`);
  }

  getToBeApprovedDPR(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWork/GetToBeApprovedDPR`);
  }

  getApprovedDPRList(fromDate: string, toDate: string, projectId?: number, subcontractorId?: number): Observable<any> {
    let url = `${environment.apiBaseUrl}/api/SubContractorDailyWork/GetDPRApprovedList?fromDate=${fromDate}&toDate=${toDate}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (subcontractorId) url += `&subcontractorId=${subcontractorId}`;
    return this.http.get(url);
  }

  revertDPRApproval(id: number): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/api/SubContractorDailyWork/RevertDPRApproval?id=${id}`, {});
  }
}
