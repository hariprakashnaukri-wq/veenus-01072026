import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class PoBillReportService {

  constructor(private http: HttpClient) { }

  /** Master-level bill data: supplier, company, totals, taxes, etc. */
  getPOBillReportMas(poId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/PurchaseOrderBillPrintMas`;
    return this.http.get<any>(url, { params: { PoId: poId } });
  }

  /** Line-item detail data for the bill. */
  getPOBillReportDet(poId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/MaterialPurOrdBill/PurchaseOrderBillPrintDet`;
    return this.http.get<any>(url, { params: { PoId: poId } });
  }

  /** Fallback company logo lookup, same as the PO report service — used only if the Mas record has no logo. */
  getCompanyLogoById(): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetAllCompanyMas`;
    return this.http.get<any>(url);
  }

}
