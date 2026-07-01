import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class Materialheadinfoservice {

  
  constructor(private http: HttpClient) {

  }

   getMaterialHeads(): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/MasterReports/MaterialHeadInfoReport`;
    return this.http.get<any>(apiUrl);
  }
  
}
