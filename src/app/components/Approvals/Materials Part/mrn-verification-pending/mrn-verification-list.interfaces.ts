export interface MrnVerificationItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectName: string;
  siteName: string;
  requestType: string;
  createdBy: string;
  createdDt: string;
  approveStatus: string;
  verifyStatus: string;
  verifyBy?: string;
  verifyDate?: string;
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

export interface MrnVerificationApiResponse {
  success: boolean;
  result: MrnVerificationItem[];
  message?: string;
}

export interface VerifyRequest {
  id: number;
  verifyStatus: string;
  verifyBy: string;
  verifyDate: string;
  verifyRemarks?: string;
}


interface ApiResponse<T> {
  success: boolean;
  result?: T;
  message?: string;
}
