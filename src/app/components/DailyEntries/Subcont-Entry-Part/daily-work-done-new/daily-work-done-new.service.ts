import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class DailyWorkDoneNewService {
  constructor(private http: HttpClient) {}

  getOrderAutoNumber(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=WorkNo&tableName=SubContractDailyWorkMas&formName=SubContractDailyWorkMasNew`);
  }

  getProjects(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`);
  }

  getSitesByProject(projectId: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`);
  }

  getSubContractors(projectId: string, siteId: string, entryType: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetDPRNewSubcontractor?projectId=${projectId}&siteId=${siteId}&entryType=${entryType}`);
  }

  getHeadItems(siteId: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetHeadNameDd?siteId=${siteId}`);
  }

  getDetLoad(projectId: string, siteId: string, subcontractorId: string, headItemId: string, entryType: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetDetLoad?projectId=${projectId}&siteId=${siteId}&subcontractorId=${subcontractorId}&headItemId=${headItemId}&entryType=${entryType}`);
  }

  getCementLoad(projectId: string, siteId: string, level3ItemId: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetCementLoad?projectId=${projectId}&siteId=${siteId}&level3ItemId=${level3ItemId}`);
  }

  getMaterials(projectId: string, siteId: string, level3ItemId: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetMaterialNameDd?projectId=${projectId}&siteId=${siteId}&level3ItemId=${level3ItemId}`);
  }

  getLabourData(subcontractorId: string): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetLabourData?subcontractorId=${subcontractorId}`);
  }

  getSubContractorsGeneric(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`);
  }

  getSubContractorsByProject(projectId: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject?projectId=${projectId}`);
  }

  getAllDailyWorkDoneNew(fromDate: string, toDate: string, projectId?: number, subcontractId?: number): Observable<any> {
    let url = `${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetAllDailyWorkMasNew?fromDate=${fromDate}&toDate=${toDate}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (subcontractId) url += `&subcontractId=${subcontractId}`;
    return this.http.get(url);
  }

  addDailyWorkDoneNew(payload: FormData): Observable<any> {
    return this.http.post(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/AddDailyWorkMasNew`, payload);
  }

  updateDailyWorkDoneNew(id: number, payload: FormData): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/UpdateDailyWorkNew?id=${id}`, payload);
  }

  getDailyWorkDoneNewById(id: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetDPRByIdNew?id=${id}`);
  }

  deleteDailyWorkDoneNew(id: number): Observable<any> {
    return this.http.delete(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/DeleteDailyWorkNew?id=${id}`);
  }

  getDPRDetByIdNew(masId: number): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/SubContractorDailyWorkNew/GetDPRDetByIdNew?masId=${masId}`);
  }

  revertDPRApproval(id: number): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/SubContractorDailyWork/RevertDPRApproval?id=${id}`,
      {},
    );
  }

}
