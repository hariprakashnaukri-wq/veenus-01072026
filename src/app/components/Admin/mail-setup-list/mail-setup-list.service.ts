import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

export interface MailSetupResponse {
  id: number;
  emailAddress: string;
  emailPassword: string;
  smtpServer: string;
  smtpPort: number;
  ccMail: string;
  departmentID: number;
  enableSSL: boolean;
  active: boolean;
  createdBy: number;
  createdDt: string;
  departmentName: string;
  sno?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

@Injectable({
  providedIn: 'root'
})
export class MailSetupListService {
  // private readonly baseUrl = 'http://192.168.0.250:8080/cms_dev_api/api/Admin';
  // private readonly baseUrl = 'http://192.168.0.250:8080/cms_dev_api/api/Admin';
  private readonly baseUrl = `${environment.apiBaseUrl}/api/Admin`;

  constructor(private http: HttpClient) { }

  getAllMailSetup(): Observable<MailSetupResponse[]> {
    return this.http
      .get<ApiResponse<MailSetupResponse[]>>(`${this.baseUrl}/GetMailSetUpAll`, { params: { active: true } })
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch mail setup');
        })
      );
  }

  deleteMailSetup(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/RemoveMailSetup?id=${id}`);
  }

  getMailSetupById(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/MailSetupById?id=${id}`);
  }
}
