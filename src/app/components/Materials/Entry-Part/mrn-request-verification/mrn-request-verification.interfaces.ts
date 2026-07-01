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
  unit?: string; // Added unit property
}

export interface MrnVerificationItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectName: string;
  siteName: string;
  projectID: number;
  siteID: number;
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

export interface ApiResponse {
  success: boolean;
  result: MrnVerificationItem;
  message?: string;
}


interface MMatReqMasLink {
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
  scaleName: string | null;
  refProjectName: string | null;
}

interface MrnVerificationData {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectID: number;
  siteID: number;
  reqRemarks: string;
  approveRemarks: string;
  approveStatus: string;
  verifyBy: number | null;
  verifyStatus: string;
  requestType: string;
  verifyDate: string | null;
  createdBy: number;
  createdDt: string;
  updatedDate: string;
  updatedBy: number;
  projectName: string;
  fromProjectName: string | null;
  siteName: string;
  createdName: string;
  verifyName: string | null;
  approvedName: string | null;
  approveNo: string | null;
  preApproveBy: number;
  preApproveStatus: string;
  preApproveDate: string;
  approvedBy: number;
  approveDate: string;
  mMatReqMasLink: MMatReqMasLink[];
  transType?: string;
  siteNames?: string | null;
  toProjectName?: string | null;
}
