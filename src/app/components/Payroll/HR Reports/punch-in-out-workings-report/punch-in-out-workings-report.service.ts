import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class PunchInOutWorkingsReportService {
  constructor(private http: HttpClient) {}

  getCompanies(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`);
  }

  getEmployeesByCompany(companyId: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetEmployee?CompanyId=${companyId}`,
    );
  }

  getReport(
    companyId: number,
    employeeId: number | null,
    fromDate: string,
    toDate: string,
    reportType: string,
  ): Observable<any> {
    const empId = employeeId || 0;
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/PayRollReport/PunchInOutWorkingReport` +
        `?CompanyId=${companyId}&employeeId=${empId}` +
        `&FromDate=${fromDate}&ToDate=${toDate}&reportType=${reportType}`,
    );
  }
}
