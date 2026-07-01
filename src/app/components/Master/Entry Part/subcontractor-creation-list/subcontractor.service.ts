import { SubcontractorCreation } from './../subcontractor-creation/subcontractor-creation';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface SubContractorMas {
  id: number;
  subContractorNo: string;
  subContractorName: string;
  payStatus: string | null;
  cityName: string;
  contactNo: string | null;
  gstno: string | null;
  typeOfWork: string | null;
  status: string | null;
}

export interface GetAllSubContractMasResponse {
  success: boolean;
  response: SubContractorMas[];
}

@Injectable({
  providedIn: 'root',
})
export class SubContractorService {
  private baseUrl = `${environment.apiBaseUrl}/api/SubContractMas`;

  constructor(private http: HttpClient) { }

  getAllSubContractors(): Observable<SubContractorMas[]> {
    return this.http.get<any>(`${this.baseUrl}/GetAllSubContractMas`).pipe(
      map((res) => {
        const data = res?.result ?? [];
        return data.map((x: any, index: number) => ({
          sno: index + 1,
          ...x,
          subContractorNo: x.subcontractNo,
          subContractorName: x.subcontractName,
          payStatus: x.payStatusName,
          typeOfWork: x.subContWorkTypeName,
          status: x.active
        }));
      })
    );
  }

  // GET BY ID
  getSubContractById(id: number) {
    return this.http
      .get(`${this.baseUrl}/GetSubContractById?id=${id}`)
      .pipe(map((res: any) => res?.result && Array.isArray(res.result) ? res.result[0] : res?.result));
  }

  // CREATE / UPDATE (same API)
  saveSubContract(model: any) {
    return this.http.post(`${this.baseUrl}/AddOrUpdSubcontractor`, model);
  }

  // DELETE
  deleteSubContract(id: number) {
    return this.http.delete(`${this.baseUrl}/Delete?id=${id}`);
  }

  getSubcontractorNo(): Observable<any> {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoWithoutyearwise?fieldName=SubcontractNo&tableName=SubContractMas&formName=SubContractMas`
    );
  }

  getSubContractorCategories(): Observable<any> {
  return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetActiveSubContractorCategory`);
}
}
