import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CompanyApiResponse,
  DesignationApiResponse,
  CityApiResponse,
  DepartmentApiResponse,
  ProjectApiResponse,
  EmployeeApiResponse
} from './company-staff-creation.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class CompanyStaffCreationService {
  private baseUrl = `${environment.apiBaseUrl}/api`;

  constructor(private http: HttpClient) { }

  getCompanies(): Observable<CompanyApiResponse> {
    const apiUrl = `${this.baseUrl}/GenericMaster/GetCompany`;
    return this.http.get<CompanyApiResponse>(apiUrl);
  }

  getDesignations(): Observable<DesignationApiResponse> {
    const apiUrl = `${this.baseUrl}/GenericMaster/GetDesignation`;
    return this.http.get<DesignationApiResponse>(apiUrl);
  }

  getDepartments(): Observable<DepartmentApiResponse> {
    const apiUrl = `${this.baseUrl}/GenericMaster/GetDepartment`;
    return this.http.get<DepartmentApiResponse>(apiUrl);
  }

  getProjects(): Observable<ProjectApiResponse> {
    const apiUrl = `${this.baseUrl}/GenericMaster/GetProjects`;
    return this.http.get<ProjectApiResponse>(apiUrl);
  }

  getCities(): Observable<CityApiResponse> {
    const apiUrl = `${this.baseUrl}/GenericMaster/GetCity`;
    return this.http.get<CityApiResponse>(apiUrl);
  }

  getEmployeeById(id: number): Observable<EmployeeApiResponse> {
    const apiUrl = `${this.baseUrl}/Employee/GetBYEmployeeID?id=${id}`;
    return this.http.get<EmployeeApiResponse>(apiUrl);
  }

  getAutoNoBasedOnCompanywise(
    companyId: number,
    fieldName: string,
    tableName: string,
    formname: string
  ): Observable<any> {
    const apiUrl = `${this.baseUrl}/GenericMaster/GetAutoNoBasedOnCompanywise?companyId=${companyId}&fieldName=${encodeURIComponent(
      fieldName
    )}&tableName=${encodeURIComponent(tableName)}&formname=${encodeURIComponent(formname)}`;
    return this.http.get<any>(apiUrl);
  }

  addOrUpdateEmployee(payload: any): Observable<any> {
    const apiUrl = `${this.baseUrl}/Employee/AddOrUpdate`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }
}
