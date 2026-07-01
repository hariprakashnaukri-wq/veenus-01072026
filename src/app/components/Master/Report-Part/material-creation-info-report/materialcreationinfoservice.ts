import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface MaterialHeadItem {
  id: number;
  materialHeadName: string;
}

@Injectable({
  providedIn: 'root',
})
export class MaterialCreationInfoService {

  constructor(private http: HttpClient) { }

  getMaterialHeadItems(): Observable<MaterialHeadItem[]> {
    return this.http
      .get<{ success: boolean; result: MaterialHeadItem[] }>(
        `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`
      )
      .pipe(
        map(response => (response.success ? response.result : []))
      );
  }

  getMaterialCreationInfoReport(materialHeadId?: number): Observable<any> {
    const url = materialHeadId
      ? `${environment.apiBaseUrl}/api/MasterReports/MaterialInfoReport?MaterialHeadId=${materialHeadId}`
      : `${environment.apiBaseUrl}/api/MasterReports/MaterialInfoReport`;
    return this.http.get(url);
  }

}
