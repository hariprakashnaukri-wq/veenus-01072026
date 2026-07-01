import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class StaffAttendanceReportService {
  constructor(private http: HttpClient) {}

  getCompanies(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`);
  }

  getReport(companyId: number, fromDate: string, toDate: string, type: string, clientType: string): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/PayRollReport/StaffAttendanceReport` +
        `?CompanyID=${companyId}&FromDate=${fromDate}&ToDate=${toDate}&Type=${type}&ClientType=${clientType}`,
    );
  }
}
