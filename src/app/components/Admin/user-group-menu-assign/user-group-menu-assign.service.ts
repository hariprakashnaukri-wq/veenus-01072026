import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

export interface UserGroup {
  id: number;
  userGroupName: string;
  active?: string;
  createdBy?: number;
  createdDt?: string;
}

export interface MenuRightItem {
  ModuleName: string;
  SubModuleName: string;
  MenuName: string;
  id: number;
  Ctrl_rights: boolean;
}

export interface MenuRight {
  menuId: number;
  id?: number;
  moduleName: string;
  subModuleName: string;
  menuName: string;
  selected: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export interface SaveMenuRightsPayload {
  userGroupId: number;
  menuRights: Array<{
    id: number;
    selected: boolean;
  }>;
}

// New payload structure for SaveUserGroupMenuRights API
export interface SaveUserGroupMenuRightsDto {
  id: number;
  groupId: number;
  menuId: number;
  active: boolean;
  createdBy: number;
  createdDt: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserGroupMenuAssignService {

     private readonly API_BASE_URL =  `${environment.apiBaseUrl}/api`;
  // private readonly API_BASE_URL = 'http://192.168.0.250:8080/cms_dev_api/api';

  constructor(private http: HttpClient) {}

  getUserGroups(): Observable<ApiResponse<UserGroup[]>> {
    return this.http.get<ApiResponse<UserGroup[]>>(
      `${this.API_BASE_URL}/GenericMaster/GetActiveUserGroup`
    ).pipe(
      catchError(this.handleError)
    );
  }

  // loadUserGroupMenuRights(userGroupId: number): Observable<ApiResponse<MenuRightItem[]>> {
  //   return this.http.get<ApiResponse<MenuRightItem[]>>(
  //     `${this.API_BASE_URL}/Admin/LoadUserGroupValue?Userid=${userGroupId}`
  //   ).pipe(
  //     catchError(this.handleError)
  //   );
  // }


loadUserGroupMenuRights(userGroupId: number): Observable<ApiResponse<MenuRightItem[]>> {
  return this.http.get<ApiResponse<MenuRightItem[]>>(
    `${this.API_BASE_URL}/Admin/LoadUserGroupValue?UserGroupId=${userGroupId}`
  ).pipe(
    catchError(this.handleError)
  );
}

  saveUserGroupMenuRights(payload: SaveUserGroupMenuRightsDto[]): Observable<any> {
    return this.http.post(
      `${this.API_BASE_URL}/Admin/SaveUserGroupMenuRights`,
      payload
    ).pipe(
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
