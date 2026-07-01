export interface ProjectApiResponse {//api response models
    success: boolean;
    result: ProjectData[];
}
 export interface ProjectData {//api data models
    projectName: string;
    id: number;
  }

export interface OpeningStock {
    projectId: number | null;
    projectName?: string;
}

export interface OpeningStockListItem {
  id: number;
  opStockNo: string;
  projectName: string;
  siteName: string;
  remarks: string;
  createdBy: number;
  createdName: string;
  createdDt: string;
  entryDt:string;
  total?:string
  materialOpenLink: MaterialOpenLink[];
}

export interface MaterialOpenLink {
  id: number;
  materialOpenStockMasid: number;
  materialID: number;
  materialName: string;
  opStockQty: number;
  rate: number;
  unitName: string;
  createdBy: number;
  createdDt: string;
}
