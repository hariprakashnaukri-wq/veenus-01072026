export interface MaterialRequest {
  projectId: number | null;
  projectName: string;
}

export interface MaterialRequestListItem {
  id: number;
  reqOrdNo: string;
  reqOrdDate: string;
  reqdueDate: string;
  projectName: string;
  siteName: string;
  requestType: string;
  reqRemarks: string;
  createdBy: string;
  createdName: string;
  createdDt: string;
  approveStatus: string;
  verifyStatus: string;
  mMatReqMasLink: MaterialRequestLink[];
}

export interface MaterialRequestLink {
  id: number;
  materialID: number;
  qty: number;
  reqQty: number;
  remarks: string;
  reqDescription: string;
  materialName?: string;
  unit?: string;
}

export interface ProjectApiResponse {
  success: boolean;
  result: ProjectData[];
}

export interface ProjectData {
  projectName: string;
  id: number;
}
