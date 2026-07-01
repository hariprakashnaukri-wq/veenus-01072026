import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import {
  BoqTypeApiResponse,
  ProjectApiResponse,
  SiteApiResponse,
  BoqMainHeadApiResponse,
  HeadItemNameApiResponse,
  UnitScaleApiResponse,
  CategoryApiResponse,
} from './project-boq-estimation.interfaces';

@Injectable({
  providedIn: 'root',
})
export class ProjectBoqEstimationService {
  constructor(private http: HttpClient) {}

  getBoqTypes(): Observable<BoqTypeApiResponse> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllBOQType`;
    return this.http.get<BoqTypeApiResponse>(url);
  }

  getBoqMainHeads(): Observable<BoqMainHeadApiResponse> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetAllBOQMainHead`;
    return this.http.get<BoqMainHeadApiResponse>(url);
  }

  getHeadItemNames(projId: string, siteId: string): Observable<HeadItemNameApiResponse> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetHeadItemName?projId=${projId}&siteId=${siteId}`;
    return this.http.get<HeadItemNameApiResponse>(url);
  }

  getHeadItemSeqNo(headItemId: string): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetHeadItemSqNO?headItemId=${headItemId}`;
    return this.http.get<any>(url);
  }

  getProjects(): Observable<ProjectApiResponse> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectApiResponse>(url);
  }

  getSitesByProject(projectId: string): Observable<SiteApiResponse> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
    return this.http.get<SiteApiResponse>(url);
  }

  getUnits(): Observable<UnitScaleApiResponse> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetScale`;
    return this.http.get<UnitScaleApiResponse>(url);
  }

  getCategories(): Observable<CategoryApiResponse> {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetActiveMainCategory`;
    return this.http.get<CategoryApiResponse>(url);
  }

  // Level 1 — Add Head Item (+ popup)
  addBoqEstimation(payload: any): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/AddBoqEstimation`;
    return this.http.post(url, payload);
  }

  // Level 2 — BOQ Sub-Items (bottom save button)
  addSubItem(payload: any): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/AddSubItem`;
    return this.http.post(url, payload);
  }

  // Level 3 — BOQ Details popup save
  addLevel3Item(payload: any): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/AddLevel3Item`;
    return this.http.post(url, payload);
  }

  // Edit mode — fetch existing data
  getHeadItemById(id: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetHeadItemById?id=${id}`;
    return this.http.get<any>(url);
  }

  getSubItemById(id: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetSubItemById?id=${id}`;
    return this.http.get<any>(url);
  }

  getLevel3ItemById(id: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetLevel3ItemById?id=${id}`;
    return this.http.get<any>(url);
  }

  // Update APIs
  updateHeadItem(payload: any): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateHeadItem`;
    return this.http.put(url, payload);
  }

  updateSubItem(payload: any[]): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateSubItem`;
    return this.http.put(url, payload);
  }

  updateLevel3Item(payload: any[], headItemId: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/UpdateLevel3Item?id=${headItemId}`;
    return this.http.put(url, payload);
  }

  // List page
  getBoqEstimationList(fromDate: string, toDate: string, projectId: string): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/GetAllBoqEstimationlist?fromDate=${fromDate}&toDate=${toDate}&projectId=${projectId}`;
    return this.http.get<any>(url);
  }

  deleteBoqEstimation(id: number): Observable<any> {
    const url = `${environment.apiBaseUrl}/api/SubcontractWorkOrderMas/DeleteBoQEstimations?id=${id}`;
    return this.http.delete(url);
  }
}
