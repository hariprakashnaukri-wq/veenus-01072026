import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

export interface MaterialHeadResponse {
  id: number;
  materialHeadName: string;
  mainCategoryID: number;
  mainCategoryName: string;
  isAsset: boolean;
  active: boolean;
}

export interface MaterialHeadRequest {
  id: number;
  materialHeadName: string;
  mainCategoryID: number;
  isAsset: boolean;
  active: boolean;
  mainCategoryName: string;
  createdDt: string;
  createdBy: number;
}

export interface MainCategoryResponse {
  id: number;
  categoryName: string;
  active?: boolean | string;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export interface MainCategoryRequest {
  id: number;
  categoryName: string;
  createdBy: number;
  active: string;
  createdDt: string;
}

@Injectable({
  providedIn: 'root'
})
export class MaterialHeadService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) { }

  getAllMaterialHeads(): Observable<MaterialHeadResponse[]> {
    return this.http
      .get<ApiResponse<MaterialHeadResponse[]>>(`${this.baseUrl}/GetAllMaterialHeadMas`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch material heads');
        })
      );
  }

  getAllMainCategories(): Observable<MainCategoryResponse[]> {
    return this.http
      .get<ApiResponse<MainCategoryResponse[]>>(`${this.baseUrl}/GetActiveMainCategory`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch main categories');
        })
      );
  }

  getAllMainCategoryMas(): Observable<MainCategoryResponse[]> {
    return this.http
      .get<ApiResponse<MainCategoryResponse[]>>(`${this.baseUrl}/GetAllMainCategoryMas`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch main categories');
        })
      );
  }

  getMaterialHeadById(id: number): Observable<MaterialHeadResponse> {
    return this.http
      .get<ApiResponse<MaterialHeadResponse>>(`${this.baseUrl}/GetMaterialHeadMasByID?id=${id}`)
      .pipe(
        map(response => {
          if (response.success && response.result) {
            return response.result;
          }
          throw new Error('Failed to fetch material head');
        })
      );
  }

  addOrUpdateMaterialHead(data: MaterialHeadRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/AddOrUpdateMaterialHeadMas`, data);
  }

  deleteMaterialHead(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteMaterialHeadMas?id=${id}`);
  }

  addOrUpdateMainCategory(data: MainCategoryRequest[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/AddOrUpdateMainCategoryMas`, data);
  }

  // Main Category Management Methods
  getMainCategoryById(id: number): Observable<MainCategoryResponse> {
    return this.http
      .get<ApiResponse<MainCategoryResponse>>(`${this.baseUrl}/GetMainCategoryMasByID?id=${id}`)
      .pipe(
        map(response => {
          if (response.success) {
            return response.result;
          }
          throw new Error('Failed to fetch main category');
        })
      );
  }

  deleteMainCategory(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteMainCategoryMas?id=${id}`);
  }

  getMaterialHeadItem(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/GetMaterialHeadItem`);
  }

}
