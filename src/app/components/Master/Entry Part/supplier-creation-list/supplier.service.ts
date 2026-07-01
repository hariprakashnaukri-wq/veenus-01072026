import {
  GetAllSupplierMasResponse,
  SupplierTableRow,
} from '../supplier-creation/supplier-creation.interface';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class SupplierService {
  private baseUrl = `${environment.apiBaseUrl}/api/SupplierMas`;

  constructor(private http: HttpClient) { }

getAllSupplierMas(params: { [key: string]: any } = {}): Observable<SupplierTableRow[]> {
  const queryString = Object.keys(params)
    .map(k => `${k}=${params[k]}`)
    .join('&');
  const url = queryString
    ? `${this.baseUrl}/GetAllSupplierMas?${queryString}`
    : `${this.baseUrl}/GetAllSupplierMas`;

  return this.http.get<GetAllSupplierMasResponse>(url).pipe(
    map((res) => {
      if (!res.success || !Array.isArray(res.response)) return [];
      return res.response.map((item, index) => ({
        sno: index + 1,
        ...item
      }));
    })
  );
}

  addOrUpdateSupplier(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/AddSupplier`, data);
  }

  getSupplierById(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/GetByIdSupp?id=${id}`);
  }

  getSupplierNo(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoWithoutyearwise?fieldName=SupplierNo&tableName=SupplierMas&formName=SupplierMas`
    );
  }

  deleteSupplier(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteSup?id=${id}`);
  }

  getMaterialHeadItem(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetMaterialHeadItem`);
  }
}
