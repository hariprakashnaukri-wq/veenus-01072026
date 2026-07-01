import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DataMasterLabourWorkService {
  constructor(private http: HttpClient) {}

  getScales(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetScale`);
  }

  getLabourWorkList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/GetLabourWorkLoad`);
  }

  saveLabourWork(payload: any[]): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/DataMasters/AddOrUpdateDataMasterLabourWork`, payload);
  }

  removeCheck(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/DataMasterLabourWorkRemoveCheck?id=${id}`);
  }
}
