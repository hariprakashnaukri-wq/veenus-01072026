export interface BankDetail {
  id: number;
  bankID: number;
  companyID: number;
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
  companyName: string;
  createdName: string;
}

export interface BankDetailApiResponse {
  success: boolean;
  result: BankDetail[];
}
