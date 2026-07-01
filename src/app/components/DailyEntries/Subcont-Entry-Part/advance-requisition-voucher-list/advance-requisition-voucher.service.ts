import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class AdvanceReqVoucherListService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getAllAdvanceReqVouchers(
    fromDate: string,
    toDate: string,
    projectId: number = 0
  ): Observable<any> {
    const params = new HttpParams()
      .set('fromDate', fromDate)
      .set('toDate', toDate)
      .set('projectId', projectId.toString());

    return this.http.get<any>(
      `${this.baseUrl}/api/AdvanceReqVoucher/GetAllAdvanceReqVoucher`,
      { params }
    );
  }

  deleteAdvanceReqVoucher(id: number): Observable<any> {
    return this.http.delete<any>(
      `${this.baseUrl}/api/AdvanceReqVoucher/DeleteAdvanceReqVoucher?id=${id}`
    );
  }
}
