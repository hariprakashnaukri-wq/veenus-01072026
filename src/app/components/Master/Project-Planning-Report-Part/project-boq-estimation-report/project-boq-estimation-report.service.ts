import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class ProjectBoqEstimationReportService {
  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`,
    );
  } 

  getBoqMainHeads(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/getAllBOQMainHeadActive`,
    );
  }

  getBoqHeadItems(projId: number, siteId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetHeadItemName?projId=${projId}&siteId=${siteId}`,
    );
  }

  getBoqEstimationReport(
    projectId: number,
    siteId: number,
    headId?: number | null,
    mainheadId?: number | null,
  ): Observable<any> {
    let url = `${environment.apiBaseUrl}/api/BOQReports/BoqEstimation?projectId=${projectId}&siteId=${siteId}`;
    if (headId) url += `&headId=${headId}`;
    if (mainheadId) url += `&mainheadId=${mainheadId}`;
    return this.http.get<any>(url);
  }
}
