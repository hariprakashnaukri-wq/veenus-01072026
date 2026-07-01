import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import { GenericListApiResponse, ProjectItem, SiteItem, HeadItemBySite, ToHeadItem } from './boq-head-to-head-save-as-option.interfaces';

@Injectable({ providedIn: 'root' })
export class BoqHeadToHeadSaveAsService {
  constructor(private http: HttpClient) {}

  getProjects(): Observable<GenericListApiResponse<ProjectItem>> {
    return this.http.get<GenericListApiResponse<ProjectItem>>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getSitesByProject(projectId: string): Observable<GenericListApiResponse<SiteItem>> {
    return this.http.get<GenericListApiResponse<SiteItem>>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    );
  }

  getHeadItemsBySite(siteId: string): Observable<GenericListApiResponse<HeadItemBySite>> {
    return this.http.get<GenericListApiResponse<HeadItemBySite>>(
      `${environment.apiBaseUrl}/api/BOQRevised/GetHeadItemBySite?siteId=${siteId}`
    );
  }

  getToHeadItemsBySite(siteId: string): Observable<GenericListApiResponse<ToHeadItem>> {
    return this.http.get<GenericListApiResponse<ToHeadItem>>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/ToHeadItemLoad?siteId=${siteId}`
    );
  }

  saveAs(headItemId: number, toHeadItemId: number): Observable<any> {
    return this.http.post<any>(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/BOQHeadtoHeadSaveAs?HeadItemId=${headItemId}&ToHeadItemId=${toHeadItemId}`,
      {} // body not used by this endpoint
    );
  }
}
