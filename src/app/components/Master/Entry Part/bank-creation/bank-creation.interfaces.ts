export interface Company {
  id: number;
  companyName: string;
  active: string | null;
}

export interface CompanyApiResponse {
  success: boolean;
  result: Company[];
}

export interface bank {
  id: number;
  bankName: string;
}

export interface bankApiResponse {
  success: boolean;
  result: bank[];
}


export interface BankData {
  id: number;
  bankID: number;
  companyID: number;
  companyName: string;
  bankDate: string;
  bankPrefix: string;
  branchName: string;
  accountNo: string;
  accountHolderName: string;
  accountType: string;
  ifsccode: string;
  brAddress: string;
  opBalance: number;
  balanceType: string;
  active: string;
  createdBy: number;
  createdDt: string;
  bankName: string;
  createdName: string | null;
}

export interface BankApiResponse {
  success: boolean;
  result: BankData;
}

export interface BankFormData {
  companyID: number | null;
  companyName?: string;
  bankName: string;
  date: string;
  accountNo: string;
  branchAddress: string;
  ifscCode: string;
  opBalance: number | null;
  opBalType: string;
  accountType: string;
  active: string;
}