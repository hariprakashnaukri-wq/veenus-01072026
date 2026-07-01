import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root'
})
export class TransferBetweenProjectsListService {

    constructor(private http: HttpClient) { }

    getTransferList(queryParams: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/GetAllTransBetweenProject${queryParams}`;
        return this.http.get<any>(apiUrl, { observe: 'response' });
    }

    deleteTransfer(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/DeleteMaterialTransfer?id=${id}`;
        return this.http.delete<any>(apiUrl);
    }
}
