import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DataMasterMaterialService {
  constructor(private http: HttpClient) {}

  getMaterialHeads(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`);
  }

  getMaterialsByHead(headId: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetMaterialByHead?headId=${headId}`);
  }

  getMaterialScaleAndRate(materialId: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetMaterialScaleAndRate?materialId=${materialId}`);
  }

  getMaterialList(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/GetMaterialListLoad`);
  }

  saveMaterial(payload: any[]): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/DataMasters/AddOrUpdateDataMaterial`, payload);
  }

  removeMaterialCheck(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/DataMasters/DataMasterMaterialRemoveCheck?id=${id}`);
  }
}
