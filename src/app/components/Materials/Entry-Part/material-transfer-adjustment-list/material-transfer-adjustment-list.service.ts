import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root',
})
export class MaterialTransferAdjustmentListService {
    constructor(private http: HttpClient) {}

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

    getAdjustmentList(queryParams: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/materialTransferAdjustment/GetAllTransferAdjustment${queryParams}`;
        return this.http.get<any>(apiUrl, { observe: 'response' });
    }

    deleteAdjustment(id: number, adjustmentNo: string): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/materialTransferAdjustment/DeleteTransAdj/${id}`;
        return this.http.delete(apiUrl, {
            headers: this.getHeaders(80, 'DELETE', adjustmentNo),
        });
    }
}
