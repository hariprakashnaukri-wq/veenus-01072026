export interface BoqRevisedTableRow {
  id: number;
  boqReviseMasId: number;
  measureHeadItemId: number;
  measureSubItemId: number;
  measureLevel3ItemId: number;
  scaleId: number;
  boqCode: string;
  headName: string;
  itemDescription: string;
  scaleName: string;
  rate: number;
  boqQty: number;
  qty: number;
  reviseQty: number;
  approvedQty: number;
  approve: boolean;
  approveQtyError: boolean;
  reviseQtyError: boolean;
  remarks: string;
}

export interface BoqModalItem {
  measureHeadItemId: number;
  headItemName: string;
  measureSubItemId: number;
  subItem: string;
  seqno: string;
  level3ItemId: number;
  level3Name: string;
  qty: number;
  unit: number;
  scaleName: string | null;
  rate: number;
  boqQty: number;
  isLevel2: boolean;
  selected: boolean;
   alreadyAdded: boolean;  
}
