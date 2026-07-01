import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import {
  MeasureHeadItemApiResponse,
  GenericListApiResponse,
  ProjectItem,
  SiteItem,
} from './boq-estimation-save-as-option.interfaces';

@Injectable({ providedIn: 'root' })
export class BoqEstimationSaveAsService {
  constructor(private http: HttpClient) {}

  getSourceProjects(): Observable<GenericListApiResponse<ProjectItem>> {
    return this.http.get<GenericListApiResponse<ProjectItem>>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getSourceSites(projectId: string): Observable<GenericListApiResponse<SiteItem>> {
    return this.http.get<GenericListApiResponse<SiteItem>>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    );
  }

  getMeasureHeadItems(projectId: string, siteId: string): Observable<MeasureHeadItemApiResponse> {
    return this.http.get<MeasureHeadItemApiResponse>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetMeasureHeadItems?projectId=${projectId}&siteId=${siteId}`
    );
  }

  getDestProjects(sourceProjectId: string): Observable<GenericListApiResponse<ProjectItem>> {
    return this.http.get<GenericListApiResponse<ProjectItem>>(
      `${environment.apiBaseUrl}/api/GenericMaster/ToProDiff?projectId=${sourceProjectId}`
    );
  }

  getDestSites(projectId: string): Observable<GenericListApiResponse<SiteItem>> {
    return this.http.get<GenericListApiResponse<SiteItem>>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    );
  }

saveAs(headItemId: number, toProjectId: number, toSiteId: number): Observable<any> {
  return this.http.post<any>(
    `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/BOQEstimationSaveAs?HeadItemId=${headItemId}&ToProjectid=${toProjectId}&ToSiteId=${toSiteId}`,
    {} // body not used by this endpoint
  );
}







}
