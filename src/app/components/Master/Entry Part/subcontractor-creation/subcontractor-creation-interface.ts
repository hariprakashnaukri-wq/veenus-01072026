export interface Supplier {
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
  cityName: string | null;
  scopName: string | null;
  basisName: string | null;
  extentName: string | null;
  createdName: string | null;
  bankID: number;
  bankName: string | null;
  supplierMasLink: any[];
}

export interface SupplierResponse {
  success: boolean;
  response: Supplier[];
}

export interface SubContract {
  id: number;
  subcontractNo: string;
  subcontractName: string;
  contactPerson: string | null;
  contactNo: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  addressLine3: string | null;
  addressLine4: string | null;

  cityID: number;
  pincode: string | null;
  email: string | null;

  opBalAmt: number | null;
  opBalType: string | null;

  gstno: string | null;
  panNo: string | null;

  photoName: string | null;
  photoPath: string | null;
  photoImage: string | null;

  idProof: string | null;

  payStatusID: number;
  workCatogaryID: number | null;

  workCatogaryName: string | null;
  mainCategoryID: number;
  subContWorkTypeID: number;

  crDays: number | null;
  active: string;

  createdBy: number;
  createdDt: string | null;

  cityName: string | null;
  mainCategoryName: string | null;
  categoryName: string | null;
  payStatusName: string | null;
  subContWorkTypeName: string | null;

  createdName: string | null;
  prefix: string | null;

  bank: any[];
  labCategory: any[];
  setup: any[];
  project: any;
  mSubBankMasLink: any[];
  mSubLabCategory: any[];
  mSubAddLess: any[];
  mSubContAllow: any[];
}

// Add these interfaces at the top
export interface AddLessItem {
  id: number;
  addLessName: string;
  addLessType: '+' | '-';
  percentValue: number;
  active: string | null;
  createdBy: number;
  createdDt: string;
}

export interface ProjectItem {
  id: number;
  projectName: string;
  selected: boolean;
  prefix: string | null;
  companyID: number;
  typeofWorkID: number;
  contactPerson: string | null;
  contactNo: string | null;
  projectAddress: string | null;
  cityID: number;
  projectStatus: string | null;
  startingDate: string;
  projectInchargeID: number;
  active: string | null;
  createdBy: number;
  createdDt: string;
  cityName: string | null;
  companyName: string | null;
  workTypeName: string | null;
  projectInchargeName: string | null;
  createdName: string | null;
}


export interface ApiWrapper<T> {
  success: boolean;
  result: {
    value: {
      success: boolean;
      response: T;
    };
  };
}
