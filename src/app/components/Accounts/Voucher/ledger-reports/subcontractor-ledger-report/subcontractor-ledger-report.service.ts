import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SubContractorLedgerReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/AccountsReports/GetSubContractorLedgerReport`;
  private readonly SITES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetAllSiteMas`;
  private readonly SUBCONTRACTORS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`;
  private readonly PROJECTS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
  private readonly COMPANIES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetCompany`;
  private readonly PROJECT_SITES_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList`;



  constructor(private http: HttpClient) { }

  getProjects(): Observable<any> {
    return this.http.get<any>(this.PROJECTS_URL).pipe(
      catchError((err) => {
        console.error('Error fetching projects:', err);
        throw err;
      })
    );
  }

  getCompanies(): Observable<any> {
    return this.http.get<any>(this.COMPANIES_URL).pipe(
      catchError((err) => {
        console.error('Error fetching companies:', err);
        throw err;
      })
    );
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get<any>(`${this.PROJECT_SITES_URL}?ProjectId=${projectId}`).pipe(
      catchError((err) => {
        console.error('Error fetching project sites:', err);
        throw err;
      })
    );
  }

  getSites(): Observable<any> {
    return this.http.get<any>(this.SITES_URL).pipe(
      catchError((err) => {
        console.error('Error fetching sites:', err);
        throw err;
      })
    );
  }

getSubContractors(): Observable<any> {
  return this.http.get<any>(this.SUBCONTRACTORS_URL).pipe(
    catchError((err) => {
      console.error('Error fetching subcontractors:', err);
      throw err;
    })
  );
}

  getSubContractorLedgerReport(
    type: string,
    typeOfWork: number,
    filterTypeId: number,
    siteId: number,
    subContractorId: number,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    let params = new HttpParams();

    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    params = params.set('Type', type);
    params = params.set('TypeOfWrk', String(typeOfWork ?? 1));
    params = params.set('FilterTypeId', String(filterTypeId ?? 0));
    params = params.set('SiteId', String(siteId ?? 0));
    params = params.set('subContractorId', String(subContractorId ?? 0));

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];
        const normalizedResult = resultArray.map((item: any) => ({
          date: item.Dates || item.VoucherDate || item.Vocdate || item.entryDate || item.Date || '',
          description: item.Particulars || item.Descriptions || item.Description || '',
          vchType: item.Voctype || item.VoucherType || item.VchType || '',
          debit: item.DebitAmount || item.DepitAmount || item.Debit || 0,
          credit: item.CreditAmount || item.Credit || 0,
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
        console.error('Error fetching subcontractor ledger report:', err);
        throw err;
      })
    );
  }
}
