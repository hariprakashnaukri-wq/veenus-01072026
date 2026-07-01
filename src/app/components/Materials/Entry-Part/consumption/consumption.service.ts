import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AutoNumberResponse,
  ProjectApiResponse,
  SiteApiResponse,
  ScaleNameResponse,
} from './consumption.interfaces';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class ConsumptionService {
  constructor(private http: HttpClient) { }

  generateNextUsageNo(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=ExpenseNo&tableName=MaterialExpenseMas&formName=MaterialExpenses`;
    return this.http.get<AutoNumberResponse>(apiUrl);
  }

  // Project APIs
  getProjects(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectApiResponse>(apiUrl);
  }

  getSitesByProject(projectId: number): Observable<SiteApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<SiteApiResponse>(apiUrl);
  }

  // SubContractor APIs
  getSubContractors(projectId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`;
    return this.http.get<any>(apiUrl);
  }

  // Material APIs
  getMaterialsForExpense(projectId: number, siteId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/GetMaterialBasedOnProjAndSite?projectId=${projectId}&siteId=${siteId}`;
    return this.http.get<any>(apiUrl);
  }

  // getMaterialsForExpense(projectId: number, siteId: number): Observable<any> {
  //     const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/materialExpStckQty?projectId=${projectId}&siteId=${siteId}`;
  //     return this.http.get<any>(apiUrl);
  // }

  // New API for getting stock qty
  getMaterialStockQty(projectId: number, siteId: number, materialId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/MaterialStockQtyExp?projectId=${projectId}&siteId=${siteId}&materialId=${materialId}`;
    return this.http.get<any>(apiUrl);
  }

  getMaterialBalStockQty(projectId: number, siteId: number, materialId: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetStockNdBalQty?projectId=${projectId}&siteId=${siteId}&materialId=${materialId}`;
    return this.http.get<any>(apiUrl);
  }

  getScaleName(materialId: number): Observable<ScaleNameResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetScaleName?materialId=${materialId}`;
    return this.http.get<ScaleNameResponse>(apiUrl);
  }

  // Consumption CRUD
  createConsumption(payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/AddMaterialExpenses`;
    return this.http.post(apiUrl, payload, { responseType: 'json' });
  }

  updateConsumption(id: number, payload: any): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/UpdateMaterialExpenses/${id}`;
    return this.http.put(apiUrl, payload, { responseType: 'json' });
  }

  getConsumptionById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/MaterialExpenseMas/GetMaterialExpensesById/${id}`
    );
  }
}
