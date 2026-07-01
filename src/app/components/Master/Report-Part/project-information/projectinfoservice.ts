import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import { GetCompanyResponse } from '../../Entry Part/project-creation/project-creation.interfaces';

@Injectable({
  providedIn: 'root',
})
export class Projectinfoservice {

  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) {

  }

  getProjectReport(url: string): Observable<any> {
    // const apiUrl = `${environment.apiBaseUrl}/api/MasterReports/ProjectInfoReport`;
    return this.http.get<any>(url);
  }

getCompany(): Observable<any> {
  return this.http.get<any>(`${this.baseUrl}/GetCompany`);
}



}
