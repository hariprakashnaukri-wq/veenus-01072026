export interface ProjectItem {
  id: number;
  projectName: string;
}

export interface SiteItem {
  id: number;
  siteName: string;
}

export interface HeadItemBySite {
  id: number;
  name: string;
}

export interface ToHeadItem {
  id: number;
  HeadItemName: string;
  HeadSeqNo: number;
}

export interface GenericListApiResponse<T> {
  success: boolean;
  result: T[];
}
