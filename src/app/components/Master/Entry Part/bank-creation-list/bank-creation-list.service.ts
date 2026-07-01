import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BankDetailApiResponse } from './bank-creation-list.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class BankCreationListService {
  private apiUrl = `${environment.apiBaseUrl}/api/CompanyBankDetail`;

  constructor(private http: HttpClient) { }

  getAllBankDetails(): Observable<BankDetailApiResponse> {
    return this.http.get<BankDetailApiResponse>(`${this.apiUrl}/GetAllCompanyBankDetails`);
  }

  deleteBankDetail(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/DeleteCompanyBankDetails?id=${id}`);
  }

  
  getBankById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/GetCompanyBankDetailByID?id=${id}`);
  }
}
