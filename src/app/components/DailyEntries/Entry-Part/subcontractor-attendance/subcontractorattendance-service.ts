import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SubcontractorattendanceService {

  constructor(private http: HttpClient) { }

  getProjects(): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getSites(projectId: number): Observable<any> {
    const params = new HttpParams().set('ProjectId', projectId.toString());
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList`, { params });
  }

  getSubContractors(projectId: number): Observable<any> {
    const params = new HttpParams().set('projectId', projectId.toString()); // only projectId
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject`,
      { params }
    );
  }

  getCategories(projectId: number, subcontId: number): Observable<any> {
    const params = new HttpParams()
      .set('projectId', projectId.toString())
      .set('subcontId', subcontId.toString());

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/SubContLabcatBasedOnSubContDLR`,
      { params }
    );
  }

  generateAttendanceNo(
    projectId: number,
    fieldName: string,
    tableName: string,
    formName: string
  ): Observable<any> {

    const params = {
      projectId: projectId,
      fieldName: fieldName,
      tableName: tableName,
      formName: formName
    };

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber`,
      { params }
    );
  }


  saveAttendance(data: FormData | any): Observable<any> {
    return this.http.post(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/AddOrUpdateSubContLabAtt`,
      data
    );
  }

  getDLRImages(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/GetDLRImageList?id=${id}`
    );
  }

  deleteDLRImage(dlrId: number): Observable<any> {
    return this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SubContLabourAttendance/DeleteDLRImg?imgId=${dlrId}`
    );
  }

}
