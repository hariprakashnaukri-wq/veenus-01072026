export interface BoqTableRow {
  id?: number;
  seqNo: string;
  subItemName: string;
  qty: number;
  displayQty: string;
  unit: string;
  unitId: number;
  rate: number;
  displayRate: string;
  category: string;
  categoryId: number;
  hasLevel3Data: boolean;
  level3Fetched?: boolean;
  level3Items: Level3Item[];
  createdBy?: number;
  showSubItemError?: boolean;
  isSaved?: boolean;
}

export interface Level3Item {
  id?: number;
  dFactor: boolean;
  seqNo: string;
  level3ItemName: string;
  qty: number;
  displayQty: string;
  unit: string;
  unitId: number;
  rate: number;
  matRate: number;
  labRate: number;
  ohersRate: number;
  ohRate: number;
  macRate: number;
  dataId: number;
  workCode: string;
  startDate?: string;
  endDate?: string;
  totalWorkingDays?: number;
  subItemid?: number;
  createdBy?: number;
  createdName?: string;
  showItemError?: boolean;
  showUnitError?: boolean;
}

export interface DataWorkRateRow {
  workcode: string;
  workName: string;
  uom: string;
  rate: number;
  matRate: number;
  labRate: number;
  othRate: number;
  macRate: number;
  ohRate: number;
}

export interface BoqTypeItem {
  id: number;
  boqTypeName: string;
  active: boolean;
}

export interface BoqTypeApiResponse {
  success: boolean;
  result: BoqTypeItem[];
}

export interface ProjectData {
  id: number;
  projectName: string;
}

export interface ProjectApiResponse {
  success: boolean;
  result: ProjectData[];
}

export interface SiteData {
  id: number;
  siteName: string;
  projectID: number;
}

export interface SiteApiResponse {
  success: boolean;
  result: SiteData[];
}

export interface BoqMainHeadItem {
  id: number;
  boqMainHeadName: string;
}

export interface BoqMainHeadApiResponse {
  success: boolean;
  result: BoqMainHeadItem[];
}

export interface HeadItemNameItem {
  headId: number;
  headItemName: string;
}

export interface HeadItemNameApiResponse {
  success: boolean;
  result: HeadItemNameItem[];
}

export interface UnitScaleItem {
  id: number;
  scaleName: string;
}

export interface UnitScaleApiResponse {
  success: boolean;
  result: UnitScaleItem[];
}

export interface CategoryItem {
  id: number;
  categoryName: string;
}

export interface CategoryApiResponse {
  success: boolean;
  result: CategoryItem[];
}
