import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';


@Injectable({
  providedIn: 'root',
})
export class SupplierBillSummaryReportService {

  private readonly API_URL = `${environment.apiBaseUrl}/api/DailyEntriesReports/SubcontractorBillSummaryReport`;
  private readonly PROJECTS_URL = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
  private readonly SUBCONTRACTORS_URL = `${environment.apiBaseUrl}/api/BOQReports/GetAllActiveSubContractorName`;

  constructor(private http: HttpClient) { }

  // replace getProjects()
  getProjects(): Observable<any> {
    return this.http.get<any>(this.PROJECTS_URL).pipe(
      catchError((err) => { console.error('Error fetching projects:', err); throw err; })
    );
  }

  // replace getSuppliers() → getSubContractors()
  getSubContractors(): Observable<any> {
    return this.http.get<any>(this.SUBCONTRACTORS_URL).pipe(
      catchError((err) => { console.error('Error fetching subcontractors:', err); throw err; })
    );
  }

  // replace getSupplierBillSummaryReport()
  getSubContractorBillSummaryReport(
    projectId: number,
    subContractorId: number,
    reportType: number,
    groupBy: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (projectId) params = params.set('ProjectId', String(projectId));
    if (subContractorId) params = params.set('SubContractorId', String(subContractorId));
    params = params.set('ReportType', String(reportType));
    params = params.set('GroupBy', groupBy);

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response: any) => {
        const resultArray = Array.isArray(response?.result) ? response.result : [];

        // ── Bill Wise: API already returns subContractor -> projects -> bills.
        // Do NOT normalize into groupName/children — pass it through as-is,
        // the PDF/Excel bill-wise builders expect this exact nested shape.
        if (groupBy === 'B') {
          return {
            success: response?.success || false,
            result: resultArray,
            grandTotal: response?.grandTotal ?? {},
          };
        }

        // ── Project Wise / SubContractor Wise: normalize into groupName/children
        const normalized = resultArray.map((grp: any) => {
          const children = (grp.subContractors || []).map((c: any) => ({
            name: c.subcontractName ?? '',
            billAmount: c.billAmount ?? 0,
            advanceAmount: c.advanceAmount ?? 0,
            advanceDeductionAmount: c.advanceDeductionAmount ?? 0,
            advanceBalanceAmount: c.advanceBalanceAmount ?? 0,
            whaAmount: c.whaAmount ?? 0,
            tdsAmount: c.tdsAmount ?? 0,
            sgstAmount: c.sgstAmount ?? 0,
            cgstAmount: c.cgstAmount ?? 0,
            igstAmount: c.igstAmount ?? 0,
            holdAmount: c.holdAmount ?? 0,
            debitAmount: c.debitAmount ?? 0,
            materialDebitAmount: c.materialDebitAmount ?? 0,
            creditAmount: c.creditAmount ?? 0,
            netPayAmount: c.netPayAmount ?? 0,
            payIssuedAmount: c.payIssuedAmount ?? 0,
            payBalanceAmount: c.payBalanceAmount ?? 0,
          }));

          return {
            groupName: grp.projectName ?? grp.subContractorName ?? '',
            children,
            totalBillAmount: grp.totalBillAmount ?? 0,
            totalAdvanceAmount: grp.totalAdvanceAmount ?? 0,
            totalAdvanceDeductionAmount: grp.totalAdvanceDeductionAmount ?? 0,
            totalAdvanceBalanceAmount: grp.totalAdvanceBalanceAmount ?? 0,
            totalWHAAmount: grp.totalWHAAmount ?? 0,
            totalTDSAmount: grp.totalTDSAmount ?? 0,
            totalSGSTAmount: grp.totalSGSTAmount ?? 0,
            totalCGSTAmount: grp.totalCGSTAmount ?? 0,
            totalIGSTAmount: grp.totalIGSTAmount ?? 0,
            totalHOLDAmount: grp.totalHOLDAmount ?? 0,
            totalDebitAmount: grp.totalDebitAmount ?? 0,
            totalMaterialDebitAmount: grp.totalMaterialDebitAmount ?? 0,
            totalCreditAmount: grp.totalCreditAmount ?? 0,
            totalNetPayAmount: grp.totalNetPayAmount ?? 0,
            totalPayIssuedAmount: grp.totalPayIssuedAmount ?? 0,
            totalPayBalanceAmount: grp.totalPayBalanceAmount ?? 0,
          };
        });

        const gt = response?.grandTotal ?? {};
        const grandTotal = {
          billAmount: gt.netBillAmount ?? 0,
          advanceAmount: gt.netAdvanceAmount ?? 0,
          advanceDeductionAmount: gt.netAdvanceDeductionAmount ?? 0,
          advanceBalanceAmount: gt.netAdvanceBalanceAmount ?? 0,
          whaAmount: gt.netWHAAmount ?? 0,
          tdsAmount: gt.netTDSAmount ?? 0,
          sgstAmount: gt.netSGSTAmount ?? 0,
          cgstAmount: gt.netCGSTAmount ?? 0,
          igstAmount: gt.netIGSTAmount ?? 0,
          holdAmount: gt.netHOLDAmount ?? 0,
          debitAmount: gt.netDebitAmount ?? 0,
          materialDebitAmount: gt.netMaterialDebitAmount ?? 0,
          creditAmount: gt.netCreditAmount ?? 0,
          netPayAmount: gt.netPayAmount ?? 0,
          payIssuedAmount: gt.netPayIssuedAmount ?? 0,
          payBalanceAmount: gt.netPayBalanceAmount ?? 0,
        };

        return {
          success: response?.success || false,
          result: normalized,
          grandTotal,
        };
      }),
      catchError((err) => { console.error('Error fetching subcontractor bill summary:', err); throw err; })
    );
  }
}
