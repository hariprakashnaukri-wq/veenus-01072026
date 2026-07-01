import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Supplierinfoservice {

  constructor(private http: HttpClient) {

  }

  getSupplierInfoReport(params: string[] = []): Observable<any> {
    const query = params.length ? '?' + params.join('&') : '';
    return this.http.get(`${environment.apiBaseUrl}/api/MasterReports/SupplierInfoReport${query}`);
  }

}
