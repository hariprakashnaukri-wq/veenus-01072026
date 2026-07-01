export interface MrnPreApprovalItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectName: string;
  siteName: string;
  requestType: string;
  createdBy: string;
  createdDt: string;
  preApprovalStatus: string;
  preApprovedBy?: string;
  preApprovedDate?: string;
  reqRemarks?: string;
  mMatReqMasLink?: MaterialRequestLink[];
}

export interface MaterialRequestLink {
  id: number;
  materialReqOrdMasid: number;
  materialID: number;
  materialName?: string;
  qty: number;
  reqQty: number;
  reqDescription?: string;
  remarks?: string;
  scaleID: number;
  siteID: number;
  approveStatus: string;
  approveType: string;
  refProjectId: number;
  preApproveType: string;
  preApproveStatus: string;
}

export interface MrnPreApprovalApiResponse {
  success: boolean;
  result: MrnPreApprovalItem[];
  message?: string;
}

export interface PreApproveRequest {
  id: number;
  preApprovalStatus: string;
  preApprovedBy: string;
  preApprovedDate: string;
  preApprovalRemarks?: string;
}


export interface MaterialRequestItem {
  id: number;
  materialReqOrdMasid: number;
  materialID: number;
  qty: number;
  scaleID: number;
  siteID: number;
  approveStatus: string;
  approveType: string;
  refProjectId: number;
  reqQty: number;
  remarks: string;
  reqDescription: string;
  preApproveType: string;
  preApproveStatus: string;
  materialName: string;
  scaleName: string;
  refProjectName: string;
}

export interface MaterialPreApprovalRequestPayload {
  id: number;
  approveOrdNo: string;
  approveDate: string; // ISO string
  projectID: number;
  siteID: number;
  materialReqOrdMasid: number;
  approvedBy: number;
  approveRemarks: string;
  approveStatus: string;
  preApproveBy: number;
  preApproveStatus: string;
  preApproveDate: string; // ISO string

  mMatReqMasPreApprove: MaterialRequestItem[];
  mMatReqMas: MaterialRequestItem[];
}
