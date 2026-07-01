import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Subcontractorinfoservice {

  constructor(private http: HttpClient) {

  }

getSubcontractorInfoReport(params: Record<string, any> = {}): Observable<any> {
  const query = Object.keys(params).length
    ? '?' + Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
    : '';
  return this.http.get(`${environment.apiBaseUrl}/api/MasterReports/SubContractorReport${query}`);
}

  getProjects(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

}
