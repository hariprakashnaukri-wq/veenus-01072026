import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

export interface SiteResponse {
  id: number;
  siteName: string;
  projectID: number;
  typeofWorkID: number;
  contractValue: number;
  siteAddress: string;
  nameofWork: string;
  cityID: number;
  siteStatus: string;
  startdate: string;
  opAmtRecd: number;
  opAmtExp: number;
  active: string | null;
  createdBy: number;
  createdDt: string;
  cityName: string;
  projectName: string;
  workTypeName: string;
  createdName: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

@Injectable({
  providedIn: 'root'
})
export class SiteCreationListService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) {}

getAllSites(params: { [key: string]: any } = {}): Observable<any> {
  const queryString = Object.keys(params)
    .map(k => `${k}=${params[k]}`)
    .join('&');
  const url = queryString
    ? `${this.baseUrl}/GetAllStites?${queryString}`
    : `${this.baseUrl}/GetAllStites`;

  return this.http.get<ApiResponse<SiteResponse[]>>(url).pipe(
    map(response => {
      if (response.success) {
        return response.result;
      }
      throw new Error('Failed to fetch sites');
    })
  );
}

getProjects(): Observable<any> {
  return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
}

  deleteSite(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteSiteMas?id=${id}`);
  }


    getSiteById(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/GetSiteMasByID?siteId=${id}`);
  }
}
