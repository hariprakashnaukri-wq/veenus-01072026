export interface LabourNMRInfoDet {
  id: number;
  labourNMRInfoMasId: number;
  categoryId: number;
  wages: number;
  categoryName: string;
}

export interface LabourNMRInfoMas {
  id: number;
  labourNo: string;
  labourName: string;
  labourDate: string;
  gender: string;
  subCategoryId: number;
  companyId: number;
  projectId: number;
  cityId: number;
  permanentAddress: string;
  communicationAddress: string;
  openingBalance: number;
  balanceType: string;
  contactNo: string;
  labourStatus: string;
  labourType: string;
  payStatus: string;
  uanNo: string;
  bloodGroup: string;
  medicalHistory: string;
  fatherName: string;
  age: number;
  subContractorId: number;
  maritalStatus: string;
  aadharNo: string;
  remarks: string;
  imagePath: string;
  createdBy: number;
  createdDt: string;
  cityName?: string;
  subContractorName?: string;
  labourNMRInfoDetS: LabourNMRInfoDet[];
}

export interface SubContractorItem {
  id: number;
  subContractorName: string;
}

export interface LabourCategoryItem {
  id: number;
  labourCategoryName: string;
  active: string;
}

export interface CityItem {
  id: number;
  cityName: string;
}
