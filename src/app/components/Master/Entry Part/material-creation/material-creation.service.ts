import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

export interface MaterialHeadItem {
  id: number;
  materialHeadName: string;
  isAsset: boolean;
}

export interface MaterialSubItem {
  id: number;
  materialSubName: string;
}

export interface Material {
  id: number;
  materialName: string;
}

export interface ScaleMaster {
  id: number;
  scaleName: string;
}

export interface MaterialMasterPayload {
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
  rentRate?: number;
  reOrderQty?: number;
  active: boolean;
  createdBy: number;
  createdDt: string;
  materialSubName: string;
  materialHeadName: string;
  scaleName: string;
  createdName: string;
  opStock: number;
}

export type MaterialMasterResponse = MaterialMasterPayload[];

export interface MaterialSubMasResponse {
  id: number;
  materialSubName: string;
  materialHeadID?: number;
  materialHeadMasName?: string;
  active?: boolean;
}

export interface MaterialSubMasRequest {
  id: number;
  materialSubName: string;
  createdBy: number;
  active: boolean;
  materialHeadID: number;
  materialHeadMasName: string;
  createdDt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export interface MaterialDetailResponse {
  contentType: string | null;
  serializerSettings: any | null;
  statusCode: number | null;
  value: MaterialMasterPayload;
}

@Injectable({
  providedIn: 'root',
})
export class MaterialCreationService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) { }

  // Get Material Head dropdown options
  getMaterialHeadItems(): Observable<MaterialHeadItem[]> {
    return this.http
      .get<ApiResponse<MaterialHeadItem[]>>(`${this.baseUrl}/GetMaterialHeadItem`)
      .pipe(
        map((response) => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch material head items');
        })
      );
  }

  // Get Material SubItem dropdown options
  getMaterialSubByHead(id: number): Observable<MaterialSubItem[]> {
    return this.http
      .get<ApiResponse<MaterialSubItem[]>>(`${this.baseUrl}/GetMaterialSubByHead?HeadId=${id}`)
      .pipe(
        map((response) => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch material sub items');
        })
      );
  }

  // Get Material SubItem dropdown options
  getMaterialSubItems(): Observable<MaterialSubItem[]> {
    return this.http.get<ApiResponse<MaterialSubItem[]>>(`${this.baseUrl}/GetMaterialSubItem`).pipe(
      map((response) => {
        if (response.success) {
          return response.result;
        }
        throw new Error('Failed to fetch material sub items');
      })
    );
  }

  // Get All Materials for table dropdown
  getAllMaterials(): Observable<Material[]> {
    return this.http.get<ApiResponse<Material[]>>(`${this.baseUrl}/GetAllMaterial`).pipe(
      map((response) => {
        if (response.success) {
          return response.result;
        }
        throw new Error('Failed to fetch materials');
      })
    );
  }

  // Get All Scale/Unit options
  getAllScales(): Observable<ScaleMaster[]> {
    return this.http.get<ApiResponse<ScaleMaster[]>>(`${this.baseUrl}/GetActiveScaleMas`).pipe(
      map((response) => {
        if (response.success) {
          return response.result;
        }
        throw new Error('Failed to fetch scales');
      })
    );
  }

  // Save material (Add or Update)
  // saveMaterial(material: MaterialMasterResponse): Observable<any> {
  //   return this.http.post(`${this.baseUrl}/AddOrUpdateMaterialMas`, material);
  // }
saveMaterial(material: MaterialMasterResponse): Observable<any> {
  return this.http.post(`${this.baseUrl}/AddOrUpdateMaterial`, material);
}

  // Get Material by ID
  getMaterialById(id: number): Observable<MaterialMasterPayload> {
    return this.http
      .get<ApiResponse<MaterialMasterPayload[]>>(`${this.baseUrl}/GetMaterialMasByID?id=${id}`)
      .pipe(
        map((response) => {
          if (
            response.success &&
            response.result &&
            Array.isArray(response.result) &&
            response.result.length > 0
          ) {
            return response.result[0];
          }
          throw new Error('Failed to fetch material details');
        })
      );
  }

  // Material Sub Management Methods
  getAllMaterialSubMas(): Observable<MaterialSubMasResponse[]> {
    return this.http
      .get<ApiResponse<MaterialSubMasResponse[]>>(`${this.baseUrl}/GetAllMaterialSubMas`)
      .pipe(
        map((response) => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch material sub items');
        })
      );
  }

  addOrUpdateMaterialSubMas(data: MaterialSubMasRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/AddOrUpdateMaterialSubMas`, data);
  }

  getMaterialSubMasById(id: number): Observable<MaterialSubMasResponse> {
    return this.http.get<any>(`${this.baseUrl}/GetMaterialSubMasByID?id=${id}`).pipe(
      map((response) => {
        if (response.success && response.result) {
          return response.result; // << Correct mapping
        }
        throw new Error('Failed to fetch material sub item');
      })
    );
  }

  deleteMaterialSubMas(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteMaterialSubMas?id=${id}`);
  }

  checkEditMat(id: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.baseUrl}/checkEditMat?id=${id}`);
  }
}
