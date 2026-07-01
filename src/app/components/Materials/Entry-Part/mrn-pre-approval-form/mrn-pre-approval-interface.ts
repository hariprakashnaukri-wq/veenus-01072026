export interface SelectOption {
  value: any;
  label: string;
  disabled?: boolean;
}

export interface MaterialSubItem {
  id: number;
  materialSubName: string;
}

export interface MaterialSubHead {
  id: number;
  materialName: string;
}

export interface ApprovalType {
  id: number;
  approvalType: string;
  approvalName: string;
}

export interface Project {
  id: number;
  projectName: string;
}

export interface TransferProject {
  projectId: number;
  projectName: string;
}

export interface MaterialItem {
  id?: number;
  materialSubItemId?: number;
  materialSubItemName?: string;
  materialId?: number;
  materialName?: string;
  description?: string;
  approvalType?: string;
  transferProjectId?: number;
  transferProjectName?: string;
  qty?: number;
  unit?: string;
  remarks?: string;
  estQty?: number;
   balQty?: number;
  reqQty?: number;
  scaleId?: number;
  scaleName?: string;
  stockQty?:number
}

export interface ExistingMaterialItem {
  materialReqOrdDetId: number;
  materialReqOrdMasId: number;
  Materialid: number;
  MaterialName: string;
  req_qty: number;
  qty: number;
  ScaleID: number;
  ScaleName: string;
  EstQty: number;
  BalQty: number;
  type: string;
  app_type: string;
  ApproveName: string | null;
  RefProjectId: number;
  Ref_ProjectName: string;
  Description: string;
  remarks: string;
  StockQty?:number
}

export interface PreApprovalData {
  materialReqOrdMasId: number;
  ReqOrdNo: string;
  ReqOrdDate: string;
  ProjectID: number;
  ProjectName: string;
  ReqdueDate: string;
  ReqRemarks: string;
  SiteID: number;
  SiteName: string;
  CreatedName: string;
  VerifyName: string;
  CreatedBy: number;
  CreatedDt: string;
  RequestType: string;
  ApproveDate: string;
  ApprovedBy: number;
  ApproveStatus: string;
  ApproveRemarks: string;
  PreApproveBy: number;
  PreApproveDate: string;
  PreApproveStatus: string;
}
