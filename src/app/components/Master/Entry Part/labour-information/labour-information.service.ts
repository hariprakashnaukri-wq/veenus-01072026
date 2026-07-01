import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class LabourInformationService {
  constructor(private http: HttpClient) {}

  getAutoNo(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoWithoutyearwise?fieldName=LabourNo&tableName=LabourNMRInfoMas&formName=LabourNMRInfoMas`
    );
  }

  getSubContractors(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/BOQReports/GetAllActiveSubContractorName`
    );
  }

  getLabourCategories(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetActiveLabourCategoryDd`
    );
  }

  getCities(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetCity`);
  }

  getLabourById(id: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetLabourNMRInfoById?id=${id}`
    );
  }

  saveLabour(payload: any): Observable<any> {
    return this.http.post(
      `${environment.apiBaseUrl}/api/GenericMaster/AddOrUpdateLabourNMRInfo`,
      payload
    );
  }
}
