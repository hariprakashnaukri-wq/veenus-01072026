import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';
import { AutoNumberResponse, ApiResponse, ProjectData, SiteData, TransferNoOption, MaterialDetailResponse, AckSavePayload, GetByIdACKResponse } from './transfer-acknowledgement.interfaces';

@Injectable({
    providedIn: 'root'
})
export class TransferAcknowledgementService {

    constructor(private http: HttpClient) { }

    private getHeaders(menuId: number, entryMode: string, entryNo: string | number): HttpHeaders {
        return new HttpHeaders({
            MenuID: menuId.toString(),
            EntryMode: entryMode,
            EntryNo: entryNo.toString(),
        });
    }

    // 0.ack No---> api
    getAutoNumber(): Observable<AutoNumberResponse> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?projectId=0&fieldName=AcknowledgeNo&tableName=MaterialTransferAckmas&formName=MaterialAckMas`;
        return this.http.get<AutoNumberResponse>(apiUrl, {
            headers: this.getHeaders(0, 'A', 0)
        });
    }

    // Get From Projects based on user allocation
    getFromProjects(userId: number = 1, userType: string = 'A'): Observable<ApiResponse<ProjectData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<ApiResponse<ProjectData[]>>(apiUrl);
    }

    // Get To Projects based on From Project selection
    getToProjectsByFromProject(projectId: number): Observable<ApiResponse<ProjectData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/ToProDiff?projectId=${projectId}`;
        return this.http.get<ApiResponse<ProjectData[]>>(apiUrl);
    }

    // Get Sites by From Project (not To Project)
    getSitesByProject(projectId: number): Observable<ApiResponse<SiteData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`;
        return this.http.get<ApiResponse<SiteData[]>>(apiUrl);
    }

    // Get Transfer No dropdown list
    getTransferNos(): Observable<ApiResponse<TransferNoOption[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/GetTransNo`;
        return this.http.get<ApiResponse<TransferNoOption[]>>(apiUrl);
    }

    // Load material details when Transfer No is selected
    loadMaterialDetails(transId: number): Observable<ApiResponse<MaterialDetailResponse[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/LoadMaterialDet?transid=${transId}`;
        return this.http.get<ApiResponse<MaterialDetailResponse[]>>(apiUrl);
    }

    // Save or Update acknowledgement (sends array of rows, one per material)
    addOrUpdateAck(payload: AckSavePayload): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/AddOrUpdateAck`;
        return this.http.post<ApiResponse<any>>(apiUrl, payload);
    }

    // Get acknowledgement details by ID for Edit
    getByIdACK(id: number): Observable<ApiResponse<GetByIdACKResponse>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/GetByIdACK?transid=${id}`;
        return this.http.get<ApiResponse<GetByIdACKResponse>>(apiUrl);
    }

    getAcknowledgementById(id: number): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferAck/GetMaterialTransferAckById?id=${id}`;
        return this.http.get<ApiResponse<any>>(apiUrl);
    }

    getAllAcknowledgements(): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransferAck/GetAllMaterialTransferAck`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    // Get all transfer acknowledgements with filter
    getAllTransferAckList(fromDate: string, toDate: string, projectId?: number): Observable<ApiResponse<any[]>> {
        let apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/getAllTranferAckMas?fromDate=${fromDate}&toDate=${toDate}`;
        if (projectId) {
            apiUrl += `&projectId=${projectId}`;
        }
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    // Get all projects for filter dropdown
    getAllProjects(): Observable<ApiResponse<ProjectData[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
        return this.http.get<ApiResponse<ProjectData[]>>(apiUrl);
    }

    // Get acknowledgement details by ID (for view modal)
    getAckDetailsById(id: number): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/getTranferAckMasById?id=${id}`;
        return this.http.get<ApiResponse<any>>(apiUrl);
    }

    // Delete acknowledgement by ID
    deleteAck(id: number): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/DeleteACK?id=${id}`;
        return this.http.delete<ApiResponse<any>>(apiUrl);
    }

    // Get all transfer acknowledgement pending list
    getAllTranferAckPending(): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/getAllTranferAckPending`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    // Get pending transfer acknowledgement details by ID
    getByIdAckTransferPending(id: number): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/getByIdAckTransferPending?id=${id}`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    // Get all transfer acknowledgement differences
    getAllTransferDiff(): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/getAllTranferDiff`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    // Get transfer difference details by ID
    getByIdTransferDiff(transId: number): Observable<ApiResponse<any[]>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/getByIdTranferDiff?transId=${transId}`;
        return this.http.get<ApiResponse<any[]>>(apiUrl);
    }

    // Accept transfer difference
    acceptTransferDiff(transId: number): Observable<ApiResponse<any>> {
        const apiUrl = `${environment.apiBaseUrl}/api/MaterialAckMas/AcceptAck?id=${transId}&approve=AD`;
        return this.http.get<ApiResponse<any>>(apiUrl);
    }
}
