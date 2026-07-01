export interface City {
  id: number;
  cityName: string;
  createdBy: number;
  active: string | null;
  createdDt: string;
}

export interface CityApiResponse {
  success: boolean;
  result: City[];
}

export interface CompanyData {
  id: number;
  companyName: string;
  prefix: string;
  contactPerson: string;
  contactNo: string;
  email: string;
  companyAddress: string;
  gstno: string;
  cityID: number;
  startDate: string;
  opBalance: number;
  opBalType: string;
  website: string;
  active: string;
  createdBy: number;
  createdDt: string;
  cityName: string | null;
  createdName: string | null;
  companyLogo?: string; 
  logoUrl?: string; 
}

export interface CompanyApiResponse {
  success: boolean;
  response: {
    contentType: string | null;
    serializerSettings: any | null;
    statusCode: number | null;
    value: CompanyData;
  };
}

export interface CompanyFormData {
  companyName: string;
  prefix: string;
  contactPerson: string;
  contactNo: string;
  email: string;
  companyAddress: string;
  gstno: string;
  cityID: number | null;
  cityName?: string;
  startDate: string;
  opBalance: number | null;
  opBalType: string;
  website: string;
  active: string;
  companyLogo?: string;
  logoUrl?: string;
}
