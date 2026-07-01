// mail-setup.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environment/environment';

export interface Department {
  id: number;
  departmentName: string;
}

export interface DepartmentResponse {
  success: boolean;
  result: Department[];
}

export interface MailSetupPayload {
  id: number;
  emailAddress: string;
  emailPassword: string;
  smtpServer: string;
  smtpPort: string;
  ccMail: string;
  departmentID: number;
  enableSSL: boolean;
  active: boolean;
  createdBy: number;
  createdDt: string;
}

export interface MailSetupResponse {
  success: boolean;
  message?: string;
  result?: any;
}

export interface MailSetupByIdResponse {
  success: boolean;
  message?: string;
  result: {
    id: number;
    emailAddress: string;
    emailPassword: string;
    smtpServer: string;
    smtpPort: number;
    ccMail: string;
    departmentID: number;
    enableSSL: boolean;
     active: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class MailSetupService {
    private baseUrl = `${environment.apiBaseUrl}/api`;
  // private baseUrl = 'http://192.168.0.250:8080/cms_dev_api/api';

  constructor(private http: HttpClient) {}

  getDepartments(): Observable<DepartmentResponse> {
    return this.http.get<DepartmentResponse>(`${this.baseUrl}/GenericMaster/GetDepartment`);
  }

  // addMailSetup handles both insert (id=0) and update (id>0)
  addMailSetup(payload: MailSetupPayload): Observable<MailSetupResponse> {
    return this.http.post<MailSetupResponse>(`${this.baseUrl}/Admin/AddMailSetup`, payload);
  }

  getMailSetupById(id: number): Observable<MailSetupByIdResponse> {
    return this.http.get<MailSetupByIdResponse>(`${this.baseUrl}/Admin/MailSetupById?id=${id}`);
  }
}
