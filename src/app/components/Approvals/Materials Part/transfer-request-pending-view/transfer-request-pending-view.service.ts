import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

export interface TransferRequestPendingItem {
    id: number;
    TransferNo: string;
    TransferEntryDate: string;
    FromProjectId: number;
    FromSiteId: number;
    Toprojectid: number;
    Preparedbyname: string;
    approvedbyname: string;
    FromProjectName: string;
    FromSiteName: string;
    ToProjectName?: string;
}

@Injectable({
    providedIn: 'root'
})
export class TransferRequestPendingViewService {
    private apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferRequest`;

    constructor(private http: HttpClient) { }

    getAllTransferRequestPendingView(userType: string = 'A', userId: number = 1): Observable<{ success: boolean; result: TransferRequestPendingItem[] }> {
        return this.http.get<{ success: boolean; result: TransferRequestPendingItem[] }>(
            `${this.apiUrl}/GetAllTransferRequestPendingViewMTR?userType=${userType}&userId=${userId}`
        );
    }
}
