import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class QuoteReportService {

  constructor(private http: HttpClient) { }

  getQuoteMasPrint(quoteId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MaterialQuote/GetQuoteMasPrint`;
    return this.http.get<any>(url, { params: { QuoteId: quoteId } });
  }

  getQuoteDetPrint(quoteId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MaterialQuote/GetQuoteDetPrint`;
    return this.http.get<any>(url, { params: { QuoteId: quoteId } });
  }

  getCompanyLogoById(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetAllCompanyMas`;
    return this.http.get<any>(url);
  }

}
