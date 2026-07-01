import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';


@Injectable({
  providedIn: 'root',
})
export class SupplierPaymentOutstandingReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/DailyEntriesReports/SubContractorConsolidatedReport`;
  private readonly COMPANIES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetCompany`;
  private readonly COMPANY_PROJECTS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetCompanyWiseProject`;

  constructor(private http: HttpClient) { }

  getCompanies(): Observable<any> {
    return this.http.get<any>(this.COMPANIES_URL).pipe(
      catchError((err) => {
        console.error('Error fetching companies:', err);
        throw err;
      })
    );
  }

  getProjectsByCompany(companyId: number): Observable<any> {
    return this.http
      .get<any>(`${this.COMPANY_PROJECTS_URL}?CompanyId=${companyId}`)
      .pipe(
        catchError((err) => {
          console.error('Error fetching company-wise projects:', err);
          throw err;
        })
      );
  }

  getSubContractorConsolidatedReport(
    companyId: number,
    projectId: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();
    params = params.set('companyId', String(companyId ?? 0));
    params = params.set('ProjectId', String(projectId ?? 0));
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];
        const normalizedResult = resultArray.map((item: any) => ({
          sNo: item.SNo ?? 0,
          labourName: item.LabourName ?? '',
          openingAmount: item.OpeningAmount ?? 0,
          workAmount: item.WorkAmount ?? 0,
          issuePaymentAmount: item.IssuePaymentAmount ?? 0,
          whaAmount: item.WHAAmount ?? 0,
          whaIssuedAmount: item.WHAIssuedAmount ?? 0,
          tdsAmount: item.TDSAmount ?? 0,
          tdsPaidAmount: item.TDSPaidAmount ?? 0,
          gstAmount: item.GSTAmount ?? 0,
          gstIssuedAmount: item.GSTIssuedAmount ?? 0,
          balanceAmount: item.BalanceAmount ?? 0,
        }));

        const gt = response?.grandTotal ?? {};
        const grandTotal = {
          openingAmount: gt.netOpeningAmount ?? 0,
          workAmount: gt.netWorkAmount ?? 0,
          issuePaymentAmount: gt.netIssuePaymentAmount ?? 0,
          whaAmount: gt.netWHAAmount ?? 0,
          whaIssuedAmount: gt.netWHAIssuedAmount ?? 0,
          tdsAmount: gt.netTDSAmount ?? 0,
          tdsPaidAmount: gt.netTDSPaidAmount ?? 0,
          gstAmount: gt.netGSTAmount ?? 0,
          gstIssuedAmount: gt.netGSTIssuedAmount ?? 0,
          balanceAmount: gt.netBalanceAmount ?? 0,
        };

        return {
          success: response?.success || false,
          result: normalizedResult,
          grandTotal,
        };
      }),
      catchError((err) => {
        console.error('Error fetching subcontractor consolidated report:', err);
        throw err;
      })
    );
  }
}