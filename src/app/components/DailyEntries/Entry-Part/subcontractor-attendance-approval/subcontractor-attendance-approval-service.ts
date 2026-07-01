import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SubcontLabourAttendanceApprovalService {
  constructor(private http: HttpClient) { }

  getToBeApproved(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContLabourAttendance/GetToBeApproved`);
  }

  getSubContLabAttById(id: number, checkEdit?: boolean): Observable<any> {

    const params = new HttpParams()
      .set('LabrAttdId', id)
      .set('CheckEdit', checkEdit ? 'true' : 'false');

    if (checkEdit !== undefined) {
      params.set('CheckEdit', checkEdit.toString());
    }

    return this.http.get(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/GetSubContLabAttById`,
      { params }
    );
  }

  deleteSubContLabAtt(id: number): Observable<any> {

    const params = new HttpParams()
      .set('id', id);

    return this.http.delete(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/DeleteSubContLabAtt`,
      { params }
    );
  }

  getSubContAttImages(id: number) {
  return this.http.get<any[]>(
    `${environment.apiBaseUrl}/api/SubContLabourAttendance/GetDLRImageList?id=${id}`
  );
}

  getApprovedList(fromDate?: string, toDate?: string, projectId?: number, subContractorId?: number) {
    let params: any = {};
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;
    if (projectId) params.projectId = projectId;
    if (subContractorId) params.subContractorId = subContractorId;

    return this.http.get<any>(`${environment.apiBaseUrl}/api/SubContLabourAttendance/GetApprovedList`, { params });
  }

  revertApproved(SubContLabAttndId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubContLabourAttendance/RevertApprove?SubContLabAttndId=${SubContLabAttndId}`;
    return this.http.put<any>(url, {});  // PUT request with empty body
  }

}
