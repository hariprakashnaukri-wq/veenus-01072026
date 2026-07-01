import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class WorkorderDirectListService {

  constructor(private http: HttpClient) {}

  getAll(fromDate: string, toDate: string, projectId?: number): Observable<any> {
    let params = new HttpParams()
      .set('FromDate', fromDate)
      .set('ToDate', toDate);
    if (projectId) params = params.set('ProjectId', projectId);
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllSubcontractWorkOrderMasData`,
      { params }
    );
  }

  getById(id: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetSubcontractWorkOrderMasById?id=${id}`
    );
  }

  delete(id: number): Observable<any> {
    return this.http.delete(
      `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/DeleteWorkOrder`,
      { params: new HttpParams().set('id', id) }
    );
  }
}
