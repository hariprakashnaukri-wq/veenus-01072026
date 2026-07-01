// src/app/components/Accounts/Voucher/cash-book-reports/office-cash-book-report.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})

export class OfficeCashBookReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/AccountsReports/getCashBookOffice`;
  private readonly COMPANIES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetCompany`;

  constructor(private http: HttpClient) { }

  getCompanies(): Observable<any> {
    return this.http.get<any>(this.COMPANIES_URL).pipe(
      catchError((err) => {
        console.error('Error fetching companies:', err);
        throw err;
      })
    );
  }

  getOfficeCashBookReport(
    companyId?: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();

    if (fromDate) params = params.set('fromdate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    params = params.set('CompanyId', (companyId ?? 0).toString());

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];
        const normalizedResult = resultArray.map((item: any) => ({
          date: item.VoucherDate || item.Vocdate || item.entryDate || '',
          description: item.Descriptions || item.Description || '',
          vchType: item.VoucherType || item.VchType || '',
          vchNo: item.VoucherNo || item.VchNo || '',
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
        console.error('Error fetching office cash book report:', err);
        throw err;
      })
    );
  }
}