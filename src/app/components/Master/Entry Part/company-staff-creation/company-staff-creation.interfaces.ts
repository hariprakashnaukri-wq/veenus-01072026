export interface Company {
  id: number;
  companyName: string;
}

export interface Designation {
  id: number;
  designationName: string;
}

export interface Department {
  id: number;
  departmentName: string;
}

export interface Project {
  id: number;
  projectName: string;
}

export interface City {
  id: number;
  cityName: string;
}

export interface CompanyApiResponse {
  success: boolean;
  result: Company[];
}

export interface DesignationApiResponse {
  success: boolean;
  result: Designation[];
}

export interface DepartmentApiResponse {
  success: boolean;
  result: Department[];
}

export interface ProjectApiResponse {
  success: boolean;
  result: Project[];
}

export interface CityApiResponse {
  success: boolean;
  result: City[];
}

export interface EmployeeBankDetail {
  id: number;
  bankID: number;
  employeeid: number;
  branchName: string;
  accountNo: string;
  accountName: string;
  accountType: string;
  ifsccode: string;
  active: string;
  createdBy: number;
  createdDt: string;
  attachments: string;
}

export interface Employee {
  id: number;
  employeeNo: string;
  employeeName: string;
  employeeCode: string;
  designationID: number;
  departmentID: number;
  companyID: number;
  projectID: number;
  dob: string;
  gender: string;
  martialStatus: string;
  dom: string;
  employeeAddress: string;
  cityID: number;
  doj: string;
  panNo: string;
  aadharNo: string;
  email: string;
  contactNo: string;
  officialContactNo: string;
  emergencyContactNo: string;
  grossSalary: number;
  salOpBalAmt: number;
  salOpBalType: string;
  susOpBalAmt: number;
  susOpBalType: string;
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
  epfuanNo: string;
  esiNo: string;
  casLeave: number;
  sickLeave: number;
  earnedLeave: number;
  resdate: string;
  medicalHistory: string;
  bloodGroup: string;
  paySlipActive: number;
  opLeaveBalance: number;
  salarySplitupID: string;
  referedBy: string;
  idProofPath: string;
  photoPath: string;
  addressProofPath: string;
  bankID: number;
  branchName: string;
  accountNo: string;
  accountName: string;
  ifsccode: string;
  active: string;
  createdBy: number;
  createdDt: string;
  employeeBankDetailsLink?: EmployeeBankDetail[];
  designationName?: string;
  departmentName?: string;
  companyName?: string;
  projectName?: string;
  cityName?: string;
  bankName?: string;
}

export interface EmployeeApiResponse {
  success: boolean;
  result: Employee;
}
