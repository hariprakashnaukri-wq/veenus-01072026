import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class InwardListService {
  constructor(private http: HttpClient) { }

  getAllInwards(fromDate: string, toDate: string, projectId: number | null, supplierId: number | null): Observable<any> {
    let apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetAllMaterialInward?FromDate=${fromDate}&ToDate=${toDate}`;
    if (projectId) {
      apiUrl += `&ProjectId=${projectId}`;
    }
    if (supplierId) {
      apiUrl += `&SupplierId=${supplierId}`;
    }
    return this.http.get<any>(apiUrl);
  }

  getProjects(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<any>(apiUrl);
  }

  getInwardImages(inwardId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${environment.apiBaseUrl}/api/MaterialInward/GetInwardImageList?id=${inwardId}`
    );
  }

  // getInwardImages(inwardId: number): Observable<any[]> {
  //   return this.http.get<any[]>(`${environment.apiBaseUrl}/api/MaterialInward/GetInwardImageList?id=${inwardId}`).pipe(
  //     map(images => images.map(img => ({
  //       ...img,
  //       url: this.toProxyUrl(img.url)
  //     })))
  //   );
  // }

  // private toProxyUrl(rawUrl: string): string {
  //   const path = rawUrl.replace('http://192.168.0.200:8080/', '');
  //   return `/proxy-image/${path}`;
  // }

  // In inward-list.service.ts — add this method:
  checkInwardUpdate(inwId: number) {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/MaterialInward/CheckInwardUpdate?inwId=${inwId}`);
  }

  getSuppliers(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetSupplier`;
    return this.http.get<any>(apiUrl);
  }

  deleteInward(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/DeleteMaterialInward/${id}`;
    return this.http.delete<any>(apiUrl);
  }

  getInwardById(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetMaterialInwardById/${id}`;
    return this.http.get<any>(apiUrl);
  }

  getInwardMasById(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardMasById?InwardId=${id}`;
    return this.http.get<any>(apiUrl);
  }

  getInwardDetById(id: number, type: string): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardDetById?InwardId=${id}&InwardType=${type.trim()}`;
    return this.http.get<any>(apiUrl);
  }
}
