import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class UserEntryLogService {


  constructor(private http: HttpClient) { }

  getUsers(): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetUser`);
  }

  getUserEntryLog(fromDate: string, toDate: string, DrpUserID: string | number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/Admin/GetUserEntryLog?fromDate=${fromDate}&ToDate=${toDate}&DrpUserID=${DrpUserID}`;
    console.log('Service API URL:', apiUrl); // Logs the request URL
    return this.http.get<any>(apiUrl);
  }


}
