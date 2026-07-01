import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class MrnReposervice {

  constructor(private http: HttpClient) { }

  getProjectNames(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjects`;
    return this.http.get<any>(url);
  }

  getMaterialNames(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterials`;
    console.log(url);
    return this.http.get<any>(url);
  }

  getSitesByProject(projectId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<any>(url);
  }

  getMaterialHeads(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`;
    return this.http.get<any>(url);
  }

  getMaterialSubHeads(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetAllMaterialSubMas`;
    return this.http.get<any>(url);
  }

  getMaterialSubHeadsByHead(headId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetMaterialSubByHead?HeadId=${headId}`;
    return this.http.get<any>(url);
  }

  getMrnReport(
    fromDate: string,
    toDate: string,
    projectId: number | null,
    materialId: number | null,
    siteId?: number | null,
    materialHeadId?: number | null,
    materialSubId?: number | null,
  ): Observable<any> {

    let params = new HttpParams()
      .set('fromDate', fromDate)
      .set('toDate', toDate);

    if (projectId !== null && projectId !== undefined) params = params.set('projectId', projectId.toString());
    if (materialId !== null && materialId !== undefined) params = params.set('materialId', materialId.toString());
    if (siteId) params = params.set('siteId', siteId.toString());
    if (materialHeadId) params = params.set('materialHeadId', materialHeadId.toString());
    if (materialSubId) params = params.set('materialSubId', materialSubId.toString());

    return this.http.get(
      `${environment.apiBaseUrl}/api/MRNReport/GetAllMrnReport`,
      { params }
    );
  }

}

