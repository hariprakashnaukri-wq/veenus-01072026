// financial-year-settings.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

export interface FinancialYear {
  id?: number;
  accountYear: string;
  startDate: string;
  endDate: string;
  active: string;
  createdBy?: number;
  createdDt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: T;  // Changed from 'result' to 'message'
  result?: T;  // Optional for backward compatibility
}

@Injectable({
  providedIn: 'root'
})
export class FinancialYearSettingsService {
  private baseUrl = `${environment.apiBaseUrl}/api/GenericMaster`;

  constructor(private http: HttpClient) {}

  getAllFinancialYears(): Observable<FinancialYear[]> {
    return this.http.get<ApiResponse<FinancialYear[]>>(`${this.baseUrl}/GetAllFinacialYearSetUp`).pipe(
      map(response => {
        // API returns data in 'message' field
        const data = response.message || response.result || [];
        return Array.isArray(data) ? data : [];
      }),
      catchError(this.handleError)
    );
  }

  getFinancialYearById(id: number): Observable<FinancialYear> {
    return this.http.get<ApiResponse<FinancialYear>>(`${this.baseUrl}/GetFinancialYearSetUpBYId?id=${id}`).pipe(
      map(response => response.message || response.result),
      catchError(this.handleError)
    );
  }

  addOrUpdateFinancialYear(data: FinancialYear): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/AddOrUpdateFinancialSetUp`, data).pipe(
      catchError(this.handleError)
    );
  }

  deleteFinancialYear(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/DeleteFinacialYearSetUp?id=${id}`).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred';

    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else {
      errorMessage = error.error?.message || `Server Error: ${error.status} - ${error.message}`;
    }

    console.error('API Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
