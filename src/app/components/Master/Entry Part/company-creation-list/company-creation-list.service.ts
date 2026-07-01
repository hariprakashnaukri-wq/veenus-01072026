import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

export interface CompanyResponse {
  id: number;
  companyName: string;
  prefix: string;
  contactPerson: string;
  contactNo: string;
  email: string;
  companyAddress: string;
  gstno: string;
  cityID: number;
  cityName: string;
  startDate: string;
  opBalance: number;
  opBalType: string;
  website: string;
  active: string;
  createdBy: number;
  createdDt: string;
  createdName: string | null;
  logoBase64: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

@Injectable({
  providedIn: 'root'
})
export class CompanyCreationListService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) {}

  getAllCompanies(): Observable<CompanyResponse[]> {
    return this.http
      .get<ApiResponse<CompanyResponse[]>>(`${this.baseUrl}/GetAllCompanyMas`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch companies');
        })
      );
  }

  deleteCompany(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteCompanyMas?id=${id}`);
  }


  
  getCompanyById(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/GetCompanyMasById?id=${id}`);
  }
}
