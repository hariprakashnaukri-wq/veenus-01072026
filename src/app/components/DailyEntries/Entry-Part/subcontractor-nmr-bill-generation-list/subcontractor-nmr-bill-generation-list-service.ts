import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SubcontractorNmrBillGenerationListService {


  constructor(private http: HttpClient) { }

  getAllSubcontractors(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`);
  }

  deleteNMRBill(id: number): Observable<any> {
    return this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/DeleteNMRBill?id=${id}`
    );
  }


  checkEdit(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetNMRBillById?id=${id}&CheckEdit=true`
    );
  }


  getAllNMRBills(
    fromDate: string,
    toDate: string,
    subContractorId?: number
  ): Observable<any> {

    let params = new HttpParams()
      .set('fromDate', fromDate)
      .set('toDate', toDate);

    if (subContractorId) {
      params = params.set('subContractorId', subContractorId);
    }

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetAllNMRBill`,
      { params }
    );
  }

}
