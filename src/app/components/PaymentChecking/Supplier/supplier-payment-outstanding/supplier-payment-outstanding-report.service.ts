import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';


@Injectable({
  providedIn: 'root',
})
export class SupplierPaymentOutstandingReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/DailyEntriesReports/SupplierPaymentCheckingReport`;
  private readonly COMPANIES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetCompany`;
  private readonly COMPANY_PROJECTS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetCompanyWiseProject`;
  private readonly PROJECT_SITES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList`;

  constructor(private http: HttpClient) {}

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

  getSitesByProject(projectId: number): Observable<any> {
    return this.http
      .get<any>(`${this.PROJECT_SITES_URL}?ProjectId=${projectId}`)
      .pipe(
        catchError((err) => {
          console.error('Error fetching project-wise sites:', err);
          throw err;
        })
      );
  }

  getSupplierPaymentOutstandingReport(
    companyId: number,
    projectId: number,
    siteId: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();

    params = params.set('companyId', String(companyId ?? 0));
    params = params.set('ProjectId', String(projectId ?? 0));
    params = params.set('SiteId', String(siteId ?? 0));
    if (fromDate) params = params.set('FromDate', fromDate);
    if (toDate) params = params.set('ToDate', toDate);

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];

        const normalizedResult = resultArray.map((item: any) => ({
          sNo: item.SNo ?? 0,
          supplierName: item.SupplierName ?? '',
          openingBalance: item.OpeningBalance ?? 0,
          billAmount: item.BillAmount ?? 0,
          advanceAmount: item.AdvanceAmount ?? 0,
          returnAmount: item.ReturnAmount ?? 0,
          tdsAmount: item.TDSAmount ?? 0,
          tdsPaidAmount: item.TDSPaidAmount ?? 0,
          balanceAmount: item.BalanceAmount ?? 0,
          excessAmount: item.ExcessAmount ?? 0,
          tdsBalanceAmount: item.TDSBalanceAmount ?? 0,
          totalBalanceAmount: item.TotalBalanceAmount ?? 0,
        }));

        return {
          success: response?.success || false,
          result: normalizedResult,
          message: !Array.isArray(response?.result) ? (response?.result || '') : '',
        };
      }),
      catchError((err) => {
        console.error('Error fetching supplier payment outstanding report:', err);
        throw err;
      })
    );
  }
}