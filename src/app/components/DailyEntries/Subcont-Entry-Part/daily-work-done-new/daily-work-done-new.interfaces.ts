export interface LabourAttendanceRow {
  sno: number;
  labourId: number;
  labCategoryId: number;
  categoryId: number;
  categoryName: string;
  nos: number;
  wages: number;
  hrs: number;
  amt: number;
  amount: number;
  otHrs: number;
  otAmount: number;
}

export interface MaterialConsumedRow {
  sno: number;
  materialId: number;
  scaleId: number;
  materialName: string;
  scaleName: string;
  qty: number;
}

export interface MeasurementEntryRow {
  sno: number;
  descriptionOfWork: string;
  no: string;
  l: string;
  b: string;
  d: string;
  qty: number;
}

export interface BoqDetail {
  workMasDetId: number;
  boqCode: string;
  description: string;
  unit: string;
  rate: number;
  boqQty: number;
  completedQty: number;
  balQty: number;
  measureHeadItemId: number;
  measureSubItemId: number;
  measureLevel3ItemId: number;
  scaleId: number;
}

export interface DwmModalItem {
  workMasDetId: number;
  measureHeadItemId: number;
  headItemName: string;
  measureSubItemId: number;
  subItem: string;
  seqno: string;
  itemCode: string;
  level3ItemId: number;
  level3Name: string;
  scaleName: string | null;
  scaleId: number;
  rate: number;
  boqQty: number;
  completedQty: number;
  balQty: number;
  isLevel2: boolean;
}
