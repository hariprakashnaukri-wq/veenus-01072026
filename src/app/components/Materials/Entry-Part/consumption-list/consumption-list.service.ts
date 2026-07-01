import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root',
})
export class ConsumptionListService {
    constructor(private http: HttpClient) { }
    getProjects(): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<any>(apiUrl);
    }

    getConsumptionList(params?: any): Observable<any> {
        let queryParams = '';
        if (params) {
            const parts = [];
            if (params.FromDate) {
                const [year, month, day] = params.FromDate.split('-');
                parts.push(`fromdate=${year}-${month}-${day}`);
            }
            if (params.ToDate) {
                const [year, month, day] = params.ToDate.split('-');
                parts.push(`todate=${year}-${month}-${day}`);
            }
            if (params.ProjectId) parts.push(`ProjectId=${params.ProjectId}`);
            if (parts.length > 0) queryParams = '?' + parts.join('&');
        }
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/GetAllMaterialExpenses${queryParams}`;
        return this.http.get<any>(apiUrl);
    }

    deleteConsumption(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialExpenseMas/DeleteMaterialExpenses/${id}`;
        return this.http.delete(apiUrl);
    }
}
