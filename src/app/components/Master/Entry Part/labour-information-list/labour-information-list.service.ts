import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environment/environment';

export interface LabourListItem {
  id: number;
  labourNo: string;
  labourName: string;
  subCategoryId: number;
  categoryName: string;
  wages: number;
  subContractorId: number;
  teamHead: string;
  cityName: string;
  aadharNo: string;
  uanNo: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class LabourInformationListService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) {}

  getAllLabour(): Observable<LabourListItem[]> {
    return this.http.get<any>(`${this.baseUrl}/GetAllLabourNMRInfo`).pipe(
      map((response) => {
        if (response.success) return response.result;
        throw new Error('Failed to fetch labour list');
      })
    );
  }

  getLabourById(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/GetLabourNMRInfoById?id=${id}`);
  }

  deleteLabour(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/DeleteLabourNMRInfo?id=${id}`);
  }
}
