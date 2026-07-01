import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface TransferPendingItem {
    ReqMasId: number;
    ReqOrdNo: string;
    ReqOrdDate: string;
    ReqdueDate: string;
    ReqOrdDate1: string;
    RequestType: string;
    ProjectID: number;
    ProjectName: string;
    SiteID: number;
    SiteName: string;
    CreatedBy: number;
    CreatedByName: string;
    ApprovedBy: number;
    ApproveByName: string;
    ApproveDate: string;
}

@Injectable({
    providedIn: 'root'
})
export class TransferPendingViewService {
    private apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer`;

    constructor(private http: HttpClient) { }

    getAllTransferPendingView(): Observable<{ success: boolean; result: TransferPendingItem[] }> {
        return this.http.get<{ success: boolean; result: TransferPendingItem[] }>(`${this.apiUrl}/GetAllTransferPendingView`);
    }
}
