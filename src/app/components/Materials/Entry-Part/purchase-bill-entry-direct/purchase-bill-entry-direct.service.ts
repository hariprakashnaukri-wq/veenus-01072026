import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class PurchaseBillEntryDirectService {
  private apiUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  getProjects(userId: number = 1, userType: string = 'A'): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getSitesByProject(projectId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`);
  }

  getAllSuppliers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/SupplierMas/GetAllSupplierMas`);
  }

  getStockAndBalQty(projectId: number, siteId: number, materialId: number): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectID=${projectId}&siteId=${siteId}&materialId=${materialId}`
    );
  }

  getItems(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/GenericMaster/GetMaterials`);
  }

  generateNextBillNo(projectId?: number): Observable<any> {
    let url = `${this.apiUrl}/api/GenericMaster/GetAutoNumber?fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas`;
    return this.http.get(url);
  }

  savePurchaseBill(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/api/MaterialPurOrdBillDirect/AddmaterialPurOrdBillMasDirect`, payload);
  }

  updatePurchaseBill(id: number, payload: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/api/MaterialPurOrdBillDirect/UpdatematerialPurOrdBillMasDirect?id=${id}`, payload);
  }

  getPurchaseBillById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/MaterialPurOrdBillDirect/GetbyIdMaterialPurchaseOrdBillDirect?id=${id}`);
  }

  deletePurchaseBill(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/api/MaterialPurOrdBillDirect/DeletematerialPurOrdBillMasDirect?id=${id}`);
  }

  getScaleName(materialId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`);
  }

  getCompanies(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/GenericMaster/GetCompany`);
  }

  getBillNoByCompany(companyId: number, entryDate: string): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/api/GenericMaster/GetAutoNoCompanyWiseWithYearPo?CompanyId=${companyId}&fieldName=BillNo&tableName=MaterialPurOrdBillMas&formName=MaterialPurOrdBillMas&EntryDate=${entryDate}`
    );
  }
}
