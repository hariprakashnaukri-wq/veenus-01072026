import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SubcontractorNmrAttendanceReportService {
  constructor(private http: HttpClient) {}

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`,
    );
  }

  getSubcontractors(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`,
    );
  }

  getSubContAttReport(
    fromDate: string,
    toDate: string,
    projectId?: number,
    siteId?: number,
    labourId?: number,
    workType?: string,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    if (projectId) params = params.set('projectId', String(projectId));
    if (siteId) params = params.set('siteId', String(siteId));
    if (labourId) params = params.set('LabourId', String(labourId));
    if (workType) params = params.set('WorkType', workType);
    if (reportType) params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/DLRRepots/SubContAttReport`,
      { params },
    );
  }
}
