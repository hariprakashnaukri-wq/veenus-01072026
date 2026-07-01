import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface InwardPendingItem {
    id: number;
    ProjectID: number;
    SiteID: number;
    SupplierID: number;
    ProjectName: string;
    SiteName: string;
    SupplierName: string;
    DelayDays: number;
    PurchaseOrdNo: string;
    PurchaseOrdDate: string;
    Pur_ord_date1: string;
    inw_type: string;
    Preparedby: string;
    approvedby: string;
}

@Injectable({
    providedIn: 'root'
})
export class InwardPendingService {
    private apiUrl = `${environment.apiBaseUrl}/api/MaterialInward`;

    constructor(private http: HttpClient) { }

    getAllInwardPending(): Observable<{ success: boolean; result: InwardPendingItem[] }> {
        return this.http.get<{ success: boolean; result: InwardPendingItem[] }>(`${this.apiUrl}/GetAllInwardPending`);
    }
}
