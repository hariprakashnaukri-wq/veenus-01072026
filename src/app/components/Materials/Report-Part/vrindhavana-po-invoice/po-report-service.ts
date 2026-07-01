import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class PoReportService {


  constructor(private http: HttpClient) {

  }

  getPOReportMass(poId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MRNReport/GetPoReportMas`;
    return this.http.get<any>(url, { params: { PoId: poId } });
  }

  getCompanyLogoById(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetAllCompanyMas`;
    return this.http.get<any>(url);
  }

  getItemsByReportByPoID(poId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MRNReport/GetPoDetReportByPoId`;
    return this.http.get<any>(url, { params: { PoId: poId } });
  }

  getTermsAndCondition(termsAndConditionId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MaterialPurOrdMas/GetTermsAndConditionById`;
    return this.http.get<any>(url, {
      params: { termsAndConditionId: termsAndConditionId }
    });
  }

}
