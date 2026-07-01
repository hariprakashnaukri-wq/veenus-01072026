import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root'
})
export class TransferBetweenSitesListService {

    constructor(private http: HttpClient) { }

    private getHeaders(
        menuId: number,
        entryMode: string,
        entryNo: string | number
    ): HttpHeaders {
        return new HttpHeaders({
            MenuID: menuId.toString(),
            EntryMode: entryMode,
            EntryNo: entryNo.toString(),
        });
    }

    getTransferList(queryParams: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetAllSitetoSiteMas${queryParams}`;
        return this.http.get<any>(apiUrl, { observe: 'response' });
    }

    getById(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/GetMaterialTransferById/${id}`;
        return this.http.get<any>(apiUrl);
    }

    deleteTransfer(id: number, transferNo: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialSitetosite/DeleteMaterialTransfer/${id}`;
        return this.http.delete(apiUrl, {
            headers: this.getHeaders(80, 'DELETE', transferNo)
        });
    }
}
