import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class SubcontractorLabourAttendanceApprovalService {
  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getSubContractors(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`);
  }

  getPendingList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/NMRLabourAttendance/GetApprovalPendingNMRAttendance`);
  }

  getApprovedList(
    fromDate: string,
    toDate: string,
    projectId?: number | null,
    subcontractorId?: number | null,
  ): Observable<any> {
    let url = `${environment.apiBaseUrl}/api/NMRLabourAttendance/GetApprovedListNMRAttendance?FromDate=${fromDate}&ToDate=${toDate}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (subcontractorId) url += `&SubcontractorId=${subcontractorId}`;
    return this.http.get(url);
  }

  revertById(id: number): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/NMRLabourAttendance/RevertLabourAttndNMR?id=${id}`,
      {},
    );
  }

  deleteById(id: number): Observable<any> {
    return this.http.delete(`${environment.apiBaseUrl}/api/NMRLabourAttendance/DeleteNMRSubContLabAtt?id=${id}`);
  }
}
