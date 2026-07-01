export interface Employee {
  id: number;
  employeeNo: string;
  employeeName: string;
  cityName: string;
  contactNo: string;
  doj: string;
  bloodGroup: string;
}

export interface EmployeeApiResponse {
  success: boolean;
  result: Employee[];
}
