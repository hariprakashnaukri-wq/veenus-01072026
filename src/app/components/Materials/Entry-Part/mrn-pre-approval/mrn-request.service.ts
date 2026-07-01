import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import { MaterialPreApprovalRequestPayload } from './mrn-pre-approval.interfaces';

@Injectable({
  providedIn: 'root',
})
export class MaterialRequestVerificationService {
  private readonly apiBaseUrl = `${environment.apiBaseUrl}/api/MaterialPreApprovalRequest`;

  constructor(private http: HttpClient) {}

  getTobeVerified(): Observable<any> {
    return this.http.get<any>(`${this.apiBaseUrl}/GetAllTobePreApproval`);
  }

  updateFinalApprovalMas(id: number, payload: MaterialPreApprovalRequestPayload): Observable<any> {
    return this.http.put<any>(`${this.apiBaseUrl}/${id}`, payload);
  }

  revertApproval(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiBaseUrl}/RevertApproval/${id}`);
  }
}
