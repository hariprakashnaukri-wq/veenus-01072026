import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class StaffRequisitionReportService {
  constructor(private http: HttpClient) { }

  getStaffList(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetEmployee`).pipe(
      map((res: any) => ({
        ...res,
        result: (res?.result || []).map((e: any) => ({
          id: e.id,
          staffName: (e.employeeName || e.staffName || '').trim(),
        })),
      }))
    );
  }

  getStaffRequisitionReport(
    empId?: number,
    type?: string,
    fromDate?: string,
    toDate?: string,
  ): Observable<any> {
    const params: any = { Type: type || 'L' };
    if (empId) params['EmpId'] = empId;
    if (fromDate) params['FromDate'] = fromDate;
    if (toDate) params['ToDate'] = toDate;

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/PayRollReport/StaffRequistionSlipReport`,
      { params }
    );
  }
}
