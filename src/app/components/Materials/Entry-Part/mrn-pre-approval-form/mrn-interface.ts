export interface MaterialPreApprovalMas {
  id: number;
  approveOrdNo: string;
  approveDate: string; // ISO date
  projectID: number;
  siteID: number;
  materialReqOrdMasid: number;
  approvedBy: number;
  approveRemarks: string;
  approveStatus: string;
  preApproveBy: number;
  preApproveStatus: string;
  preApproveDate: string; // ISO date
  projectName: string;
  siteName: string;
  createdName: string;
  mMatReqMas: MaterialPreApprovalItem[];
}

export interface MaterialPreApprovalItem {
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
