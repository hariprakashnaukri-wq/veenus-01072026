import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DataMasterOverheadService {
  constructor(private http: HttpClient) {}

  getScales(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetScale`);
  }

  getOverheadList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/GetOverheadsLoad`);
  }

  saveOverhead(payload: any[]): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/DataMasters/AddOrUpdateDataMasterOverheads`, payload);
  }

  removeCheck(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/DataMasterOverheadsRemoveCheck?id=${id}`);
  }
}
