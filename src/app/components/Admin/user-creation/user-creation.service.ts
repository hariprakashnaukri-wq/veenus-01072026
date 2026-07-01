import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

export interface User {
  id: number;
  userName: string;
}

export interface UserGroup {
  id: number;
  userGroupName: string;
}

export interface MenuType {
  id: number;
  menuTypeName: string;
}

export interface Employee {
  id: number;
  employeeName: string;
}

export interface Company {
  id: number;
  companyName: string;
}

export interface Project {
  id: number;
  projectName: string;
}

export interface UserDetail {
  id: number;
  UserName: string;
  UserPassword: string;
  UserType: string;
  EmployeeID: number;
  Active: string;
  Group_Id: number;
  MenuTypeId?: number;
  UserGroupName: string;
  EmployeeName: string;
  MobileActive: string;
}

export interface CompanyItem {
  companyid: number;
  CompanyName: string;
}

export interface ProjectItem {
  projectid: number;
  ProjectName: string;
}

export interface UserByIdResponse {
  success: boolean;
  result: {
    userRight: UserDetail[];
    company_List?: CompanyItem[];
    project_List?: ProjectItem[];
  };
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export interface UserCreationPayload {
  id: number;
  userName: string;
  userPassword: string;
  userType: string;
  employeeID: number;
  userGroupID: number;
  menuTypeID: number;
  companyID: number[];
  projectID: number[];
  mobileActive: string;
  active: string;
  createdBy: number;
  createdDt: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserCreationService {

   private readonly baseUrl =  `${environment.apiBaseUrl}/api`;

  // private baseUrl = 'http://192.168.0.250:8080/cms_dev_api/api';

  constructor(private http: HttpClient) {}

  getUsers(): Observable<ApiResponse<User[]>> {
    return this.http.get<ApiResponse<User[]>>(`${this.baseUrl}/GenericMaster/GetUser`).pipe(
      catchError(this.handleError)
    );
  }

  getUserGroups(): Observable<ApiResponse<UserGroup[]>> {
    return this.http.get<ApiResponse<UserGroup[]>>(`${this.baseUrl}/GenericMaster/GetActiveUserGroup`).pipe(
      catchError(this.handleError)
    );
  }

  getMenuTypes(): Observable<ApiResponse<MenuType[]>> {
    return this.http.get<ApiResponse<MenuType[]>>(`${this.baseUrl}/GenericMaster/GetActiveMenuType`).pipe(
      catchError(this.handleError)
    );
  }

  getEmployees(): Observable<ApiResponse<Employee[]>> {
    return this.http.get<ApiResponse<Employee[]>>(`${this.baseUrl}/Admin/GetAllEmployeeBasedWorkingStatus`).pipe(
      catchError(this.handleError)
    );
  }

  getCompanies(): Observable<ApiResponse<Company[]>> {
    return this.http.get<ApiResponse<Company[]>>(`${this.baseUrl}/GenericMaster/GetDrpDownCompany`).pipe(
      catchError(this.handleError)
    );
  }

  getProjects(): Observable<ApiResponse<Project[]>> {
    return this.http.get<ApiResponse<Project[]>>(`${this.baseUrl}/GenericMaster/GetProjects`).pipe(
      catchError(this.handleError)
    );
  }

  getUserById(id: number): Observable<UserByIdResponse> {
    return this.http.get<UserByIdResponse>(`${this.baseUrl}/Admin/GetUserById?Id=${id}`).pipe(
      catchError(this.handleError)
    );
  }

  createUser(payload: UserCreationPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/Admin/UserCreation`, payload).pipe(
      catchError(this.handleError)
    );
  }

deleteUser(userId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/Admin/DeleteUser?userId=${userId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateUser(payload: UserCreationPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/Admin/UserCreation`, payload).pipe(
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
