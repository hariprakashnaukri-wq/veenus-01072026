import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class StaffAttendanceService {
  constructor(private http: HttpClient) {}

  getAutoNo(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNoWithoutyearwise?fieldName=PunchNo%20&tableName=PunchinandOut%20&formName=PunchInandOut`,
    );
  }

  getStaffNames(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/StaffVoucher/GetAllStaffNameDropDown`,
    );
  }

  getProjects(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/PunchInandOut/GetPinProjectForWeb?status=N`,
    );
  }

  getPunchTypes(): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/PunchInandOut/GetAllPunchInandOutType`,
    );
  }

  getById(id: number): Observable<any> {
    return this.http.get(
      `${environment.apiBaseUrl}/api/PunchInandOut/GetByIdPunchInandOut?id=${id}`,
    );
  }

  saveOrUpdate(payload: any): Observable<any> {
    return this.http.post(
      `${environment.apiBaseUrl}/api/PunchInandOut/AddOrUpdatePunchinanPunchdout`,
      payload,
    );
  }
}
