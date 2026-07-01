import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class Siteinfoservice {

  constructor(private http: HttpClient) { }

  getProjectsBasedOnUserAllocation(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

getSiteInfoReport(paramsList: string[]): Observable<any> {
  const query = paramsList.length ? '?' + paramsList.join('&') : '';
  return this.http.get(`${environment.apiBaseUrl}/api/MasterReports/SiteInfoReport${query}`);
}

}
