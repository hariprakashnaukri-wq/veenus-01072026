import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class BillSummaryRateWorkService {
  private readonly API_URL        = `${environment.apiBaseUrl}/api/DailyEntriesReports/SubcontractorRateBillSummaryWork`;
  private readonly PROJECTS_URL   = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
  private readonly SUBCONT_URL    = `${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`;

  constructor(private http: HttpClient) {}

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get<any>(this.PROJECTS_URL).pipe(
      catchError(err => { console.error('Error fetching projects:', err); throw err; })
    );
  }

  getSubcontractors(): Observable<any> {
    return this.http.get<any>(this.SUBCONT_URL).pipe(
      catchError(err => { console.error('Error fetching subcontractors:', err); throw err; })
    );
  }

  getRateBillSummaryWork(
    projectId: number = 0,
    subContractorId: number = 0,
    reportOption: number = 1,
    reportType: string = 'P',
  ): Observable<any> {
    let params = new HttpParams();
    params = params.set('projectId',       projectId.toString());
    params = params.set('subcontractorId', subContractorId.toString());
    params = params.set('reportOption',    reportOption.toString());
    params = params.set('reportType',      reportType);

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map(response => {
        if (!response?.success) {
          return { success: false, result: [], message: response?.result || '' };
        }

        const raw: any[] = Array.isArray(response.result) ? response.result : [];

        // The grand total row lacks standard group keys and has grand total fields
        const isGrandTotalRow = (item: any) =>
          item.projectName === undefined &&
          item.subcontractName === undefined &&
          item.subContractorName === undefined &&
          item.subcontractorName === undefined &&
          (item.netBillAmount !== undefined || item.netPayAmount !== undefined || item.netPayIssueAmount !== undefined);

        const grandTotal = raw.find(isGrandTotalRow) || null;
        const grouped = raw.filter(item => !isGrandTotalRow(item));

        if (!grouped.length) {
          return { success: false, result: [], message: 'No Records Found' };
        }

        return { success: true, result: grouped, grandTotal };
      }),
      catchError(err => { console.error('Error fetching Rate Bill Summary:', err); throw err; })
    );
  }
}

