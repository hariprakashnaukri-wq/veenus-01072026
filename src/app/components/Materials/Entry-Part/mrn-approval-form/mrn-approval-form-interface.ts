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

export interface TransferProject {
  projectId: number;
  projectName: string;
}

export interface Project {
  id: number;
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
  scaleId?: number;
  scaleName?: string;
  reqQty?: number;
  estQty?: number;
  balQty?: number;
  stockQty?:number
}

export interface ExistingMaterialItem {
  ReqOrdNo: string;
  ReqOrdDate: string;
  ProjectID: number;
  CreatedBy: number;
  CreatedDt: string;
  id: number;
  ReqdueDate: string;
  RequestType: string;
  SiteID: number;
  SiteName: string;
  MaterialName: string;
  req_qty: number;
  qty: number;
  ScaleID: number;
  ScaleName: string;
  EstQty: number;
  BalQty: number;
  type: string;
  app_type: string;
  RefProjectId: number;
  Materialid: number;
  ProjectName: string;
  remarks: string;
  Description: string;
  ApproveID: number;
  Ref_ProjectName: string;
    StockQty?:number
}

export interface PreApprovalData {
  ReqOrdNo: string;
  ReqOrdDate: string;
  ProjectID: number;
  ProjectName?: string;
  CreatedBy: number;
  CreatedDt: string;
  ReqdueDate: string;
  RequestType: string;
  SiteID: number;
  SiteName: string;
}
