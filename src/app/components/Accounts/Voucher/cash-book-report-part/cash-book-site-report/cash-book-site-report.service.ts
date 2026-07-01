// src/app/components/Accounts/Voucher/cash-book-reports/cash-book-site-report.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class CashBookSiteReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/AccountsReports/getCashBookSite`;
  private readonly PROJECTS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;

  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get<any>(this.PROJECTS_URL).pipe(
      catchError((err) => {
        console.error('Error fetching projects:', err);
        throw err;
      })
    );
  }

  getCashBookSiteReport(
    projectId?: number,
    paidFrom?: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();

    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    params = params.set('projectId', (projectId ?? 0).toString());
    if (paidFrom) params = params.set('PaidFromType', paidFrom.toString());

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];
        const normalizedResult = resultArray.map((item: any) => ({
          date: item.VoucherDate || item.Vocdate || item.entryDate || '',
          description: item.Descriptions || item.Description || '',
          vchType: item.VoucherType || item.VchType || '',
          debit: item.DepitAmount || item.Debit || 0,
          credit: item.CreditAmount || item.Credit || 0,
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
      catchError((err) => {
        console.error('Error fetching cash book site report:', err);
        throw err;
      })
    );
  }
}