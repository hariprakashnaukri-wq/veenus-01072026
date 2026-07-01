export interface OpeningStock {
    openingStockNo: string;
    projectId: number;
    projectName: string;
    siteId: number;
    siteName: string;
    materialSubHead: string;
    date: string;
    materialName: string;
    materialUnit: string;
    materialStockQty: number;
    materialRateQty: number;
    materials: OpeningStockMaterial[];
    remarks: string;
    preparedBy: string;
}


export interface OpeningStockMaterial {
  sno: number;
  materialName: string;
  materialUnit: string;
  materialUnitId: number;
  materialStockQty: number;
  materialRateQty: number;
  materialId: number;
  originalId?: number;
  expanded?: boolean; 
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
    projectID: number;
}

export interface MaterialSubHeadApiResponse {
    success: boolean;
    result: MaterialSubHeadData[];
}

export interface MaterialSubHeadData {
    id: number;
    materialSubName: string;
  }

  // export interface MaterialdataApiResponse {
  //   success: boolean;
  //   result: MaterialData[];
  // }

  // export interface MaterialData {
  //   id: number;
  //   materialName: string;
  //   materialSubID: number;
  //   materialCode: string;
  //   rate: number;
  //   unit: string;
  //   stockQty: number;
  // }


  export interface MaterialdataApiResponse {
  success: boolean;
  result: any;
}

export interface MaterialData {
  id: number;
  materialName: string;
  scaleID: number;
  scaleName: string;
  materialSubID: number;
  materialSubName: string | null;
  opStock: number;
  rate: number;
  materialCode: string | null;
  materialHeadID: number;
  hsnCode: string | null;
  sgstPer: number;
  cgstPer: number;
  igstPer: number;
  active: boolean | null;
  createdBy: number;
  createdDt: string;
  materialHeadName: string | null;
  createdName: string | null;
}


  export interface ScaleNameResponse {
    success: boolean;
    unitName: string;
    unitId?: number;
  }

  export interface ModalMaterialApiResponse {
    success: boolean;
    result: ModalMaterialData[];
  }

  export interface ModalMaterialData {
    id: number;
    materialName: string;
    scaleName: string;
    rate: number;
    selected?: boolean;
  }

