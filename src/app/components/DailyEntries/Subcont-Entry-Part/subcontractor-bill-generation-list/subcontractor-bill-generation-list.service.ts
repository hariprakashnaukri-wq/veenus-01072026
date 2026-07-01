import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class SubcontractorBillGenerationListService {
  constructor(private http: HttpClient) {}

  getAll(fromDate?: string, toDate?: string, projectId?: number, subContractorId?: number): Observable<any> {
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${fromDate}`);
    if (toDate) params.push(`toDate=${toDate}`);
    if (projectId) params.push(`projectId=${projectId}`);
    if (subContractorId) params.push(`subContractorId=${subContractorId}`);
    const qs = params.length ? `?${params.join('&')}` : '';
    return this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetAllSubContractorWorkQty${qs}`);
  }

  getById(id: number, isEdit: boolean): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetSubContractorWorkQtyById?id=${id}&isEdit=${isEdit}`);
  }

  delete(id: number): Observable<any> {
    return this.http.delete<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/DeleteSubContractorWorkQty?id=${id}&isList=true`);
  }
}
