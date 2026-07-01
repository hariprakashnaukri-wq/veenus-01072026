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
  projectID: number;
}

export interface QtyRateFixingFormState {
  entryNo: string;
  projectName: string;
  siteName: string;
  fixingType: string;
  date: string;
  preparedBy: string;
  materialName: string;
  materialUnit: string;
  estimatedQty: number;
  rateQty: number;
  materials: QtyRateFixingMaterial[];
  isEditMode?: boolean;
}

export interface QtyRateFixingMaterial {
  sno: number;
  materialName: string;
  unit: string;
  estimatedQty: number;
  rateQty: number;
  materialId?: number; // For storing actual material ID from API
  originalId?: number; // For preserving existing material link IDs during updates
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
}

export interface ScaleNameResponse {
  success: boolean;
  unitName: string;
  unitId?: number;
}

// Single Material Scale/Rate API
export interface MaterialScaleRateResponse {
  success: boolean;
  result: MaterialScaleRateResult[];
}

export interface MaterialScaleRateResult {
  id: number;
  materialName: string;
  scaleID: number;
  scaleName: string;
  rate: number;
  active: boolean;
}

// SubWiseMaterial popup
export interface SubWiseMaterialResponse {
  success: boolean;
  result: SubWiseMaterialResult[];
}

export interface SubWiseMaterialResult {
  id: number;
  materialName: string;
  scaleID: number;
  scaleName: string;
  materialSubID: number;
  materialSubName: string;
  opStock: number;
  rate: number;
  selected?: boolean;
}
