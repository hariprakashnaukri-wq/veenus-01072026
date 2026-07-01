  import { Injectable } from '@angular/core';
  import { HttpClient, HttpErrorResponse } from '@angular/common/http';
  import { Observable, throwError } from 'rxjs';
  import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

  export interface User {
    id: number;
    userName: string;
  }

  export interface UserApiResponse {
    success: boolean;
    result: User[];
  }

  export interface UserGroup {
    id: number;
    userGroupName: string;
    active: string | null;
    createdBy: number;
    createdDt: string;
  }

  export interface UserGroupApiResponse {
    success: boolean;
    result: UserGroup[];
  }

  export interface UserWiseUserGroupApiResponse {
    success: boolean;
    result: {
      id: number;
      userGroupName: string;
    };
  }

  export interface MenuRight {
    id: number;
    userId: number;
    menuId: number;
    moduleName: string;
    subModuleName: string;
    menuName: string;
    allowAdd: boolean;
    allowEdit: boolean;
    allowDelete: boolean;
    allowView: boolean;
    active: boolean;
    createdBy: number;
    createdDt: string;
  }

  export interface UserMenuRightPayload {
    id: number;
    userId: number;
    menuId: number;
    allowAdd: boolean;
    allowEdit: boolean;
    allowDelete: boolean;
    allowView: boolean;
    active: boolean;
    createdBy: number;
    createdDt: string;
  }

  export interface ApiMenuRight {
    ModuleName: string;
    SubModuleName: string;
    MenuName: string;
    MenuId: number;
    allowAdd: boolean;
    allowEdit: boolean;
    allowDelete: boolean;
    allowView: boolean;
  }

  export interface MenuRightsApiResponse {
    success: boolean;
    result: ApiMenuRight[];
  }

  @Injectable({
    providedIn: 'root'
  })
  export class MenuCreationService {

      private readonly API_BASE_URL_WITH_PORT =  `${environment.apiBaseUrl}/api`;

    constructor(private http: HttpClient) {}

    // User APIs
    getAllUsers(): Observable<User[]> {
      return this.http.get<UserApiResponse>(`${this.API_BASE_URL_WITH_PORT}/GenericMaster/GetUser`).pipe(
        map(response => response.result || []),
        catchError(this.handleError)
      );
    }

    // User Group APIs
    getAllUserGroups(): Observable<UserGroup[]> {
      return this.http.get<UserGroupApiResponse>(`${this.API_BASE_URL_WITH_PORT}/GenericMaster/GetUserGroup`).pipe(
        map(response => response.result || []),
        catchError(this.handleError)
      );
    }

    getUserWiseUserGroup(userId: number): Observable<UserWiseUserGroupApiResponse> {
      return this.http.get<UserWiseUserGroupApiResponse>(`${this.API_BASE_URL_WITH_PORT}/GenericMaster/GetUserWiseUsergroup?id=${userId}`).pipe(
        catchError(this.handleError)
      );
    }

    // Menu Rights APIs
    getUserMenuRights(userId: number, groupId?: number | null): Observable<MenuRightsApiResponse> {
      let apiUrl = `${this.API_BASE_URL_WITH_PORT}/Admin/GetUserMenuRight?userId=${userId}`;
      if (groupId) {
        apiUrl += `&groupId=${groupId}`;
      }
      return this.http.get<MenuRightsApiResponse>(apiUrl).pipe(
        catchError(this.handleError)
      );
    }

    saveUserMenuRights(userId: number, menuRights: UserMenuRightPayload[]): Observable<any> {
      return this.http.post(`${this.API_BASE_URL_WITH_PORT}/Admin/SaveUserMenuRight?userId=${userId}`, menuRights).pipe(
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
