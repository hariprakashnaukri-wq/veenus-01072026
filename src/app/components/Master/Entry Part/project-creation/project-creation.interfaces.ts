export interface projectData {
  success: boolean;
  response: {
    projectName: string;
  };
}

export interface GetCompanyName {
  success: boolean;
  result: {
    companyName: string;
  };
}

export interface GetWorkType {
  result: {
    workTypeName: string;
  };
}

export interface getCity {
  sucess: boolean;
  result: {
    cityName: string;
  };
}

export interface GetEmployeeName {
  sucess: boolean;
  result: {
    employeeName: string;
  };
}

export interface ProjectResponse {
  id: number;
  projectName: string;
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

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}

export interface CreateUpdateProjectDto {
  id?: number; // 0 or undefined = insert, >0 = update
  projectName: string;
  prefix: string | null;
  startingDate: string; // ISO format: "2025-04-05T00:00:00Z"
  companyID: number;
  projectInchargeID: number;
  buildingTypeId: number;
  contactPerson?: string | null;
  contactNo?: string | null;
  cityID: number;
  projectAddress?: string | null;
  projectStatus: string; // 'R', 'D', 'C'
  active?: string | null;
  createdBy: number;
  createdDt?: string;

  cityName?: string;
  companyName?: string;
  workTypeName?: string;
  projectInchargeName?: string;
  createdName?: string;
}

export interface ProjectItem {
  id: number;
  projectName: string;
  prefix: string;
  companyID: number;
  typeofWorkID: number;
  contactPerson: string;
  contactNo: string;
  projectAddress: string;
  cityID: number;
  projectStatus: string;
  startingDate: string;        // ISO string from API
  projectInchargeID: number;
  active: string;              // "Y" | "N" | "y"
  createdBy: number;
  createdDt: string;           // ISO date string

  cityName: string;
  companyName: string;
  workTypeName: string;

  projectInchargeName: string | null;
  createdName: string | null;
}


export type ProjectList = {
  result: ProjectItem[];
};

export interface ProjectDetailResponse {
  id: number;
  projectName: string;
  prefix: string | null;
  companyID: number;
  buildingTypeId: number;
  contactPerson: string | null;
  contactNo: string | null;
  projectAddress: string | null;
  cityID: number;
  projectStatus: string | null;
  startingDate: string;
  projectInchargeID: number;
  active: 'Y' | 'N';
  createdBy: number;
  createdDt: string;

  cityName: string;
  companyName: string;
  buildingTypeName: string;
  projectInchargeName: string | null;
  createdName: string | null;
}

export interface CompanyWiseProject {
  id: number;
  projectName: string;
  prefix: string | null;
  companyID: number;
  typeofWorkID: number;
  contactPerson: string | null;
  contactNo: string | null;
  projectAddress: string | null;
  cityID: number;
  projectStatus: string | null;
  startingDate: string; // "0001-01-01"
  projectInchargeID: number;
  active: string | null; // backend sending string/null
  createdBy: number;
  createdDt: string; // ISO date
  cityName: string | null;
  companyName: string | null;
  workTypeName: string | null;
  projectInchargeName: string | null;
  createdName: string | null;
}

export type GetCompanyWiseProjectResponse = ApiResponse<CompanyWiseProject[]>;
export type GetAllProjectsResponse = ApiResponse<ProjectResponse[]>;

// Drop Down
export interface City {
  id: number;
  cityName: string;
  createdBy: number;
  active: string | null; // backend returns null
  createdDt: string; // "0001-01-01T00:00:00"
}

export interface GetCityResponse {
  success: boolean;
  result: City[];
}

export interface Employee {
  id: number;
  employeeNo: string | null;
  employeeName: string;
  employeeCode: string | null;
  designationID: number;
  departmentID: number;
  companyID: number;
  projectID: number;
  dob: string;
  gender: string | null;
  martialStatus: string | null;
  dom: string;
  employeeAddress: string | null;
  cityID: number;
  doj: string;
  panNo: string | null;
  aadharNo: string | null;
  email: string | null;
  contactNo: string | null;
  officialContactNo: string | null;
  emergencyContactNo: string | null;
  grossSalary: number;
  salOpBalAmt: number;
  salOpBalType: string | null;
  susOpBalAmt: number;
  susOpBalType: string | null;
  basicPay: number;
  projectAllowance: number;
  phoneAllowance: number;
  medicalAllowance: number;
  eduAllowance: number;
  mobileAllowance: number;
  hra: number;
  da: number;
  pfPer: number;
  esiPer: number;
  epfuanNo: string | null;
  esiNo: string | null;
  casLeave: number;
  sickLeave: number;
  earnedLeave: number;
  resdate: string;
  medicalHistory: string | null;
  bloodGroup: string | null;
  paySlipActive: number;
  opLeaveBalance: number;
  salarySplitupID: number | null;
  referedBy: string | null;
  idProofPath: string | null;
  photoPath: string | null;
  addressProofPath: string | null;
  bankID: number;
  branchName: string | null;
  accountNo: string | null;
  accountName: string | null;
  ifsccode: string | null;
  active: string | null;
  createdBy: number;
  createdDt: string;
  designationName: string | null;
  departmentName: string | null;
  companyName: string | null;
  projectName: string | null;
  cityName: string | null;
  bankName: string | null;
}

export interface GetEmployeeResponse {
  success: boolean;
  result: Employee[];
}

export interface Company {
  id: number;
  companyName: string | null;
  prefix: string | null;
  contactPerson: string | null;
  contactNo: string | null;
  email: string | null;
  companyAddress: string | null;
  gstno: string | null;
  cityID: number;
  startDate: string;
  opBalance: number;
  opBalType: string | null;
  website: string | null;
  active: string | null;
  createdBy: number;
  createdDt: string;
  logo: string | null;
  logoUpload: string | null;
  logoBase64: string | null;
  cityName: string | null;
  createdName: string | null;
}

export interface GetCompanyResponse {
  success: boolean;
  result: Company[];
}

export interface DropDownItem {
  id: number;
  name: string | null;
}

export type GetWorkTypeResponse = ApiResponse<DropDownItem[]>;
