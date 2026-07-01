// Project related interfaces
export interface Project {
    id: number;
    projectName: string;
  }
  
  export interface ProjectOption {
    value: string;
    label: string;
  }
  

  export interface QtyRateFixingListItem {
    id: number;
    mqFno: string;
    createdDt: string;
    projectName: string;
    siteName: string;
    fixingTypeLabel: string;
    createdBy: string | number;
    createdName: string;
  }
  
  // API Response interfaces
  export interface ProjectsApiResponse {
    success: boolean;
    result: Project[];
  }
  
  export interface AlertState {
    alertMessage?: string;
    alertType?: 'success' | 'danger' | '';
  }