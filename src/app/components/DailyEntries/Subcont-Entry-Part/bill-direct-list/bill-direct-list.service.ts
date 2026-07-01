import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class BillDirectListService {


  constructor(private http: HttpClient) { }

  getAllSubcontractors(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`);
  }

  deleteNMRBill(id: number): Observable<any> {
    return this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQty/DeleteSubContractorWorkQty?id=${id}`
    );
  }

  getSubContLabAttById(id: number, checkEdit: boolean = false): Observable<any> {
    const params = new HttpParams()
      .set('id', id.toString())
      .set('isEdit', checkEdit.toString());
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorWorkQty/GetSubContractorWorkQtyById`, { params });
  }

  getAllNMRBills(
    fromDate: string,
    toDate: string,
    projectId?: number,
    subContractorId?: number
  ): Observable<any> {
    let params = new HttpParams()
      .set('fromDate', fromDate)
      .set('toDate', toDate);

    if (projectId) params = params.set('projectId', projectId);
    if (subContractorId) params = params.set('subContractorId', subContractorId);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorWorkQty/GetAllSubContractorWorkQty`,
      { params }
    );
  }

}
