import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SupplierBillSummaryReportService {
  constructor(private http: HttpClient) {}

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`,
    );
  }

  getAllSuppliers(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SupplierMas/GetAllSupplierMas`,
    );
  }

  getSupplierBillSummaryReport(
    fromDate?: string,
    toDate?: string,
    projectId?: number,
    supplierId?: number,
    reportType?: string,
  ): Observable<any> {
    let params = new HttpParams();
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    if (projectId) params = params.set('projectId', String(projectId));
    if (supplierId) params = params.set('supplierId', String(supplierId));
    if (reportType) params = params.set('ReportType', reportType);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/POReport/GetAllSupplierReport`,
      { params },
    );
  }
}
