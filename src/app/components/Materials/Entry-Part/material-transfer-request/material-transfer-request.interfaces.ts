export interface AutoNumberResponse {
  success: boolean;
  entryAutoNo: string;
}

export interface ProjectData {
  projectName: string;
  id: number;
}

export interface ProjectApiResponse {
  success: boolean;
  response?: ProjectData[];
  result?: ProjectData[];
}

export interface MaterialData {
  materialId: number;
  materialName: string;
  materialSubID?: number;
  materialCode?: string;
  rate?: number;
  unit?: string;
  stockQty?: number;
  description?: string;
}

export interface MaterialdataApiResponse {
  success: boolean;
  result: MaterialData[];
}

export interface ScaleNameResponse {
  success: boolean;
  unitName?: string;
}

// What you probably have now (guessed)
export interface MaterialTransferItem {
  sno?: number;
  materialId: number;
  materialName: string;
  unit: string;               // ← sometimes called 'scaleName' in API
  scaleId?: number;
  stockQty: number;
  transferQty: number;        // ← API uses trQty
  remarks: string;
  originalId?: number;
}

export interface ModalMaterialData {
  id: number;
  materialName: string;
  scaleName?: string;
  scaleId?: number;
  selected?: boolean;
}

export interface MaterialTransferRequest {
  requestNo: string;
  requestDate: string;
  fromProjectName: string;
  toProjectName: string;
  materialName?: string;
  unit?: string;
  stockQty?: number;
  transferQty?: number;
  remarks?: string;
  materials: MaterialTransferItem[];
  generalRemarks?: string;
  createdBy?: string;
}

// material-transfer-request.interfaces.ts

export interface MaterialTransferPayload {
  id: number;
  transferNo: number;
  transferEntryDate: string;
  fromProjectId: number;
  fromSiteId: number;
  toProjectId: number;
  preparedBy: number;
  remarks: string;
  verifyStatus: boolean;
  verifyBy: number;
  verifyDate: string;
  approveStatus: boolean;
  approvedBy: number;
  approveDate: string;
  createdBy: number;
  createdDate: string;
  materialTransferRequestDets: MaterialTransferDetailPayload[];
}

export interface MaterialTransferDetailPayload {
  id: number;
  materialTransferRequestMasId: number;
  materialId: number;
  qty: number;
  trQty: number;
  remarks: string;
}
