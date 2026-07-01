import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root'
})
export class QtyRateFixingListService {
    constructor(private http: HttpClient) { }

    getAllQtyRateFixing(fromDate?: string, toDate?: string, projectId?: number): Observable<any> {
        const params: string[] = [];
        if (fromDate) params.push(`FromDate=${fromDate}`);
        if (toDate) params.push(`ToDate=${toDate}`);
        if (projectId) params.push(`ProjectId=${projectId}`);

        const queryString = params.length ? `?${params.join('&')}` : '';
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialQtyFixingMas/GetAllQtyRateFixMas${queryString}`;

        return this.http.get<any>(apiUrl);
    }

    deleteQtyRateFixing(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialQtyFixingMas/Delete/${id}`;
        return this.http.delete(apiUrl);
    }
}
