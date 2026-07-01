import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';


interface ApiResponse<T> {
  success: boolean;
  result?: T;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class MaterialRequestVerificationService {
  constructor(private http: HttpClient) {}

  getTobeVerified(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetAllReqordVerifyPending`;
    return this.http.get<any>(apiUrl);
  }

  getVerified(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetAllReqOrdVerifiedLst`;
    return this.http.get<any>(apiUrl);
  }

  getVerifiedById(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetReqOrdMasById/${id}`;
    return this.http.get<any>(apiUrl);
  }

  updateReqOrdMas(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/UpdateReqOrdMas/${id}`;
    return this.http.put<any>(apiUrl, payload);
  }

  deleteReqOrdMas(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/Delete/${id}`;
    return this.http.delete<any>(apiUrl);
  }
  getVerifiedWithFilters(fromDate: string, toDate: string, projectId: number | null): Observable<any> {
    const params: string[] = [`fromDate=${fromDate}`, `toDate=${toDate}`];
    if (projectId) params.push(`projectId=${projectId}`);
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/GetAllReqOrdVerifiedLst?${params.join('&')}`;
    return this.http.get<any>(apiUrl);
  }
  revertOrdMas(id: number): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${environment.apiBaseUrl}/api/MaterialReqOrdMas/Revortverification/${id}`, null);
  }
}
