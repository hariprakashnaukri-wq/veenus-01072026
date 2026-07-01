// In your interfaces file, update the AdjustmentMaterial interface
export interface AdjustmentMaterial {
  sno: number;
  fromMaterialId: number;
  fromMaterialName: string;
  fromMaterialUnit: string;
  fromMaterialUnitId: number;
  toMaterialId: number;
  toMaterialName: string;
  toMaterialUnit: string;
  toMaterialUnitId: number;
  materialHeadId: number;
  materialHeadName: string;
  materialSubItemId: number;
  materialSubItemName: string;
  stockQty: number;
  qty: number;
  displayQty: string;
  remarks: string;
  originalId?: number;
  rate?: number;      // Add this
  amt?: number;       // Add this
}

export interface AutoNumberResponse {
    success: boolean;
    entryAutoNo: string;
}

export interface ProjectApiResponse {
    success: boolean;
    result: ProjectData[];
}

export interface ProjectData {
    id: number;
    projectName: string;
}

export interface SiteApiResponse {
    success: boolean;
    result: SiteData[];
}

export interface SiteData {
    id: number;
    siteName: string;
}

export interface MaterialHeadData {
    id: number;
    materialHeadName: string;
}

export interface MaterialSubItemData {
    id: number;
    materialSubName: string;
}

export interface FromMaterialData {
    id: number;
    materialName: string;
    scaleId?: number;
    scaleName?: string;
}

export interface ToMaterialData {
    id: number;
    materialName: string;
    scaleId?: number;
    scaleName?: string;
}

export interface ScaleNameResponse {
    success: boolean;
    unitName: string;
    unitId?: number;
}
