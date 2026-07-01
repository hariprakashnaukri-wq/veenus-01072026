import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';



export interface LoggedInUser {
  userId: number;
  userType: string;
  employeeID: number;
  employeeName: string;
  userName: string;
}

export interface UpdatePasswordRequest {
  userId: number;
  newPassword: string;
  confirmPassword: string;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChangePasswordService {
// private baseUrl = 'http://192.168.0.250:8080/cms_dev_api/api';
private baseUrl = `${environment.apiBaseUrl}/api`;

  constructor(private http: HttpClient) {}

  getLoggedInUserDetails(): Observable<LoggedInUser> {
    return this.http.get<LoggedInUser>(`${this.baseUrl}/Login/GetLogedInUserDetails`).pipe(
      catchError(this.handleError)
    );
  }

  updatePassword(request: UpdatePasswordRequest): Observable<any> {
    return this.http.put(`${this.baseUrl}/Admin/UpdatePassword`, request).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred';

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = error.error?.message || `Server Error: ${error.status} - ${error.message}`;
    }

    console.error('API Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
