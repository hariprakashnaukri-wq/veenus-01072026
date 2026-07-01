import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DataMasterMachineryService {
  constructor(private http: HttpClient) {}

  getScales(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetScale`);
  }

  getMachineryList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/GetMachineryLoad`);
  }

  saveMachinery(payload: any[]): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/DataMasters/AddOrUpdateDataMasterMachinery`, payload);
  }

  removeCheck(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/DataMasterMachineryRemoveCheck?id=${id}`);
  }
}
