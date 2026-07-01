export interface SiteRequestIssueSlipItem {
  sno: number;
  materialId?: number;
  materialName: string;
  description: string;
  unit: string;
  scaleId?: number;
  stockQty: number;
  estBalQty: number;
  qty: number;
  reqQty?: number;
  remarks: string;
  originalId?: number;
}

export interface SiteRequestIssueSlip {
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
  estBalQty: number;
  qty: number;
  remarks: string;
  materials: SiteRequestIssueSlipItem[];
  generalRemarks: string;
  createdBy: string;
}

export interface AutoNumberResponse {
  success: boolean;
  entryAutoNo: string;
}

export interface ProjectApiResponse {
  success: boolean;
  response: ProjectData[];
  result?: ProjectData[];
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
  id: number;
}

export interface ModalMaterialData {
  id: number;
  materialName: string;
  scaleName: string;
  scaleId: number;
  selected: boolean;
  stockQty: number;
  EstBalQty: number;
}
