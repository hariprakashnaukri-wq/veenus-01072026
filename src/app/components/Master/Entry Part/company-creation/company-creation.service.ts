import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CityApiResponse, CompanyApiResponse } from './company.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class CompanyCreationService {
  constructor(private http: HttpClient) { }

  getCities(): Observable<CityApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetCity`;
    return this.http.get<CityApiResponse>(apiUrl);
  }

  getCompanyById(id: number): Observable<CompanyApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetCompanyMasByID?id=${id}`;
    return this.http.get<CompanyApiResponse>(apiUrl);
  }

  createCompany(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/AddCompanyMas`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateCompany(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/AddCompanyMas`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  createCompanyWithFormData(formData: FormData): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/AddCompanyMas`;
    return this.http.post(apiUrl, formData);
  }

  updateCompanyWithFormData(formData: FormData): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/AddCompanyMas`;
    return this.http.post(apiUrl, formData);
  }
}
