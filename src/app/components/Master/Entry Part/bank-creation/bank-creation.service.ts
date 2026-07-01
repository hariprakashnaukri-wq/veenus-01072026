import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CompanyApiResponse, BankApiResponse, bankApiResponse } from './bank-creation.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class BankCreationService {
  constructor(private http: HttpClient) { }

  getCompanies(): Observable<CompanyApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetCompany`;
    return this.http.get<CompanyApiResponse>(apiUrl);
  }

  getbank(): Observable<bankApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetBank`;
    return this.http.get<bankApiResponse>(apiUrl);
  }

  getBankById(id: number): Observable<BankApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/CompanyBankDetail/GetCompanyBankDetailByID?id=${id}`;
    return this.http.get<BankApiResponse>(apiUrl);
  }

  createBank(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/CompanyBankDetail/AddCompanyBankDetails`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateBank(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/CompanyBankDetail/AddCompanyBankDetails`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }
}
