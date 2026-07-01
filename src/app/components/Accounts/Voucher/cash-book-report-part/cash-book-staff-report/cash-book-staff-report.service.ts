// src/app/components/Accounts/Voucher/cash-book-reports/cash-book-staff-report.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class CashBookStaffReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/AccountsReports/getCashBookStaff`;
  private readonly EMPLOYEES_URL = `${environment.apiBaseUrl}/api/StaffRequisition/GetStaffDd`;

  constructor(private http: HttpClient) { }

  getStaffList(): Observable<any> {
    return this.http.get<any>(this.EMPLOYEES_URL).pipe(
      catchError((err) => {
        console.error('Error fetching employees:', err);
        throw err;
      })
    );
  }

  getCashBookStaffReport(
    staffId?: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();

    if (fromDate) params = params.set('fromdate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    params = params.set('EmployeeID', (staffId ?? 0).toString());

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map(response => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];
        const normalizedResult = resultArray.map((item: any) => ({
          date: item.VoucherDate || item.Vocdate || '',
          description: item.Descriptions || '',
          vchType: item.VoucherType || '',
          debit: item.DepitAmount || 0,
          credit: item.CreditAmount || 0,
          remarks: item.Remarks || '',
        }));

        return {
          success: response?.success || false,
          result: normalizedResult,
          message: !Array.isArray(response?.result) ? (response?.result || '') : '',
          totalDebit: response?.totalDebit || 0,
          totalCredit: response?.totalCredit || 0,
          closingBalance: response?.closingBalance || 0,
        };
      }),
      catchError(err => {
        console.error('Error fetching cash book staff report:', err);
        throw err;
      })
    );
  }
}