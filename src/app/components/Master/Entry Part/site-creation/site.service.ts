import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import {
  CreateUpdateSiteDto,
  GetCityResponse,
  GetProjectResponse,
  GetWorkTypeResponse,
  GetProjectWiseSiteListResponse
  // SiteList,
} from './site-creation.interfaces';
import { environment } from '../../../../../environment/environment';

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

@Injectable({
  providedIn: 'root',
})
export class SiteService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) {}

//crud
  saveSite(site: CreateUpdateSiteDto): Observable<any> {
    return this.http.post(`${this.baseUrl}/AddOrUpdateSiteMas`, site);
  }

  getAllSites(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/GetAllSiteMas`);
  }

  getSiteById(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/GetSiteMasByID?siteId=${id}`);
  }

  deleteSite(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/DeleteSiteMas/${id}`);
  }

  // Dropdown API Methods
  getWorkType(): Observable<GetWorkTypeResponse> {
    return this.http.get<GetWorkTypeResponse>(`${this.baseUrl}/GetAllActiveBuildingType`);
  }

  getCity(): Observable<GetCityResponse> {
    return this.http.get<GetCityResponse>(`${this.baseUrl}/GetCity`);
  }

  getProjects(): Observable<GetProjectResponse> {
    return this.http.get<GetProjectResponse>(`${this.baseUrl}/GetProjects`);
  }

  // Get sites by project ID
  getProjectWiseSiteList(projectId: number): Observable<GetProjectWiseSiteListResponse> {
    return this.http.get<GetProjectWiseSiteListResponse>(
      `${this.baseUrl}/GetProjectWiseSiteandCity?ProjectId=${projectId}`
    );
  }
}
