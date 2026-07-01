import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class PunchInOutReportService {
  constructor(private http: HttpClient) {}

  getCompanies(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetCompany`);
  }

  getStaffByCompany(companyId: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetCompanyBasedStaff?id=${companyId}`,
    );
  }

  getReport(
    companyId: number,
    employeeId: number | null,
    fromDate: string,
    toDate: string,
    reportType: string,
  ): Observable<any> {
    const cmpId = companyId || 0;
    const empId = employeeId || 0;
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/PunchInAndOut/GetPunchInAndOutReport` +
        `?CompanyID=${cmpId}&EmployeeId=${empId}` +
        `&FromDate=${fromDate}&ToDate=${toDate}&ReportType=${reportType}`,
    );
  }
}
