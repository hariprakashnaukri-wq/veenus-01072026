import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SiteRequestVerificationService {
  constructor(private http: HttpClient) {}

  getVerifyPendingList(): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/GetAllPreIndentVerifyPendingDetails`
    );
  }

  deletePreIndent(id: number): Observable<any> {
    return this.http.delete<any>(
      `${environment.apiBaseUrl}/api/SiteRequest/DeletePreIndent?id=${id}`
    );
  }
}
