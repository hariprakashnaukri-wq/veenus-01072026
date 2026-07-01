import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class WorkorderDirectApproveService {

  constructor(private http: HttpClient) {}

  getPendingApprovalList(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllSubcontractWorkOrderVerifyData`
    );
  }

  getApprovedList(fromDate: string, toDate: string, projectId: number, subcontractorId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllSubcontractWorkOrderApproveData`,
      { params: new HttpParams()
          .set('fromDate', fromDate)
          .set('toDate', toDate)
          .set('projectId', projectId)
          .set('subcontractorId', subcontractorId)
      }
    );
  }

  approveWorkOrder(id: number, payload: any): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateWorkOrder?id=${id}`,
      payload
    );
  }
}
