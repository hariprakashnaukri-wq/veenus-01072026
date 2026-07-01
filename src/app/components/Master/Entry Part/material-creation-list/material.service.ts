import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

export interface MaterialMasterResponse {
  id: number;
  materialCode: string;
  materialName: string;
  materialHeadID: number;
  materialSubID: number;
  hsnCode: string;
  scaleID: number;
  rate: number;
  sgstPer: number;
  cgstPer: number;
  igstPer: number;
  active: boolean;
  createdBy: number;
  createdDt: string;
  materialSubName: string;
  materialHeadName: string;
  scaleName: string;
  createdName: string | null;
  opStock: number;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export interface UpdateActiveRequest {
  id: number;
  active: boolean;
}

export interface UpdateActiveResponse {
  success: boolean;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class MaterialService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) { }

  getAllMaterialMasters(headId?: number | null, subId?: number | null, mtrlId?: number | null): Observable<MaterialMasterResponse[]> {
    const params: string[] = [];
    if (headId) params.push(`HeadId=${headId}`);
    if (subId) params.push(`SubId=${subId}`);
    if (mtrlId) params.push(`MtrlId=${mtrlId}`);
    const query = params.length ? `?${params.join('&')}` : '';
    return this.http
      .get<ApiResponse<MaterialMasterResponse[]>>(`${this.baseUrl}/GetAllMaterialMasList${query}`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch materials');
        })
      );
  }

  getAllMaterialHeads(): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${this.baseUrl}/GetAllMaterialHeadMas`)
      .pipe(map(r => (r.success ? r.result : [])));
  }

  getAllMaterialSubs(): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${this.baseUrl}/GetAllMaterialSubMas`)
      .pipe(map(r => (r.success ? r.result : [])));
  }

  getMaterialById(id: number): Observable<MaterialMasterResponse> {
    return this.http
      .get<ApiResponse<MaterialMasterResponse>>(`${this.baseUrl}/GetMaterialMasById/${id}`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch material');
        })
      );
  }

  createMaterial(material: Partial<MaterialMasterResponse>): Observable<any> {
    return this.http.post(`${this.baseUrl}/CreateMaterialMas`, material);
  }

  updateMaterial(id: number, material: Partial<MaterialMasterResponse>): Observable<any> {
    return this.http.put(`${this.baseUrl}/UpdateMaterialMas/${id}`, material);
  }

  deleteMaterial(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteMaterialMas?id=${id}`);
  }

  updateActive(payload: UpdateActiveRequest[]): Observable<UpdateActiveResponse> {
    return this.http.put<UpdateActiveResponse>(`${this.baseUrl}/UpdateActive`, payload);
  }

  toggleMaterialStatus(ids: number[], active: boolean): Observable<any> {
    return this.http.post(`${this.baseUrl}/ToggleMaterialStatus`, { ids, active });
  }
}
