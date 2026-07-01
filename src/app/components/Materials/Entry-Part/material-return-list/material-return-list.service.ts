import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

@Injectable({
    providedIn: 'root',
})
export class MaterialReturnListService {
    constructor(private http: HttpClient) { }

    getProjects(): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<any>(apiUrl);
    }

    getMaterialReturnList(params?: any): Observable<any> {
        let queryParams = '';
        if (params) {
            const parts = [];
            if (params.FromDate) {
                const [year, month, day] = params.FromDate.split('-');
                parts.push(`fromDate=${year}-${month}-${day}`);
            }
            if (params.ToDate) {
                const [year, month, day] = params.ToDate.split('-');
                parts.push(`toDate=${year}-${month}-${day}`);
            }
            if (params.ProjectId) parts.push(`ProjectId=${params.ProjectId}`);
            if (parts.length > 0) queryParams = '?' + parts.join('&');
        }
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/GetAllMaterialReturnMas${queryParams}`;
        return this.http.get<any>(apiUrl);
    }

    deleteMaterialReturn(id: number): Observable<any> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialReturn/DeleteMaterialReturn/${id}`;
        return this.http.delete(apiUrl);
    }
}
