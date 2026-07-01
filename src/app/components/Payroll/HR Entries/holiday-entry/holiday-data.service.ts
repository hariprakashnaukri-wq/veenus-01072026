import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface HolidayRow {
  id: number;
  holidayDate: string;       // yyyy-MM-dd (used internally)
  holidayDescription: string;
}

export interface HolidayApiItem {
  id: number;
  dateValue: string;         // "dd-MMM-yyyy" from API
  holidayRemarks: string;
  finYear: string;
}

@Injectable({ providedIn: 'root' })
export class HolidayDataService {
  private base = `${environment.apiBaseUrl}/api/HolidayEntry`;
  // private base = 'http://192.168.0.250:8080/cms_dev_api/api/HolidayEntry';

  constructor(private http: HttpClient) { }

  getByFinYear(finYr: string): Observable<{ success: boolean; result: HolidayApiItem[] }> {
    return this.http.get<{ success: boolean; result: HolidayApiItem[] }>(
      `${this.base}/GetHolidaysByYear?finYr=${finYr}`
    );
  }

  update(rows: { holidayDate: string; holidayRemarks: string }[]): Observable<{ success: boolean; result: string }> {
    return this.http.put<{ success: boolean; result: string }>(
      `${this.base}/UpdateHolidayEntry`, rows
    );
  }

  getHolidayList(yr: number): Observable<{ success: boolean; result: { id: number; finYear: string }[] }> {
    return this.http.get<{ success: boolean; result: { id: number; finYear: string }[] }>(
      `${this.base}/GetHolidayList?yr=${yr}`
    );
  }


  deleteHoliday(holidayDate: string): Observable<{ success: boolean; result: string }> {
    return this.http.put<{ success: boolean; result: string }>(
      `${this.base}/RemoveHolidayEntry?holidayDate=${holidayDate}`, null
    );
  }

}
