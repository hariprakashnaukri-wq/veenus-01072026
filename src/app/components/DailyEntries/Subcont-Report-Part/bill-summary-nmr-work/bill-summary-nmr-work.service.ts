import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class BillSummaryNmrWorkService {
  private readonly API_URL        = `${environment.apiBaseUrl}/api/DailyEntriesReports/SubcontractorNMRBillSummaryWork`;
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

  getNMRBillSummaryWork(
    projectId: number = 0,
    subContractorId: number = 0,
    reportOption: number = 0,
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

        // Strip the pre-computed grand total row (last element has netBillAmount but no group key)
        const isGroupRow = (item: any) =>
          reportType === 'P' ? item.projectName !== undefined : item.subcontractName !== undefined;

        const grouped = raw.filter(isGroupRow);

        if (!grouped.length) {
          return { success: false, result: [], message: 'No Records Found' };
        }

        return { success: true, result: grouped };
      }),
      catchError(err => { console.error('Error fetching NMR Bill Summary:', err); throw err; })
    );
  }
}
