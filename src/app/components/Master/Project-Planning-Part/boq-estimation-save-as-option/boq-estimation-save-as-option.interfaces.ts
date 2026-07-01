export interface MeasureHeadItem {
  id: number;
  headItemName: string;
  projectid: number;
  siteId: number;
  headSeqNo: number;
  mainHeadId: number;
  boqMainHeadName: string;
  selected?: boolean;
}

export interface MeasureHeadItemApiResponse {
  success: boolean;
  result: MeasureHeadItem[];
}

export interface ProjectItem {
  id: number;
  projectName: string;
}

export interface SiteItem {
  id: number;
  siteName: string;
}

export interface GenericListApiResponse<T> {
  success: boolean;
  result: T[];
}
