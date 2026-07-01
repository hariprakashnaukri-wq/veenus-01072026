import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SiteRequestApprovalListService {
  constructor(private http: HttpClient) {}

  getTobeApproved(): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/GetAllTobePreIndentApproval`
    );
  }

  getApprovedWithFilters(fromDate: string, toDate: string, projectId: number | null): Observable<any> {
    const params: string[] = [`fromDate=${fromDate}`, `toDate=${toDate}`];
    if (projectId) params.push(`projectId=${projectId}`);
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/GetAllPreIndentApprovedLst?${params.join('&')}`
    );
  }

  deletePreIndent(id: number): Observable<any> {
    return this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/DeletePreIndent?id=${id}`
    );
  }

  revertApproval(id: number): Observable<any> {
    return this.http.put<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/RevertPreIndentApprovalById?id=${id}`,
      null
    );
  }
}
