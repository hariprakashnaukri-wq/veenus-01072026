import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SubcontractorNmrBillGenerationService {

  constructor(private http: HttpClient) { }

  getProjects(): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    );
  }

  getNMRBillById(id: number): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetNMRBillById?id=${id}&CheckEdit=false`
    );
  }

  getMasterAddLess(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetAddLess`);
  }

  getSubContractorAdvanceAmount(subContractorId: number, projectId: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetSubContractorAdvanceAmount?subcontractorId=${subContractorId}&projectId=${projectId}`
    );
  }

 
updateSubContractorNMRBill(id: number, payload: any): Observable<any> {
    return this.http.put(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/UpdateNMRBill?id=${id}`,
      payload
    );
  }

  getSites(projectId: number): Observable<any> {
    const params = new HttpParams().set('ProjectId', projectId.toString());
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList`, { params });
  }

  getSubContractors(projectId: number): Observable<any> {
    const params = new HttpParams().set('projectId', projectId.toString());
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetSubContractorByProject`,
      { params }
    );
  }

  getBillNo(fieldName: string, tableName: string, projectId: number, subContractorId: number): Observable<any> {
    const params = new HttpParams()
      .set('fieldName', fieldName)
      .set('tableName', tableName)
      .set('projectId', projectId.toString())
      .set('subContractorId', subContractorId.toString());

    return this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorNMRBill/GetBillNo`, { params });
  }

  getOnSubmitNMRData(fromDate: string, toDate: string, subContractorId: number, projectId: number, siteId: number): Observable<any> {
    const params = new HttpParams()
      .set('fromDate', fromDate)
      .set('toDate', toDate)
      .set('subContractorId', subContractorId.toString())
      .set('projectId', projectId.toString())
      .set('SiteId', siteId.toString());

    return this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorNMRBill/GetOnSubmitNMRDataLoad`, { params });
  }

  getautoEntryNumber(projectId: number, fieldName: string, tableName: string, formName: string): Observable<any> {
    const params = new HttpParams()
      .set('projectId', projectId.toString())
      .set('fieldName', fieldName)
      .set('tableName', tableName)
      .set('formName', formName);

    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber`, { params });
  }

  getSubcontractorAddLessSetup(subcontractorId: number, projectId: number): Observable<any> {
    const params = new HttpParams()
      .set('subcontractorId', subcontractorId.toString())
      .set('projectId', projectId.toString());

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetSubContractorAddLessSetUp`,
      { params }
    );
  }

  getSubcontractorAdvanceAmount(subcontractorId: number, projectId: number): Observable<any> {
    const params = new HttpParams()
      .set('subcontractorId', subcontractorId.toString())
      .set('projectId', projectId.toString());

    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/GetSubContractorAdvanceAmount`,
      { params }
    );
  }

  addSubContractorNMRBill(payload: any): Observable<any> {
    return this.http.post<any>(
      `${environment.apiBaseUrl}/api/SubContractorNMRBill/AddSubContractorNMRBill`,
      payload
    );
  }


}
