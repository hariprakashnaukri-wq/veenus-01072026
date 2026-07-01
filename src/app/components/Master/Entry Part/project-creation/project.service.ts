// services/project.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable, of } from 'rxjs';
import {
  CreateUpdateProjectDto,
  GetCityResponse,
  GetCompanyResponse,
  GetEmployeeResponse,
  GetWorkTypeResponse,
  ProjectDetailResponse,
  ProjectList,
} from './project-creation.interfaces';
import { MOCK_PROJECTS } from '../project-creation-list/mock-projects';
import { environment } from '../../../../../environment/environment';

export interface ProjectResponse {
  id: number;
  projectName: string;
  prefix: string | null;
  companyID: number;
  typeofWorkID: number;
  contactPerson: string | null;
  contactNo: string | null;
  projectAddress: string | null;
  cityID: number;
  projectStatus: string | null;
  startingDate: string;
  projectInchargeID: number;
  active: boolean | null;
  createdBy: number;
  createdDt: string;

  cityName: string | null;
  companyName: string | null;
  workTypeName: string | null;
  projectInchargeName: string | null;
  createdName: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export type GetCompanyWiseProjectResponse = ApiResponse<ProjectResponse[]>;
export type GetAllProjectsResponse = ApiResponse<ProjectResponse[]>;

@Injectable({
  providedIn: 'root',
})
export class ProjectService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) { }

  getCompanyWiseProject(companyId: number): Observable<GetCompanyWiseProjectResponse> {
    const url = `${this.baseUrl}/GetCompanyWiseProject`;
    const params = new HttpParams().set('CompanyId', companyId.toString());
    return this.http.get<GetCompanyWiseProjectResponse>(url, { params });
  }

  getAllProjects(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/GetAllProjectMas`);
  }

  getAllProjectsList(params: { [key: string]: any } = {}): Observable<any> {
  const queryString = Object.keys(params)
    .map(k => `${k}=${params[k]}`)
    .join('&');
  const url = queryString
    ? `${this.baseUrl}/GetAllProjectMas?${queryString}`
    : `${this.baseUrl}/GetAllProjectMas`;
  return this.http.get<any>(url);
}


  saveProject(project: CreateUpdateProjectDto): Observable<any> {
    return this.http.post(`${this.baseUrl}/AddOrUpdateProjectMas`, project);
  }

  getProjectById(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/GetProjectMasByID?id=${id}`).pipe(
      map((res: any) => {
        // Return the full response so component can handle new structure
        return res;
      })
    );
  }

  deleteProject(id: number): Observable<any> {
    const params = new HttpParams().set('id', id.toString());
    return this.http.delete(`${this.baseUrl}/DeleteProjectMas`, { params });
  }

  // DropDown API Methods
  getWorkType(): Observable<GetWorkTypeResponse> {
    return this.http.get<GetWorkTypeResponse>(`${this.baseUrl}/GetAllActiveBuildingType`);
  }

  getCompany(): Observable<GetCompanyResponse> {
    return this.http.get<GetCompanyResponse>(`${this.baseUrl}/GetCompany`);
  }

  getCity(): Observable<GetCityResponse> {
    return this.http.get<GetCityResponse>(`${this.baseUrl}/GetCity`);
  }

  getEmployee(): Observable<GetEmployeeResponse> {
    return this.http.get<GetEmployeeResponse>(`${this.baseUrl}/GetEmployee`);
  }
}
