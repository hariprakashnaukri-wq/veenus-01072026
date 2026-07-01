export interface SupplierMas {
  id: number;
  supplierNo: string;
  supplierName: string;
  contactPerson: string | null;
  contactNo: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  addressLine3: string | null;
  addressLine4: string | null;
  cityID: number;
  pincode: string | null;
  email: string | null;
  opBalAmt: number;
  opBalType: string | null;
  gstno: string | null;
  panNo: string | null;
  scopeID: number;
  basisID: number;
  extentID: number;
  isoCertified: string | null;
  crDays: number;
  active: string;
  createdBy: number;
  createdDt: string;
  cityName: string;
  scopName: string | null;
  basisName: string | null;
  extentName: string | null;
  createdName: string | null;
  bankID: number;
  bankName: string | null;
  supplierMasLink: any[];
}

export interface GetAllSupplierMasResponse {
  success: boolean;
  response: SupplierMas[];
}

export interface SupplierTableRow {
  id: number;
  supplierNo: string;
  supplierName: string;
  email: string | null;
  cityName: string;
  contactNo: string | null;
  gstno: string | null;
}


export interface AddOrUpdateSupplier {
  id: number;
  supplierNo: string;
  supplierName: string;
  contactPerson: string;
  contactNo: string;
  addressLine1: string;
  addressLine2: string;
  addressLine3: string;
  addressLine4: string;
  cityID: number;
  pincode: string;
  email: string;
  opBalAmt: number;
  opBalType: string;
  gstno: string;
  panNo: string;
  scopeOfSupplierID: number;
  basisID: number;
  extentID: number;
  isoCertified: string;
  crDays: number;
  active: string;
  createdBy: number;
  createdDt: string;       // ISO date string
  cityName: string;
  scopName: string;
  basisName: string;
  extentName: string;
  createdName: string;
  supplierMasLink: SupplierMasLink[];
}

export interface SupplierMasLink {
  id: number;
  bankID: number;
  supplierID: number;
  branchName: string;
  accountNo: string;
  accountName: string;
  accountType: string;
  ifsccode: string;
  active: string;
  createdBy: number;
  createdDt: string;    // ISO date string
  bankName: string;
  attachments: string;
}
