import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DataMasterLabourService {
  constructor(private http: HttpClient) {}

  getScales(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetScale`);
  }

  getLabourList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/GetLabourLoad`);
  }

  saveLabour(payload: any[]): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/DataMasters/AddOrUpdateDataMasterLabour`, payload);
  }

  removeCheck(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/DataMasterLabourRemoveCheck?id=${id}`);
  }
}
