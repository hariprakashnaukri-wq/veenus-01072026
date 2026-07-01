// API Response Interfaces
export interface GetWorkType {
  result: {
    workTypeName: string;
  };
}

export interface getCity {
  success: boolean;
  result: {
    cityName: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  result: T;
}


// Create/Update DTO
export interface CreateUpdateSiteDto {
  id?: number;
  siteName: string;
  projectID: number;
  buildingTypeId: number;
  contractValue: number;
  siteAddress: string;
  nameofWork: string;
  cityID: number;
  siteStatus: string;
  startdate: string;
  opAmtRecd: number;
  opAmtExp: number;
  active?: string;
  createdBy: number;
  createdDt?: string;
  cityName?: string;
  projectName?: string;
  workTypeName?: string;
  createdName?: string;
}

// Dropdown Interfaces
export interface City {
  id: number;
  cityName: string;
  createdBy: number;
  active: string | null;
  createdDt: string;
}

export interface GetCityResponse {
  success: boolean;
  result: City[];
}


export interface GetProjectResponse {
  success: boolean;
  result: ProjectDropdownItem[];
}


export interface ProjectDropdownItem {
  id: number;
  projectName: string;
}


export interface DropDownItem {
  id: number;
  name: string | null;
}

export type GetWorkTypeResponse = ApiResponse<DropDownItem[]>;

// Project Wise Site List Interface
export interface ProjectWiseSiteItem {
  id: number;
  siteName: string;
  cityID: number;
  siteAddress: string;
  typeofWorkID: number;
    buildingTypeId: number;
}

export interface GetProjectWiseSiteListResponse {
  success: boolean;
  result: ProjectWiseSiteItem[];
}
