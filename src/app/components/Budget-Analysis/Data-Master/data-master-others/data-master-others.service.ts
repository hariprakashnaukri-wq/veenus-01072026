import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DataMasterOthersService {
  constructor(private http: HttpClient) {}

  getScales(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetScale`);
  }

  getOthersList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/GetOthersLoad`);
  }

  saveOthers(payload: any[]): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/DataMasters/AddOrUpdateDataMasterOthers`, payload);
  }

  removeCheck(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/DataMasterOthersRemoveCheck?id=${id}`);
  }
}
