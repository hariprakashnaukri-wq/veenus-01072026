export interface DailyWorkDoneTableRow {
  id: number;
  subContractDailyWorkMasId: number;
  workMasDetId: number;
  boqCode: string;
  itemDescription: string;
  scaleId: number;
  scaleName: string;
  rate: number;
  balBoqQty: number;
  qty: number;
  qtyDisplay: string;
  amount: number;
  qtyError: boolean;
  workRemarks: string;
  headItemId: number;
  subItemId: number;
  level3ItemId: number;
  siteId: number;
}
