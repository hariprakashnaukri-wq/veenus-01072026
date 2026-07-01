export interface PendingPOApiResponse {
  success: boolean;
  result: PendingPOItem[];
  message?: string;
}

export interface PendingPOItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectID: number;
  siteID: number;
  projectName: string;
  siteName: string;
  approveNo?: string;
  approveDate?: string;
  createdBy: number;
  createdName: string;
  createdDt: string;
  verifyBy?: number;
  verifyName?: string;
  verifyStatus?: string;
  verifyDate?: string;
  approvedBy?: number;
  approvedName?: string;
  approveStatus?: string;
  preApproveBy?: number;
  preApproveStatus?: string;
  preApproveDate?: string;
  requestType?: string;
  reqRemarks?: string;
  approveRemarks?: string;
  updatedBy?: number;
  updatedDate?: string;
  fromProjectName?: string | null;
  mMatReqMasLink?: MaterialRequestLink[];
}

export interface MaterialRequestLink {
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
  materialName?: string | null;
  scaleName?: string | null;
  unitName?: string;
  refProjectName?: string | null;
}

export interface PendingPOListItem extends PendingPOItem {
  sno?: number;
}
