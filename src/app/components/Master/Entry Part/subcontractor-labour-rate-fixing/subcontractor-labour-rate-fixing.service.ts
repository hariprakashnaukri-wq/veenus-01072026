import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';


export interface AutoNumberResponse {
  success: boolean;
  result: string;
}

export interface ProjectResponse {
  success: boolean;
  result: Array<{
    id: number;
    projectName: string;
  }>;
}

export interface SubContractorResponse {
  success: boolean;
  result: Array<{
    id: number;
    subContNam: string;
  }>;
}

export interface SubContLabourCategoryRateFixLink {
  id?: number;
  subContractLabourRateFixingMasID?: number;
  subContID: number;
  labourCategoryID: number;
  labourCategoryName: string;
  wages: number;
  active: string;
}

export interface SubContLabourRateFixAddlessLink {
  id?: number;
  subContractLabourRateFixingMasID?: number;
  addLessID: number;
  addLessName: string;
  subContID: number;
  projectID: number;
  addLessType: string;
  percentValue: number;
  active: string;
}

export interface RateFixingListResponse {
  success: boolean;
  result: Array<{
    id: number;
    entryNo: string;
    entryDate: string;
    subContID: number;
    projectID: number;
    remarks: string;
    active: string;
    createdBy: number;
    createdDt: string;
    appStatus: string;
    approvedBY: number;
    approvedDt: string;
    subContName: string;
    projectName: string;
    createdName: string;
    subContLabourCategoryRateFixLink: SubContLabourCategoryRateFixLink[];
    subContLabourRateFixAddlessLink: SubContLabourRateFixAddlessLink[];
  }>;
}

export interface AddLessResponse {
  success: boolean;
  result: Array<{
    id: number;
    addLessName: string;
    addLessType: string;
  }>;
}

export interface LabourCategoryResponse {
  success: boolean;
  result: Array<{
    id: number;
    labourCategoryName: string;
  }>;
}

export interface RateFixingRecord {
  id: number;
  entryNo: string;
  entryDate: string;
  subContID: number;
  projectID: number;
  remarks: string;
  active: string;
  createdBy: number;
  createdDt: string;
  appStatus: string;
  approvedBY: number;
  approvedDt: string;
  subContName: string;
  projectName: string;
  createdName: string;
  subContLabourCategoryRateFixLink: SubContLabourCategoryRateFixLink[];
  subContLabourRateFixAddlessLink: SubContLabourRateFixAddlessLink[];
}

export interface RateFixingByIdResponse {
  success: boolean;
  result: RateFixingRecord;
}

export interface SaveRateFixingPayload {
  id: number;
  entryNo: string;
  entryDate: string;
  subContID: number;
  projectID: number;
  remarks: string;
  active: string;
  createdBy: number;
  createdDt: string;
  appStatus: string;
  approvedBY: number;
  approvedDt: string;
  subContName: string;
  projectName: string;
  createdName: string;
  subContLabourCategoryRateFixLink: SubContLabourCategoryRateFixLink[];
  subContLabourRateFixAddlessLink: SubContLabourRateFixAddlessLink[];
}

export interface SaveRateFixingResponse {
  success: boolean;
  message: string;
}

// Component-level interfaces
export interface CategoryRow {
  sno: number;
  labourCategoryID: number;
  categoryName: string;
  wages: number;
  id?: number;
  subContractLabourRateFixingMasID?: number;
}

export interface DeductionRow {
  addLessID: number;
  description: string;
  operator: string;
  percentage: number;
  id?: number;
  subContractLabourRateFixingMasID?: number;
}

@Injectable({
  providedIn: 'root',
})

export class SubcontractorLabourRateFixingService {
  constructor(private http: HttpClient) { }

  // Get auto-generated Rate Fixing Number
  getAutoNumber(): Observable<AutoNumberResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAutoNumber?fieldName=EntryNo&tableName=SubContractLabRateFixingMas&formName=SubContractLabourRateFixingMas`;
    return this.http.get<AutoNumberResponse>(apiUrl);
  }


  // Get all projects
  getProjects(): Observable<ProjectResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    return this.http.get<ProjectResponse>(apiUrl);
  }

  // Get add/less deductions
  getAddLess(): Observable<AddLessResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetAddLess`;
    return this.http.get<AddLessResponse>(apiUrl);
  }

  // Get all labour categories
  getLabourCategories(): Observable<LabourCategoryResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetActiveLabourCategoryDd`;
    return this.http.get<LabourCategoryResponse>(apiUrl);
  }

  // Get all subcontractors by project
  getSubContractors(projectId: number): Observable<SubContractorResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractLabourRateFixingMas/GetSubContractName?projectId=${projectId}`;
    return this.http.get<SubContractorResponse>(apiUrl);
  }

  // Get all rate fixing records
  getAllRateFixings(): Observable<RateFixingListResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractLabourRateFixingMas/GetAllSubContractLabourRateFixingMas`;
    return this.http.get<RateFixingListResponse>(apiUrl);
  }

  // Create or update rate fixing
  saveRateFixing(payload: SaveRateFixingPayload): Observable<SaveRateFixingResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractLabourRateFixingMas/AddOrUpdateLabFix`;
    return this.http.post<SaveRateFixingResponse>(apiUrl, payload);
  }

  // Get rate fixing by ID
  getRateFixingById(id: number): Observable<RateFixingByIdResponse> {
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractLabourRateFixingMas/GetByIdLabFix?id=${id}`;
    return this.http.get<RateFixingByIdResponse>(apiUrl);
  }

  // Delete rate fixing
  deleteRateFixing(id: number): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/api/SubContractLabourRateFixingMas/DeleteSubCont?id=${id}`;
    return this.http.delete(apiUrl);
  }
}
