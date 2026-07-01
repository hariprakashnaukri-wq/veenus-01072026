import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class StaffRequisitionListService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getAllStaffRequisitions(
    fromDate: string,
    toDate: string,
    staffId: number = 0
  ): Observable<any> {
    const params = new HttpParams()
      .set('fromDate', fromDate)
      .set('toDate', toDate)
      .set('StaffId', staffId.toString());

    return this.http.get<any>(
      `${this.baseUrl}/api/StaffRequisition/GetAllStaffRequisitionSlip`,
      { params }
    );
  }

  deleteStaffRequisition(id: number): Observable<any> {
    return this.http.delete<any>(
      `${this.baseUrl}/api/StaffRequisition/DeleteStaffRequisitionSlip?id=${id}&InList=true`
    );
  }
}
