import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root'
})
export class PurchaseBillEntryDirectListService {
    constructor(private http: HttpClient) { }

    getAllPurchaseBillDirect(fromDate?: string, toDate?: string, projectId?: number, supplierId?: number): Observable<any> {
        const params: string[] = [];
        if (fromDate) params.push(`FromDate=${fromDate}`);
        if (toDate) params.push(`ToDate=${toDate}`);
        if (projectId) params.push(`ProjectId=${projectId}`);
        if (supplierId) params.push(`SupplierId=${supplierId}`);

        const queryString = params.length ? `?${params.join('&')}` : '';
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialPurOrdBillDirect/GetMaterialPurchaseOrdBillDirect${queryString}`;

        return this.http.get<any>(apiUrl);
    }

    deletePurchaseBillDirect(id: number): Observable<any> {
        return this.http.delete(`${environment.apiBaseUrl}/api/MaterialPurOrdBillDirect/DeletematerialPurOrdBillMasDirect?id=${id}`);
    }
}
