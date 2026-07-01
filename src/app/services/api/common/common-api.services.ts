import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { City } from './common-api.interface';

export interface CityApiResponse {
  success: boolean;
  result: City[];
}


@Injectable({
  providedIn: 'root',
})
export class CommonApiServices {
  constructor(private http: HttpClient) {}

  getCities(): Observable<CityApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetCity`;
    return this.http.get<CityApiResponse>(apiUrl);
  }

  getBanks(): Observable<CityApiResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetBank`;
    return this.http.get<CityApiResponse>(apiUrl);
  }

  getAddLess(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetAddLess`);
  }

  getProjects(): Observable<any> {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetProjects`);
  }

  getWorkType() {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetWorkType`);
  }

  getLabourCategories() {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAllMainCategoryMas`
    );
  }

  getAllLabourCategory() {
    return this.http.get(`${environment.apiBaseUrl}/api/GenericMaster/GetActiveLabourCategoryDd`);
  }

  getAllSubContPayStatus() {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAllSubContPayStatus`
    );
  }
}
