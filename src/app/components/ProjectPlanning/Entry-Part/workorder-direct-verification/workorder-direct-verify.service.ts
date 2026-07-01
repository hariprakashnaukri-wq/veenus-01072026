import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class WorkorderDirectVerifyService {

  constructor(private http: HttpClient) {}

  getPendingVerificationList(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllSubcontractWorkOrderToBeVerifyData`
    );
  }

  verifyWorkOrder(id: number, payload: any): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateWorkOrder?id=${id}`,
      payload
    );
  }
}
