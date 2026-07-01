  export interface MaterialRequest {
  requestNo: string;
  requestDate: string;
  dueDate: string;
  requestType: string;
  projectName: string;
  siteName: string;
  subHeadName: string;
  materialName: string;
  description: string;
  unit: string;
  stockQty: number;
  balQty: number;
  qty: number;
  remarks: string;
  materials: MaterialRequestItem[];
  generalRemarks: string;
  createdBy: string;
}

export interface MaterialRequestItem {
  sno: number;
  materialId?: number;
  materialName: string;
  description: string;
  unit: string;
  scaleId?: number;
  stockQty: number;
  balQty: number;
  qty: number;
  remarks: string;
  originalId?: number;
  level3Id?: string;
  level3ItemName?: string;
}

export interface Level3MrnItem {
  id: number;
  level3Item: string;
  headandSubName: string;
  seqNo: string;
  qty: number;
  scaleName: string;
  scaleId: number;
  projectid: number;
  siteId: number;
  selected?: boolean;
}

export interface AutoNumberResponse {
  success: boolean;
  entryAutoNo: string;
}

export interface ProjectApiResponse {
  success: boolean;
  response: ProjectData[];
  result?: ProjectData[]; // Keep for backward compatibility
}

export interface ProjectData {
  projectName: string;
  id: number;
}

export interface SiteApiResponse {
  success: boolean;
  result: SiteData[];
}

export interface SiteData {
  id: number;
  siteName: string;
  projectId: number;
}

export interface MaterialSubHeadApiResponse {
  success: boolean;
  result: MaterialSubHeadData[];
}

export interface MaterialSubHeadData {
  id: number;
  materialSubName: string;
}

export interface MaterialdataApiResponse {
  success: boolean;
  result: MaterialData[];
}

export interface MaterialData {
  id: number;
  materialName: string;
  materialSubID: number;
  materialCode: string;
  rate: number;
  unit: string;
  stockQty: number;
  description?: string;
}

export interface ScaleNameResponse {
  success: boolean;
  unitName: string;
  id:number
}

export interface RequestTypeApiResponse {
  success: boolean;
  result: RequestTypeData[];
}

export interface RequestTypeData {
  id: number;
  requestTypeName: string;
}

export interface ModalMaterialData {
  id: number;
  materialName: string;
  scaleName: string;
  scaleId: number;
  selected: boolean;
  stockQty: number;
  BalQty: number;
}
