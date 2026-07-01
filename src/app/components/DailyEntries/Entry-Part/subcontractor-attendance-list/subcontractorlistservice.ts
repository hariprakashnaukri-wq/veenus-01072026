import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Subcontractorlistservice {

  private apiUrl = `${environment.apiBaseUrl}/api/SubContLabourAttendance`;

  constructor(private http: HttpClient) { }

  getAllSubContLabAtt(
    fromDate: string,
    toDate: string,
    projectId?: number,
    workType?: string
  ): Observable<any> {

    let params = new HttpParams()
      .set('FromDate', fromDate)
      .set('ToDate', toDate);

    if (projectId) {
      params = params.set('ProjectId', projectId);
    }

    if (workType) {
      params = params.set('WorkType', workType);
    }

    return this.http.get(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/GetAllSubContLabAtt`,
      { params }
    );
  }

  getSubContLabAttById(id: number, checkEdit: boolean = false): Observable<any> {
    const params = new HttpParams()
      .set('LabrAttdId', id.toString())
      .set('CheckEdit', checkEdit.toString());

    return this.http.get(`${environment.apiBaseUrl}/api/SubContLabourAttendance/GetSubContLabAttById`, { params });
  }

  getSubContAttImages(id: number) {
  return this.http.get<any[]>(
    `${environment.apiBaseUrl}/api/SubContLabourAttendance/GetDLRImageList?id=${id}`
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

}
