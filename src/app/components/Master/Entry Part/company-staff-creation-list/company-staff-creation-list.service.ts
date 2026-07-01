import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EmployeeApiResponse } from './company-staff-creation-list.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root'
})

export class CompanyStaffCreationListService {
  private apiUrl = `${environment.apiBaseUrl}/api/Employee`;

  constructor(private http: HttpClient) { }

getAllEmployees(params: { [key: string]: any } = {}): Observable<EmployeeApiResponse> {
  const queryString = Object.keys(params)
    .map(k => `${k}=${params[k]}`)
    .join('&');
  const url = queryString
    ? `${this.apiUrl}/GetAllEmployee?${queryString}`
    : `${this.apiUrl}/GetAllEmployee`;
  return this.http.get<EmployeeApiResponse>(url);
}

  deleteEmployee(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/DeleteEmployee?id=${id}`);
  }

  getDesignations(): Observable<any> {
  return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetDesignation`);
}

getCompanies(): Observable<any> {
  return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`);
}

getDepartments(): Observable<any> {
  return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetDepartment`);
}
}
