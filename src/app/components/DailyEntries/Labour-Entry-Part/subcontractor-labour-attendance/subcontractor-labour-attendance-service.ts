import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class SubcontractorLabourAttendanceService {
  private base = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getAutoNumber(): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=NMRLabourAttendanceNo&tableName=NMRLabourAttendanceMas&formName=NMRLabourAttendance`
    );
  }

  getProjects(): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getSubContractorsByProject(projectId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    );
  }

  getLabourCategoryDetails(subcontractorId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/NMRLabourAttendance/GetLabourCategoryDetails?subcontractorId=${subcontractorId}`
    );
  }

  getAttendanceTypes(): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/NMRLabourAttendance/GetActiveLabourAttendanceType`
    );
  }

  getEmployees(): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/GenericMaster/GetEmployee`
    );
  }

  saveOrUpdate(payload: any): Observable<any> {
    return this.http.post<any>(
      `${this.base}/api/NMRLabourAttendance/AddOrUpdateNMRLabAttendance`,
      payload
    );
  }

  // Edit / View – uses the correct endpoint with CheckEdit flag
  getById(id: number, checkEdit: boolean = false): Observable<any> {
    return this.http.get<any>(
      `${this.base}/api/NMRLabourAttendance/GetNMRSubContLabAttById?LabrAttdId=${id}&CheckEdit=${checkEdit}`
    );
  }

  // List – date-range + optional project filter
  getList(fromDate: string, toDate: string, projectId: number = 0): Observable<any> {
    let url = `${this.base}/api/NMRLabourAttendance/GetAllNMRSubLabAttenance?FromDate=${fromDate}&ToDate=${toDate}`;
    if (projectId > 0) url += `&ProjectId=${projectId}`;
    return this.http.get<any>(url);
  }

  // Delete
  deleteById(id: number): Observable<any> {
    return this.http.delete<any>(
      `${this.base}/api/NMRLabourAttendance/DeleteNMRSubContLabAtt?id=${id}`
    );
  }
}
