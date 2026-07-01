import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';


@Injectable({
  providedIn: 'root',
})
export class SupplierBillSummaryReportService {
  private readonly API_URL = `${environment.apiBaseUrl}/api/DailyEntriesReports/SupplierBillSummaryReport`;
  private readonly PROJECTS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
  private readonly SUPPLIERS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;

  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get<any>(this.PROJECTS_URL).pipe(
      catchError((err) => {
        console.error('Error fetching projects:', err);
        throw err;
      })
    );
  }

  getSuppliers(): Observable<any> {
    return this.http.get<any>(this.SUPPLIERS_URL).pipe(
      catchError((err) => {
        console.error('Error fetching suppliers:', err);
        throw err;
      })
    );
  }

  getSupplierBillSummaryReport(
    projectId: number,
    siteId: number,
    supplierId: number,
    reportType: number,
    groupBy: string,
  ): Observable<any> {
    let params = new HttpParams();

    params = params.set('ProjectId', String(projectId ?? 0));
    params = params.set('SiteId', String(siteId ?? 0));
    params = params.set('SupplierId', String(supplierId ?? 0));
    params = params.set('ReportType', String(reportType ?? 1));
    params = params.set('GroupBy', groupBy || 'P');

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];

        // GroupBy = 'P' -> each group is a project with a `suppliers` array
        // GroupBy = 'S' -> each group is a supplier with a `projects` array
        const isProjectWise = (groupBy || 'P') === 'P';

        const normalizedGroups = resultArray.map((grp: any) => {
          const children = isProjectWise ? (grp.suppliers || []) : (grp.projects || []);

          const normalizedChildren = children.map((c: any, idx: number) => ({
            sno: idx + 1,
            name: isProjectWise ? (c.supplierName || '') : (c.projectName || ''),
            siteName: c.siteName || '',
            advanceAmount: c.advanceAmount || 0,
            advanceDeductionAmount: c.advanceDeductionAmount || 0,
            balanceAdvanceAmount: c.balanceAdvanceAmount || 0,
            billAmount: c.billAmount || 0,
            netPayAmount: c.netPayAmount || 0,
            payIssueAmount: c.payIssueAmount || 0,
            balancePayIssueAmount: c.balancePayIssueAmount || 0,
          }));

          return {
            groupName: isProjectWise ? (grp.projectName || '') : (grp.supplierName || ''),
            totalAdvanceAmount: grp.totalAdvanceAmount || 0,
            totalAdvanceDeductionAmount: grp.totalAdvanceDeductionAmount || 0,
            totalBalanceAdvanceAmount: grp.totalBalanceAdvanceAmount || 0,
            totalBillAmount: grp.totalBillAmount || 0,
            totalNetPayAmount: grp.totalNetPayAmount || 0,
            totalPayIssueAmount: grp.totalPayIssueAmount || 0,
            totalBalancePayIssueAmount: grp.totalBalancePayIssueAmount || 0,
            children: normalizedChildren,
          };
        });

        return {
          success: response?.success || false,
          result: normalizedGroups,
          message: !Array.isArray(response?.result) ? (response?.result || '') : '',
        };
      }),
      catchError((err) => {
        console.error('Error fetching supplier bill summary report:', err);
        throw err;
      })
    );
  }
}