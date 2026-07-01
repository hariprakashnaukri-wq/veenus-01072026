import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DailyWorkDoneDprNewReportService {
  private readonly BASE = `${environment.apiBaseUrl}/api`;

  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get(`${this.BASE}/GenericMaster/GetProjectBasedOnUserAllocation`).pipe(
      catchError(err => { console.error('Error fetching projects:', err); throw err; }),
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get(`${this.BASE}/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`).pipe(
      catchError(err => { console.error('Error fetching sites:', err); throw err; }),
    );
  }

  getSubContractors(): Observable<any> {
    return this.http.get(`${this.BASE}/GenericMaster/GetSubcontract`).pipe(
      catchError(err => { console.error('Error fetching subcontractors:', err); throw err; }),
    );
  }

  getHeadItems(siteId: number): Observable<any> {
    return this.http.get(`${this.BASE}/SubContractorDailyWorkNew/GetHeadNameDd?siteId=${siteId}`).pipe(
      catchError(err => { console.error('Error fetching head items:', err); throw err; }),
    );
  }

  getSubItems(projectId: number, headItemId: number): Observable<any> {
    return this.http.get(`${this.BASE}/DailyEntriesReports/GetSubNameDd?projectId=${projectId}&headItemId=${headItemId}`).pipe(
      catchError(err => { console.error('Error fetching sub items:', err); throw err; }),
    );
  }

  getPreparedBy(): Observable<any> {
    return this.http.get(`${this.BASE}/DailyEntriesReports/GetCreatedByDd`).pipe(
      catchError(err => { console.error('Error fetching prepared by:', err); throw err; }),
    );
  }

  getDprNewReport(params: {
    employeeId: number;
    projectId: number;
    siteId: number;
    headItemId: number;
    subContractorId: number;
    workType: number | string;
    subItemId: number;
    fromDate: string;
    toDate: string;
  }): Observable<any> {
    let qp = new HttpParams();
    qp = qp.set('employeeId',      params.employeeId.toString());
    qp = qp.set('projectId',       params.projectId.toString());
    qp = qp.set('siteId',          params.siteId.toString());
    qp = qp.set('headItemId',      params.headItemId.toString());
    qp = qp.set('subContractorId', params.subContractorId.toString());
    qp = qp.set('workType',        params.workType.toString());
    qp = qp.set('subItemId',       params.subItemId.toString());
    qp = qp.set('fromDate',        params.fromDate);
    qp = qp.set('toDate',          params.toDate);

    return this.http.get(`${this.BASE}/DailyEntriesReports/GetDPRNewReport`, { params: qp }).pipe(
      catchError(err => { console.error('Error fetching DPR report:', err); throw err; }),
    );
  }
}
