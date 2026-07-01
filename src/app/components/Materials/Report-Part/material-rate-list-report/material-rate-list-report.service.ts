import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MaterialRateListReportService {
  constructor(private http: HttpClient) {}

  getMaterialHeadItems(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`,
    );
  }

  getMaterialLastRateReportList(
    materialHeadId: number,
    materialName?: string,
  ): Observable<any> {
    let params = new HttpParams();
    params = params.set('MaterialHeadID', String(materialHeadId));
    if (materialName) params = params.set('MaterialName', materialName);

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/InwardReport/GetMaterialLastRateReportList`,
      { params },
    );
  }
}
